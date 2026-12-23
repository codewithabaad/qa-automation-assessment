const path = require('path');

// e.g. "mobile-390x844"
function viewportLabel(testInfo) {
  const { width, height } = testInfo.project.use.viewport;
  return `${testInfo.project.name}-${width}x${height}`;
}

// "Family Deals | Kids Meal" -> "family-deals-kids-meal"
function toFileName(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// saves to evidence/screenshots/<project>/ and attaches to the report
async function saveScreenshot(target, testInfo, name) {
  const fileName = `${viewportLabel(testInfo)}-${name}.png`;
  const filePath = path.join(testInfo.config.metadata.evidenceDir, 'screenshots', testInfo.project.name, fileName);
  await target.screenshot({ path: filePath });
  await testInfo.attach(fileName, { path: filePath, contentType: 'image/png' });
  return filePath;
}

module.exports = { viewportLabel, toFileName, saveScreenshot };
