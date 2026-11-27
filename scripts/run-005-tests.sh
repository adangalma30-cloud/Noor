#!/usr/bin/env bash
# Compiles the real 0.0.5 pure-logic modules and runs scripts/features005.test.cjs
# against them. No device or native code needed.
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=.smoke-005
rm -rf "$OUT"
mkdir -p "$OUT"

npx tsc src/lib/prayerOverrides.ts src/lib/ramadan.ts src/lib/daily.ts \
  src/lib/reminderSpecs.ts src/lib/premium.ts src/lib/hijri.ts src/lib/prayer.ts src/types.ts \
  --outDir "$OUT" --module commonjs --target es2020 --esModuleInterop --skipLibCheck --ignoreConfig

node scripts/features005.test.cjs
