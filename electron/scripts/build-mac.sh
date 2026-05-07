#!/usr/bin/env bash
#
# Wraps `npm run build:mac` with the secret env that signing + notarization
# need, loaded from electron/.env.local. Keeps credentials out of shell
# history and out of the repo.
#
# Required keys in electron/.env.local for a real release build:
#
#   APPLE_TEAM_ID=ABCDE12345
#   APPLE_API_KEY=/absolute/path/to/AuthKey_XXXXXXXXXX.p8
#   APPLE_API_KEY_ID=XXXXXXXXXX
#   APPLE_API_ISSUER=00000000-0000-0000-0000-000000000000
#   GH_TOKEN=ghp_…                 # only required for `--publish always`
#                                  # (uploads the .dmg to a GitHub release).
#                                  # Omit to skip the upload step.
#
# Usage:
#   electron/scripts/build-mac.sh                  # build + sign + notarize
#   electron/scripts/build-mac.sh --publish always # also upload to GitHub release
#   SKIP_NOTARIZE=1 electron/scripts/build-mac.sh  # quick local build, no Apple round-trip

set -euo pipefail

cd "$(dirname "$0")/.."

if [[ -f .env.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
else
  echo "[build-mac] no electron/.env.local found — assuming env is already exported."
fi

# `ELECTRON_RUN_AS_NODE=` clears the var our shell profile sets — without this,
# spawning the Electron binary during the build runs it as Node and tooling
# breaks. It's per-command; the user's shell stays unchanged.
export ELECTRON_RUN_AS_NODE=

npx electron-vite build
npx electron-builder --mac "$@"
