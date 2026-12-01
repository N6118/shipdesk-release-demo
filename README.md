# Shipdesk · release-confidence demo

[![Playwright release checks](https://github.com/N6118/shipdesk-release-demo/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/N6118/shipdesk-release-demo/actions/workflows/playwright.yml)

A small, owned TypeScript agency portal with real same-origin HTTP requests, password login, session cookies, project CRUD, and a **synthetic** credit purchase. No external auth, payment provider, database, telemetry, or AI runtime is required. This is demo software for local/staging use with fictional data, not a production auth/payment implementation.

## Hosted proof

- **Clean baseline:** [all three journeys passed on Ubuntu](https://github.com/N6118/shipdesk-release-demo/actions/runs/46609247276).
- **Deliberate regression:** [demo PR #1](https://github.com/N6118/shipdesk-release-demo/pull/1) has a one-line price bug. Its [hosted run](https://github.com/N6118/shipdesk-release-demo/actions/runs/46609358437) passed login/CRUD and failed checkout with **expected USD 24.00, received USD 48.00**. **Do not merge the demo PR.**
- [Download the failure trace and screenshot](https://github.com/N6118/shipdesk-release-demo/actions/runs/46609358437/artifacts/15467602386) from the run (GitHub sign-in may be required). Artifacts expire after seven days; the local reproduction remains available.

![Actual hosted failure: advertised USD 24.00, receipt USD 48.00](docs/evidence/checkout-failure.png)

## Run locally

Requires **Node 24** and npm. From this directory:

```sh
npm ci
npm run install:browsers
npm run verify
npm start
```

Open **http://127.0.0.1:4173** (use this exact host). Sign in with `alex@example.test` / `Demo-only-2026!`. Stop the manual server before running tests; the test runner owns port 4173 and intentionally refuses to reuse it. To change the manual port, use `PORT=4174 npm start` and open the matching `127.0.0.1` URL.

`npm run dev` builds and serves the app. There is no hot reload; rebuild after changing source. `npm run typecheck` checks app, config, and test TypeScript. `npm run verify` typechecks, builds, and runs the actual Chromium journeys. The lockfile pins dependency resolution. Browser installation is a free download, not a paid service. Local npm cache, browser downloads, test results, and browser temporary files stay under the app or its parent directory. On ephemeral Linux CI, browser temporary files use a short runner temp path to avoid Chromium's Unix socket path limit, and are removed after the command.

## The three agreed journeys

| Journey | Acceptance evidence |
| --- | --- |
| J1 · Authentication | An unauthenticated API request returns 401; wrong password is rejected; valid login survives refresh; logout revokes API access and redirects a protected page. |
| J2 · Project CRUD | Create a project, read it, change its name/client/status, verify the edit survives refresh, delete it, and verify deletion survives refresh while the seed project remains. |
| J3 · Sandbox purchase | Buy the advertised **USD 24.00 / 10-credit** pack, verify the receipt total and exact credit balance, and confirm credits survive refresh. **No money moves.** |

Tests use accessible roles/labels and two explicit test IDs for numeric values, isolated browser contexts, per-test synthetic accounts, observable assertions, `test.step` trace labels, and automatic waiting. Chromium uses Playwright's [supported new headless mode](https://playwright.dev/docs/browsers#chromium-new-headless-mode) (`channel: 'chromium'`) locally and in CI. No arbitrary sleeps, external-service mocks, shared login state, or retry-until-green policy. See the [Playwright best practices](https://playwright.dev/docs/best-practices).

## Synthetic data and reset

- Account, project, receipt, and session data are **in memory** and reset on every server restart. Browser refresh preserves server state, not state across restarts. Each account's projects/credits are separate. The seed account starts with one fictional project and zero credits.
- Tests enable `DEMO_TEST_MODE=1` **only on the loopback test server**. A fixture creates a unique `e2e-<UUID>@example.test` account per test and deletes it, its sessions, and receipts afterward. These account setup endpoints are unavailable in a normal `npm start` session. No client/customer data belongs here.
- Password hashing and HTTP-only same-site session cookies are functional demo behavior. Plain HTTP binds to loopback. The fixed published demo credential, lack of rate limiting and durable storage, and test endpoints are reasons to keep this local/staging only.
- Checkout is a local server action with idempotency keys. It calls no provider, collects no card details, and produces a `DEMO-...` receipt.

## Failure evidence and reproducible regression

```sh
npm run demo:regression
npm run demo:trace
# Or open the HTML report:
npm run demo:report
```

The deliberate fault doubles the server-calculated charge to USD 48.00 while the UI still advertises USD 24.00. The original assertion stays unchanged. The wrapper requires **J1/J2 to pass, J3 to fail for that exact price mismatch, and both a screenshot and trace to exist**. A missing browser, blocked port, or unrelated test failure cannot count as successful proof. The wrapper exits 0 only after validating the expected underlying test exit 1. It does not persist the toggle. **`npm run test:e2e` remains the green baseline.**

Artifacts are kept separately:

- `artifacts/green/results.json`, `report/`, and `test-results/`: ordinary runs.
- `artifacts/regression/proof.json`, `checkout-trace.zip`, `checkout-failure.png`, `results.json`, `report/`, and `test-results/`: intentional failure.
- Trace recording uses **`retain-on-failure`**, including the original failing attempt with **zero retries**. Screenshots are captured on failure. See [recording options](https://playwright.dev/docs/test-use-options#recording-options).

Open traces locally with the supplied command. They include synthetic DOM, request/response, and source details; do not upload client traces to public sites. Generated evidence and caches are gitignored. [DEMO_SCRIPT.md](DEMO_SCRIPT.md) contains the 15-minute GitHub/recording runbook and voiceover.

## GitHub Actions

Push **this directory as repository root** so `.github/workflows/playwright.yml` is discovered. It runs on PRs, pushes to `main`, and manual dispatch. Node 24, `npm ci`, Chromium installation, typecheck, build, and the same three journeys run on Ubuntu. The workflow uploads **failure traces/screenshots on failure**, plus the HTML report/JSON results on completed runs, with seven-day retention. It needs read-only repository permission and no paid service or secrets. See [Playwright CI setup](https://playwright.dev/docs/ci-intro).

Manual dispatch has a `seed_regression` checkbox: checked = deliberate red test job with downloadable evidence; unchecked = clean run. The CI job uses the real test exit code, not the expected-failure wrapper. Verify the account's available Actions quota before use; no budget or spending limit changes are needed. When adapting delivery for a customer, routine execution belongs in **that customer's CI**, using authorized staging and synthetic data.

## Ownership and limitations

This code was created in this track using Codex with synthetic content. It contains no imported client code or paid assets. Dependency licenses apply to the installed packages. Chromium desktop is the only tested browser; three journeys are bounded evidence, not exhaustive QA, a security certification, or a production-release guarantee. GitHub CI cannot be claimed as verified until the repo is pushed and its workflow actually runs.
