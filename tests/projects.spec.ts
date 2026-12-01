import { test, expect, signIn } from './fixtures.js';

test('J2 project CRUD creates, reads, updates, persists, and deletes a project', async ({ page, account }) => {
  await signIn(page, account);
  const dialog = page.getByRole('dialog');
  await test.step('Create a project through the real UI and backend', async () => {
    await page.getByRole('button', { name: 'New project', exact: true }).click();
    await dialog.getByLabel('Project name').fill('Customer portal');
    await dialog.getByLabel('Client name').fill('Juniper Labs');
    await dialog.getByRole('button', { name: 'Save project', exact: true }).click();
    const card = page.getByRole('article', { name: 'Customer portal', exact: true });
    await expect(card.getByRole('heading')).toHaveText('Customer portal');
    await expect(card.getByText('Juniper Labs', { exact: true })).toBeVisible();
    await expect(card.getByText('Draft', { exact: true })).toBeVisible();
  });
  await test.step('Edit details and verify they survive a page reload', async () => {
    await page.getByRole('button', { name: 'Edit Customer portal', exact: true }).click();
    await dialog.getByLabel('Project name').fill('Customer portal v2');
    await dialog.getByLabel('Status', { exact: true }).selectOption('Ready for review');
    await dialog.getByRole('button', { name: 'Save project', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page.reload();
    const card = page.getByRole('article', { name: 'Customer portal v2', exact: true });
    await expect(card.getByText('Ready for review', { exact: true })).toBeVisible();
    await expect(page.getByRole('article', { name: 'Customer portal', exact: true })).toHaveCount(0);
  });
  await test.step('Delete only the selected project and verify persistence', async () => {
    await page.getByRole('button', { name: 'Edit Customer portal v2', exact: true }).click();
    page.once('dialog', confirmation => confirmation.accept());
    await dialog.getByRole('button', { name: 'Delete project', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page.reload();
    await expect(page.getByRole('article', { name: 'Customer portal v2', exact: true })).toHaveCount(0);
    await expect(page.getByRole('article', { name: 'Website refresh', exact: true })).toBeVisible();
  });
});
