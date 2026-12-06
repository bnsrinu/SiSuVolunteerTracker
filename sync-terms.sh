#!/usr/bin/env bash
# Copies the Terms of Service & Privacy Policy the app shows into the portal, so both always say the same thing.
# Run after changing app/assets/about/terms.md.
# Stop at the first error, on an unset variable, or when a part of a pipe fails.
set -euo pipefail
# Work from the portal folder wherever the script is called from.
cd "$(dirname "$0")"
cp ../app/assets/about/terms.md terms.md
echo "wrote portal/terms.md"
