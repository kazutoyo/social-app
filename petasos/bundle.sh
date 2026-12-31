#!/bin/bash
set -euo pipefail
# usage: bundle.sh <ios|android> <out.js> <assets directory>
EXPO_PUBLIC_ENV=e2e RN_SRC_EXT=e2e.ts,e2e.tsx ./node_modules/.bin/expo export:embed \
  --platform "$1" --dev false --minify false \
  --entry-file index.ts \
  --bundle-output "$2" --assets-dest "$3"
