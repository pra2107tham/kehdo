# Shipping Kehdo

Two things have to leave this laptop: the backend, and an APK that does not
need Metro or a cable.

## 1. Backend → Cloud Run

Needs the `gcloud` CLI and a Google Cloud project with billing on.

```sh
brew install --cask google-cloud-sdk     # once
gcloud auth login                        # opens a browser
gcloud projects create kehdo-<something> # or use an existing project
```

The Gemini key is read from Secret Manager, not baked into the image:

```sh
gcloud services enable secretmanager.googleapis.com
printf '%s' "$GOOGLE_API_KEY" | \
  gcloud secrets create kehdo-google-api-key --data-file=-
```

Then, from `backend/`:

```sh
./deploy.sh <project-id> asia-south1
```

It builds one image and runs it as two services: `kehdo-tools` (internal
only — it holds the bookings and mints the confirm token) and
`kehdo-gateway` (public). Both are pinned to one instance, because the
bookings and the live conversations live in process memory; a second
instance would be a second set of tickets. That pin comes off when Postgres
goes in.

The script prints the gateway URL and the line to put in `eas.json`.

It is deployed and live:

    https://kehdo-gateway-3dfymjck7a-el.a.run.app/health

The `demo` and `production` profiles in `eas.json` already point at it, so a
build needs no further wiring.

## 2. App → standalone APK

```sh
cd mobile
npx eas-cli login                  # an Expo account, free
```

Put the Cloud Run host into `eas.json` under `build.demo.env` — as
`wss://`, not `https://`, because the app opens a WebSocket:

```json
"EXPO_PUBLIC_GATEWAY_URL": "wss://kehdo-gateway-3dfymjck7a-el.a.run.app"
```

Then build and install:

```sh
npx eas-cli build --platform android --profile demo
adb install <downloaded>.apk
```

`demo` builds an installable APK. `production` builds an app bundle for
Play, which is what a store listing needs.

## What is still a demo

- Payment is a 1.2 second pause, not a payment provider. The confirm token
  is minted after it, so the money guard is real even though the money is not.
- OTP accepts one fixed code.
- Bookings and saved passengers are in memory and vanish on redeploy.
- Train timings, fares and delays are plausible placeholders, not a feed.
  Station names are real: all 8,990 of them.
