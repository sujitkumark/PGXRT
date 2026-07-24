# ── Base: Java 17 JRE + Python 3 ─────────────────────────────────────────────
FROM eclipse-temurin:17-jre-jammy

RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python3-pip curl && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python dependencies (build context is project root)
COPY backend/requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# PharmCAT JAR (sits at project root)
COPY pharmcat.jar /app/pharmcat.jar

# Application source
COPY backend/app/ ./app/

ENV PHARMCAT_JAR=/app/pharmcat.jar
ENV JOBS_DIR=/data/pharmcat_jobs
ENV MAX_FILE_SIZE_MB=50

EXPOSE 8000

# Single worker + thread pool for background PharmCAT jobs
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
