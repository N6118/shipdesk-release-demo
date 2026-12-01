# 15-minute publish and recording runbook

The app, three journeys, expected checkout regression, CI workflow, and trace commands are included. Use Node 24. This app folder must be the GitHub repository root for Actions discovery. The published demo is [N6118/shipdesk-release-demo](https://github.com/N6118/shipdesk-release-demo).

## Preflight (before the recording slot)

The canonical repo already has verified hosted proof: [green main run](https://github.com/N6118/shipdesk-release-demo/actions/runs/46609247276), [intentional regression PR](https://github.com/N6118/shipdesk-release-demo/pull/1), and [red checkout run with artifacts](https://github.com/N6118/shipdesk-release-demo/actions/runs/46609358437). You can record these directly; local reproduction below is optional. Keep the demo PR unmerged.

```sh
cd shipdesk-release-demo
npm ci
npm run install:browsers
npm run verify
npm run demo:regression
npm run test:e2e
```

The normal run should report **3 passed**. The regression run prints an actual Playwright failure: **Expected `USD 24.00`; received `USD 48.00`** and the label `SANDBOX_PRICE_REGRESSION`. Its wrapper then confirms **2 passed + 1 intended failure**, saving a trace and screenshot. It leaves the app's source and default runtime clean. Running the clean suite afterward preserves regression evidence in a separate directory.

Manual exploration: `npm start`, open http://127.0.0.1:4173, log in as `alex@example.test` / `Demo-only-2026!`. Stop this server before E2E commands. State resets on server restart.

## Minutes 0–5: create and push the repository

The canonical repository is already initialized. For a fresh clone, use `git clone https://github.com/N6118/shipdesk-release-demo.git`, then enter that directory. To publish an independent copy instead, create an **empty** repo (no initialized README/gitignore) and replace the example remote below with its actual URL. Run these initialization commands only in a fresh, uninitialized copy of this app:

```sh
git init -b main
git add .
git status --short
# Verify: only app source/docs, config, lockfile and workflow are staged.
# No node_modules, artifacts, browser cache, outreach data, or secrets.
git commit -m "Add owned three-journey Playwright release demo"
git remote add origin https://github.com/YOUR-ACCOUNT/shipdesk-release-demo.git
git push -u origin main
```

If Git requests identity/authentication, use your own account setup. Do not paste tokens into commands or commit them. Existing initialized repositories should inspect their remotes/status first rather than repeating initialization. Keep any Git-generated files inside `demo-app/`.

Wait for **Playwright release checks** to finish green before calling it CI proof. If it is still running, record local proof first and add the hosted run URL afterward. Verify no paid Actions usage is enabled or required.

## Optional visible regression PR

For a before/after PR, on a new branch make the single exact edit below in `src/server.ts`:

```sh
git switch -c demo/price-regression
```

Change:

```ts
const chargedCents = checkoutRegression ? 4800 : 2400;
```

to:

```ts
const chargedCents = (checkoutRegression ? 4800 : 2400) * 2; // DELIBERATE DEMO regression.
```

Run `npm run test:e2e` and confirm the same checkout mismatch, then:

```sh
git add src/server.ts
git commit -m "demo: deliberately double sandbox checkout charge"
git push -u origin demo/price-regression
```

Open a PR titled **DEMO ONLY: checkout regression caught by Playwright**. Describe the intentional USD 24 → 48 mismatch; link the red check and its failure-trace artifact. **Do not merge.** Keep the local source clean afterward with `git switch main`. Closing the demo PR is optional after recording. This manual PR step is outside the 15-minute target if authentication/CI waits take longer.

For red CI without editing source, use **Actions → Playwright release checks → Run workflow → seed_regression = true** on `main`. That job intentionally exits red and uploads evidence. An unchecked dispatch is the clean counterpart. The expected-failure wrapper is only for local proof, so it cannot hide a bad release in CI.

## Minutes 5–8: prepare the trace

```sh
npm run demo:report
# Stop the report server before opening another command if sharing a terminal.
npm run demo:trace
```

Use the failed **J3 sandbox checkout** result. In Trace Viewer, select the price assertion: see the **USD 48.00** receipt beside a button advertising **$24.00**, and inspect `POST /api/checkout` to see `chargedCents: 4800`. The `SANDBOX_PRICE_REGRESSION` assertion message explains the release blocker. Show the screenshot if time is short. Traces open locally; only fictional data is present.

## Minutes 8–10: record a 60–90 second Loom

Use an existing free Loom route; no new subscription. Suggested voiceover (~75–85 seconds at a natural pace):

| Time | Show | Say |
| --- | --- | --- |
| 0–12s | Repo README / three-journey table | “This is an owned TypeScript agency demo with synthetic data. My fixed six-hundred-dollar sprint adds three agreed release checks to one working staging app, entirely through GitHub and text.” |
| 12–28s | Three green tests / green CI if available | “These checks cover login and logout, project create-edit-delete, and a sandbox purchase. They run in isolated browser sessions with their own test accounts. Routine execution stays in your GitHub Actions.” |
| 28–47s | Intentional one-line regression / red J3 result | “I deliberately doubled the server's checkout charge. The advertised pack is still twenty-four dollars. Login and project checks pass, but the purchase check blocks this change.” |
| 47–65s | Failed assertion, receipt, trace network tab | “The trace preserves the failing action, page state, and response. Expected: twenty-four dollars. Actual: forty-eight. This is a reproducible failure, with no real payment or customer data.” |
| 65–85s | Clean source / offer / intake link | “The handoff includes three journeys, CI, failure artifacts, data setup notes, a PR, and one revision. Delivery is five business days after complete access and the confirmed start slot. Three hundred dollars upfront, three hundred on handoff. No calls. Send your stack, three flows, and technical reviewer for written fit confirmation.” |

If hosted CI/PR is not ready, say **“local test run”** and show it; do not imply GitHub already ran. Do not call the demo a client case study or claim measured revenue or defect-prevention rates.

## Minutes 10–15: link and check

- Add the repo URL, green/red run or PR URL if actually verified, and Loom URL to your outreach draft.
- Open each shared link in a signed-out/private window or confirm its intended audience. No client, PAN, bank, or production details should be visible.
- Leave `main` clean and green, and label the red PR/run as intentional. For the local toggle, the source never changes and `npm run test:e2e` restores a separate green report.
- Stop report/trace/manual app servers when finished. Log actual **human** minutes in your private validation ledger. If onboarding consumes the slot, use the reserve or reduce prospecting; do not exceed 12 human hours for the seven-day test.
