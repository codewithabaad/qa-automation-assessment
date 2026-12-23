const base = require('@playwright/test');
const { Header } = require('../components/Header');
const { HomePage } = require('../pages/HomePage');
const { LoginPage } = require('../pages/LoginPage');
const { MenuPage } = require('../pages/MenuPage');
const { ProductPage } = require('../pages/ProductPage');
const { CartPage } = require('../pages/CartPage');
const { AccountPage } = require('../pages/AccountPage');
const { NetworkMonitor } = require('../utils/networkMonitor');

exports.expect = base.expect;
exports.test = base.test.extend({
  // block checkout
  page: async ({ page }, use) => {
    await page.route(/\/checkout/i, (route) => route.abort());
    await use(page);
  },

  // auto so listeners are attached before the first goto
  networkMonitor: [
    async ({ page, baseURL }, use, testInfo) => {
      const monitor = new NetworkMonitor(page, testInfo, baseURL);
      await use(monitor);
      await monitor.save();
    },
    { auto: true },
  ],

  // test.step + step name for the network log
  step: async ({ networkMonitor }, use, testInfo) => {
    await use((name, body) =>
      base.test.step(name, async () => {
        console.log(`  [${testInfo.project.name}] ${name}`);
        networkMonitor.setStep(name);
        return body();
      }),
    );
  },

  // prints the test name when it starts and its result when it ends
  testBanner: [
    async ({}, use, testInfo) => {
      console.log(`\n[${testInfo.project.name}] START: ${testInfo.title}`);
      await use();
      console.log(`[${testInfo.project.name}] ${testInfo.status.toUpperCase()}: ${testInfo.title}\n`);
    },
    { auto: true },
  ],

  header: async ({ page }, use) => use(new Header(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  menuPage: async ({ page }, use) => use(new MenuPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  accountPage: async ({ page }, use) => use(new AccountPage(page)),
});
