const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { Header } = require('../components/Header');
const { OutletPicker } = require('../components/OutletPicker');

class HomePage {
  constructor(page) {
    this.page = page;
    this.header = new Header(page);
    this.outletPicker = new OutletPicker(page);
  }

  async goto() {
    log('Opening the home page');
    await this.page.goto('/');
    await expect(this.header.cartButton).toBeVisible();
  }

  async open(pickup) {
    await this.goto();
    const pickupLabel = this.header.pickupLabel(pickup.outlet);
    await expect(this.outletPicker.orderTypePopup.or(pickupLabel).first()).toBeVisible();
    if (await this.outletPicker.orderTypePopup.isVisible()) {
      log('Order pop-up shown, choosing Pickup');
      await this.outletPicker.choosePickup(pickup);
    }
    await expect(pickupLabel).toBeVisible();
    log(`Pickup outlet is ${pickup.outlet}`);
  }
}

module.exports = { HomePage };
