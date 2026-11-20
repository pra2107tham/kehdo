#!/bin/sh
# Deploy both services to Cloud Run.
#
#   ./deploy.sh <gcp-project-id> [region]
#
# Two services from one image. The tools service is internal-only: it holds
# the booking store and mints the confirm token, so nothing outside the
# project should be able to reach it. The gateway is the one public door.
set -eu

PROJECT="${1:?usage: ./deploy.sh <gcp-project-id> [region]}"
REGION="${2:-asia-south1}"           # Mumbai, closest to the people using this
IMAGE="${REGION}-docker.pkg.dev/${PROJECT}/kehdo/backend:$(date +%Y%m%d-%H%M%S)"

echo "==> project ${PROJECT}, region ${REGION}"
gcloud config set project "${PROJECT}" >/dev/null
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
    cloudbuild.googleapis.com >/dev/null

gcloud artifacts repositories describe kehdo --location="${REGION}" >/dev/null 2>&1 ||
  gcloud artifacts repositories create kehdo \
    --repository-format=docker --location="${REGION}" \
    --description="Kehdo backend images"

echo "==> building ${IMAGE}"
gcloud builds submit --tag "${IMAGE}" .

echo "==> deploying tools service (internal only)"
gcloud run deploy kehdo-tools \
  --image "${IMAGE}" \
  --region "${REGION}" \
  --command python --args -m,tools_service.server \
  --no-allow-unauthenticated \
  --ingress internal \
  --min-instances 1 \
  --memory 1Gi \
  --quiet
# The bookings and the saved passengers live in this process's memory, so a
# second instance would be a second set of tickets. One instance until there
# is a database behind it.
gcloud run services update kehdo-tools --region "${REGION}" --max-instances 1 --quiet

TOOLS_URL="$(gcloud run services describe kehdo-tools --region "${REGION}" \
  --format='value(status.url)')"
echo "==> tools at ${TOOLS_URL}"

echo "==> deploying gateway (public)"
gcloud run deploy kehdo-gateway \
  --image "${IMAGE}" \
  --region "${REGION}" \
  --allow-unauthenticated \
  --min-instances 1 \
  --memory 1Gi \
  --timeout 3600 \
  --set-env-vars "KEHDO_TOOLS_URL=${TOOLS_URL}/mcp" \
  --set-secrets "GOOGLE_API_KEY=kehdo-google-api-key:latest" \
  --quiet
# One live conversation per session, held in this process. Same reason.
gcloud run services update kehdo-gateway --region "${REGION}" --max-instances 1 --quiet

GATEWAY_URL="$(gcloud run services describe kehdo-gateway --region "${REGION}" \
  --format='value(status.url)')"

echo
echo "gateway:  ${GATEWAY_URL}"
echo "health:   $(curl -s "${GATEWAY_URL}/healthz" || echo unreachable)"
echo
echo "Point the app at it:"
echo "  EXPO_PUBLIC_GATEWAY_URL=${GATEWAY_URL%/}" | sed 's#https://#wss://#'
