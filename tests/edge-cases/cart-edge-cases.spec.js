const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures/testFixtures');
const { pickup, product, mobileNumber, newCustomer } = require('../../test-data/testData');
const { toRupees } = require('../../utils/text');
const { saveScreenshot, viewportLabel } = require('../../utils/screenshotHelper');

async function addProduct({ menuPage, productPage, cartPage }, options) {
  const item = await menuPage.chooseProduct(product);
  await menuPage.openProduct(item.name);
  await productPage.expectOpen(item.name);
  const chosen = options ? (await productPage.choose(options), options) : await productPage.chooseRequiredOptions();
  const unitPrice = toRupees(await productPage.price());
  await productPage.addToCart();
  await cartPage.closeIfOpenedByItself();
  return { name: item.name, options: chosen, unitPrice };
}

test.describe('Edge cases - cart', () => {
  test.beforeEach(async ({ homePage, header, cartPage }) => {
    await homePage.open(pickup);
    await header.openCart();
    await cartPage.clear();
    await cartPage.close();
  });

  test.afterEach(async ({ page, header, cartPage }) => {
    await page.goto('/');
    await header.openCart();
    await cartPage.clear();
  });

  test('same product with the same options added twice', async ({ page, step, header, menuPage, productPage, cartPage }, testInfo) => {
    let item;
    await step('Add the product once', async () => {
      item = await addProduct({ menuPage, productPage, cartPage });
      await header.expectCartCount(1);
    });

    await step('Add it again with the same options', async () => {
      await addProduct({ menuPage, productPage, cartPage }, item.options);
      await header.expectCartCount(2);
    });

    await step('Check the cart: total quantity and price must be right either way', async () => {
      await header.openCart();
      await cartPage.expectOpen();
      const lines = await cartPage.linesFor(item.name).count();
      const behaviour = lines === 1 ? 'merged into one line' : `${lines} separate lines`;
      if (lines === 1) await cartPage.expectLine(item.name, { options: item.options, quantity: 2, unitPrice: item.unitPrice });
      expect(await cartPage.totalItems()).toBe(2);
      await cartPage.expectSubtotal(item.unitPrice * 2);
      await saveScreenshot(page, testInfo, 'same-item-twice');

      // keep results of all runs to compare runs/viewports
      const recordFile = path.join(testInfo.config.metadata.evidenceDir, 'logs', 'same-item-twice-results.json');
      const records = fs.existsSync(recordFile) ? JSON.parse(fs.readFileSync(recordFile, 'utf8')) : [];
      records.push({ date: new Date().toISOString(), viewport: viewportLabel(testInfo), product: item.name, behaviour });
      fs.mkdirSync(path.dirname(recordFile), { recursive: true });
      fs.writeFileSync(recordFile, JSON.stringify(records, null, 2));
      await testInfo.attach('same-item-twice-results.json', { path: recordFile, contentType: 'application/json' });
      testInfo.annotations.push({ type: 'behaviour', description: behaviour });

      const seen = [...new Set(records.map((record) => record.behaviour))];
      expect.soft(seen, 'the cart should behave the same way in every run and at every screen size').toHaveLength(1);
    });
  });

  test('cart is kept after a page refresh', async ({ page, step, header, menuPage, productPage, cartPage }, testInfo) => {
    let item;
    await step('Add a product and look at the cart', async () => {
      item = await addProduct({ menuPage, productPage, cartPage });
      await header.openCart();
      await cartPage.expectLine(item.name, { options: item.options, quantity: 1, unitPrice: item.unitPrice });
      await saveScreenshot(page, testInfo, 'before-refresh');
    });

    await step('Refresh and look again', async () => {
      await page.reload();
      await header.expectCartCount(1);
      await header.openCart();
      await cartPage.expectLine(item.name, { options: item.options, quantity: 1, unitPrice: item.unitPrice });
      await saveScreenshot(page, testInfo, 'after-refresh');
    });
  });

  // needs OTP -> npm run test:relogin
  test('cart is kept after logging out and back in @relogin @desktop-only', async ({ page, step, header, menuPage, productPage, cartPage, accountPage, loginPage }, testInfo) => {
    test.skip(process.env.npm_lifecycle_event !== 'test:relogin', 'Needs a person to type the SMS code: run "npm run test:relogin".');
    test.setTimeout(10 * 60_000);
    let item;

    await step('Add a product while logged in', async () => {
      item = await addProduct({ menuPage, productPage, cartPage });
      await header.openCart();
      await cartPage.expectLine(item.name, { options: item.options, quantity: 1, unitPrice: item.unitPrice });
      await saveScreenshot(page, testInfo, 'before-logout');
    });

    await step('Log out', async () => {
      await accountPage.logout();
      await page.goto('/');
      await expect(header.signInButton).toBeVisible();
      testInfo.annotations.push({ type: 'cart while logged out', description: `${await header.cartCount()} item(s)` });
      await saveScreenshot(page, testInfo, 'logged-out');
    });

    await step('Log back in (a person types the code)', async () => {
      await loginPage.loginWithCode(mobileNumber, newCustomer);
      // old session is gone after logout
      await page.context().storageState({ path: testInfo.config.metadata.authFile, indexedDB: true });
    });

    await step('The product is still in the cart', async () => {
      await page.goto('/');
      await header.openCart();
      await cartPage.expectLine(item.name, { options: item.options, quantity: 1, unitPrice: item.unitPrice });
      await saveScreenshot(page, testInfo, 'after-login');
    });
  });
});
