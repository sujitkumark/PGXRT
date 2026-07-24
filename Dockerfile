# ── Stage 1: base image with Java + Python ──────────────────────────────────
FROM eclipse-temurin:17-jre-jammy

# Install Python + pip
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 python3-pip && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Python dependencies ──────────────────────────────────────────────────────
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# ── PharmCAT JAR ─────────────────────────────────────────────────────────────
# Place your pharmcat.jar in the same folder as this Dockerfile
COPY pharmcat.jar /app/pharmcat.jar

# ── Application code ─────────────────────────────────────────────────────────
COPY app.py .
COPY templates/ templates/

# ── Runtime config ───────────────────────────────────────────────────────────
ENV PHARMCAT_JAR=/app/pharmcat.jar
ENV MAX_FILE_SIZE_MB=50

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "1", "--threads", "8", "--timeout", "360", "app:app"]
