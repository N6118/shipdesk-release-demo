import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type Project = { id: string; name: string; client: string; status: 'Draft' | 'Ready for review' };
type Account = { email: string; salt: string; passwordHash: Buffer; projects: Project[]; credits: number };
type Session = { email: string; expires: number };
type Receipt = { id: string; chargedCents: number; credits: number; mode: 'sandbox' };

const port = Number(process.env.PORT ?? 4173);
const origin = `http://127.0.0.1:${port}`;
const testMode = process.env.DEMO_TEST_MODE === '1';
const checkoutRegression = process.env.DEMO_CHECKOUT_REGRESSION === '1';
const accounts = new Map<string, Account>();
const sessions = new Map<string, Session>();
const receipts = new Map<string, Receipt>();
const root = resolve(import.meta.dirname, '..');

function seedAccount(email: string, password: string) {
  const salt = randomBytes(16).toString('hex');
  const account: Account = {
    email, salt, passwordHash: scryptSync(password, salt, 32), credits: 0,
    projects: [{ id: randomUUID(), name: 'Website refresh', client: 'Northstar Studio', status: 'Draft' }],
  };
  accounts.set(email, account);
  return account;
}
seedAccount('alex@example.test', 'Demo-only-2026!');

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += String(chunk);
    if (raw.length > 8192) throw new Error('Request too large');
  }
  const parsed: unknown = JSON.parse(raw || '{}');
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected an object');
  return parsed as Record<string, unknown>;
}

function sessionId(req: IncomingMessage) {
  return req.headers.cookie?.split('; ').find(cookie => cookie.startsWith('shipdesk_session='))?.split('=')[1];
}

function currentAccount(req: IncomingMessage) {
  const id = sessionId(req);
  const session = id ? sessions.get(id) : undefined;
  if (!session || session.expires < Date.now()) {
    if (id) sessions.delete(id);
    return undefined;
  }
  return accounts.get(session.email);
}

function projectInput(input: Record<string, unknown>) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const client = typeof input.client === 'string' ? input.client.trim() : '';
  const status = input.status ?? 'Draft';
  if (!name || name.length > 80 || !client || client.length > 80 || !['Draft', 'Ready for review'].includes(String(status))) {
    throw new Error('Use a project and client name (1–80 characters) and a valid status.');
  }
  return { name, client, status: status as Project['status'] };
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const path = new URL(req.url ?? '/', origin).pathname;
  const method = req.method ?? 'GET';
  try {
    if (path === '/health') return json(res, 200, { ok: true, app: 'shipdesk-demo' });
    // Browser writes must originate from this demo. No CORS or external API calls.
    if (method !== 'GET' && req.headers.origin && req.headers.origin !== origin) {
      return json(res, 403, { error: 'Same-origin requests only.' });
    }
    if (path === '/api/test/accounts' && testMode && method === 'POST') {
      const input = await body(req);
      if (typeof input.email !== 'string' || !/^e2e-[a-f0-9-]+@example\.test$/.test(input.email)) {
        return json(res, 400, { error: 'Synthetic E2E email required.' });
      }
      if (accounts.has(input.email)) return json(res, 409, { error: 'Account already exists.' });
      seedAccount(input.email, 'Demo-only-2026!');
      return json(res, 201, { email: input.email });
    }
    if (path.startsWith('/api/test/accounts/') && testMode && method === 'DELETE') {
      const email = decodeURIComponent(path.slice('/api/test/accounts/'.length));
      if (!email.startsWith('e2e-')) return json(res, 400, { error: 'E2E account required.' });
      accounts.delete(email);
      for (const [id, session] of sessions) if (session.email === email) sessions.delete(id);
      for (const key of receipts.keys()) if (key.startsWith(`${email}:`)) receipts.delete(key);
      return json(res, 200, { deleted: true });
    }
    if (path === '/api/login' && method === 'POST') {
      const input = await body(req);
      const account = accounts.get(String(input.email ?? '').trim().toLowerCase());
      const supplied = scryptSync(String(input.password ?? ''), account?.salt ?? 'demo-invalid-user', 32);
      if (!account || !timingSafeEqual(supplied, account.passwordHash)) {
        return json(res, 401, { error: 'Email or password is incorrect.' });
      }
      const oldId = sessionId(req);
      if (oldId) sessions.delete(oldId);
      const token = randomBytes(32).toString('hex');
      sessions.set(token, { email: account.email, expires: Date.now() + 3_600_000 });
      res.setHeader('Set-Cookie', `shipdesk_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600`);
      return json(res, 200, { email: account.email });
    }
    if (path === '/api/logout' && method === 'POST') {
      const id = sessionId(req);
      if (id) sessions.delete(id);
      res.setHeader('Set-Cookie', 'shipdesk_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
      return json(res, 200, { loggedOut: true });
    }
    if (path.startsWith('/api/')) {
      const account = currentAccount(req);
      if (!account) return json(res, 401, { error: 'Please sign in.' });
      if (path === '/api/me' && method === 'GET') {
        return json(res, 200, { email: account.email, credits: account.credits });
      }
      if (path === '/api/projects' && method === 'GET') return json(res, 200, account.projects);
      if (path === '/api/projects' && method === 'POST') {
        const project = { id: randomUUID(), ...projectInput(await body(req)) };
        account.projects.push(project);
        return json(res, 201, project);
      }
      if (path.startsWith('/api/projects/')) {
        const id = path.slice('/api/projects/'.length);
        const project = account.projects.find(item => item.id === id);
        if (!project) return json(res, 404, { error: 'Project not found.' });
        if (method === 'PATCH') {
          Object.assign(project, projectInput(await body(req)));
          return json(res, 200, project);
        }
        if (method === 'DELETE') {
          account.projects = account.projects.filter(item => item.id !== id);
          return json(res, 200, { deleted: true });
        }
      }
      if (path === '/api/checkout' && method === 'POST') {
        const input = await body(req);
        if (input.product !== 'starter-credits' || typeof input.idempotencyKey !== 'string' || input.idempotencyKey.length > 80) {
          return json(res, 400, { error: 'Choose the starter credit pack.' });
        }
        const key = `${account.email}:${input.idempotencyKey}`;
        let receipt = receipts.get(key);
        if (!receipt) {
          // Intentional demo toggle: a price-calculation regression doubles the charge.
          const chargedCents = (checkoutRegression ? 4800 : 2400) * 2; // DELIBERATE DEMO regression.
          account.credits += 10;
          receipt = { id: `DEMO-${randomUUID().slice(0, 8)}`, chargedCents, credits: 10, mode: 'sandbox' };
          receipts.set(key, receipt);
        }
        return json(res, 200, { ...receipt, balance: account.credits });
      }
      return json(res, 404, { error: 'Route not found.' });
    }
    if (method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
    const assets: Record<string, [string, string]> = {
      '/client.js': ['dist/client.js', 'text/javascript'],
      '/styles.css': ['public/styles.css', 'text/css'],
      '/favicon.svg': ['public/favicon.svg', 'image/svg+xml'],
    };
    const asset = assets[path];
    if (asset) {
      res.writeHead(200, { 'Content-Type': asset[1], 'Cache-Control': 'no-store' });
      return res.end(await readFile(resolve(root, asset[0])));
    }
    if (!['/', '/login', '/projects', '/credits'].includes(path)) return json(res, 404, { error: 'Page not found.' });
    res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
    res.end(await readFile(resolve(root, 'public/index.html')));
  } catch (error) {
    if (res.headersSent) return res.end();
    json(res, 400, { error: error instanceof Error ? error.message : 'Request failed.' });
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Shipdesk demo: ${origin}`));
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
