# PharmCAT Web

A Docker-based web interface for running PharmCAT from the browser.

## Project Structure

```
pharmcat-web/
├── Dockerfile
├── docker-compose.yml
├── app.py
├── requirements.txt
├── pharmcat.jar          ← YOU MUST ADD THIS
└── templates/
    ├── index.html
    └── result.html
```

## Setup

### 1. Add your JAR by downloading it from https://github.com/PharmGKB/PharmCAT/releases#release-v2.15.5

Copy `pharmcat.jar` into this folder:

```bash
cp /your/path/pharmcat.jar .
```

### 2. Build & run

```bash
docker compose up --build
```

Then open: **http://localhost:5000**

### 3. Stop

```bash
docker compose down
```

---

## How it works

1. User uploads a `.vcf` file via the browser
2. Flask saves it to a temp directory and runs:
   ```
   java -jar pharmcat.jar -vcf input.vcf -o output/ -bf <job_id>
   ```
3. Output files (`.report.html`, `.json`, etc.) are listed in the sidebar
4. The HTML report is previewed inline; JSON files shown as formatted text
5. All files are available for individual download

---

## Configuration

| Environment variable | Default | Description |
|---|---|---|
| `PHARMCAT_JAR` | `/app/pharmcat.jar` | Path to JAR inside container |
| `MAX_FILE_SIZE_MB` | `50` | Max upload size in MB |

Change in `docker-compose.yml` under `environment:`.

---

## Persistent output (optional)

To keep job output files across container restarts, uncomment the volumes section in `docker-compose.yml`:

```yaml
volumes:
  - ./jobs:/tmp/pharmcat_jobs
```

---

## Deploying publicly

If you want to expose this on the internet:

1. Put it behind **nginx** as a reverse proxy
2. Add **authentication** (HTTP Basic Auth or OAuth) — never expose genomic data without auth
3. Use **HTTPS** (Let's Encrypt / Certbot)
4. Consider setting a shorter job retention window and a cleanup cron job
