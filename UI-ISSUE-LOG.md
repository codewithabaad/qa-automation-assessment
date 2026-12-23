# UI Issue Log

Site: https://www.broadwaypizza.com.pk
Browser: Chromium, logged out, Pickup at Johar Town-LHR (Lahore)

Screen sizes: desktop screenshots are 1040x992 and mobile screenshots are 500x844 (the smallest width the browser allowed). Issues from the automated runs at 1366x768 and 390x844 will be added after checking them.

Detection:
- Manual/Visual: seen on the page.
- Manual/Accessibility: found in the accessibility tree (the button names and roles a screen reader uses). Not visible on screen.

| ID | Page / Section | Viewport | Description | Severity | Steps to reproduce | Expected | Actual | Screenshot | Detection |
|---|---|---|---|---|---|---|---|---|---|
| UI-01 | My Account (/account) | Desktop 1040x992 | Account page opens without login and shows dummy member data | High | 1. Log out. 2. Open /account | Redirect to login | Shows "Guest User", "Gold Member", 1,250 points, Fav item "Cheesy Wedding", Logout and Delete My Account buttons | evidence/screenshots/desktop/issue-UI-01-07-account-signed-out.png | Manual/Visual |
| UI-02 | Pickup outlet - city list | Desktop 1040x992 | Islamabad is listed twice | Low | 1. Select Pickup. 2. Click City | Each city once | Two "Islamabad" entries | evidence/screenshots/desktop/issue-UI-02-03-city-list.png | Manual/Visual |
| UI-03 | Pickup outlet - city list | Desktop 1040x992 | City list is not a dialog and its close button has no name | Low | Same as UI-02, inspect accessibility tree | Named dialog, close button named "Close" | No dialog role, close (X) button has no name | evidence/screenshots/desktop/issue-UI-02-03-city-list.png | Manual/Accessibility |
| UI-04 | Order pop-up, outlet picker | Desktop 1040x992 | "Open 24/7" badge shown while outlets have opening times | Medium | 1. Open site with no saved location. 2. Pickup > Lahore | Same timing info everywhere | Pop-up and footer say "Open 24/7", outlets show "(Open at 11 AM)", "(Open at 12 PM)" | evidence/screenshots/desktop/issue-UI-04a-popup-open-24-7.png, evidence/screenshots/desktop/issue-UI-04b-outlet-hours.png | Manual/Visual |
| UI-05 | Pickup outlet picker - footer | Desktop 1040x992 | Pickup picker shows delivery time | Low | Select Pickup | Pickup info | Footer says "30 min delivery" | evidence/screenshots/desktop/issue-UI-05-pickup-30-min-delivery.png | Manual/Visual |
| UI-06 | Cart - bill details | Desktop 1040x992 | Delivery fee row shown on a Pickup order | Low | Add an item with Pickup selected, open cart | No delivery fee row | "Delivery fee: Free" | evidence/screenshots/desktop/issue-UI-06-08-cart-bill.png | Manual/Visual |
| UI-07 | My Account - header | Mobile 500x844 | Header buttons have no names on small screens, Logout is icon only | Medium | Open /account at 500px width | Back, notifications and logout buttons named | All three buttons unnamed | evidence/screenshots/mobile/issue-UI-07-account-header-500px.png | Manual/Accessibility |
| UI-08 | Cart - Complete your meal | Desktop 1040x992 | Suggested item names cut off | Low | Add an item, open cart | Full name | "Garlic Breads..." | evidence/screenshots/desktop/issue-UI-06-08-cart-bill.png | Manual/Visual |
| UI-09 | Home - promotion banner | Mobile 500x844 | Banner has no named controls on small screens | Low | Open home page at 500px width, inspect accessibility tree | "Promotions" region with Previous / Next / Go to promotion buttons (as on desktop) | No region, no named buttons | evidence/screenshots/mobile/issue-UI-09-banner-500px.png | Manual/Accessibility |
| UI-10 | Header - selected outlet | Desktop 1040x992 | Outlet name cut off in header | Low | Select Pickup at Johar Town-LHR | Full outlet name | "Johar Town-LHR (Ope..." | evidence/screenshots/desktop/issue-UI-10-outlet-name-cut.png | Manual/Visual |
| UI-11 | Product pop-up - image | Desktop 1040x992 | Product image cropped, text on image cut | Low | Open "Wow Small Pizza" | Full image | "SMALL PIZZA + DRIN..." cut at both sides | evidence/screenshots/desktop/issue-UI-11-product-image-cropped.png | Manual/Visual |

No broken images, horizontal scroll or console errors were seen during the manual check.
