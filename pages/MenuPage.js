const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { toRupees, accessibleName } = require('../utils/text');

// Menu on the home page (the "Full Menu" page is just an image)
class MenuPage {
  constructor(page) {
    this.page = page;
    this.promotions = page.getByRole('region', { name: 'Promotions' });
    this.promotionDots = this.promotions.getByRole('button', { name: /^Go to promotion \d+$/ });
  }

  async categoryNames() {
    const buttons = this.page.getByRole('button', { name: /^View all / });
    await expect(buttons.first()).toBeVisible();
    const names = [];
    for (const button of await buttons.all()) names.push((await accessibleName(button)).replace(/^View all /, ''));
    return names;
  }

  heading(name) {
    return this.page.getByRole('heading', { level: 2, name, exact: true });
  }

  // FRAGILE: block has no role/name. It is the nearest parent of the heading that
  // also holds product images and no other category heading.
  category(name) {
    return this.heading(name).locator(
      'xpath=ancestor::*[.//img][count(.//h2 | .//*[@role="heading" and @aria-level="2"]) = 1][1]',
    );
  }

  categoryChip(name) {
    return this.page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
  }

  async open() {
    const [first] = await this.categoryNames();
    log(`Opening the menu at "${first}"`);
    await this.categoryChip(first).click();
    await expect(this.heading(first)).toBeInViewport();
  }

  async scrollThroughCategory(name) {
    log(`Scrolling through "${name}"`);
    await this.heading(name).scrollIntoViewIfNeeded();
    await expect(this.heading(name)).toBeInViewport();
    await expect(this.category(name).locator('img').first(), `products of "${name}"`).toBeVisible();
    for (const card of await this.category(name).getByRole('article').all()) {
      await card.scrollIntoViewIfNeeded();
      await expect(card.getByRole('button', { name: /^Add / })).toBeVisible();
    }
  }

  async scrollCategoryBarToEnd() {
    const names = await this.categoryNames();
    const lastChip = this.categoryChip(names.at(-1));
    await lastChip.scrollIntoViewIfNeeded();
    await expect(lastChip).toBeInViewport();
  }

  // returns 0 if the banner has no named controls (small screens, UI-09)
  async stepThroughPromotions() {
    const count = await this.promotionDots.count();
    log(count ? `Clicking through ${count} promotion slides` : 'Promotion banner has no named controls');
    if (count === 0) return 0;
    await this.promotions.scrollIntoViewIfNeeded();
    for (let slide = count; slide >= 1; slide -= 1) {
      await this.promotionDots.nth(slide - 1).click();
      await expect(this.promotions.getByLabel(`${slide} of ${count}`)).toBeVisible();
    }
    return count;
  }

  productCard(name) {
    return this.page.getByRole('article').filter({ has: this.page.getByRole('heading', { level: 3, name, exact: true }) }).first();
  }

  // last price = current one (old price is struck through)
  async readProduct(name) {
    const card = this.productCard(name);
    await card.scrollIntoViewIfNeeded();
    const price = await card.getByText(/^Rs\.\s*[\d,]+$/).last().innerText();
    log(`Product: ${name}, ${price}`);
    return { name, price: toRupees(price) };
  }

  async chooseProduct({ category, name }) {
    if (name) return this.readProduct(name);
    const firstName = await this.category(category).getByRole('article').first().getByRole('heading', { level: 3 }).innerText();
    return this.readProduct(firstName.trim());
  }

  async openProduct(name) {
    log(`Opening "${name}"`);
    await this.productCard(name).getByRole('button', { name: `Add ${name}`, exact: true }).click();
  }
}

module.exports = { MenuPage };
