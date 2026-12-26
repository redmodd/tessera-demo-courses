import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SIGNS } from '../courses/road-sign-demo/components/road-signs.js';

test.use({ baseURL: `http://localhost:${process.env.ROAD_SIGN_DEMO_PORT}` });

// Vite inlines small SVGs, so signs are matched by content rather than filename.
const normalize = (svg) => svg.replaceAll('"', "'").replace(/\s+/g, '');
const svgOf = (sign) =>
  normalize(
    readFileSync(
      new URL(
        `../courses/road-sign-demo/assets/signs/${sign.file}`,
        import.meta.url,
      ),
      'utf8',
    ),
  );

async function answerFor(round) {
  const prompt = (await round.locator('.prompt p').innerText()).trim();
  const sign = round.locator('.prompt img');
  if (await sign.count()) {
    const svg = normalize(
      await sign.evaluate(async (img) => (await fetch(img.src)).text()),
    );
    return SIGNS.find((s) => svgOf(s) === svg).name;
  }
  const match = SIGNS.find((s) => s.name === prompt || s.scenario === prompt);
  if (match) return match.name;

  const cards = await round
    .getByRole('radio')
    .evaluateAll((els) => els.map((el) => el.ariaLabel));
  return cards.find((name) =>
    prompt.includes(` ${SIGNS.find((s) => s.name === name).category} `),
  );
}

test('answering every round correctly passes, and the score survives a reload', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter the module' }).click();
  // Rounds are timed, so stop the clock: only runFor moves it from here.
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.getByRole('button', { name: 'Start the game' }).click();

  for (let n = 1; n <= 15; n++) {
    await expect(page.getByText(`Round ${n} / 15`)).toBeVisible();
    const round = page.locator('.round-wrapper.active');
    const name = await answerFor(round);
    await round.getByRole('radio', { name, exact: true }).click();
    await expect(round.getByText('Correct.')).toBeVisible();
    await page.clock.runFor(1200);
  }

  await expect(
    page.getByRole('heading', { name: 'You passed!' }),
  ).toBeVisible();
  const score = page.locator('.score-row');
  await expect(score).toContainText('15 of 15 correct');

  await page.reload();
  await expect(page.getByText('Module complete')).toBeVisible();
  await expect(score).toContainText('100%');
});
