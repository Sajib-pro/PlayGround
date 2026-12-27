#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?CAPTURE_URL must be the exact preview URL to capture}"
: "${CAPTURE_DIR:?CAPTURE_DIR must be outside the source project}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-canvas}"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
