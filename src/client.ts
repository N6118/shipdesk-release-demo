type Project = { id: string; name: string; client: string; status: string };
type User = { email: string; credits: number };
type Receipt = { id: string; chargedCents: number; credits: number; balance: number };
const app = document.querySelector<HTMLDivElement>('#app')!;
let user: User | undefined;
let receipt: Receipt | undefined;
let checkoutKey = crypto.randomUUID();
const esc = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
  return data;
}

function navigate(path: string) {
  history.pushState({}, '', path);
  void render();
}

function message(text: string) {
  const status = document.querySelector<HTMLElement>('#feedback');
  if (status) status.textContent = text;
}

function shell(content: string, section: string) {
  app.innerHTML = `<header class="topbar"><a class="brand" href="/projects" data-nav><span class="brand-icon" aria-hidden="true">S</span>Shipdesk</a>
    <span class="environment">Synthetic demo</span><span class="account">${esc(user?.email ?? '')}</span><button class="text-button" id="signout">Sign out</button></header>
    <div class="workspace"><aside class="sidebar"><p class="eyebrow">WORKSPACE</p><p class="workspace-name">Northstar Studio</p><nav aria-label="Workspace">
    <a href="/projects" data-nav ${section === 'projects' ? 'aria-current="page"' : ''}><span aria-hidden="true">▦</span> Projects</a>
    <a href="/credits" data-nav ${section === 'credits' ? 'aria-current="page"' : ''}><span aria-hidden="true">◈</span> Run credits</a></nav>
    <div class="sidebar-note"><strong>Your staging workspace</strong><p>Plan a delivery. Review the details. Keep the release moving.</p></div></aside>
    <main id="main" class="main">${content}<p id="feedback" role="status" aria-live="polite" class="feedback"></p></main></div>`;
  document.querySelector('#signout')!.addEventListener('click', async () => {
    try {
      await api('/api/logout', { method: 'POST' });
      user = undefined;
      receipt = undefined;
      checkoutKey = crypto.randomUUID();
      navigate('/login');
    } catch (error) { message((error as Error).message); }
  });
}

function login() {
  app.innerHTML = `<main id="main" class="login-page"><section class="login-story"><a href="/" class="brand"><span class="brand-icon" aria-hidden="true">S</span>Shipdesk</a>
    <div><p class="eyebrow">A LITTLE CLARITY BEFORE SHIP DAY</p><h1>A calmer place<br>to ship good work.</h1><p>Projects, delivery details, and your next release.<br>One shared workspace for the agency team.</p></div>
    <span class="story-footer">Built for the work between idea and release.</span></section>
    <section class="login-panel"><div class="login-card"><span class="environment">Synthetic demo</span><h2>Welcome back</h2><p>Sign in to your agency workspace.</p>
    <form id="login-form"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" placeholder="you@agency.com" required />
    <label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required />
    <p id="login-error" role="alert" class="error"></p><button class="primary full" type="submit">Sign in</button></form>
    <div class="demo-credentials"><strong>Try the demo</strong><p>alex@example.test<br>Demo-only-2026!</p><small>Fictional account. No real client or payment data.</small></div></div></section></main>`;
  document.querySelector<HTMLFormElement>('#login-form')!.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const submit = form.querySelector<HTMLButtonElement>('button')!;
    submit.disabled = true;
    document.querySelector('#login-error')!.textContent = '';
    const values = new FormData(form);
    try {
      await api('/api/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(values)) });
      navigate('/projects');
    } catch (error) {
      document.querySelector('#login-error')!.textContent = (error as Error).message;
      submit.disabled = false;
    }
  });
}

async function projects() {
  const items = await api<Project[]>('/api/projects');
  shell(`<div class="page-heading"><div><p class="eyebrow">DELIVERY BOARD</p><h1>Projects</h1><p>The work you’re moving forward.</p></div><button class="primary" id="new-project">New project</button></div>
    <div class="summary"><div><span>Active projects</span><strong>${items.length.toString().padStart(2, '0')}</strong></div><div><span>Ready for review</span><strong>${items.filter(item => item.status === 'Ready for review').length.toString().padStart(2, '0')}</strong></div><div><span>Workspace</span><strong class="summary-text">Agency staging</strong></div></div>
    <section class="project-section" aria-label="Project list"><div class="section-heading"><h2>All projects</h2><span>Saved to this demo session</span></div>
    ${items.length ? `<div class="project-grid">${items.map(item => `<article class="project-card" aria-label="${esc(item.name)}"><div class="card-top"><span class="project-icon" aria-hidden="true">▦</span><span class="badge ${item.status === 'Ready for review' ? 'ready' : ''}">${esc(item.status)}</span></div><h3>${esc(item.name)}</h3><p>${esc(item.client)}</p><div class="card-footer"><span>Agency delivery</span><button class="text-button" data-edit="${item.id}" aria-label="Edit ${esc(item.name)}">Edit project</button></div></article>`).join('')}</div>` : '<p class="empty">Your board is clear. Create a project to get started.</p>'}</section>
    <dialog id="project-dialog" aria-labelledby="dialog-title"><form id="project-form"><p class="eyebrow">PROJECT DETAILS</p><h2 id="dialog-title">New project</h2><input type="hidden" name="id" />
    <label for="project-name">Project name</label><input id="project-name" name="name" maxlength="80" required />
    <label for="client-name">Client name</label><input id="client-name" name="client" maxlength="80" required />
    <label for="project-status">Status</label><select id="project-status" name="status"><option>Draft</option><option>Ready for review</option></select>
    <p class="error" role="alert" id="project-error"></p><div class="dialog-actions"><button class="danger" type="button" id="delete-project" hidden>Delete project</button><button type="button" id="cancel-project" class="secondary">Cancel</button><button type="submit" class="primary">Save project</button></div></form></dialog>`, 'projects');
  const dialog = document.querySelector<HTMLDialogElement>('#project-dialog')!;
  const form = document.querySelector<HTMLFormElement>('#project-form')!;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
  const deleteButton = document.querySelector<HTMLButtonElement>('#delete-project')!;
  document.querySelector('#new-project')!.addEventListener('click', () => { form.reset(); dialog.showModal(); });
  document.querySelector('#cancel-project')!.addEventListener('click', () => dialog.close());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-edit]')) {
    button.addEventListener('click', () => {
      const item = items.find(item => item.id === button.dataset.edit)!;
      field('id').value = item.id;
      field('name').value = item.name;
      field('client').value = item.client;
      field('status').value = item.status;
      document.querySelector('#dialog-title')!.textContent = 'Edit project';
      deleteButton.hidden = false;
      dialog.showModal();
    });
  }
  // Reset dialog state even after editing an existing project.
  dialog.addEventListener('close', () => {
    form.reset();
    deleteButton.hidden = true;
    document.querySelector('#dialog-title')!.textContent = 'New project';
    document.querySelector('#project-error')!.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    submit.disabled = true;
    const id = field('id').value;
    try {
      await api(id ? `/api/projects/${id}` : '/api/projects', {
        method: id ? 'PATCH' : 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      dialog.close();
      await render();
      message(id ? 'Project updated.' : 'Project created.');
    } catch (error) {
      document.querySelector('#project-error')!.textContent = (error as Error).message;
      submit.disabled = false;
    }
  });
  deleteButton.addEventListener('click', async () => {
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    deleteButton.disabled = true;
    try {
      await api(`/api/projects/${field('id').value}`, { method: 'DELETE' });
      dialog.close();
      await render();
      message('Project deleted.');
    } catch (error) {
      document.querySelector('#project-error')!.textContent = (error as Error).message;
      deleteButton.disabled = false;
    }
  });
}

function credits() {
  shell(`<div class="page-heading"><div><p class="eyebrow">WORKSPACE RESOURCES</p><h1>Run credits</h1><p>A little extra room for the next release.</p></div></div>
    <div class="credits-layout"><section class="credit-pack" aria-labelledby="pack-title"><span class="badge ready">SANDBOX PURCHASE</span><h2 id="pack-title">Starter credit pack</h2><p>10 additional staging runs for your team.</p><div class="price">$24<span>.00 USD</span></div><ul><li>10 run credits, ready immediately</li><li>One purchase. No subscription.</li><li>Synthetic receipt for this demo</li></ul><button id="buy-credits" class="primary full">Buy 10 credits for $24.00</button><p class="fine-print">Sandbox only. No card details. No money moves.</p></section>
    <div><section class="balance"><p class="eyebrow">AVAILABLE IN THIS WORKSPACE</p><p class="balance-value"><strong id="credit-balance" data-testid="credit-balance">${user!.credits}</strong> run credits</p></section>
    <section class="receipt" aria-label="Purchase receipt" ${receipt ? '' : 'hidden'}><span class="receipt-mark" aria-hidden="true">✓</span><h2>Sandbox purchase complete</h2><p>10 credits added to your workspace.</p><dl><dt>Charged</dt><dd id="receipt-total" data-testid="receipt-total">${receipt ? `USD ${(receipt.chargedCents / 100).toFixed(2)}` : ''}</dd><dt>Receipt</dt><dd id="receipt-id">${receipt ? esc(receipt.id) : ''}</dd></dl><p class="fine-print">Synthetic transaction. No real payment processor.</p></section></div></div>`, 'credits');
  document.querySelector<HTMLButtonElement>('#buy-credits')!.addEventListener('click', async event => {
    const button = event.currentTarget as HTMLButtonElement;
    button.disabled = true;
    try {
      receipt = await api<Receipt>('/api/checkout', { method: 'POST', body: JSON.stringify({ product: 'starter-credits', idempotencyKey: checkoutKey }) });
      user!.credits = receipt.balance;
      checkoutKey = crypto.randomUUID();
      credits();
      message('Sandbox purchase complete. 10 credits added.');
    } catch (error) { message((error as Error).message); button.disabled = false; }
  });
}

async function render() {
  try {
    try { user = await api<User>('/api/me'); } catch { user = undefined; }
    if (!user) {
      if (location.pathname !== '/login') history.replaceState({}, '', '/login');
      login();
      return;
    }
    if (['/', '/login'].includes(location.pathname)) history.replaceState({}, '', '/projects');
    if (location.pathname === '/credits') credits(); else await projects();
  } catch (error) {
    app.innerHTML = `<main id="main" class="main"><h1>Workspace unavailable</h1><p role="alert">${esc((error as Error).message)}</p><a href="/projects">Reload workspace</a></main>`;
  }
}
document.addEventListener('click', event => {
  const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-nav]');
  if (anchor && !(event as MouseEvent).metaKey && !(event as MouseEvent).ctrlKey) {
    event.preventDefault(); navigate(new URL(anchor.href).pathname);
  }
});
window.addEventListener('popstate', () => void render());
void render();
