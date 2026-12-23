const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { escapeRegExp } = require('../utils/text');

// Order type pop-up + Pickup outlet picker
class OutletPicker {
  constructor(page) {
    this.page = page;
    this.orderTypePopup = page.getByRole('dialog', { name: 'How would you like your order?' });
    this.picker = page.getByRole('dialog', { name: 'Pickup outlet' });
    this.cityField = this.picker.getByRole('button', { name: /^City / });
    this.citySearch = page.getByPlaceholder('Search City...');
    this.confirmButton = this.picker.getByRole('button', { name: 'Confirm Outlet' });
  }

  // city buttons are named "<img alt> <label>", e.g. "Lahore Lahore"
  cityButton(city) {
    // first(): Islamabad is listed twice (UI-02)
    return this.page.getByRole('button', { name: new RegExp(`^${escapeRegExp(city)} `) }).first();
  }

  // name may end with "(Open at 11 AM)"
  outletButton(outlet) {
    return this.picker.getByRole('button', { name: new RegExp(`^${escapeRegExp(outlet)}( \\(|$)`) });
  }

  async choosePickup({ city, outlet }) {
    await this.orderTypePopup.getByRole('button', { name: /^Pickup/ }).click();
    await expect(this.picker).toBeVisible();
    await this.cityField.click();
    await expect(this.citySearch).toBeVisible();
    log(`Choosing city ${city}`);
    await this.cityButton(city).click();
    log(`Choosing outlet ${outlet}`);
    await this.outletButton(outlet).click();
    await this.confirmButton.click();
    await expect(this.picker).toBeHidden();
  }
}

module.exports = { OutletPicker };
