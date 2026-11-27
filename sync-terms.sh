#!/usr/bin/env bash
# Copies the Terms of Service & Privacy Policy the app shows into the portal, so both always say the same thing.
# Run after changing app/assets/about/terms.md.
set -euo pipefail
cd "$(dirname "$0")"
cp ../app/assets/about/terms.md terms.md
echo "wrote portal/terms.md"
