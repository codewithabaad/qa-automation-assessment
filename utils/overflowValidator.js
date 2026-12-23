// extraWidth > 0 means horizontal scroll; elements inside scroll containers (carousels) are ignored
async function findHorizontalOverflow(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const clips = (element) => ['hidden', 'clip'].includes(getComputedStyle(element).overflowX);
    const viewportWidth = root.clientWidth;
    const extraWidth = clips(root) || clips(document.body) ? 0 : Math.max(root.scrollWidth, document.body.scrollWidth) - viewportWidth;

    const insideScroller = (element) => {
      for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(parent).overflowX)) return true;
      }
      return false;
    };

    const causes =
      extraWidth > 0
        ? [...document.body.querySelectorAll('*')]
            .filter((element) => {
              const box = element.getBoundingClientRect();
              return box.width > 0 && (box.right > viewportWidth + 1 || box.left < -1) && !insideScroller(element);
            })
            .slice(0, 10)
            .map((element) => ({
              tag: element.tagName.toLowerCase(),
              className: String(element.className).slice(0, 80),
              text: element.textContent.trim().slice(0, 40),
              right: Math.round(element.getBoundingClientRect().right),
            }))
        : [];
    return { viewportWidth, extraWidth, causes };
  });
}

module.exports = { findHorizontalOverflow };
