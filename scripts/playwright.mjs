import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// Chromium's Unix-domain socket cannot fit under GitHub's long checkout path.
// Local profiles stay in this project; ephemeral Linux CI gets a short temp root.
const linuxCI = !!process.env.CI && process.platform === 'linux';
const temporary = linuxCI ? mkdtempSync('/tmp/sd-') : resolve(root, '.cache/tmp');
mkdirSync(temporary, { recursive: true });
const result = spawnSync(process.execPath, [resolve(root, 'node_modules/@playwright/test/cli.js'), ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    PLAYWRIGHT_BROWSERS_PATH: resolve(root, '.cache/ms-playwright'),
    TMPDIR: temporary, TMP: temporary, TEMP: temporary,
  },
});
if (result.error) console.error(result.error.message);
if (linuxCI) rmSync(temporary, { recursive: true, force: true });
process.exit(result.status ?? 1);
