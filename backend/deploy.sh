#!/bin/sh
# Deploy both services to Cloud Run.
#
#   ./deploy.sh <gcp-project-id> [region]
#
# Two services from one image. The tools service is internal-only: it holds
# the booking store and spends the confirm token, so nothing outside the
# project should be able to reach it. The gateway is the one public door.
#
# The wall is IAM, not ingress. `--ingress internal` looks like the obvious
# fit and is a trap: Cloud Run only counts a request as internal if it leaves
# through a VPC, and a plain service's egress does not, so internal ingress
# answers the gateway with the same flat 404 it gives the internet. Routing
# egress through a VPC would then need Cloud NAT just to keep Gemini
# reachable. So the tools service takes public ingress and admits nothing
# without an ID token, which only this project's service account can mint.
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

# The browser build ships inside the image, so one host serves the page, the
# API and the socket — same origin, nothing to configure, one URL to demo.
# No EXPO_PUBLIC_GATEWAY_URL: with none set the page talks to whatever host
# served it, which is this gateway wherever it is deployed.
mkdir -p web
if [ -d ../mobile ]; then
  echo "==> exporting the browser app"
  (cd ../mobile && npx expo export --platform web --output-dir ../backend/web >/dev/null)
fi

echo "==> building ${IMAGE}"
gcloud builds submit --tag "${IMAGE}" .

echo "==> deploying tools service (internal only)"
gcloud run deploy kehdo-tools \
  --image "${IMAGE}" \
  --region "${REGION}" \
  --command=python --args=-m,tools_service.server \
  --no-allow-unauthenticated \
  --ingress all \
  --min-instances 1 \
  --memory 1Gi \
  --quiet
# The bookings and the saved passengers live in this process's memory, so a
# second instance would be a second set of tickets. One instance until there
# is a database behind it.
gcloud run services update kehdo-tools --region "${REGION}" --max-instances 1 --quiet

TOOLS_URL="$(gcloud run services describe kehdo-tools --region "${REGION}" \
  --format='value(status.url)')"

# Only the gateway may call it. Everything else gets a 403 at the door.
SA="$(gcloud projects describe "${PROJECT}" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
gcloud run services add-iam-policy-binding kehdo-tools --region "${REGION}" \
  --member="serviceAccount:${SA}" --role=roles/run.invoker --quiet >/dev/null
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
echo "health:   $(curl -s "${GATEWAY_URL}/health" || echo unreachable)"
echo
echo "Point the app at it:"
echo "  EXPO_PUBLIC_GATEWAY_URL=${GATEWAY_URL%/}" | sed 's#https://#wss://#'
