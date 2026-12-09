#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> Checking source file line cap (<= 500 lines)"
OVER_CAP=0
while IFS= read -r file; do
  lines=$(wc -l < "$file" | tr -d ' ')
  if [ "$lines" -gt 500 ]; then
    echo "FAIL: $file has $lines lines (> 500)"
    OVER_CAP=1
  fi
done < <(find scripts web Sources Tests tests -type f \( -name '*.mjs' -o -name '*.ts' -o -name '*.css' -o -name '*.swift' \) | sort)
if [ "$OVER_CAP" -ne 0 ]; then
  exit 1
fi
echo "PASS: all source files <= 500 lines"

echo "==> Checking generated token/CSS/Swift drift and WCAG contrast"
node scripts/build.mjs --check

echo "==> Running Node token & API tests"
node --test tests/*.test.mjs

if command -v swift >/dev/null 2>&1; then
  echo "==> Running Swift package tests"
  swift test
else
  echo "SKIP: swift toolchain not available on this host"
fi

echo "==> All Shelfwake checks passed"
