const { test, expect } = require('../../fixtures/testFixtures');
const { pickup, product } = require('../../test-data/testData');
const { expectImagesToLoad } = require('../../utils/imageValidator');
const { findHorizontalOverflow } = require('../../utils/overflowValidator');
const { saveScreenshot, toFileName } = require('../../utils/screenshotHelper');

test.describe('Part A - menu and UI', () => {
  test('customer journey through the whole menu', async ({ page, step, homePage, accountPage, menuPage, productPage, networkMonitor }, testInfo) => {
    await step('1. Open the home page and handle the order-type pop-up', async () => {
      await homePage.open(pickup);
      await saveScreenshot(page, testInfo, '01-home');
    });

    await step('2. Check the customer is logged in', async () => {
      await accountPage.expectSignedIn();
      await saveScreenshot(page, testInfo, '02-logged-in-account');
      await homePage.open(pickup);
    });

    await step('3. Open the menu', async () => {
      await menuPage.open();
      await saveScreenshot(page, testInfo, '03-menu');
    });

    const categories = await menuPage.categoryNames();
    expect(categories.length, 'the menu should have categories').toBeGreaterThan(0);

    for (const [index, name] of categories.entries()) {
      await step(`4.${index + 1} Scroll through "${name}"`, async () => {
        await menuPage.scrollThroughCategory(name);
        await saveScreenshot(menuPage.category(name), testInfo, `04-category-${String(index + 1).padStart(2, '0')}-${toFileName(name)}`);
        await expectImagesToLoad(menuPage.category(name), testInfo, `category ${name}`);
      });
    }

    await step('4.end Check every image on the page', async () => {
      // footer last, so lazy images further down have started loading
      await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
      await expectImagesToLoad(page.locator('body'), testInfo, 'whole page');
    });

    await step('5. Use the carousels: category bar and promotion banner', async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await menuPage.scrollCategoryBarToEnd();
      const slides = await menuPage.stepThroughPromotions();
      testInfo.annotations.push({ type: 'promotion slides', description: slides ? `${slides} slides checked` : 'banner has no named controls at this size (UI-09)' });
      if (slides) await expectImagesToLoad(menuPage.promotions, testInfo, 'promotion banner');
      await saveScreenshot(page, testInfo, '05-carousels');
    });

    const chosen = await menuPage.chooseProduct(product);
    await step(`6. Open the product "${chosen.name}"`, async () => {
      await menuPage.openProduct(chosen.name);
      await productPage.expectOpen(chosen.name);
    });

    await step('7. Inspect the product pop-up', async () => {
      await expect(productPage.submitButton).toContainText(`Rs. ${chosen.price.toLocaleString('en-US')}`);
      await saveScreenshot(page, testInfo, `07-product-${toFileName(chosen.name)}`);
      await expectImagesToLoad(productPage.root, testInfo, `product ${chosen.name}`);
      await productPage.close();
    });

    await step('8. Console and network check', async () => {
      // only first-party failures fail the test
      expect.soft(networkMonitor.siteFailures, 'requests to broadwaypizza.com.pk that failed').toEqual([]);
    });
  });

  test('page never scrolls sideways @mobile-only', async ({ page, step, homePage, menuPage, productPage }, testInfo) => {
    const expectNoOverflow = async (where) => {
      const result = await findHorizontalOverflow(page);
      if (result.extraWidth > 0) {
        await saveScreenshot(page, testInfo, `overflow-${toFileName(where)}`);
        await testInfo.attach(`overflow-${toFileName(where)}.json`, { body: JSON.stringify(result, null, 2), contentType: 'application/json' });
      }
      expect.soft(result.extraWidth, `extra width on ${where}; causes: ${JSON.stringify(result.causes)}`).toBe(0);
    };

    await step('Home page', async () => {
      await homePage.open(pickup);
      await expectNoOverflow('home page');
    });

    await step('Every menu category', async () => {
      for (const name of await menuPage.categoryNames()) {
        await menuPage.scrollThroughCategory(name);
        await expectNoOverflow(`category ${name}`);
      }
    });

    await step('Product pop-up', async () => {
      const chosen = await menuPage.chooseProduct(product);
      await menuPage.openProduct(chosen.name);
      await productPage.expectOpen(chosen.name);
      await expectNoOverflow(`product ${chosen.name}`);
      await productPage.close();
    });
  });
});
