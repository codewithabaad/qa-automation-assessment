const fs = require('fs');
const { test: setup, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { AccountPage } = require('../pages/AccountPage');
const { mobileNumber, newCustomer } = require('../test-data/testData');

// first run: OTP typed by hand. later runs: reuse and verify the saved session
setup('log in once and save the session', async ({ browser, baseURL }, testInfo) => {
  setup.setTimeout(7 * 60_000);
  const authFile = testInfo.config.metadata.authFile;
  const hasSession = fs.existsSync(authFile);

  const context = await browser.newContext({ baseURL, viewport: testInfo.project.use.viewport, storageState: hasSession ? authFile : undefined });
  const page = await context.newPage();

  if (!hasSession) {
    expect(mobileNumber, 'Set MOBILE_NUMBER in the .env file').toBeTruthy();
    await new LoginPage(page).loginWithCode(mobileNumber, newCustomer);
  }

  await new AccountPage(page).expectSignedIn().catch((error) => {
    throw new Error(`Not logged in. Run "npm run login:reset" and type the code again.\n${error.message}`);
  });

  await context.storageState({ path: authFile, indexedDB: true });
  await context.close();
});
