FROM python:3.12.16-slim-bookworm@sha256:98cf8a2fa29362c1e5e12f3dd2f8c664a983f97a1cb73b6f068ce8c10ff80fc2

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd --create-home --uid 10001 appuser && chown -R appuser:appuser /app
USER 10001:10001

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
