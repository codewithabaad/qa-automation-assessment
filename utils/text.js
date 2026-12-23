/** "Rs. 1,347" -> 1347 */
function toRupees(text) {
  const match = String(text).match(/Rs\.?\s*([\d,]+)/i);
  if (!match) throw new Error(`No rupee amount in "${text}"`);
  return Number(match[1].replace(/,/g, ''));
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// accessible name from the aria snapshot
async function accessibleName(locator) {
  const match = (await locator.ariaSnapshot()).match(/^- \w+ "(.*?)"/);
  return match ? match[1] : '';
}

module.exports = { toRupees, escapeRegExp, accessibleName };
