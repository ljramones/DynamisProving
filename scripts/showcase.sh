#!/usr/bin/env bash
# Build against installed libraries, fetch the pinned input and cook to the requested directory.
set -euo pipefail
cd "$(dirname "$0")/.."
scripts/build.sh
exec scripts/cook.py "${1:?Usage: scripts/showcase.sh OUTPUT}"
