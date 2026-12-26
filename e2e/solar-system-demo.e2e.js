import { expect, test } from '@playwright/test';

test.use({ baseURL: `http://localhost:${process.env.SOLAR_SYSTEM_DEMO_PORT}` });

test('finishing a planet is still recorded after a reload', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('button', { name: 'Continue to the explorer' }).click();
  await expect(page.getByText('0 of 8 worlds completed.')).toBeVisible();

  await page.getByRole('button', { name: 'Open Mercury' }).click();
  await page.getByRole('button', { name: 'Read the full history' }).click();
  for (const section of ['The telescope era', 'The space age', "What's next"]) {
    await page.getByRole('button', { name: section }).click();
    await expect(page.getByRole('heading', { name: section })).toBeVisible();
  }
  await expect(page.getByText('Mercury complete')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Mercury complete')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the solar system' }).click();
  await expect(page.getByText('1 of 8 worlds completed.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Open Mercury (completed)' }),
  ).toBeVisible();
});
