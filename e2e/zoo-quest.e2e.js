import { expect, test } from '@playwright/test';
import { WORLD } from '../courses/zoo-quest/lib/worldmap.js';

test.use({ baseURL: `http://localhost:${process.env.ZOO_QUEST_PORT}` });

test('walk, enter a building, open an exhibit, and resume there', async ({
  page,
}) => {
  const status = page.locator('.sr-status');
  // Tiles are aria-hidden and unlabelled, so find them by position in the grid.
  const clickTile = (map, r, c, options) =>
    page
      .locator('.cell')
      .nth(r * WORLD.maps[map].cols + c)
      .click(options);

  // Patrons wander at random and can block a path; a high roll keeps them in place.
  await page.addInitScript(() => (Math.random = () => 0.999));
  await page.goto('/');
  await page.getByRole('button', { name: 'Press Start' }).click();
  await page.getByRole('button', { name: 'Start exploring' }).click();
  await expect(status).toHaveText('Central Plaza — row 10, column 1');

  await page.keyboard.press('ArrowRight');
  await expect(status).toHaveText('Central Plaza — row 10, column 2');

  // Only on-screen tiles can be clicked, and the direct route runs into a patron.
  for (const c of [12, 20]) {
    await clickTile('plaza', 10, c);
    await expect(status).toHaveText(`Central Plaza — row 10, column ${c}`);
  }
  await clickTile('plaza', 10, 31);
  await expect(status).toContainText('Savanna');

  // Clicks are ignored while a map fades in, so retry the first one on each map. A click that
  // worked late makes the tile unclickable, so check for that first and don't wait long.
  await expect(async () => {
    if (!(await status.textContent()).includes('Discovery Center'))
      await clickTile('savanna', 6, 8, { timeout: 1000 });
    await expect(status).toContainText('Discovery Center', { timeout: 500 });
  }).toPass();

  const exhibit = page.getByRole('dialog');
  await expect(async () => {
    if (!(await exhibit.isVisible()))
      await clickTile('discovery', 2, 2, { timeout: 1000 });
    await expect(exhibit).toBeVisible({ timeout: 500 });
  }).toPass();
  await exhibit.getByRole('button', { name: 'Got it' }).click();
  await expect(exhibit).toBeHidden();

  const resting = await status.textContent();
  await page.reload();
  await expect(status).toHaveText(resting);
});
