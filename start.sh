#!/usr/bin/env bash
set -euo pipefail
PORT="${1:-8080}"
PORT="$PORT" docker compose up --build -d
echo "Stock market available at http://localhost:$PORT"