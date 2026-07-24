# PGXRT — Pharmacogenomics Reporting Tool
## Product Guide & Feature Overview

---

> **PGXRT** is a secure, web-based clinical platform that automates pharmacogenomics analysis, turning raw patient genetic data (VCF files) into structured, actionable reports — no command-line tools or bioinformatics expertise required.

---

## Table of Contents

1. [What is PGXRT?](#1-what-is-pgxrt)
2. [Who Is It For?](#2-who-is-it-for)
3. [Core Workflow](#3-core-workflow)
4. [Feature Reference](#4-feature-reference)
   - [Patient Dashboard](#41-patient-dashboard)
   - [Analysis Submission](#42-analysis-submission)
   - [Full Clinical Report](#43-full-clinical-report)
   - [Phenotype Results](#44-phenotype-results)
   - [Allele Matching](#45-allele-matching)
   - [Gene Definitions Reference](#46-gene-definitions-reference)
   - [Phenotypes Reference](#47-phenotypes-reference)
   - [User & Access Management](#48-user--access-management)
5. [Platform & Security](#5-platform--security)
6. [Quick-Start Checklist](#6-quick-start-checklist)

---

## 1. What is PGXRT?

PGXRT automates the full pharmacogenomics reporting pipeline built on **PharmCAT** (Pharmacogenomics Clinical Annotation Tool), the industry-standard open-source engine developed by PharmGKB, CPIC, and leading academic medical centers.

A clinician or lab technician uploads a patient's **VCF file** (variant call format — the standard output of DNA sequencing), and PGXRT:

1. Runs the analysis engine automatically in the background
2. Matches the patient's genetic variants to known star alleles for 22 pharmacogenes
3. Maps diplotypes to CPIC-standardized phenotypes (e.g., "Poor Metabolizer")
4. Generates a clinical-grade HTML report with drug recommendations
5. Presents structured, easy-to-read result screens within the browser

All results are stored per patient, archived, and accessible at any time.

---

## 2. Who Is It For?

| Role | How They Use PGXRT |
|---|---|
| **Clinical Pharmacist** | Reviews phenotype results and drug recommendations per patient before prescribing |
| **Lab Technician** | Uploads patient VCF files and monitors job status |
| **Physician / Clinician** | Accesses structured phenotype summaries for medication management |
| **Genomics Coordinator** | Manages patient records across multiple analyses |
| **IT Administrator** | Manages user accounts and system access |

---

## 3. Core Workflow

```
1. Upload VCF  →  2. Automatic Analysis  →  3. View Results
     ↓                    ↓                        ↓
 Enter patient         PharmCAT engine         Full HTML report
 demographics          runs in background      + Phenotype screen
 (name, age, etc.)     (auto-refresh)          + Allele matching
```

**Typical time from upload to results: 1–3 minutes.**

---

## 4. Feature Reference

### 4.1 Patient Dashboard

The dashboard is the home screen, providing a live overview of all patients and their analysis status.

**What you see:**
- **Summary statistics** at the top: Total Patients · Already Analyzed · Pending Analysis · Total Jobs
- **Two sections**: patients with completed analyses (green) and patients with pending or in-progress analyses (amber)
- Each **patient card** shows: Patient ID · Full name · Age · Gender · All associated jobs with status indicators

**Status indicators:**
| Status | Meaning |
|---|---|
| 🟢 `done` | Analysis complete — results available |
| 🟡 `running` | Analysis in progress (pulsing dot) |
| 🔵 `queued` | Waiting to start |
| 🔴 `error` | Analysis failed — check the run log |

**What you can do:**
- Click **"+ New Analysis"** in the top navigation to upload a new VCF
- Click **"+ Add Job"** on any patient card to run a new analysis for that patient
- Click **"View"** on any completed job to open the results
- The page **auto-refreshes every 5 seconds** while any job is running, then stops automatically

---

### 4.2 Analysis Submission

The upload form handles both new and existing patients.

**To submit an analysis:**
1. Navigate to **"+ New Analysis"** from the dashboard
2. Enter the **Patient ID** (required — used to link results across visits)
3. Optionally enter: First name, Last name, Age, Gender
4. Select the patient's **VCF file** (`.vcf` format)
5. Click **Submit**

**Behaviour:**
- If the Patient ID already exists, PGXRT updates the patient record with any newly entered demographics
- If the Patient ID is new, a new patient record is created automatically
- You are redirected to the result page immediately — analysis runs in the background
- The result page shows a live status indicator and auto-refreshes until complete

---

### 4.3 Full Clinical Report

Each completed analysis produces a **full-page HTML report** viewable directly in the browser.

**To open the report:**
1. From the dashboard, click **"View"** on a completed job
2. The report opens in a split-screen view: file browser on the left, report preview on the right

**What the report contains:**
- Patient and sample metadata
- Per-gene diplotype calls and phenotype classifications
- CPIC-guided drug recommendations with evidence levels
- Clinical notes and interpretation guidance
- Full variant-level evidence for each gene

**File browser (left sidebar):**
- Lists all output files: `report.html`, `phenotype.json`, `match.json`
- Each file shows its size and type badge
- Click any file to preview it
- Click the **↓** download arrow to save any file locally

**Structured Views (top of sidebar):**
- **◈ Phenotype Results** — opens the interactive phenotype screen (see Section 4.4)
- **⛭ Allele Matching** — opens the allele matching screen (see Section 4.5)

**Additional controls:**
- **Download** — saves the currently previewed file
- **Open in new tab** — opens the report in a full browser window for printing or PDF export
- **Show / Hide run log** — reveals the raw PharmCAT analysis log for troubleshooting

---

### 4.4 Phenotype Results

The Phenotype Results screen presents the clinical findings in a structured, scannable table — purpose-built for clinical review.

**Access:** From the result sidebar → **◈ Phenotype Results**, or navigate to `/result/{job_id}/phenotype`

**Header metadata bar** shows: Sample ID · Genome Build · Input filename · Analysis timestamp · PharmCAT engine version

**Summary statistics:**

| Card | What it shows |
|---|---|
| Genes Analysed | Total number of pharmacogenes evaluated |
| Notable Findings | Genes where the phenotype is not Normal (highlighted red if > 0) |
| No Result / Unknown | Genes where the engine could not make a call |
| Activity Scores | Genes with a numeric activity score available |

**Gene results table:**

Each row represents one gene and shows:
- **Gene name** — click to expand details
- **Diplotype** — e.g., `*1/*2`, with an "inferred" tag if applicable
- **Phenotype badge** — color-coded by clinical significance:
  - 🔴 Red — Poor Metabolizer / No Function
  - 🟡 Amber — Intermediate Metabolizer / Decreased Function
  - 🟣 Indigo — Ultrarapid / Rapid Metabolizer
  - 🟢 Teal — Normal Metabolizer / Normal Function
  - ⚪ Gray — No Result / Unknown
- **Activity Score** — numeric score where applicable (e.g., CYP2C9: 2.0)
- **Call Source** — how the call was made (MATCHER, OUTSIDE, etc.)
- **Variant count** — number of positions evaluated, with a dot if there are notes

The table is **sorted by clinical significance** — genes with abnormal phenotypes appear first, making it easy to identify actionable findings at a glance.

**Filter bar:**
- **All genes** — shows every evaluated gene
- **Notable only** — filters to genes with Poor, Intermediate, or Ultrarapid phenotypes

**Expanding a gene row** reveals three sections:

1. **Allele Functions** — shows Allele 1 and Allele 2 side-by-side with their individual functions and the activity score if available
2. **Notes & Warnings** — clinical notes from the PharmCAT engine, color-coded by severity (note / warning / error)
3. **Variant Calls** — a scrollable table of all variant positions evaluated for this gene, showing rsID, genomic position, reference allele, and the patient's genotype call (heterozygous calls highlighted in amber)

---

### 4.5 Allele Matching

The Allele Matching screen shows the raw allele-matching results — the technical layer beneath the phenotype assignments. This is most useful for lab scientists and bioinformaticians verifying the underlying evidence.

**Access:** From the result sidebar → **⛭ Allele Matching**, or navigate to `/result/{job_id}/match`

**Summary statistics:**

| Card | What it shows |
|---|---|
| Genes Processed | Total genes evaluated by the matcher |
| Variant Positions | Total VCF positions evaluated across all genes |
| Phased Genes | Genes where the VCF provided phasing information |
| Genes with Warnings | Genes that generated matcher-level warnings |

**Gene results table:**

Each row shows:
- **Gene** — click to expand details
- **Chromosome** — genomic location
- **Matched Diplotype** — the two matched haplotypes shown as color-coded pills (teal = reference allele, indigo = named allele)
- **Haplotypes** — count of matched haplotypes
- **Phased** — whether this gene's call used phased sequence data
- **Variants** — number of variant positions examined

**Expanding a gene row** reveals:

1. **Matched Haplotypes** — each called haplotype with its name, match score, and the defining sequence positions
2. **Variant Positions table** — every position examined with rsID, genomic position, the patient's VCF genotype call, and phasing status. Heterozygous calls are highlighted amber for quick identification.
3. **Warnings** — any matcher-level warnings for this gene

---

### 4.6 Gene Definitions Reference

The Gene Definitions page is an interactive reference database showing the allele definitions for all 22 pharmacogenes embedded in the PharmCAT engine.

**Access:** Dashboard navigation → **Gene Definitions**, or `/genes`

**Gene table shows:**
- Gene name, chromosome, RefSeq accession, genome build
- Number of defined variants and named alleles
- Reference allele name
- Allele definition version date

**Clicking a gene** opens a detail panel on the right with:
- Full gene metadata (chromosome, RefSeq, build, orientation, source, version)
- Complete list of all named alleles (star alleles) as clickable chips
  - **Reference allele** highlighted in teal
  - **Named alleles** in standard styling

**Clicking an allele chip** reveals the **Defining Variants table** for that specific allele:

| Column | Meaning |
|---|---|
| rsID | dbSNP identifier (linked variant) |
| HGVS | Human Genome Variation Society notation (e.g., `g.94942290C>T`) |
| Ref | Reference nucleotide at this position |
| Allele | The nucleotide this star allele carries at this position (amber badge) |

- **Reference allele** shows a note: "Reference allele — defines the baseline at all N variant positions"
- Alleles with no defining positions show: "No variant positions defined"

**Search:** Use the search box to filter genes by name.

---

### 4.7 Phenotypes Reference

The Phenotypes page is a comprehensive reference for all phenotype classifications and diplotype mappings in the PharmCAT database — useful for clinical education and formulary review.

**Access:** Dashboard navigation → **Phenotypes**, or `/phenotypes`

**Left sidebar — Gene list:**
- Lists all genes with phenotype data available
- Shows allele count and diplotype count for each gene
- Filter by gene name using the search box
- Click any gene to load its detail view

**Detail view (right pane):**

**Phenotype Distribution** — color-coded summary tiles showing how many diplotype combinations fall into each phenotype category, with counts and percentages:
- Normal / Increased Function (teal)
- Poor / No Function (red)
- Intermediate / Decreased Function (amber)
- Ultrarapid / Rapid (indigo)

**Allele Functions tab** — a table of every named allele and its assigned function, color-coded. For genes with activity scores (e.g., CYP2C9, DPYD), the numeric activity value is shown alongside.

**Diplotype Lookup tab** — a searchable, filterable, paginated table of all diplotype-to-phenotype mappings:
- Search by diplotype name (e.g., "*1/*2")
- Filter by phenotype category
- Shows total result count
- Paginates large gene datasets (CYP2D6 has 16,836 combinations; G6PD has 17,765; RYR1 has 57,970)

---

### 4.8 User & Access Management

**Access:** Top-right user menu → **Admin** (admin accounts only), or `/admin`

**User management table shows:**
- Username · Email · Role (Admin / User) · Status (Active / Inactive) · Last Login · Account Created

**What administrators can do:**
- **Create new users** — enter username, email, and password
- **Activate / Deactivate accounts** — toggle access without deleting the account
- **Promote to Admin** — grant or revoke administrative privileges
- **View login history** — see when each user last accessed the system

**Personal settings (all users, via top-right menu):**
- **Dark / Light mode toggle** — persisted across sessions
- **Timezone selector** — all timestamps display in the user's local timezone

---

## 5. Platform & Security

| Feature | Details |
|---|---|
| **Authentication** | JWT-based token authentication with configurable expiry |
| **Access control** | Role-based: regular user and administrator |
| **Password security** | bcrypt hashing with SHA-256 pre-hashing; no plain-text storage |
| **Password reset** | Secure email-based reset flow |
| **File security** | All report files require authentication — no unauthenticated access |
| **Deployment** | Fully containerised via Docker Compose — runs on any server or cloud VM |
| **Database** | PostgreSQL — all patient records, jobs, and user accounts persisted |
| **Reverse proxy** | Nginx — handles TLS termination and routing |
| **API** | FastAPI with OpenAPI documentation at `/api/docs` |
| **Genome build** | GRCh38.p14 |
| **Allele definitions** | CLINPGX source, 22 pharmacogenes |
| **Report engine** | PharmCAT v3.2.0 (CPIC/PharmGKB) |

---

## 6. Quick-Start Checklist

Use this checklist to go from installation to first result:

- [ ] Deploy PGXRT using Docker Compose (`docker compose up -d`)
- [ ] Log in at `http://your-server/` with the admin credentials
- [ ] Navigate to **Admin** → create user accounts for your clinical team
- [ ] From the Dashboard, click **"+ New Analysis"**
- [ ] Enter a Patient ID and patient demographics
- [ ] Upload the patient's `.vcf` file and click **Submit**
- [ ] Wait 1–3 minutes for analysis to complete (the page auto-refreshes)
- [ ] Click **"View"** on the completed job
- [ ] Open **◈ Phenotype Results** for the structured clinical summary
- [ ] Open **Full Report** (HTML) for the complete CPIC drug recommendations
- [ ] Use **Download** to save the report to the patient record system

---

## Appendix: Pharmacogenes Covered

PGXRT analyses all 22 pharmacogenes in the PharmCAT engine:

`ABCG2` · `CACNA1S` · `CFTR` · `CYP2B6` · `CYP2C19` · `CYP2C9` · `CYP2D6` · `CYP3A4` · `CYP3A5` · `CYP4F2` · `DPYD` · `F2` · `F5` · `G6PD` · `HLA-A` · `HLA-B` · `IFNL3` · `MT-RNR1` · `NAT2` · `NUDT15` · `RYR1` · `SLCO1B1` · `TPMT` · `UGT1A1` · `VKORC1`

These genes collectively inform prescribing decisions for **over 100 commonly used medications** including anticoagulants, antidepressants, oncology agents, analgesics, antivirals, and cardiovascular drugs.

---

*PGXRT — Pharmacogenomics Reporting Tool*
*Built on PharmCAT · Powered by CPIC and PharmGKB guidelines*
