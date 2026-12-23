const { expect } = require('@playwright/test');
const { saveScreenshot, viewportLabel, toFileName } = require('./screenshotHelper');

async function readImages(scope) {
  return scope.locator('img').evaluateAll((images) =>
    images
      .map((img, index) => {
        const box = img.getBoundingClientRect();
        let state = 'loaded';
        if (!img.complete) state = 'still loading';
        else if (img.naturalWidth === 0) state = 'broken';
        const visible = box.width > 1 && box.height > 1 && getComputedStyle(img).visibility !== 'hidden';
        return { index, visible, state, alt: img.alt, src: img.currentSrc || img.src };
      })
      .filter((image) => image.visible),
  );
}

// soft assert; waits for images still loading before calling them broken.
// scroll the section into view first so lazy images start loading
async function expectImagesToLoad(scope, testInfo, where) {
  let images = [];
  await expect
    .poll(async () => {
      images = await readImages(scope);
      return images.filter((image) => image.state === 'still loading').length;
    })
    .toBe(0)
    .catch(() => {}); // anything still loading is reported below

  const page = 'page' in scope ? scope.page() : scope;
  const failures = images
    .filter((image) => image.state !== 'loaded')
    .map(({ index, state, alt, src }) => ({ index, page: page.url(), viewport: viewportLabel(testInfo), where, state, alt, src }));

  for (const [number, failure] of failures.entries()) {
    await saveScreenshot(scope.locator('img').nth(failure.index), testInfo, `broken-image-${toFileName(where)}-${number + 1}`).catch(() => {});
  }
  if (failures.length) {
    await testInfo.attach(`broken-images-${toFileName(where)}.json`, { body: JSON.stringify(failures, null, 2), contentType: 'application/json' });
  }
  expect.soft(failures, `images that did not load in ${where}`).toEqual([]);
}

module.exports = { expectImagesToLoad };
