# QA Automation Assessment - Playwright (JavaScript)

UI and cart tests for Broadway Pizza Pakistan (https://www.broadwaypizza.com.pk) using Playwright and the Page Object Model.

## Website
- Food ordering site with menu, product options, cart and customer account.
- Many categories, horizontal carousels and product pop-ups with required options.
- Login is mobile number + SMS OTP. No password, no CAPTCHA. The OTP is entered by hand once and the session is saved with storageState.
- Test location: Pickup, Johar Town-LHR, Lahore.

## Requirements
- A test account (mobile number that receives the OTP)

## Setup and run
```
npm install
npx playwright test
```
`npm install` also downloads the Chromium browser.

Before the first run, create `.env` from `.env.example` and put in your test number:

| Variable | Use |
|---|---|
| BASE_URL | Site URL |
| MOBILE_NUMBER | Test account number |
| FULL_NAME, EMAIL | Only used if the number has no account yet (the site asks for them before sending the OTP) |
| CITY, OUTLET | Pickup outlet |
| PRODUCT_CATEGORY | First product of this category is used |
| PRODUCT_NAME | Optional, a specific product |

## Login
The site uses mobile number + SMS OTP, so the first login needs a person. On the first `npx playwright test` (or `npm run login`) a browser opens, the script enters the number and clicks GET CODE (for a number with no account it first fills Full name and Email from `.env`, or waits for you to type them), you type the OTP, and the script clicks VERIFY & SIGN IN. The session is saved with storageState in `playwright/.auth/user.json` and every later run reuses it without asking. If it expires: `npm run login:reset`.

## Commands
All commands below open a visible browser (headed mode).

| Command | Runs |
|---|---|
| `npx playwright test --headed` | All projects |
| `npx playwright test --project=desktop --headed` | Desktop 1366x768 |
| `npx playwright test --project=mobile --headed` | Mobile 390x844 |
| `npx playwright test --project=tablet --headed` | Tablet 768x1024 (Part A) |
| `npx playwright test tests/part-b --project=desktop --headed` | One folder (part-a, part-b or edge-cases) |
| `npm run test:desktop` / `test:mobile` / `test:tablet` | Same as above for one screen size |
| `npm run test:watch -- --project=desktop` | Headed and slowed down (0.7 s per action) |
| `npm run test:video -- --project=desktop` | Headed, and records a video of every test (in the HTML report) |
| `npm run test:three-runs` | 3 headed runs in a row |
| `npm run test:relogin` | Logout/login edge case (OTP needed) |
| `npm run login` | First login; the browser opens for the OTP |
| `npx playwright show-report` | Opens the HTML report |

Viewports are set per project in `playwright.config.js`. Tags: `@mobile-only`, `@desktop-only`. Workers = 1 because all tests use the same cart.

Slower or faster: in PowerShell `$env:SLOWMO=1500; npx playwright test --project=desktop --headed` (Command Prompt: run `set SLOWMO=1500` first). `1500` = 1.5 s per action.

While tests run, the terminal shows each test's start and result, each step name, and what is being done (product chosen, options, prices, cart checks).

## Structure
```
tests/part-a/menu-ui.spec.js
tests/part-b/cart.spec.js
tests/edge-cases/cart-edge-cases.spec.js
pages/        HomePage, LoginPage, MenuPage, ProductPage, CartPage, AccountPage
components/   Header, OutletPicker
fixtures/     testFixtures.js
setup/        auth.setup.js
utils/        imageValidator, overflowValidator, networkMonitor, screenshotHelper, text, log
test-data/    testData.js
evidence/     screenshots/{desktop,mobile,tablet}, logs
report/       HTML report
UI-ISSUE-LOG.md / .xlsx   Issue log (same content in both)
```

## Part A
Steps: home page and pop-up, check login, open menu, scroll each category, category bar and banner carousel, open product, inspect product, console/network check.

Checks:
1. Broken images: `complete` and `naturalWidth`, after scrolling into view. Images still loading are given time before being marked broken. URL, page, viewport and screenshot are saved.
2. Horizontal overflow (mobile only): page width vs viewport width, with the elements causing it. Carousels are skipped.
3. Console errors and failed requests: logged per step with method, status and viewport, split into first-party and third-party. Phone numbers, emails, tokens and query strings are removed. Logs: `evidence/logs/`.
4. Screenshots for each step, viewport in the file name.

## Part B
Empty cart at start, pick product (name and price read from page), choose required options, add to cart, badge = 1, verify name/options/qty/price, increase to 2, verify line total and items total, remove, cart empty, badge = 0. Cart is cleaned in `afterEach`.

## Edge cases
- Same item twice: checks total qty and price whether lines merge or not. Results saved to `evidence/logs/same-item-twice-results.json` to compare runs and viewports.
- Refresh: item still in cart after reload.
- Logout/login: desktop only, `npm run test:relogin`. Skipped in normal runs because the OTP has to be typed.

## Locators
getByRole, getByLabel, getByPlaceholder, getByText. The site has no test ids. Fragile locators (marked FRAGILE in code):
- Category block: 3rd parent of its heading
- Cart line: parent of "Edit <product>" button
- Option group: parent of its "Required" header
- Bill amounts: element next to the label

## Safety
- No checkout or payment. `/checkout` requests are blocked.
- Items added are removed after each test.
- `.env`, `playwright/.auth/`, `node_modules/`, `test-results/`, `playwright-report/` are in `.gitignore`.

## Reports and evidence
- Report: `report/index.html` (screenshot on failure, trace on first retry)
- Screenshots: `evidence/screenshots/<project>/`
- Logs: `evidence/logs/`
- Issues: `UI-ISSUE-LOG.md`

## Limitations
- Menu items change often, so product and category names are read from the page.
- /account opens even when logged out (UI-01), so login is checked by customer name.
- Relogin test needs the OTP typed by hand.
- Locators were taken at 1040px and 500px width. May need small changes after the first run at 1366px and 390px.

## Assumptions
- The test account is your own and receives the OTP by SMS. The site has no password login, so the "wrong password" edge case does not apply; the other two edge cases were chosen.
- Pickup at one outlet (Johar Town-LHR) is used for every test so prices and menu stay the same between runs.
- The first product of WOW DEALS is used unless `PRODUCT_NAME` is set. The menu changes often, so names and prices are read from the page, not hard-coded.
- For options, the first choice in each required group is taken. Optional add-ons are left out.
- Items can be added to the cart even when the outlet shows "Open at 11 AM", so tests do not depend on opening hours.

## What I would do with more time
- Add the axe-core accessibility scan and compare it with the manual accessibility findings.
- Add a delivery-address flow next to pickup.
- Cover the "item outside store hours" edge case once a reliably closed outlet can be picked.
- Run on Firefox and WebKit, and add a GitHub Actions workflow.
- Add visual comparison (toHaveScreenshot) for the menu cards and cart.

## Flaky tests
The site changes its menu and banners during the day and its order pop-up opens a moment after the page loads. The tests read everything from the page and handle the pop-up whenever it appears. If a test still fails only because of the site (for example a slow image or a menu change during the run), it will be marked here with the reason.

## Status
| Item | Status |
|---|---|
| Code, all 12 tests listed | Done |
| Login with OTP and saved session | Passed |
| Menu, category and product steps | Passed |
| Full run, desktop and mobile | Passed |
| Tablet run | Passed |
| 3 runs in a row (all projects) | Passed |
| HTML report in /report | From the last of the 3 runs |
| Screen recording | Recorded |
| GitHub | Not published |


## Requirements checklist
| Requirement | File |
|---|---|
| JavaScript, POM, .spec.js | tests/, pages/, components/ |
| Desktop, mobile, tablet projects | playwright.config.js |
| Mobile/desktop only tests | tags + grepInvert in config |
| storageState login, .env, .env.example | setup/auth.setup.js |
| Part A journey | tests/part-a/menu-ui.spec.js |
| Broken images | utils/imageValidator.js |
| Horizontal overflow | utils/overflowValidator.js |
| Console and network | utils/networkMonitor.js |
| Screenshots | utils/screenshotHelper.js |
| UI issue log with screenshots | UI-ISSUE-LOG.md, evidence/screenshots/ |
| Part B | tests/part-b/cart.spec.js |
| Edge cases | tests/edge-cases/cart-edge-cases.spec.js |
| No waitForTimeout | all files |
| HTML report, screenshot on failure, trace on retry | playwright.config.js |
| Single worker | playwright.config.js |
