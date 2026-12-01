# Verification

This repository is an owned synthetic example, not a customer case study. The latest hosted checks are available in [GitHub Actions](https://github.com/N6118/shipdesk-release-demo/actions/workflows/playwright.yml).

## Local evidence · December 1, 2026

| Check | Observed result |
| --- | --- |
| Dependencies | A clean lockfile install succeeded. |
| TypeScript and build | Passed on Node 24.15.0, TypeScript 5.9.3, Playwright 1.65.1. |
| Three parallel journeys | All three passed: login/session/logout, project CRUD/persistence, and sandbox checkout. |
| Deliberate regression | Two passed; checkout failed with **expected USD 24.00, received USD 48.00**. The underlying test run exited 1. |
| Failure evidence | A screenshot and trace ZIP were saved. The trace includes the synthetic checkout response with `chargedCents: 4800`. |
| Clean run after regression and reinstall | All three passed with CI's one-worker settings. The process-local regression flag leaves no source change. |
| Visual smoke review | Login, project board, and checkout reviewed at desktop 1440×960 and mobile 390×844 viewports; no horizontal overflow at 390px or uncaught page errors. |

## Reproduce

```sh
npm ci
npm run install:browsers
npm run verify
npm run demo:regression
npm run demo:trace
```

The expected-failure wrapper succeeds only if J1/J2 pass, J3 fails for the exact price mismatch, and trace/screenshot artifacts exist. It must not be used as a release gate: GitHub Actions runs the ordinary test command and preserves a real failing exit code.

The workflow's manual `seed_regression` checkbox provides the same deliberately red run in GitHub. Failure artifacts and reports have seven-day retention. Download evidence from the relevant run; generated files are gitignored. Local evidence is separate from the hosted run status.

Chromium uses Playwright's documented `channel: 'chromium'` headless mode locally and in CI. Only desktop Chromium has E2E coverage; mobile review was a visual smoke check. No forced clicks, arbitrary sleeps, retries, skipped tests, or weakened price assertions are used. The app has in-memory state, published fictional credentials, and no real payment provider. It is local/staging demo software.
