// Shared by all design forms. Keep CSS2 axes and tuples in numeric order.
window.fontMetadata = fallbackFontMetadata;
window.fontCatalog = Object.keys(fallbackFontMetadata);
window.googleFontsUrl = function (families) {
  const requests = [...new Set(families)].map((family) => {
    const metadata = window.fontMetadata[family];
    // Incomplete text entry is handled by the form validator; keep preview updates running.
    if (!metadata) return `family=${encodeURIComponent(family).replaceAll('%20', '+')}`;
    const variants = metadata.variants;
    const weights = (italic) => [...new Set(variants.filter((style) => style.endsWith('italic') === italic).map((style) => parseInt(style)))].sort((a, b) => a - b);
    const normal = weights(false), italic = weights(true);
    const axis = metadata.axes.find((axis) => axis.tag === 'wght');
    const range = axis ? (axis.start === axis.end ? String(axis.start) : `${axis.start}..${axis.end}`) : null;
    const name = encodeURIComponent(family).replaceAll('%20', '+');
    if (italic.length) {
      const tuples = [...(range && normal.length ? [`0,${range}`] : normal.map((weight) => `0,${weight}`)), ...(range ? [`1,${range}`] : italic.map((weight) => `1,${weight}`))];
      return `family=${name}:ital,wght@${tuples.join(';')}`;
    }
    return `family=${name}:wght@${range || normal.join(';')}`;
  });
  return 'https://fonts.googleapis.com/css2?' + requests.join('&') + '&display=swap';
};
fetch('fonts.json')
  .then((response) => response.ok ? response.json() : Promise.reject())
  .then((catalog) => {
    // Keep the bundled metadata if an older deployment supplies a names-only catalog.
    if (!Object.values(catalog).every((font) => Array.isArray(font.variants) && Array.isArray(font.axes))) return;
    window.fontMetadata = catalog;
    window.fontCatalog = Object.keys(catalog).sort((a, b) => a.localeCompare(b));
  })
  .catch(() => {})
  .finally(() => window.dispatchEvent(new Event('fontcatalogready')));
