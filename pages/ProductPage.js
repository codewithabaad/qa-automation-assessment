const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { accessibleName, escapeRegExp } = require('../utils/text');

// "Habanero Kick +Rs. 20 Habanero Kick" -> "Habanero Kick"
function optionLabel(name) {
  const words = name.split(' ');
  for (let count = Math.floor(words.length / 2); count > 0; count -= 1) {
    const label = words.slice(-count).join(' ');
    if (name.startsWith(`${label} `)) return label;
  }
  return name;
}

class ProductPage {
  constructor(page) {
    this.page = page;
    this.root = page.getByRole('dialog', { name: 'Product details' });
    // "3 required choices left Rs. 449" / "1 step left Rs. 449" -> "Add to cart Rs. 449"
    this.submitButton = this.root.getByRole('button', { name: /(left|Add to cart) Rs\.\s*[\d,]+$/ });
    // FRAGILE: option groups have no role. Group headers are the buttons with aria-expanded
    // ("Choose Your Small Drink Required · choose 1"), options are the buttons with a picture.
    this.groupParts = this.root.locator('button[aria-expanded], button:has(img)');
    this.addToCartButton = this.root.getByRole('button', { name: /^Add to cart/ });
    // "Close" (X) on wide screens, "Back" (arrow) on small screens
    this.closeButton = this.root.getByRole('button', { name: /^(Close|Back)$/ }).filter({ visible: true }).first();
  }

  async expectOpen(name) {
    await expect(this.root).toBeVisible();
    await expect(this.root.getByRole('button', { name, exact: true }).filter({ visible: true })).toHaveCount(1);
  }

  async price() {
    return this.submitButton.innerText();
  }

  // "Original Crust Original Crust" / "Habanero Kick +Rs. 20 Habanero Kick"
  option(label) {
    return this.root.getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}( \\+Rs\\. [\\d,]+)? ${escapeRegExp(label)}$`) }).first();
  }

  async choose(labels) {
    for (const label of labels) {
      log(`Choosing option "${label}"`);
      await this.option(label).click();
      await expect(this.option(label)).toHaveAttribute('aria-pressed', 'true');
    }
  }

  // headers and options in page order, split into groups
  async readGroups() {
    const parts = await this.groupParts.evaluateAll((buttons) =>
      buttons.map((button) => ({
        header: button.hasAttribute('aria-expanded'),
        required: /required/i.test(button.textContent),
        pressed: button.getAttribute('aria-pressed') === 'true',
      })),
    );
    const groups = [];
    parts.forEach((part, index) => {
      if (part.header) groups.push({ index, required: part.required, options: [] });
      else if (groups.length) groups.at(-1).options.push({ index, pressed: part.pressed });
    });
    return groups;
  }

  // picks the first option of every required group that has nothing chosen yet,
  // then returns the labels of all chosen options
  async chooseRequiredOptions() {
    for (let guard = 0; guard < 20; guard += 1) {
      const pending = (await this.readGroups()).find((group) => group.required && !group.options.some((option) => option.pressed));
      if (!pending) break;
      if (pending.options.length === 0) {
        // collapsed group: open it and wait for its options
        log('Opening a folded option group');
        await this.groupParts.nth(pending.index).click();
        await expect
          .poll(async () => (await this.readGroups()).find((group) => group.index === pending.index)?.options.length ?? 0)
          .toBeGreaterThan(0);
        continue;
      }
      const option = this.groupParts.nth(pending.options[0].index);
      log(`Choosing option "${optionLabel(await accessibleName(option))}"`);
      await option.click();
      await expect(option).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(this.addToCartButton, 'every required option should be chosen').toBeVisible();

    const chosen = [];
    for (const group of await this.readGroups()) {
      for (const option of group.options.filter((item) => item.pressed)) {
        chosen.push(optionLabel(await accessibleName(this.groupParts.nth(option.index))));
      }
    }
    log(`Options chosen: ${chosen.join(', ')}`);
    return chosen;
  }

  async addToCart() {
    log(`Adding to cart (${await this.price()})`);
    await this.addToCartButton.click();
    await expect(this.root).toBeHidden();
  }

  async close() {
    log('Closing the product pop-up');
    await this.closeButton.click();
    await expect(this.root).toBeHidden();
  }
}

module.exports = { ProductPage };
