#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

STRICT=0
SKIP_TOOLS=0
for arg in "$@"; do
  case "$arg" in
    --strict) STRICT=1 ;;
    --skip-tools) SKIP_TOOLS=1 ;;
    *)
      echo "Usage: ./scripts/verify.sh [--strict] [--skip-tools]" >&2
      exit 1
      ;;
  esac
done

echo "==> Checking file line limits (<= 400 code target, <= 500 hard cap)"
HARD_OVER=0
WARN_COUNT=0
while IFS= read -r file; do
  lines=$(wc -l < "$file" | tr -d ' ')
  if [ "$lines" -gt 500 ]; then
    echo "FAIL: $file has $lines lines (> 500 hard cap)"
    HARD_OVER=1
  elif [ "$lines" -gt 400 ]; then
    echo "WARN: $file has $lines lines (> 400 target)"
    WARN_COUNT=$((WARN_COUNT + 1))
    if [ "$file" != "tokens/source.json" ]; then
      echo "FAIL: hand-authored code file $file exceeds 400 lines"
      HARD_OVER=1
    fi
  fi
done < <(find scripts web Sources Tests test crates/kuroform-tokens/src font specimen tokens -maxdepth 3 -type f \( -name '*.mjs' -o -name '*.mts' -o -name '*.ts' -o -name '*.css' -o -name '*.scss' -o -name '*.swift' -o -name '*.rs' -o -name '*.py' -o -name '*.html' -o -name 'source.json' -o -name 'schema.json' \) | sort)
if [ "$HARD_OVER" -ne 0 ]; then
  exit 1
fi
echo "PASS: all code files <= 400 lines and token source <= 500 lines (warnings: $WARN_COUNT)"

echo "==> Checking generated token/CSS/Swift/Rust/DESIGN.md drift and WCAG contrast"
node scripts/build.mjs --check

echo "==> Running Node token, runtime, hygiene, and negative validation tests"
node --test test/*.test.mjs

echo "==> Verifying Shelfwake Title OpenType binary tables and source archive"
python3 scripts/verify-font.py --check

if [ "$SKIP_TOOLS" -eq 1 ]; then
  echo "==> Core verification passed (--skip-tools enabled)"
  exit 0
fi

echo "==> Verifying npm tarball consumer packaging and TypeScript strict resolution"
node scripts/verify-pack.mjs

CHROME_BIN="$(node -e "import('./scripts/lib/cdp.mjs').then(m => { const b = m.findChromeBinary(); if (b) process.stdout.write(b); })")"
if [ -n "$CHROME_BIN" ]; then
  echo "==> Running headless Chromium CDP cascade, contrast, and accessibility audit"
  CHROME_PATH="$CHROME_BIN" node scripts/verify-browser.mjs
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: headless Chromium binary not found under --strict" >&2
  exit 1
else
  echo "SKIP: headless Chromium binary not found on this host"
fi

if command -v swift >/dev/null 2>&1; then
  echo "==> Running Swift package tests"
  swift test
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: swift toolchain missing under --strict" >&2
  exit 1
else
  echo "SKIP: swift toolchain not available on this host"
fi

if command -v swiftlint >/dev/null 2>&1; then
  echo "==> Running SwiftLint strict check"
  swiftlint lint --strict --quiet
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: swiftlint missing under --strict" >&2
  exit 1
else
  echo "SKIP: swiftlint not available on this host"
fi

if command -v cargo >/dev/null 2>&1; then
  echo "==> Running Rust no_std crate tests and strict Clippy"
  cargo test --manifest-path crates/kuroform-tokens/Cargo.toml
  cargo clippy --manifest-path crates/kuroform-tokens/Cargo.toml --all-targets -- -D warnings
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: cargo toolchain missing under --strict" >&2
  exit 1
else
  echo "SKIP: cargo toolchain not available on this host"
fi

if command -v gitleaks >/dev/null 2>&1; then
  echo "==> Scanning workspace for secrets with gitleaks"
  GITLEAKS_STAGE="$(mktemp -d)"
  trap 'rm -rf "$GITLEAKS_STAGE"' EXIT
  git ls-files --cached --others --exclude-standard -z | xargs -0 -I{} rsync -a --relative "{}" "$GITLEAKS_STAGE"/ 2>/dev/null || \
    git ls-files --cached --others --exclude-standard | while IFS= read -r f; do
      [ -f "$f" ] || continue
      mkdir -p "$GITLEAKS_STAGE/$(dirname "$f")"
      cp "$f" "$GITLEAKS_STAGE/$f"
    done
  gitleaks detect --no-git --source "$GITLEAKS_STAGE" --exit-code 1
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: gitleaks missing under --strict" >&2
  exit 1
else
  echo "SKIP: gitleaks not available on this host"
fi

echo "==> All Kuroform checks passed"
