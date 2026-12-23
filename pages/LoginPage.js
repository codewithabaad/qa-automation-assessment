const { expect } = require('@playwright/test');
const { log } = require('../utils/log');
const { Header } = require('../components/Header');

// phone number + SMS OTP, no password
class LoginPage {
  constructor(page) {
    this.page = page;
    this.header = new Header(page);
    this.dialog = page.getByRole('dialog', { name: 'Sign in' });
    this.mobileNumber = this.dialog.getByLabel('Mobile number');
    this.getCodeButton = this.dialog.getByRole('button', { name: 'Get Code' });
    // only needed when the number has no account yet
    this.fullName = this.dialog.getByLabel('Full name');
    this.email = this.dialog.getByLabel('Email');
    this.newCustomerError = this.dialog.getByText(/enter your full name and email/i);
    this.verifyButton = page.getByRole('button', { name: /verify & sign in/i });
    this.codeInputs = page.getByRole('dialog').filter({ has: this.verifyButton }).locator('input');
    this.orderTypePopup = page.getByRole('dialog', { name: 'How would you like your order?' });

    // login still in progress while any of these is visible
    this.unfinished = [
      page.getByRole('dialog').filter({ hasText: /\b(code|otp|verify|verification)\b/i }),
      page.getByRole('textbox', { name: /mobile number|code|otp/i }),
      this.header.signInButton,
    ].map((locator) => locator.filter({ visible: true }));
  }

  async open() {
    // the order type pop-up can open a moment after load and cover the header
    await this.page.addLocatorHandler(this.orderTypePopup, async (popup) => {
      await popup.getByRole('button', { name: 'Close' }).click();
    });
    await this.page.goto('/');
    // the pop-up can also open just after the click and replace the sign-in dialog,
    // so click again until the sign-in dialog stays open
    await expect(async () => {
      if (!(await this.dialog.isVisible())) await this.header.signInButton.click();
      await expect(this.dialog).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
  }

  async isLoginFinished() {
    const counts = await Promise.all(this.unfinished.map((locator) => locator.count()));
    return counts.every((count) => count === 0);
  }

  async loginWithCode(number, newCustomer = {}, timeout = 5 * 60_000) {
    await this.open();
    log('Entering the mobile number');
    await this.mobileNumber.fill(number);
    await expect(this.getCodeButton).toBeEnabled();
    log('Clicking GET CODE');
    await this.getCodeButton.click();

    // existing customer: the code step opens; new number: the site asks for name and email first
    await expect(this.verifyButton.or(this.newCustomerError).first()).toBeVisible();
    if (await this.newCustomerError.isVisible()) {
      if (newCustomer.fullName && newCustomer.email) {
        log('New customer, entering full name and email from .env');
        await this.fullName.fill(newCustomer.fullName);
        await this.email.fill(newCustomer.email);
        await this.getCodeButton.click();
      } else {
        console.log('\nNew customer: type your full name and email in the browser, then click GET CODE\n');
      }
      await expect(this.verifyButton).toBeVisible({ timeout });
    }
    console.log('\nEnter the OTP from your phone in the browser (5 min timeout)\n');

    // Clicks VERIFY & SIGN IN each time a full code is typed. If the code is wrong the site
    // shows an error and stays open, so a corrected code is submitted again.
    let submitted = '';
    let clearChecks = 0;
    await expect
      .poll(
        async () => {
          if (await this.isLoginFinished()) return ++clearChecks;
          clearChecks = 0;
          const code = (await this.codeInputs.evaluateAll((inputs) => inputs.map((input) => input.value))).join('').replace(/\D/g, '');
          if (code.length < 6) submitted = '';
          if (code.length >= 6 && code !== submitted && (await this.verifyButton.isVisible())) {
            log(submitted ? 'New OTP entered, clicking VERIFY & SIGN IN again' : 'OTP entered, clicking VERIFY & SIGN IN');
            submitted = code;
            await this.verifyButton.click({ timeout: 5_000 }).catch(() => {});
          }
          return 0;
        },
        { message: 'waiting for a correct OTP', timeout, intervals: [1000] },
      )
      // signed in only when nothing of the login is left for 3 checks in a row
      .toBeGreaterThanOrEqual(3);
  }
}

module.exports = { LoginPage };
