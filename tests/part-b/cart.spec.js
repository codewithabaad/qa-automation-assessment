const { test } = require('../../fixtures/testFixtures');
const { pickup, product } = require('../../test-data/testData');
const { toRupees } = require('../../utils/text');
const { saveScreenshot } = require('../../utils/screenshotHelper');

test.describe('Part B - cart', () => {
  test.beforeEach(async ({ homePage, header, cartPage }) => {
    await homePage.open(pickup);
    await header.openCart();
    // start state: empty cart
    await cartPage.clear();
    await cartPage.close();
  });

  // cleanup, also after a failure
  test.afterEach(async ({ page, header, cartPage }) => {
    await page.goto('/');
    await header.openCart();
    await cartPage.clear();
  });

  test('add, change and remove a product', async ({ page, step, header, menuPage, productPage, cartPage }, testInfo) => {
    let item;
    let options;
    let unitPrice;

    await step('1-3. Logged in, cart empty, menu open', async () => {
      await header.expectCartCount(0);
      await menuPage.open();
    });

    await step('4. Choose a product and read its name and price from the page', async () => {
      item = await menuPage.chooseProduct(product);
      await menuPage.openProduct(item.name);
      await productPage.expectOpen(item.name);
    });

    await step('5. Choose every required option', async () => {
      options = await productPage.chooseRequiredOptions();
      // price after options (some add Rs. 20)
      unitPrice = toRupees(await productPage.price());
      testInfo.annotations.push({ type: 'product', description: `${item.name} | ${options.join(', ')} | Rs. ${unitPrice}` });
    });

    await step('6. Add it to the cart', async () => {
      await productPage.addToCart();
    });

    await step('7. The cart count goes up to 1', async () => {
      await header.expectCartCount(1);
    });

    await step('8-12. Open the cart and check name, options, quantity and price', async () => {
      if (!(await cartPage.root.isVisible())) await header.openCart();
      await cartPage.expectOpen();
      await cartPage.expectLine(item.name, { options, quantity: 1, unitPrice });
      await cartPage.expectSubtotal(unitPrice);
      await saveScreenshot(page, testInfo, 'cart-quantity-1');
    });

    await step('13-15. Raise the quantity to 2 and check line total and subtotal', async () => {
      await cartPage.increase(item.name);
      await cartPage.expectLine(item.name, { options, quantity: 2, unitPrice });
      await cartPage.expectSubtotal(unitPrice * 2);
      await saveScreenshot(page, testInfo, 'cart-quantity-2');
    });

    await step('16-17. Remove the product', async () => {
      await cartPage.remove(item.name);
    });

    await step('18-19. The cart is back to empty', async () => {
      await cartPage.expectEmpty();
      await saveScreenshot(page, testInfo, 'cart-empty-again');
      await cartPage.close();
      await header.expectCartCount(0);
    });
  });
});
