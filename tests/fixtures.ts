import { randomUUID } from 'node:crypto';
import { test as base, expect, type Page } from '@playwright/test';

type DemoAccount = { email: string; password: string };
export const test = base.extend<{ account: DemoAccount }>({
  account: async ({ request }, use) => {
    const account = { email: `e2e-${randomUUID()}@example.test`, password: 'Demo-only-2026!' };
    const response = await request.post('/api/test/accounts', { data: { email: account.email } });
    expect(response.status(), 'Synthetic test account was created').toBe(201);
    try { await use(account); }
    finally {
      const cleanup = await request.delete(`/api/test/accounts/${encodeURIComponent(account.email)}`);
      expect(cleanup.ok(), 'Synthetic account and its owned data were cleaned up').toBeTruthy();
    }
  },
});
export { expect };

export async function signIn(page: Page, account: DemoAccount) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/projects');
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
}
