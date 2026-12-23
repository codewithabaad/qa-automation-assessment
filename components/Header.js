const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { escapeRegExp, accessibleName } = require('../utils/text');

class Header {
  constructor(page) {
    this.page = page;
    // hidden duplicates exist for other breakpoints
    this.cartButton = page.getByRole('button', { name: /^Cart(,|$)/ }).filter({ visible: true }).first();
    // not visible on mobile (inside "More")
    this.signInButton = page.getByRole('button', { name: /^Sign in$/ }).filter({ visible: true }).first();
  }

  pickupLabel(outlet) {
    return this.page.getByRole('button', { name: new RegExp(`^Pickup ${escapeRegExp(outlet)}`) }).filter({ visible: true }).first();
  }

  async openCart() {
    log('Opening the cart');
    await this.cartButton.click();
  }

  // "Cart, 2 items" or the badge number
  async cartCount() {
    const name = await accessibleName(this.cartButton);
    const fromName = name.match(/Cart, (\d+) items?/);
    if (fromName) return Number(fromName[1]);
    const badge = (await this.cartButton.innerText()).match(/\d+/);
    return badge ? Number(badge[0]) : 0;
  }

  async expectCartCount(count) {
    log(`Checking cart count is ${count}`);
    await expect.poll(() => this.cartCount(), { message: 'items shown on the cart button' }).toBe(count);
  }
}

module.exports = { Header };
