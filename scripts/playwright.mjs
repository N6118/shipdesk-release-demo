import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const temporary = resolve(root, '.cache/tmp');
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
process.exit(result.status ?? 1);
