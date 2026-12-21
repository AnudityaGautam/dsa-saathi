FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends g++ default-jdk && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn pydantic
COPY server.py .
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-8001}"]
