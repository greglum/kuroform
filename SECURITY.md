# Security Policy

## Reporting a Vulnerability

If you discover a security issue in Kuroform (such as XSS in the theme bootstrap script, unsafe URL/HTML handling, supply-chain drift, or secret exposure), contact the maintainer directly via GitHub security advisories or private email listed in commit metadata (`greg.lum@pm.me`) instead of opening a public issue.

## Security Design and Trust Boundaries

- **Zero runtime dependency surface:** `@greglum/kuroform`, Swift module `Kuroform`, and Rust crate `kuroform-tokens` declare zero third-party runtime dependencies (`devDependencies` pins only `typescript` in `package-lock.json` for CI verification).
- **Safe Rust:** `crates/kuroform-tokens` enforces `#![forbid(unsafe_code)]` at compile time.
- **FOUC Init Script (`createKuroformInitScript`):** Validates `storageKey` against `^[a-zA-Z0-9._:-]{1,64}$`, validates default surface/theme/contrast/density values against frozen allowlists, and serializes configuration via `JSON.stringify` without dynamic `eval` or HTML interpolation.
- **DOM Safety:** Neither `web/index.mjs` nor `specimen/index.html` uses `innerHTML`, `outerHTML`, or `document.write`.
- **Secrets and CI Pinning:** Automated workflows enforce `gitleaks`, CodeQL, `zizmor`, `actionlint`, prohibited 1Password (`op` URI scheme) secret checks, and GitHub Actions pinned to full 40-character commit SHAs with minimal `contents: read` permissions.
