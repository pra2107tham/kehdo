# One image, two services: the gateway and the tools service differ only by
# the command they start with, so they can never drift apart in their deps.
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Dependencies first, so a code change does not reinstall the world.
COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY gateway ./gateway
COPY tools_service ./tools_service
COPY data ./data

# The exported browser app, built by deploy.sh. Optional: without it the
# gateway serves the API alone and Metro serves the app in development.
COPY web ./web

# Cloud Run hands the port in; both services honour it.
ENV PORT=8080
EXPOSE 8080

# Overridden for the tools service. The gateway is the public face.
CMD exec uvicorn gateway.main:api --host 0.0.0.0 --port ${PORT}
