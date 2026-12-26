import { defineConfig } from '@playwright/test';

const COURSES = ['road-sign-demo', 'solar-system-demo', 'zoo-quest'];

export default defineConfig({
  testDir: 'e2e',
  // Not .test.js or .spec.js, which Vitest would also pick up.
  testMatch: '*.e2e.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    viewport: { width: 1280, height: 960 },
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  // Each dev server picks a free port; `wait` saves it as e.g. ROAD_SIGN_DEMO_PORT.
  webServer: COURSES.map((course) => ({
    command: `pnpm exec tessera dev ${course}`,
    env: { NO_COLOR: '1' },
    wait: {
      stdout: new RegExp(
        `localhost:(?<${course.replaceAll('-', '_')}_port>\\d+)`,
      ),
    },
  })),
});
