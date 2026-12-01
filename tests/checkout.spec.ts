import { test, expect, signIn } from './fixtures.js';

test('J3 sandbox checkout charges the advertised USD 24.00 and grants exactly 10 credits', async ({ page, account }) => {
  await signIn(page, account);
  await page.getByRole('link', { name: 'Run credits', exact: true }).click();
  await expect(page).toHaveURL('/credits');
  await expect(page.getByTestId('credit-balance')).toHaveText('0');
  await test.step('Buy the advertised starter pack without a payment provider', async () => {
    await page.getByRole('button', { name: 'Buy 10 credits for $24.00', exact: true }).click();
    const receipt = page.getByRole('region', { name: 'Purchase receipt', exact: true });
    await expect(receipt.getByRole('heading', { name: 'Sandbox purchase complete' })).toBeVisible();
    await expect(page.getByTestId('receipt-total'),
      'SANDBOX_PRICE_REGRESSION: receipt must match the advertised USD 24.00; a doubled USD 48.00 charge blocks release.',
    ).toHaveText('USD 24.00');
    await expect(page.getByTestId('credit-balance')).toHaveText('10');
    await expect(receipt.getByText(/^DEMO-/)).toBeVisible();
  });
  await test.step('Purchased credits persist after reload', async () => {
    await page.reload();
    await expect(page.getByTestId('credit-balance')).toHaveText('10');
  });
});
