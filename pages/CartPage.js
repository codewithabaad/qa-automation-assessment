const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { toRupees } = require('../utils/text');

// Cart drawer. No checkout method on purpose.
class CartPage {
  constructor(page) {
    this.page = page;
    this.root = page.getByRole('dialog', { name: 'Shopping cart' });
    this.emptyMessage = this.root.getByText('Your cart is empty');
    this.itemCountHeading = this.root.getByRole('heading', { name: /^\d+ items?$/ });
    // qty 1 shows "Remove <name>" instead of "Decrease quantity"
    this.lowerButtons = this.root.getByRole('button', { name: /^(Decrease quantity|Remove )/ });
    this.closeButton = this.root.getByRole('button', { name: 'Close cart' });
  }

  // FRAGILE: line = parent of "Edit <name>" (no role)
  line(name) {
    return this.root.getByRole('button', { name: `Edit ${name}`, exact: true }).first().locator('xpath=..');
  }

  linesFor(name) {
    return this.root.getByRole('button', { name, exact: true });
  }

  quantity(name) {
    return this.line(name).getByText(/^\d+$/);
  }

  lineTotal(name) {
    return this.line(name).getByText(/^Rs\.\s*[\d,]+$/);
  }

  // FRAGILE: amount = next sibling of the label
  billAmount(label) {
    return this.root.getByText(label, { exact: true }).locator('xpath=following-sibling::*[1]');
  }

  async subtotal() {
    return toRupees(await this.billAmount('Items total').innerText());
  }

  async totalItems() {
    if (await this.emptyMessage.isVisible()) return 0;
    return Number((await this.itemCountHeading.innerText()).match(/\d+/)[0]);
  }

  async expectOpen() {
    await expect(this.root).toBeVisible();
    await expect(this.emptyMessage.or(this.itemCountHeading)).toBeVisible();
  }

  async expectEmpty() {
    await expect(this.emptyMessage).toBeVisible();
    await expect(this.lowerButtons).toHaveCount(0);
  }

  async expectLine(name, { options, quantity, unitPrice }) {
    log(`Checking cart line: ${name}, qty ${quantity}, Rs. ${unitPrice * quantity}`);
    await expect(this.linesFor(name)).toHaveCount(1);
    for (const option of options) await expect(this.line(name)).toContainText(option);
    await expect(this.quantity(name)).toHaveText(String(quantity));
    await expect.poll(async () => toRupees(await this.lineTotal(name).innerText()), { message: 'line total' }).toBe(unitPrice * quantity);
  }

  async expectSubtotal(amount) {
    log(`Checking items total is Rs. ${amount}`);
    await expect.poll(() => this.subtotal(), { message: 'Items total' }).toBe(amount);
  }


  async increase(name) {
    log(`Increasing quantity of "${name}"`);
    await this.line(name).getByRole('button', { name: 'Increase quantity' }).click();
  }

  async remove(name) {
    log(`Removing "${name}"`);
    while ((await this.linesFor(name).count()) > 0) {
      const before = await this.totalItems();
      await this.line(name).getByRole('button', { name: /^(Decrease quantity|Remove )/ }).click();
      await expect.poll(() => this.totalItems()).toBe(before - 1);
    }
  }

  async clear() {
    await this.expectOpen();
    const items = await this.totalItems();
    log(items ? `Emptying the cart (${items} items)` : 'Cart is already empty');
    while ((await this.lowerButtons.count()) > 0) {
      const before = await this.totalItems();
      await this.lowerButtons.first().click();
      await expect.poll(() => this.totalItems()).toBe(before - 1);
    }
    await this.expectEmpty();
  }

  async close() {
    await this.closeButton.click();
    await expect(this.root).toBeHidden();
  }

  // cart opens by itself after adding
  async closeIfOpenedByItself() {
    const opened = await this.root.waitFor({ state: 'visible', timeout: 5_000 }).then(() => true, () => false);
    if (opened) await this.close();
  }
}

module.exports = { CartPage };
