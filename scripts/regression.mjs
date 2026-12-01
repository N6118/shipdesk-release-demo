import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const artifacts = resolve(root, 'artifacts/regression');
mkdirSync(artifacts, { recursive: true });
const reportPath = resolve(artifacts, 'results.json');
// Do not trust a stale report if the test runner cannot start.
const startedAt = new Date().toISOString();
const run = spawnSync(process.execPath, [resolve(root, 'scripts/playwright.mjs'), 'test'], {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, DEMO_CHECKOUT_REGRESSION: '1', DEMO_ARTIFACT_DIR: artifacts },
});
if (run.status !== 1 || !existsSync(reportPath)) {
  throw new Error(`Expected a Playwright assertion failure (exit 1); got ${run.status}. Check setup/server/browser errors.`);
}
const report = JSON.parse(readFileSync(reportPath, 'utf8'));
if (Date.parse(report.stats.startTime) < Date.parse(startedAt) - 2000) throw new Error('Stale regression report.');
const specs = [];
function collect(suites) {
  for (const suite of suites ?? []) { specs.push(...(suite.specs ?? [])); collect(suite.suites); }
}
collect(report.suites);
const failed = specs.filter(spec => spec.tests.some(test => test.results.some(result => result.status === 'failed')));
const passed = specs.filter(spec => spec.tests.every(test => test.results.every(result => result.status === 'passed')));
const result = failed[0]?.tests[0]?.results[0];
const message = result?.error?.message ?? '';
if (specs.length !== 3 || failed.length !== 1 || passed.length !== 2 || !failed[0].title.startsWith('J3') ||
    !message.includes('SANDBOX_PRICE_REGRESSION') || !message.includes('48.00') || !message.includes('24.00') || report.errors.length) {
  throw new Error('Regression proof did not match the exact intended checkout failure. Inspect results.json.');
}
const trace = result.attachments.find(attachment => attachment.name === 'trace' && attachment.path);
const screenshot = result.attachments.find(attachment => attachment.name === 'screenshot' && attachment.path);
if (!trace || !screenshot) throw new Error('The intended failure needs both a trace and screenshot.');
copyFileSync(trace.path, resolve(artifacts, 'checkout-trace.zip'));
copyFileSync(screenshot.path, resolve(artifacts, 'checkout-failure.png'));
writeFileSync(resolve(artifacts, 'proof.json'), JSON.stringify({
  verifiedAt: new Date().toISOString(), playwrightExitCode: run.status,
  journeys: 3, passed: 2, expectedFailures: 1,
  failure: 'J3: advertised USD 24.00; actual synthetic receipt USD 48.00',
  trace: 'checkout-trace.zip', screenshot: 'checkout-failure.png',
}, null, 2) + '\n');
console.log('\nRegression verified: J1 + J2 passed; J3 caught USD 48.00 instead of USD 24.00.');
console.log('Saved artifacts/regression/checkout-trace.zip and checkout-failure.png.');
console.log('The wrapper exits 0 only because the intended failure and evidence were verified. The E2E run exited 1.');
