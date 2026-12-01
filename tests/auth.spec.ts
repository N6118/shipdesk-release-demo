import { test, expect } from './fixtures.js';

test('J1 authentication rejects invalid credentials, persists a session, and protects logout', async ({ page, account }) => {
  await test.step('Protected project data requires a session', async () => {
    const response = await page.request.get('/api/projects');
    expect(response.status()).toBe(401);
    await page.goto('/projects');
    await expect(page).toHaveURL('/login');
  });
  await test.step('Wrong password gives a useful error', async () => {
    await page.getByLabel('Email address').fill(account.email);
    await page.getByLabel('Password', { exact: true }).fill('wrong-demo-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
    await expect(page).toHaveURL('/login');
  });
  await test.step('Valid login survives refresh', async () => {
    await page.getByLabel('Password', { exact: true }).fill(account.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  });
  await test.step('Logout revokes both UI and API access', async () => {
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL('/login');
    expect((await page.request.get('/api/projects')).status()).toBe(401);
    await page.goto('/projects');
    await expect(page).toHaveURL('/login');
  });
});
