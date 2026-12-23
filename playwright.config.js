// @ts-check
const fs = require('fs');
const { defineConfig, devices } = require('@playwright/test');
require('dotenv').config({ quiet: true });

const AUTH_FILE = 'playwright/.auth/user.json';
const EVIDENCE_DIR = 'evidence';

// Slow motion for watching a run: "npm run test:watch" uses 700 ms per action,
// or set SLOWMO yourself (milliseconds).
const SLOWMO = Number(process.env.SLOWMO || (process.env.npm_lifecycle_event === 'test:watch' ? 700 : 0));

// Video of every test: "npm run test:video", or set VIDEO=on.
const VIDEO = process.env.VIDEO === 'on' || process.env.npm_lifecycle_event === 'test:video';

const VIEWPORTS = {
  desktop: { width: 1366, height: 768 },
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
};

module.exports = defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  // single account/cart, so no parallel runs
  workers: 1,
  fullyParallel: false,
  retries: 1,
  timeout: SLOWMO ? 600_000 : 120_000,
  expect: { timeout: 15_000 },
  // second html reporter so `npx playwright show-report` finds it
  reporter: [
    ['list'],
    ['html', { outputFolder: 'report', open: 'never' }],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  metadata: { authFile: AUTH_FILE, evidenceDir: EVIDENCE_DIR },

  use: {
    baseURL: process.env.BASE_URL || 'https://www.broadwaypizza.com.pk',
    browserName: 'chromium',
    launchOptions: { slowMo: SLOWMO },
    locale: 'en-PK',
    timezoneId: 'Asia/Karachi',
    actionTimeout: SLOWMO ? 30_000 : 15_000,
    navigationTimeout: 45_000,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: VIDEO ? 'on' : 'off',
  },

  projects: [
    {
      name: 'setup',
      testDir: './setup',
      testMatch: /auth\.setup\.js/,
      retries: 0,
      use: {
        viewport: VIEWPORTS.desktop,
        // headed only when the OTP has to be typed
        headless: fs.existsSync(AUTH_FILE),
        // don't record the login (phone number, session)
        trace: 'off',
        screenshot: 'off',
      },
    },
    {
      name: 'desktop',
      dependencies: ['setup'],
      grepInvert: /@mobile-only/,
      use: { viewport: VIEWPORTS.desktop, storageState: AUTH_FILE },
    },
    {
      name: 'mobile',
      dependencies: ['setup'],
      grepInvert: /@desktop-only/,
      use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: VIEWPORTS.mobile, storageState: AUTH_FILE },
    },
    {
      name: 'tablet',
      dependencies: ['setup'],
      testMatch: /part-a[\\/].*\.spec\.js/,
      grepInvert: /@mobile-only|@desktop-only/,
      use: { viewport: VIEWPORTS.tablet, hasTouch: true, storageState: AUTH_FILE },
    },
  ],
});
