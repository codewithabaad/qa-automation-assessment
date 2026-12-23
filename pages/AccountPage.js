const { expect } = require('@playwright/test');
const { log } = require('../utils/log');

// /account also opens when logged out ("Guest User", UI-01)
class AccountPage {
  constructor(page) {
    this.page = page;
    this.banner = page.getByRole('banner');
    this.title = page.getByRole('heading', { level: 1, name: 'Dashboard' });
    this.customerName = page.getByRole('heading', { level: 2 }).first();
    // unnamed icon on small screens (UI-07)
    this.logoutButton = this.banner.getByRole('button', { name: 'Logout' });
  }

  async open() {
    await this.page.goto('/account');
    await expect(this.title).toBeVisible();
  }


  async expectSignedIn() {
    log('Checking the customer is logged in');
    await this.open();
    await expect(this.customerName, 'the account page should name a real customer').not.toHaveText(/^\s*(guest user)?\s*$/i);
  }

  async logout() {
    log('Logging out');
    await this.open();
    await this.logoutButton.click();
  }
}

module.exports = { AccountPage };
