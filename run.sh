#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
export SOVEREIGNOPS_ROOT="$PROJECT_DIR"
export MPLCONFIGDIR="$PROJECT_DIR/runtime/matplotlib"
export PYTHONPYCACHEPREFIX="$PROJECT_DIR/runtime/pycache"
mkdir -p "$MPLCONFIGDIR"

cd "$PROJECT_DIR"
python3 -m uvicorn app.main:app --host 127.0.0.1 --port "${PORT:-8000}"
