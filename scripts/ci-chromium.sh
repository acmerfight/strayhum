#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../web"

# The hosted Ubuntu image already includes Chromium's runtime libraries.
# Keep the browser revision tied to the project's Playwright lockfile.
corepack pnpm exec playwright install --only-shell chromium
if ! node --input-type=module -e "import { chromium } from 'playwright'; await (await chromium.launch()).close()"; then
  corepack pnpm exec playwright install-deps chromium
fi
