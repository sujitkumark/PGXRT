import os
import uuid
import subprocess
import threading
import json
from datetime import datetime
from pathlib import Path
from flask import Flask, request, render_template, jsonify, send_from_directory, abort

app = Flask(__name__)

PHARMCAT_JAR   = os.environ.get("PHARMCAT_JAR", "/app/pharmcat.jar")
JOBS_DIR       = "/tmp/pharmcat_jobs"
PATIENTS_FILE  = os.path.join(JOBS_DIR, "patients.json")
MAX_FILE_SIZE_MB = int(os.environ.get("MAX_FILE_SIZE_MB", 50))

app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE_MB * 1024 * 1024
os.makedirs(JOBS_DIR, exist_ok=True)

active_jobs      = {}
active_jobs_lock = threading.Lock()
patients_lock    = threading.Lock()

# ── Patient persistence ───────────────────────────────────────────────────────

def _read_patients():
    if os.path.isfile(PATIENTS_FILE):
        with open(PATIENTS_FILE) as f:
            return json.load(f)
    return {}

def _write_patients(data):
    tmp = PATIENTS_FILE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(data, f, indent=2)
    os.replace(tmp, PATIENTS_FILE)

def _upsert_patient(patient_id, first_name, last_name, age, gender, job_id):
    with patients_lock:
        patients = _read_patients()
        if patient_id not in patients:
            patients[patient_id] = {
                "patient_id": patient_id,
                "first_name": first_name or "",
                "last_name":  last_name  or "",
                "age":        age        or "",
                "gender":     gender     or "",
                "jobs": []
            }
        else:
            if first_name: patients[patient_id]["first_name"] = first_name
            if last_name:  patients[patient_id]["last_name"]  = last_name
            if age:        patients[patient_id]["age"]        = age
            if gender:     patients[patient_id]["gender"]     = gender
        if job_id not in patients[patient_id]["jobs"]:
            patients[patient_id]["jobs"].append(job_id)
        _write_patients(patients)

# ── Job helpers ───────────────────────────────────────────────────────────────

def job_dir(jid):    return os.path.join(JOBS_DIR, jid)
def output_dir(jid): return os.path.join(job_dir(jid), "output")
def meta_path(jid):  return os.path.join(job_dir(jid), "meta.json")

def _file_type(name):
    n = name.lower()
    if n.endswith(".html"): return "html"
    if n.endswith(".json"): return "json"
    if n.endswith(".vcf"):  return "vcf"
    return "other"

def _scan_output_files(jid):
    out = output_dir(jid)
    if not os.path.isdir(out):
        return []
    return [
        {"name": f.name, "size_kb": round(f.stat().st_size / 1024, 1), "type": _file_type(f.name)}
        for f in sorted(Path(out).iterdir()) if f.is_file()
    ]

def _read_meta(jid):
    p = meta_path(jid)
    return json.load(open(p)) if os.path.isfile(p) else None

def _write_meta(jid, data):
    with open(meta_path(jid), "w") as f:
        json.dump(data, f)

def _get_job(jid):
    with active_jobs_lock:
        if jid in active_jobs:
            return active_jobs[jid].copy()
    meta = _read_meta(jid)
    if meta:
        if meta.get("status") == "done":
            meta["output_files"] = _scan_output_files(jid)
        return meta
    if os.path.isdir(job_dir(jid)):
        return {"status": "queued", "output_files": [], "error": None, "log": ""}
    return None

# ── PharmCAT runner ───────────────────────────────────────────────────────────

def run_pharmcat(job_id, vcf_path):
    out_dir = output_dir(job_id)
    os.makedirs(out_dir, exist_ok=True)

    # Mark running in memory + disk
    with active_jobs_lock:
        active_jobs[job_id]["status"] = "running"
    m = _read_meta(job_id) or {}
    m["status"] = "running"
    _write_meta(job_id, m)

    try:
        proc = subprocess.run(
            ["java", "-jar", PHARMCAT_JAR, "-vcf", vcf_path, "-o", out_dir, "-bf", job_id],
            capture_output=True, text=True, timeout=300,
        )
        log = (proc.stdout + "\n" + proc.stderr).strip()
        if proc.returncode != 0:
            update = {"status": "error", "error": proc.stderr or "PharmCAT exited non-zero.", "log": log, "output_files": []}
        else:
            update = {"status": "done", "error": None, "log": log, "output_files": _scan_output_files(job_id)}
    except subprocess.TimeoutExpired:
        update = {"status": "error", "error": "Timed out after 5 minutes.", "log": "", "output_files": []}
    except Exception as e:
        update = {"status": "error", "error": str(e), "log": "", "output_files": []}

    final = {**(_read_meta(job_id) or {}), **update}
    _write_meta(job_id, final)
    with active_jobs_lock:
        active_jobs[job_id] = final

# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/")
def dashboard():
    with patients_lock:
        patients = _read_patients()

    analyzed, pending = [], []
    for pid, pd in patients.items():
        jobs_info = []
        has_done  = False
        for jid in pd.get("jobs", []):
            j = _get_job(jid)
            if not j:
                continue
            s = j.get("status", "unknown")
            if s == "done":
                has_done = True
            jobs_info.append({
                "job_id":       jid,
                "status":       s,
                "vcf_filename": j.get("vcf_filename", ""),
                "submitted_at": j.get("submitted_at", ""),
            })
        entry = {**pd, "jobs_info": jobs_info}
        (analyzed if has_done else pending).append(entry)

    total_jobs = sum(len(p.get("jobs_info", [])) for p in analyzed + pending)
    return render_template("dashboard.html", analyzed=analyzed, pending=pending, total_jobs=total_jobs)


@app.route("/upload")
def upload_page():
    pid = request.args.get("patient_id", "")
    with patients_lock:
        patients = _read_patients()
    prefill = patients.get(pid, {}) if pid else {}
    return render_template("upload.html", prefill=prefill, prefill_id=pid)


@app.route("/submit", methods=["POST"])
def submit():
    if "vcf" not in request.files:
        return jsonify({"error": "No file uploaded."}), 400
    vcf_file = request.files["vcf"]
    if not vcf_file.filename.lower().endswith(".vcf"):
        return jsonify({"error": "Only .vcf files are accepted."}), 400

    patient_id = (request.form.get("patient_id") or "").strip()
    if not patient_id:
        return jsonify({"error": "Patient unique identifier is required."}), 400

    first_name = (request.form.get("first_name") or "").strip()
    last_name  = (request.form.get("last_name")  or "").strip()
    age        = (request.form.get("age")        or "").strip()
    gender     = (request.form.get("gender")     or "").strip()

    job_id    = uuid.uuid4().hex
    jdir      = job_dir(job_id)
    os.makedirs(jdir)

    vcf_path = os.path.join(jdir, "input.vcf")
    vcf_file.save(vcf_path)

    initial = {
        "status":       "queued",
        "patient_id":   patient_id,
        "vcf_filename": vcf_file.filename,
        "submitted_at": datetime.now().isoformat(timespec="seconds"),
        "output_files": [], "error": None, "log": "",
    }
    _write_meta(job_id, initial)
    _upsert_patient(patient_id, first_name, last_name, age, gender, job_id)

    with active_jobs_lock:
        active_jobs[job_id] = initial.copy()

    threading.Thread(target=run_pharmcat, args=(job_id, vcf_path), daemon=True).start()
    return jsonify({"job_id": job_id})


@app.route("/status/<job_id>")
def status(job_id):
    j = _get_job(job_id)
    if j is None:
        return jsonify({"error": "Job not found."}), 404
    return jsonify(j)


@app.route("/result/<job_id>")
def result(job_id):
    j = _get_job(job_id)

    if j is None:
        if os.path.isdir(output_dir(job_id)):
            return render_template("result.html", job_id=job_id,
                                   files=_scan_output_files(job_id), log="",
                                   patient=None, vcf_filename="", submitted_at="", error=None)
        abort(404)

    # Still running — redirect to polling page
    if j["status"] in ("queued", "running"):
        return render_template("upload.html", prefill={}, prefill_id="", pending_job=job_id), 202

    # Load patient for the result banner
    patient = None
    if j.get("patient_id"):
        with patients_lock:
            patients = _read_patients()
        patient = patients.get(j["patient_id"])

    files = j.get("output_files") or _scan_output_files(job_id)
    return render_template("result.html", job_id=job_id, files=files,
                           log=j.get("log", ""), error=j.get("error"),
                           patient=patient,
                           vcf_filename=j.get("vcf_filename", ""),
                           submitted_at=j.get("submitted_at", ""))


@app.route("/file/<job_id>/<filename>")
def serve_file(job_id, filename):
    if ".." in filename or "/" in filename:
        abort(400)
    return send_from_directory(output_dir(job_id), filename)


@app.route("/preview/<job_id>/<filename>")
def preview_file(job_id, filename):
    if ".." in filename or "/" in filename:
        abort(400)
    return send_from_directory(output_dir(job_id), filename)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
