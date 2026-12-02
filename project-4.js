/* Project 4 is build-free. The form record drives CSS, Markdown, and Figma exports. */
'use strict';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const typeSteps = { xs: -2, sm: -1, md: 0, lg: 1, xl: 2, xxl: 3, xxxl: 4 };
const spaceSteps = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
const familyNames = { primary: 'Primary', secondary: 'Secondary', action: 'Action', accent: 'Accent', neutral: 'Neutral', brand: 'Brand' };
const greyscale = { 'greyscale-100': '#FFFFFF', 'greyscale-200': '#E0E0E0', 'greyscale-300': '#C0C0C0', 'greyscale-400': '#A0A0A0', 'greyscale-500': '#808080', 'greyscale-600': '#606060', 'greyscale-700': '#404040', 'greyscale-800': '#202020', 'greyscale-900': '#000000' };
const roleGroups = {
  'Page and alternate section colors': {
    'primary-background': ['Page background', 'neutral-seed'], 'primary-text': ['Body text', 'primary-seed'],
    'alternate-background': ['Alternate background', 'secondary-seed'], 'alternate-text': ['Alternate body text', 'secondary-contrast']
  },
  'Links': {
    action: ['Page link', 'action-seed'], 'action-hover': ['Page link hover', 'action-600'],
    'alternate-action': ['Alternate link', 'action-600'], 'alternate-action-hover': ['Alternate link hover', 'action-700']
  },
  'Focus indicator': { 'focus-ring': ['Focus indicator color', 'accent-600'] },
  'Button': {
    'button-background': ['Background', 'action-seed'], 'button-text': ['Text', 'greyscale-100'],
    'button-hover-background': ['Hover background', 'action-600'], 'button-hover-text': ['Hover text', 'greyscale-100'],
  },
  'Navigation': {
    'nav-background': ['Background', '@primary-background'], 'nav-text': ['Link text', '@action'],
    'nav-hover': ['Hover text', '@action-hover'], 'nav-current': ['Current-page text', 'neutral-700']
  },
  'Card': {
    'card-background': ['Background', 'accent-seed'], 'card-text': ['Text', '@primary-text'],
    'card-border': ['Border color', 'neutral-400']
  },
  'Icon': { 'icon-color': ['Icon beside text', '@primary-text'] }
};
const roleDefinitions = Object.assign({}, ...Object.values(roleGroups));
const inheritedRoles = ['primary-background', 'primary-text', 'alternate-background', 'alternate-text', 'action', 'action-hover'];
const cookiePrefix = 'mmp240-p4-';
let palette = {};
let files = {};
let exportValid = true;
let previewUrl = '';
let importSequence = 0;
let validationSignature = '';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function round(value, places = 5) { return Number(value.toFixed(places)); }
function stepName(key) { return ({ xxl: '2xl', xxxl: '3xl' })[key] || key; }
function hexChannels(hex) { return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); }
function linearChannel(value) { return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4; }
function luminance(hex) { return hexChannels(hex).map(linearChannel).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0); }
function contrast(first, second) {
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}
// OKLab conversion supports hue-preserving OKLCH shade generation.
function toOklab(hex) {
  const [r, g, b] = hexChannels(hex).map(linearChannel);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function linearRgbFromOklab([lightness, a, b]) {
  const l = (lightness + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (lightness - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (lightness - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
function fromOklab(lab) {
  return '#' + linearRgbFromOklab(lab).map((value) => {
    const channel = value <= .0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - .055;
    return Math.round(Math.max(0, Math.min(1, channel)) * 255).toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}
// Reduce chroma only as far as needed to fit sRGB, retaining hue and lightness.
function shadeHex(lightness, a, b) {
  const inGamut = (factor) => linearRgbFromOklab([lightness, a * factor, b * factor]).every((value) => value >= -0.000001 && value <= 1.000001);
  if (inGamut(1)) return fromOklab([lightness, a, b]);
  let lower = 0;
  let upper = 1;
  for (let iteration = 0; iteration < 24; iteration++) {
    const middle = (lower + upper) / 2;
    if (inGamut(middle)) lower = middle;
    else upper = middle;
  }
  return fromOklab([lightness, a * lower, b * lower]);
}
function shadeScale(seed) {
  const lab = toOklab(seed);
  const seedIndex = Math.max(0, Math.min(8, Math.round((1 - lab[0]) * 8)));
  // Very light/dark seeds expand the range enough to preserve their exact value.
  const lightEnd = Math.max(.92, lab[0] + (1 - lab[0]) * .45);
  const darkEnd = Math.min(.35, lab[0] * .7);
  const shades = {};
  for (let i = 0; i < 9; i++) {
    if (i === seedIndex) {
      shades[(i + 1) * 100] = seed.toUpperCase();
      continue;
    }
    const lighter = i < seedIndex;
    const fraction = lighter ? (seedIndex - i) / seedIndex : (i - seedIndex) / (8 - seedIndex);
    const lightness = lab[0] + ((lighter ? lightEnd : darkEnd) - lab[0]) * fraction;
    // Scaling a and b together retains hue and adjusts OKLCH chroma.
    const chromaFactor = 1 - (lighter ? .3 : .1) * fraction;
    shades[(i + 1) * 100] = shadeHex(lightness, lab[1] * chromaFactor, lab[2] * chromaFactor);
  }
  return { shades, seedStep: (seedIndex + 1) * 100 };
}
function createPalette(fields) {
  const result = { ...greyscale };
  for (const family of Object.keys(familyNames)) {
    const scale = shadeScale(fields[family + 'Seed']);
    for (const [step, value] of Object.entries(scale.shades)) result[`${family}-${step}`] = value;
  }
  for (const color of additionalColors) result[color.name] = color.value;
  for (const family of Object.keys(familyNames)) {
    const saved = importedShades[family];
    if (saved?.seed.toUpperCase() === fields[family + 'Seed'].toUpperCase()) {
      for (const [step, value] of Object.entries(saved.values)) result[`${family}-${step}`] = value;
    }
  }
  return result;
}
function resolveRole(role, fields, colors) {
  if (role === 'card-heading') return resolveRole('card-text', fields, colors);
  const choice = fields[`role-${role}`];
  return choice.startsWith('@') ? colors[fields[`role-${choice.slice(1)}`]] : colors[choice];
}
function numberedChoice(choice, fields) {
  if (choice === 'white') return 'greyscale-100';
  if (choice === 'black') return 'greyscale-900';
  if (choice === 'secondary-contrast') {
    const step = shadeScale(fields.secondarySeed).seedStep;
    return `greyscale-${step <= 500 ? step + 400 : step - 400}`;
  }
  if (typeof choice === 'string' && choice.endsWith('-seed')) {
    const family = choice.slice(0, -5);
    if (familyNames[family] && /^#[\da-f]{6}$/i.test(fields[family + 'Seed'])) return `${family}-${shadeScale(fields[family + 'Seed']).seedStep}`;
  }
  return choice;
}
function roleCssValue(choice) { return `var(--${choice.replace(/^@/, '')})`; }
function snapshot() {
  return Object.fromEntries([...$('#choices').elements].filter((field) => field.name).map((field) => [field.name, field.type === 'checkbox' ? field.checked : field.value]));
}
function migrateIconFields(fields) {
  const source = typeof fields.iconSource === 'string' ? fields.iconSource.trim() : '';
  const url = (source.match(/https?:\/\/[^\s<>"`]+/i)?.[0] || '').replace(/[),.;\]]+$/, '');
  const name = source.replace(url, '').replace(/\(\s*\)|\[\s*\]/g, '').replace(/^[\s|:;–—-]+|[\s|:;–—-]+$/g, '').trim();
  if (!Object.hasOwn(fields, 'iconName')) fields.iconName = name;
  if (!Object.hasOwn(fields, 'iconUrl')) fields.iconUrl = url;
  delete fields.iconSource;
  return fields;
}
function choicesFile(fields) { return { format: 'mmp240-design-form-choices', version: 5, project: 4, fields, context: savedContext() }; }
function validateRecord(record, extraColors = additionalColors) {
  if (record?.fields && typeof record.fields === 'object' && !Array.isArray(record.fields)) migrateIconFields(record.fields);
  if (record?.format === 'mmp240-design-form-choices' && record.project === 4 && record.version === 1 && record.fields && typeof record.fields === 'object') {
    const old = record.fields;
    const fields = { ...defaultFields };
    for (const key of Object.keys(fields)) if (Object.hasOwn(old, key)) fields[key] = old[key];
    fields.actionSeed = old.brandSeed || fields.actionSeed;
    // Preserve the previous neutral ramp for existing role assignments.
    fields.neutralSeed = old.neutralSeed || fields.neutralSeed;
    fields.typeDescription = old.typeReason || '';
    fields.componentNotes = [old.componentNotes, old.designNotes, old.navigationPlan, old.hierarchyPlan].filter(Boolean).join('\n\n');
    for (const key of Object.keys(fields).filter((key) => key.startsWith('role-'))) fields[key] = fields[key].replace(/^brand-/, 'action-');
    record = { ...record, version: 5, fields };
  }
  if (record?.format === 'mmp240-design-form-choices' && record.project === 4 && (record.version === 2 || record.version === 3 || record.version === 4) && record.fields && typeof record.fields === 'object') {
    const old = record.fields;
    const fields = { ...defaultFields };
    for (const key of Object.keys(fields)) if (Object.hasOwn(old, key)) fields[key] = old[key];
    fields.componentNotes = [old.componentNotes, old.designNotes].filter(Boolean).join('\n\n');
    record = { ...record, version: 5, fields };
  }
  if (!record || record.format !== 'mmp240-design-form-choices' || record.version !== 5 || record.project !== 4 || !record.fields || typeof record.fields !== 'object' || Array.isArray(record.fields)) {
    throw new Error('Choose a Project 4 design-form-choices.json file with a supported version.');
  }
  for (const key of ['useRadius', 'radiusSmall', 'radiusLarge']) {
    if (!Object.hasOwn(record.fields, key)) record.fields[key] = defaultFields[key];
  }
  // Earlier backups included a prose-width setting that is no longer generated.
  delete record.fields.readingWidth;
  for (const key of Object.keys(record.fields).filter((key) => key.startsWith('role-'))) {
    record.fields[key] = numberedChoice(record.fields[key], record.fields);
  }
  const controls = [...$('#choices').elements].filter((field) => field.name);
  if (Object.keys(record.fields).length !== controls.length) throw new Error('The choices file is incomplete or contains unsupported fields.');
  for (const field of controls) {
    const value = record.fields[field.name];
    if (field.type === 'checkbox') {
      if (typeof value !== 'boolean') throw new Error(`Invalid choice for ${field.name}.`);
      continue;
    }
    if (typeof value !== 'string' || value.length > (field.maxLength > 0 ? field.maxLength : 5000)) throw new Error(`Invalid choice for ${field.name}.`);
    if (field.tagName === 'SELECT' && ![...field.options].some((option) => option.value === value) && !(field.name.startsWith('role-') && extraColors.some((color) => color.name === value))) throw new Error(`Unknown option for ${field.name}.`);
    if (field.type === 'number' && value !== '' && !Number.isFinite(Number(value))) throw new Error(`Invalid number for ${field.name}.`);
  }
  return record.fields;
}
function applyFields(fields) {
  for (const field of [...$('#choices').elements].filter((element) => element.name)) {
    if (field.type === 'checkbox') field.checked = fields[field.name];
    else field.value = fields[field.name];
  }
}
function updateAdditionalColor(field) {
  const row = field.closest('#additional-colors [data-color-index]');
  const key = field.dataset.colorKey;
  if (!row || !key) return false;
  const index = Number(row.dataset.colorIndex);
  const color = additionalColors[index];
  const value = field.type === 'color' ? field.value.toUpperCase() : field.value;
  if (key === 'name' && /^[a-z][a-z0-9-]*$/i.test(value)) {
    for (const role of Object.keys(roleDefinitions)) {
      const select = $(`#role-${role}`);
      if (select.value === color.name) select.selectedOptions[0].value = value;
    }
  }
  color[key] = value;
  if (key === 'value') {
    if (field.type === 'color') $(`#extra-value-${index}`).value = value;
    if (/^#[\da-f]{6}$/i.test(value)) {
      const picker = $(`#extra-value-${index}-picker`);
      picker.value = value;
      picker.style.backgroundColor = value;
    }
  }
  update();
  saveCookies(snapshot());
  return true;
}
function validateDesign(fields) {
  const errors = new Map();
  const add = (fieldId, message, label) => {
    const field = document.getElementById(fieldId);
    const section = field?.closest('fieldset')?.querySelector('legend')?.textContent.trim();
    const endpoint = field?.closest('.endpoint-fields section')?.querySelector('h3')?.textContent.trim();
    const fieldLabel = label || document.querySelector(`label[for="${fieldId}"]`)?.textContent.trim() || fieldId;
    errors.set(fieldId, { fieldId, label: [section, endpoint, fieldLabel].filter(Boolean).join(' → '), message });
    field?.setAttribute('aria-invalid', 'true');
    field?.setAttribute('aria-errormessage', `preview-error-${fieldId}`);
  };
  for (const field of new Set([...$('#choices').elements, ...$('[data-project="4"]').querySelectorAll('[aria-errormessage^="preview-error-"]')])) {
    field.setAttribute('aria-invalid', 'false');
    field.removeAttribute('aria-errormessage');
  }
  for (const field of [...$('#choices').elements].filter((element) => element.name && element.type !== 'checkbox')) {
    if (field.checkValidity()) continue;
    const validity = field.validity;
    if (field.classList.contains('hex')) add(field.id, 'Enter # followed by six hexadecimal digits, for example #1A1C1E.', `${familyNames[field.name.replace('Seed', '')]} seed color`);
    else if (validity.valueMissing) add(field.id, 'Enter a value.');
    else if (validity.badInput) add(field.id, 'Enter a valid number.');
    else if (validity.typeMismatch && field.type === 'url') add(field.id, 'Enter a complete URL, for example https://example.com/icons.');
    else if (validity.rangeUnderflow) add(field.id, `Enter a value of at least ${field.min}.`);
    else if (validity.rangeOverflow) add(field.id, `Enter a value no greater than ${field.max}.`);
    else if (validity.stepMismatch) add(field.id, `Enter a value in steps of ${field.step}.`);
    else add(field.id, field.validationMessage || 'Check this value.');
  }
  for (const name of ['bodyFont', 'headingFont']) {
    if (!window.fontCatalog.includes(fields[name])) add(name, 'Type part of a font name, then choose a matching font from the suggestions.');
  }
  if (Number(fields.maxWidth) <= Number(fields.minWidth)) add('reset-design', 'In design.md, set maxWidth greater than minWidth, or use Reset to restore the defaults.', 'Typography screen width endpoints');
  if (fields.useShadow && !CSS.supports('box-shadow', shadowValue(fields.shadowValue))) add('shadowValue', 'Enter a valid box-shadow value, for example 0px 8px 24px rgba(149, 157, 165, 0.2).');
  for (const problem of additionalColorProblems(additionalColors)) {
    const id = problem.index === undefined ? 'additional-colors' : `extra-${problem.key}-${problem.index}`;
    add(id, problem.message, `Additional color ${problem.index === undefined ? '' : problem.index + 1} ${problem.key === 'name' ? 'CSS variable name' : 'hex value'}`.trim());
  }
  return [...errors.values()];
}
function renderValidationErrors(errors) {
  $('#errors').hidden = errors.length === 0;
  $('#preview-notice').hidden = errors.length === 0;
  // A field's blur/change event can run between pointer-down and click on an error link.
  // Preserve unchanged links so that the user's click (and keyboard focus) is not lost.
  const signature = JSON.stringify([errors, Boolean($('#preview').srcdoc)]);
  if (signature === validationSignature) return;
  validationSignature = signature;
  const list = (prefix) => `<ul>${errors.map((error) => `<li id="${prefix}-error-${escapeHtml(error.fieldId)}"><a href="#${escapeHtml(error.fieldId)}" data-error-field="${escapeHtml(error.fieldId)}">${escapeHtml(error.label)}</a>: ${escapeHtml(error.message)}</li>`).join('')}</ul>`;
  $('#errors').innerHTML = errors.length ? `<strong>Fix these fields before exporting design files</strong>${list('export')}` : '';
  const message = $('#preview').srcdoc ? 'The preview shows the last valid design.' : 'The preview will appear after these errors are fixed.';
  $('#preview-notice').innerHTML = errors.length ? `<p>${message} Fix the following fields to update it:</p>${list('preview')}` : '';
}
function designValues(fields) {
  const numbers = ['rootSize', 'wideRootSize', 'minWidth', 'maxWidth', 'typeScale', 'wideTypeScale', 'lineHeight', 'headingLineHeight', 'bodyWeight', 'headingWeight', 'space', 'pageWidth', 'gridGap', 'contentPadding', 'wideContentPadding', 'sectionSpacing', 'wideSectionSpacing', 'borderWidth', 'radiusSmall', 'radiusLarge'];
  return { ...fields, useNavigation: true, useButton: true, useCard: true, ...Object.fromEntries(numbers.map((key) => [key, Number(fields[key])])) };
}
function typeEndpoints(design, key) {
  const step = typeSteps[key];
  return [design.rootSize * design.typeScale ** step, design.wideRootSize * design.wideTypeScale ** step];
}
function rootClamp(design) {
  if (design.rootSize === design.wideRootSize) return `${design.rootSize}px`;
  const slope = (design.wideRootSize - design.rootSize) / (design.maxWidth - design.minWidth);
  return `clamp(${Math.min(design.rootSize, design.wideRootSize)}px, calc(${round(design.rootSize - slope * design.minWidth)}px ${slope < 0 ? '-' : '+'} ${round(Math.abs(slope * 100))}vw), ${Math.max(design.rootSize, design.wideRootSize)}px)`;
}
// Solve target(w) = remCoefficient * root(w) + viewportCoefficient * w.
// This accounts for the root's own fluid growth, including descending small-text steps.
function fluidRem(design, narrowPx, widePx) {
  const q1 = narrowPx / design.rootSize, q2 = widePx / design.wideRootSize;
  if (Math.abs(q1 - q2) < .000001) return `${round(q1)}rem`;
  const rootSlope = (design.wideRootSize - design.rootSize) / (design.maxWidth - design.minWidth);
  const rootIntercept = design.rootSize - rootSlope * design.minWidth;
  const slope = (widePx - narrowPx) / (design.maxWidth - design.minWidth);
  if (rootIntercept < 1) {
    // With a small or negative root intercept, use a constant correction.
    // This stays stable and preserves endpoint sizes outside the fluid range.
    const coefficient = slope / rootSlope;
    const correction = narrowPx - coefficient * design.rootSize;
    return `clamp(${round(Math.min(q1, q2))}rem, calc(${round(coefficient)}rem ${correction < 0 ? '-' : '+'} ${round(Math.abs(correction))}px), ${round(Math.max(q1, q2))}rem)`;
  }
  const coefficient = (narrowPx - slope * design.minWidth) / rootIntercept;
  const viewport = (slope - coefficient * rootSlope) * 100;
  return `clamp(${round(Math.min(q1, q2))}rem, calc(${round(coefficient)}rem ${viewport < 0 ? '-' : '+'} ${round(Math.abs(viewport))}vw), ${round(Math.max(q1, q2))}rem)`;
}
function fontUrl(design) {
  return window.googleFontsUrl([design.bodyFont, design.headingFont]);
}
function shadowValue(value) { return value.trim().replace(/^box-shadow\s*:\s*/i, '').replace(/;$/, ''); }
const shadowPresets = { light: 'rgba(149, 157, 165, 0.2) 0px 8px 24px', medium: 'rgba(0, 0, 0, 0.35) 0px 5px 15px', heavy: 'rgb(38, 57, 77) 0px 20px 30px -10px' };
function fontStack(family) { return `${JSON.stringify(family)}, sans-serif`; }
function css(design, colors) {
  const typeTokens = Object.keys(typeSteps).map((key) => `  --text-size-${stepName(key)}: ${fluidRem(design, ...typeEndpoints(design, key))};`).join('\n');
  const card = design.useCard ? `\n.card {\n  color: var(--card-text);\n  background: var(--card-background);\n  border: var(--border-width) var(--border-style) var(--border-color);\n  box-shadow: var(--box-shadow);\n  border-radius: var(--radius-large);\n  padding: var(--content-padding);\n}\n.card:has(> img) { padding: 0; overflow: hidden; }\n.card > img { display: block; width: 100%; height: auto; }\n.card-content { padding: var(--content-padding); }\n.card h2, .card h3 { color: var(--card-heading); }\n.card a { color: var(--alternate-action); }\n.card a:hover { color: var(--alternate-action-hover); }\n` : '';
  const button = design.useButton ? `\nbutton, .button {\n  display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2);\n  font: inherit; padding: var(--space-3) var(--space-4);\n  color: var(--button-text); background: var(--button-background); border: var(--border-width) var(--border-style) var(--border-color);\n  border-radius: var(--radius-small);\n  text-decoration: none; cursor: pointer;\n}\nbutton:hover, .button:hover { color: var(--button-hover-text); background: var(--button-hover-background); }\n` : '';
  const navigation = design.useNavigation ? `\n.site-nav { display: flex; flex-wrap: wrap; gap: var(--space-4); padding: var(--space-4); background: var(--nav-background); }\n.site-title { color: var(--brand-${shadeScale(design.brandSeed).seedStep}); font-family: var(--headings-family); font-weight: var(--headings-weight); margin-inline-end: auto; }\n.site-nav a { color: var(--nav-text); }\n.site-nav a:hover { color: var(--nav-hover); }\n.site-nav [aria-current="page"] { color: var(--nav-current); font-weight: var(--headings-weight); text-decoration-thickness: .18em; }\n` : '';
  return `@import url("${fontUrl(design)}");

/* Project 4 design system. Load tokens.css before style.css. */
:root {
  /* Palette swatches */
${Object.entries(colors).map(([name, value]) => `  --${name}: ${value};`).join('\n')}

  /* Colors assigned to uses */
  --card-heading: var(--card-text);
${Object.keys(roleDefinitions).map((role) => `  --${role}: ${roleCssValue(design[`role-${role}`])};`).join('\n')}

  /* Elevation and depth */
  --box-shadow: ${design.useShadow ? shadowValue(design.shadowValue) : 'none'};
  --border-width: ${design.useBorder ? design.borderWidth : 0}px;
  --border-style: ${design.borderStyle};
  --border-color: var(--card-border);
  --radius-small: ${design.useRadius ? design.radiusSmall : 0}px;
  --radius-large: ${design.useRadius ? design.radiusLarge : 0}px;

  /* Typography */
${typeTokens}
  --base-family: ${fontStack(design.bodyFont)};
  --headings-family: ${fontStack(design.headingFont)};
  --base-weight: ${design.bodyWeight};
  --headings-weight: ${design.headingWeight};
  --line-height-base: ${design.lineHeight};
  --line-height-headings: ${design.headingLineHeight};

  /* Spacing and layout. Rem sizes follow the html base. */
  --space-unit: ${round(design.space / design.rootSize)}rem;
${spaceSteps.map((step) => `  --space-${step}: calc(var(--space-unit) * ${step});`).join('\n')}
  --page-width: ${design.pageWidth}px;
  --grid-gap: var(--space-${design.gridGap});
  --content-padding: ${fluidRem(design, design.contentPadding * design.space, design.wideContentPadding * design.space * design.wideRootSize / design.rootSize)};
  --section-spacing: ${fluidRem(design, design.sectionSpacing * design.space, design.wideSectionSpacing * design.space * design.wideRootSize / design.rootSize)};
}

/* Root interpolation from ${design.minWidth}px to ${design.maxWidth}px. */
html { font-size: ${rootClamp(design)}; }
* { box-sizing: border-box; }
body { margin: 0; font-family: var(--base-family); font-weight: var(--base-weight); font-size: var(--text-size-md); line-height: var(--line-height-base); color: var(--primary-text); background: var(--primary-background); overflow-wrap: anywhere; }
h1, h2, h3, h4, h5, h6 { font-family: var(--headings-family); font-weight: var(--headings-weight); line-height: var(--line-height-headings); margin-block: 0 var(--space-4); }
${headingTags.map((tag) => `${tag} { font-size: var(--text-size-${stepName(design[tag])}); }`).join('\n')}
small { font-size: var(--text-size-sm); }
p, ul, ol { margin-block: 0 var(--space-4); }
a { color: var(--action); text-decoration: underline; text-underline-offset: .18em; }
a:hover { color: var(--action-hover); }
:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 4px; }
.container { width: 100%; max-width: var(--page-width); padding-inline: var(--content-padding); margin-inline: auto; }
.design-section { padding-block: var(--section-spacing); }
.site-footer { border-top: 1px solid var(--border-color); margin-block-start: var(--section-spacing); padding: var(--content-padding); }
.alternate { color: var(--alternate-text); background: var(--alternate-background); }
.alternate a { color: var(--alternate-action); }
.alternate a:hover { color: var(--alternate-action-hover); }
${navigation}${button}${card}
${design.iconLibrary !== 'none' ? '.icon { width: 1em; height: 1em; color: var(--icon-color); vertical-align: -.125em; flex: 0 0 auto; } button .icon, .button .icon { color: inherit; }\n' : ''}`;
}
function contrastChecks(design, colors) {
  const pairs = [
    ['primary-text', 'primary-background', 'Body text', 7], ['alternate-text', 'alternate-background', 'Alternate body text', 7],
    ['action', 'primary-background', 'Page link', 4.5], ['action-hover', 'primary-background', 'Page link hover', 4.5],
    ['alternate-action', 'alternate-background', 'Alternate link', 4.5], ['alternate-action-hover', 'alternate-background', 'Alternate link hover', 4.5]
  ];
  if (design.useButton) pairs.push(['button-text', 'button-background', 'Button text', 4.5], ['button-hover-text', 'button-hover-background', 'Button text on hover', 4.5]);
  if (design.useNavigation) pairs.push(['nav-text', 'nav-background', 'Navigation link', 4.5], ['nav-hover', 'nav-background', 'Navigation hover', 4.5], ['nav-current', 'nav-background', 'Current-page link', 4.5]);
  if (design.useCard) pairs.push(['card-text', 'card-background', 'Card body text', 7], ['card-heading', 'card-background', 'Card heading', 4.5], ['alternate-action', 'card-background', 'Card link', 4.5], ['alternate-action-hover', 'card-background', 'Card link hover', 4.5]);
  const focusSurfaces = ['primary-background', 'alternate-background'];
  if (design.useNavigation) focusSurfaces.push('nav-background');
  if (design.useCard) focusSurfaces.push('card-background');
  for (const background of focusSurfaces) pairs.push(['focus-ring', background, `Focus indicator on ${background}`, 3]);
  if (design.iconLibrary !== 'none') pairs.push(['icon-color', 'primary-background', 'Meaningful icon on page', 3]);
  return pairs.map(([foreground, background, label, target]) => {
    const ratio = contrast(resolveRole(foreground, design, colors), resolveRole(background, design, colors));
    return { label, ratio, target, pass: target === 4.5 ? ratio > target : ratio >= target };
  });
}
// Let the browser resolve CSS colors, relative lengths, calc(), and token references.
// This isolated document uses the exported CSS at the selected endpoint, not the form's styles.
let shadowTokenFrame;
function figmaShadow(design, colors, endpoint) {
  const empty = { x: 0, y: 0, blur: 0, spread: 0, alpha: 0, hex: '#000000', components: [0, 0, 0], note: 'No shadow' };
  if (!design.useShadow || shadowValue(design.shadowValue).toLowerCase() === 'none') return empty;
  if (!shadowTokenFrame) {
    shadowTokenFrame = document.createElement('iframe');
    shadowTokenFrame.title = 'Shadow token calculation';
    shadowTokenFrame.setAttribute('aria-hidden', 'true');
    shadowTokenFrame.tabIndex = -1;
    shadowTokenFrame.style.cssText = 'position:absolute;left:-100000px;top:0;height:800px;border:0;visibility:hidden;pointer-events:none';
    document.body.append(shadowTokenFrame);
    const doc = shadowTokenFrame.contentDocument;
    doc.head.append(doc.createElement('style'));
    const probe = doc.createElement('div');
    probe.className = 'card';
    doc.body.append(probe);
  }
  const wide = endpoint === 'wide';
  shadowTokenFrame.style.width = (wide ? design.maxWidth : design.minWidth) + 'px';
  const doc = shadowTokenFrame.contentDocument;
  doc.querySelector('style').textContent = css(design, colors).replace(/^@import[^\n]*\n/, '') +
    `\nhtml { font-size: ${wide ? design.wideRootSize : design.rootSize}px !important; }`;
  const probe = doc.querySelector('.card');
  probe.style.boxShadow = shadowValue(design.shadowValue);
  const resolved = shadowTokenFrame.contentWindow.getComputedStyle(probe).boxShadow;
  if (resolved === 'none') return { ...empty, note: 'Shadow resolves to none (including unresolved CSS variables)' };
  // Commas inside rgb()/color() are part of the color, not shadow separators.
  const layers = cssShadowParts(resolved, ',');
  const parts = cssShadowParts(layers[0], ' ');
  const lengths = parts.filter((part) => /^-?(?:\d*\.)?\d+(?:e[+-]?\d+)?px$/i.test(part)).map(parseFloat);
  const color = parts.find((part) => part !== 'inset' && !/^-?(?:\d*\.)?\d+(?:e[+-]?\d+)?px$/i.test(part));
  if (lengths.length < 2 || !color) return { ...empty, note: 'Shadow could not be represented as a Figma drop shadow' };
  // Canvas normalizes named, HSL, hex, wide-gamut, and modern CSS colors to sRGB.
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.fillStyle = color;
  // Draw opaque to avoid premultiplied-alpha rounding changing RGB channels.
  const opaque = `color(from ${color} srgb r g b / 1)`;
  const opaqueSupported = CSS.supports('color', opaque);
  if (opaqueSupported) context.fillStyle = opaque;
  context.fillRect(0, 0, 1, 1);
  const rgba = context.getImageData(0, 0, 1, 1).data;
  // Read alpha from the computed color when possible, avoiding 8-bit canvas rounding.
  const alphaMatch = color.match(/\/\s*([\d.]+)(%)?\s*\)$/) || color.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)(%)?\s*\)$/i);
  const alpha = alphaMatch ? Math.min(1, Math.max(0, Number(alphaMatch[1]) / (alphaMatch[2] ? 100 : 1))) : (opaqueSupported ? 1 : rgba[3] / 255);
  const rgbMatch = color.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]|\))/i);
  const channels = rgbMatch ? rgbMatch.slice(1, 4).map((v) => Math.round(Number(v))) : [...rgba].slice(0, 3);
  const note = ['First CSS shadow', ...(layers.length > 1 ? ['additional shadows omitted'] : []), ...(parts.includes('inset') ? ['inset approximated as an outer drop shadow'] : [])].join('; ');
  return { x: lengths[0], y: lengths[1], blur: lengths[2] || 0, spread: lengths[3] || 0, alpha, hex: '#' + channels.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(), components: channels.map((v) => v / 255), note };
}
function cssShadowParts(value, separator) {
  const result = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '(') depth++;
    else if (value[index] === ')') depth--;
    else if (!depth && (separator === ' ' ? /\s/.test(value[index]) : value[index] === separator)) {
      const part = value.slice(start, index).trim();
      if (part) result.push(part);
      start = index + 1;
    }
  }
  const part = value.slice(start).trim();
  if (part) result.push(part);
  return result;
}
function tokenTree(design, colors, endpoint) {
  const result = {};
  function put(path, type, value, description) {
    const parts = path.split('/');
    const last = parts.pop();
    let group = result;
    for (const part of parts) group = group[part] ||= {};
    group[last] = { $type: type, $value: value, $description: description };
  }
  function colorToken(path, hex, description) { put(path, 'color', { colorSpace: 'srgb', components: hexChannels(hex), alpha: 1, hex }, description); }
  function dimension(path, value, description) { put(path, 'dimension', { value: round(value, 3), unit: 'px' }, description); }
  const wide = endpoint === 'wide';
  const root = wide ? design.wideRootSize : design.rootSize;
  const index = wide ? 1 : 0;
  const multiplier = root / design.rootSize;
  for (const [name, hex] of Object.entries(colors)) {
    const numberedPalette = /^(?:greyscale|primary|secondary|action|accent|neutral|brand)-[1-9]00$/.test(name);
    if (numberedPalette) colorToken(`palette/${name.replace('-', '/')}`, hex, name);
  }
  const existingPaths = { 'primary-text': 'text/default', 'primary-background': 'background/default', 'alternate-text': 'text/alternate', 'alternate-background': 'background/alternate', action: 'action/primary', 'action-hover': 'action/hover', 'button-text': 'text/button', 'alternate-action': 'action/alternate', 'alternate-action-hover': 'action/alternate-hover' };
  for (const role of Object.keys(roleDefinitions)) colorToken(`color/${existingPaths[role] || 'component/' + role}`, resolveRole(role, design, colors), role);
  colorToken('color/component/card-heading', resolveRole('card-text', design, colors), 'Card heading follows card text');
  put('font/family/body', 'fontFamily', design.bodyFont, 'Body family');
  put('font/family/heading', 'fontFamily', design.headingFont, 'Heading family');
  put('font/weight/body', 'number', design.bodyWeight, 'Body weight');
  put('font/weight/heading', 'number', design.headingWeight, 'Heading weight');
  dimension('font/root-size', root, `${endpoint} html size`);
  // Sizes are reusable primitives; element assignments document which primitive to use.
  // Each size can be used by body text or headings, so calculate both pixel line heights.
  for (const key of Object.keys(typeSteps)) {
    const name = stepName(key);
    const size = typeEndpoints(design, key)[index];
    dimension(`font/size/${name}`, size, `${endpoint} --text-size-${name}`);
    dimension(`font/line-height/base/${name}`, size * design.lineHeight, `${endpoint} ${name} font size × base multiplier ${design.lineHeight}`);
    dimension(`font/line-height/headings/${name}`, size * design.headingLineHeight, `${endpoint} ${name} font size × headings multiplier ${design.headingLineHeight}`);
  }
  const roles = { body: 'md', small: 'sm', ...Object.fromEntries(headingTags.map((tag) => [tag, design[tag]])) };
  for (const [role, key] of Object.entries(roles)) {
    const name = stepName(key);
    const size = typeEndpoints(design, key)[index];
    const lineHeight = size * (headingTags.includes(role) ? design.headingLineHeight : design.lineHeight);
    put(`font/element/${role}`, 'string', name, `${role} uses --text-size-${name}; bind specimens to that named size and its line height`);
    // Figma cannot bind a number to text content. Export a readable label for imported settings.
    put(`font/specimen/${role}`, 'string', `${round(size, 3)}px / ${round(lineHeight, 3)}px line height`, `${endpoint} ${role} pixel font size and line height`);
  }
  for (const step of spaceSteps) dimension(`space/${step}`, design.space * step * multiplier, `${endpoint} spacing`);
  dimension('layout/page-width', design.pageWidth, 'Maximum site width in pixels (same cap at both endpoints)');
  dimension('layout/grid-gap', design.gridGap * design.space * multiplier, 'Grid gap');
  dimension('layout/content-padding', (wide ? design.wideContentPadding : design.contentPadding) * design.space * multiplier, 'Content padding');
  dimension('layout/section-spacing', (wide ? design.wideSectionSpacing : design.sectionSpacing) * design.space * multiplier, 'Section spacing');
  dimension('effect/radius-small', design.useRadius ? design.radiusSmall : 0, 'Small border radius');
  dimension('effect/radius-large', design.useRadius ? design.radiusLarge : 0, 'Large border radius');
  dimension('effect/border-width', design.useBorder ? design.borderWidth : 0, 'Border thickness');
  colorToken('effect/border-color', resolveRole('card-border', design, colors), 'Border color selected in the form');
  put('effect/border-style', 'string', design.borderStyle, 'Border style');
  put('effect/box-shadow', 'string', design.useShadow ? shadowValue(design.shadowValue) : 'none', 'CSS box-shadow');
  const shadow = figmaShadow(design, colors, endpoint);
  dimension('effect/shadow-position-x', shadow.x, shadow.note + '; horizontal offset');
  dimension('effect/shadow-position-y', shadow.y, shadow.note + '; vertical offset');
  dimension('effect/shadow-blur', shadow.blur, shadow.note + '; blur radius');
  dimension('effect/shadow-spread', shadow.spread, shadow.note + '; spread radius');
  put('effect/shadow-alpha', 'number', round(shadow.alpha * 100, 4), shadow.note + '; opacity percentage (0–100)');
  put('effect/shadow-color', 'color', { colorSpace: 'srgb', components: shadow.components, alpha: shadow.alpha, hex: shadow.hex }, shadow.note + '; sRGB color including opacity');
  return result;
}
function specimen(design, stylesheet, state = 'default') {
  const placeholderUrl = new URL('card-placeholder.png', location.href).href;
  // Lucide icons, ISC license. See https://lucide.dev/license.
  const iconPaths = {
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>',
    book: '<path d="M12 7v14M3 3h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
  };
  const exampleIcon = (name) => {
    if (design.iconLibrary === 'heroicons') {
      const heroName = { arrow: 'arrow-right', map: 'map', book: 'book-open', compass: 'map-pin', info: 'information-circle' }[name];
      return window.heroiconsOutline[heroName].replace('<svg ', '<svg class="icon" focusable="false" ');
    }
    return design.iconLibrary === 'lucide' ? `<svg class="icon" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>` : '';
  };
  const icon = exampleIcon('arrow');
  const infoIcon = exampleIcon('info');
  const cards = [
    ['A reusable card', 'Use this treatment for a place, resource, or other repeated item in your project.', 'map'],
    ['Another related item', 'Consistent images, spacing, and colors make related content easy to recognize.', 'book'],
    ['One more to explore', 'Check how the cards wrap and stack as the available screen width changes.', 'compass']
  ].map(([title, description, iconName]) => `<article class="card"><img src="${escapeHtml(placeholderUrl)}" alt="" width="640" height="360"><div class="card-content"><h3>${exampleIcon(iconName)} ${title}</h3><p>${description}</p><a href="#">Read the details</a></div></article>`).join('');

  const stateCss = state === 'hover' ? '.button, button { color: var(--button-hover-text); background: var(--button-hover-background); } .site-nav a, .site-nav [aria-current] { color: var(--nav-hover); } .card a, .alternate a { color: var(--alternate-action-hover); } #intro a { color: var(--action-hover); }' : state === 'focus' ? '.button, button, .site-nav a:first-child, main a:first-of-type { outline: 3px solid var(--focus-ring); outline-offset: 4px; }' : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(design.name)} — Example</title><style>${stylesheet}</style><style>/* Specimen layout. Adapt your own Grid layout in style.css. */ .example-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: var(--grid-gap); } header { padding-block: var(--space-4); } ${stateCss}</style></head><body><header class="container">${design.useNavigation ? '<nav class="site-nav" aria-label="Example navigation"><span class="site-title">Site Title</span><a href="#" aria-current="page">Explore</a><a href="#">Details</a></nav>' : ''}</header><main class="container"><section class="design-section" id="intro"><h1>A guide to the things worth exploring</h1><p>Use this long heading to inspect wrapping and hierarchy. Paragraphs should feel comfortable to read as the screen changes. <a href="#details">Follow a useful link</a> and check its hover and keyboard focus states.</p><h2>A clear place to begin</h2><p>Repeated colors and spacing help visitors find connections. The type scale gives headings different levels of emphasis.</p>${design.useButton ? `<button type="button">Explore the guide${icon ? ' ' + icon : ''}</button>` : ''}${infoIcon ? `<p>${infoIcon} Discover another useful detail</p>` : ''}</section><section class="design-section alternate" id="contact" style="padding-inline:var(--content-padding)"><h2>An alternate surface</h2><p>Review body text and <a href="#intro">links on this background</a>. Each pairing has its own contrast result.</p><h3>A third-level heading</h3><p><small>Small text uses the next step below the body size.</small></p></section><section class="design-section" id="details"><h2>Related Items</h2><div class="example-grid">${cards}</div></section></main><footer class="container site-footer"><p>Example content for ${escapeHtml(design.name)}.</p></footer></body></html>`;
}

function createRoleFields() {
  const swatchOptions = [...Object.keys(greyscale), ...Object.keys(familyNames).flatMap((family) => Array.from({ length: 9 }, (_, index) => `${family}-${(index + 1) * 100}`))];
  $('#color-role-fields').innerHTML = Object.entries(roleGroups).map(([group, roles], index) => `<details class="role-group"${index === 0 ? ' open' : ''}><summary>${group}</summary>${group === 'Focus indicator' ? '<p class="hint">sets the color for the focus indicator for people who move around the site using the keyboard.</p>' : ''}${Object.entries(roles).map(([role, [label, defaultChoice]]) => {
    const initial = numberedChoice(defaultChoice, snapshot());
    const options = [...swatchOptions];
    if (!inheritedRoles.includes(role)) options.unshift(...inheritedRoles.map((name) => '@' + name));
    return `<div class="role-field"><label for="role-${role}">${label}</label><span class="role-chip" id="chip-${role}" aria-hidden="true"></span><select id="role-${role}" name="role-${role}">${options.map((value) => `<option value="${value}"${initial === value ? ' selected' : ''}>${value.startsWith('@') ? 'Inherit ' + value.slice(1) : value}</option>`).join('')}</select></div>`;
  }).join('')}</details>`).join('');
  for (const family of Object.keys(familyNames)) {
    const shades = document.createElement('div');
    shades.id = family + '-shades';
    $(`#${family}Seed`).closest('.seed-field').after(shades);
  }
  $('#greyscale-shades').innerHTML = `<h3>Greyscale</h3><div class="swatch-grid">${Object.entries(greyscale).map(([name, hex]) => `<div class="swatch"><span class="swatch-color" style="background:${hex}"></span><span class="swatch-label"><strong>${name.slice(-3)}</strong>${hex}</span></div>`).join('')}</div>`;
  const groups = $$('#color-role-fields .role-group');
  $('#page-color-fields').append(groups[0]);
  $('#border-color-field').append($('#role-card-border').closest('.role-field'));

}
let paletteSignature = '';
function renderPalette(fields, colors) {
  const signature = JSON.stringify(colors);
  if (signature !== paletteSignature) {
    for (const [family, label] of Object.entries(familyNames)) {
      const scale = shadeScale(fields[family + 'Seed']);
      $(`#${family}-shades`).innerHTML = `<section class="palette-family" aria-label="${label} shades"><h3>${label}</h3><div class="swatch-grid">${Object.keys(scale.shades).map((step) => { const hex = colors[`${family}-${step}`]; return `<div class="swatch" data-swatch="${family}-${step}" aria-label="${label} ${step}, ${hex}${Number(step) === scale.seedStep ? ', original seed' : ''}"><span class="swatch-color" style="background:${hex}"></span><span class="swatch-label"><strong>${step}${Number(step) === scale.seedStep ? ' · seed' : ''}</strong>${hex}</span></div>`; }).join('')}</div></section>`;
    }
    paletteSignature = signature;
  }
  for (const role of Object.keys(roleDefinitions)) {
    const field = $(`#role-${role}`);
    for (const option of field.options) {
      if (!option.value.startsWith('@')) {
        const family = option.value.replace(/-\d+$/, '');
        const isSeed = familyNames[family] && option.value === `${family}-${shadeScale(fields[family + 'Seed']).seedStep}`;
        option.textContent = `${option.value} ${colors[option.value]}${isSeed ? ' - seed' : ''}`;
      }
    }
    $(`#chip-${role}`).style.backgroundColor = resolveRole(role, fields, colors);
  }
}
function setRestoreMessage(message) {
  $('#restore-status').textContent = message;
  $('#restore-status').hidden = !message;
}
function cookies() {
  return Object.fromEntries(document.cookie.split(';').map((item) => item.trim().split(/=(.*)/s)).filter(([name]) => name).map(([name, value]) => [name, value]));
}
function writeCookie(name, value, maxAge = 31536000) {
  document.cookie = `${name}=${value}; Max-Age=${maxAge}; Path=${location.pathname}; SameSite=Lax`;
}
function clearCookies() {
  for (const name of Object.keys(cookies()).filter((key) => key.startsWith(cookiePrefix))) writeCookie(name, '', 0);
}
function loadCookies() {
  const stored = cookies();
  const count = Number(stored[cookiePrefix + 'count']);
  if (!Number.isInteger(count) || count < 1 || count > 40) return null;
  const chunks = Array.from({ length: count }, (_, i) => stored[cookiePrefix + i]);
  if (chunks.some((value) => !value)) throw new Error('Saved choices are incomplete. Import your choices file or reset.');
  return JSON.parse(decodeURIComponent(chunks.join('')));
}
function saveCookies(fields) {
  try {
    const encoded = encodeURIComponent(JSON.stringify(choicesFile(fields)));
    const chunks = encoded.match(/.{1,2800}/g);
    if (chunks.length > 40) throw new Error('Choices exceed browser cookie storage.');
    const oldCount = Number(cookies()[cookiePrefix + 'count']) || 0;
    chunks.forEach((chunk, index) => writeCookie(cookiePrefix + index, chunk));
    writeCookie(cookiePrefix + 'count', chunks.length);
    for (let i = chunks.length; i < oldCount; i++) writeCookie(cookiePrefix + i, '', 0);
    if (JSON.stringify(loadCookies()) !== JSON.stringify(choicesFile(fields))) throw new Error('Cookies are unavailable.');
    $('#status').textContent = 'Choices saved in this browser. Download design.md to keep a portable backup.';
  } catch {
    $('#status').textContent = 'This browser could not save all choices in cookies. Download design.md to keep your work.';
  }
  $('#reset-design').hidden = false;
}
function resizePreview() {
  const width = Number($('#preview-width').value);
  const canvas = $('#preview-canvas');
  $('#preview').style.width = `${width}px`;
  $('#preview').style.height = `${canvas.clientHeight}px`;
  $('#width-value').textContent = `${width}px`;
}
function refreshCode() {
  const name = $('#export-format').value;
  $('#code-output').value = files[name] || '';
  $('#copy').disabled = !exportValid && name !== 'design.md';
}
function renderContrast(element, checks) {
  element.classList.toggle('needs-work', checks.some((check) => !check.pass));
  element.innerHTML = `<h3>Contrast results</h3><ul class="contrast-list">${checks.map((check) => `<li><span>${check.label} (${check.target === 4.5 ? '&gt;' : '≥'} ${check.target}:1)</span><strong class="${check.pass ? 'pass' : 'fail'}">${check.pass ? 'Pass' : 'Adjust'} · ${check.ratio.toFixed(2)}:1</strong></li>`).join('')}</ul>`;
}
function renderDepth(fields) {
  $('#shadow-options').hidden = !fields.useShadow;
  $('#border-options').hidden = !fields.useBorder;
  $('#radius-options').hidden = !fields.useRadius;
  const box = $('#depth-preview');
  const value = shadowValue(fields.shadowValue);
  box.style.boxShadow = fields.useShadow && CSS.supports('box-shadow', value) ? value : 'none';
  box.textContent = fields.useShadow ? fields.shadowPreset[0].toUpperCase() + fields.shadowPreset.slice(1) : 'No shadow';
  const validSeeds = Object.keys(familyNames).every((family) => /^#[\da-f]{6}$/i.test(fields[family + 'Seed']));
  const color = validSeeds ? resolveRole('card-border', fields, createPalette(fields)) : '#727B88';
  box.style.borderRadius = fields.useRadius ? `${Number(fields.radiusLarge) || 0}px` : '0px';
  box.style.border = fields.useBorder ? `${Number(fields.borderWidth) || 0}px ${fields.borderStyle} ${color}` : 'none';
}
function update() {
  const fields = snapshot();
  // Hidden custom-library fields must not block validation of a built-in library.
  $('#icon-details').hidden = fields.iconLibrary === 'none';
  $('#custom-icon-fields').hidden = fields.iconLibrary !== 'other';
  for (const id of ['iconName', 'iconUrl']) $(`#${id}`).disabled = fields.iconLibrary !== 'other';
  for (const family of Object.keys(familyNames)) {
    const hex = fields[family + 'Seed'];
    if (/^#[\da-f]{6}$/i.test(hex)) {
      const picker = $(`#${family}Seed-picker`);
      picker.value = hex;
      picker.style.backgroundColor = hex;
    }
  }
  syncAdditionalOptions();
  files['design.md'] = exportMarkdown(fields);
  const seedColorsValid = Object.keys(familyNames).every((family) => /^#[\da-f]{6}$/i.test(fields[family + 'Seed']));
  if (seedColorsValid) renderPalette(fields, createPalette(fields));
  renderDepth(fields);
  const errors = validateDesign(fields);
  exportValid = errors.length === 0;
  renderValidationErrors(errors);
  $$('[data-download], #open-preview').forEach((button) => { button.disabled = !exportValid && button.dataset.download !== 'design.md'; });
  const iconLibrary = { lucide: ['Lucide', 'https://lucide.dev'], heroicons: ['Heroicons', 'https://heroicons.com'] }[fields.iconLibrary];
  $('#icon-library-link').hidden = !iconLibrary;
  $('#icon-library-link').innerHTML = iconLibrary ? `<a href="${iconLibrary[1]}">${iconLibrary[0]} website</a>` : '';
  if (exportValid) {
    const design = designValues(fields);
    palette = createPalette(fields);
    renderPalette(fields, palette);
    const checks = contrastChecks(design, palette);
    const failures = checks.filter((check) => !check.pass);
    const stylesheet = css(design, palette);
    files['tokens.css'] = stylesheet;
    files['Narrow.tokens.json'] = JSON.stringify(tokenTree(design, palette, 'narrow'), null, 2) + '\n';
    files['Wide.tokens.json'] = JSON.stringify(tokenTree(design, palette, 'wide'), null, 2) + '\n';
    $('#scale-values').innerHTML = Object.keys(typeSteps).map((key) => `<tr><th scope="row"><code>--text-size-${stepName(key)}</code></th>${typeEndpoints(design, key).map((value) => `<td>${round(value, 2)}px</td>`).join('')}</tr>`).join('');
    $('#type-values').innerHTML = [['Body', 'md'], ['Small', 'sm'], ...headingTags.map((tag) => [tag, design[tag]])].map(([role, key]) => `<tr><th scope="row">${role} · ${stepName(key)}</th>${typeEndpoints(design, key).map((value) => `<td>${round(value, 2)}px</td>`).join('')}</tr>`).join('');
    const smallSizes = [...typeEndpoints(design, 'sm'), ...typeEndpoints(design, 'xs')];
    $('#type-warning').textContent = Math.min(...smallSizes) < 12 ? 'Some small-text steps fall below 12px. Review their readability and choose a larger step for important content.' : '';
    $('#spacing-values').innerHTML = spaceSteps.map((step) => `<div><span class="space-bar" style="width:${step * design.space}px"></span><span>space-${step}</span><strong>${step * design.space}px / ${round(step * design.space / design.rootSize, 3)}rem</strong></div>`).join('');
    renderContrast($('#type-contrast'), checks.filter((check) => ['Body text', 'Alternate body text'].includes(check.label)));
    renderContrast($('#component-contrast'), checks.filter((check) => !['Body text', 'Alternate body text'].includes(check.label)));
    $('#warning').hidden = failures.length === 0;
    $('#warning').textContent = failures.length ? `Resolve ${failures.length} contrast pairing${failures.length === 1 ? '' : 's'} before submission. Draft downloads remain available.` : '';
    const range = $('#preview-width');
    const previousMin = range.min, previousMax = range.max;
    const atWide = range.value === previousMax, atNarrow = range.value === previousMin;
    range.min = design.minWidth;
    range.max = design.maxWidth;
    if (atWide) range.value = design.maxWidth;
    else if (atNarrow) range.value = design.minWidth;
    $('#preview').srcdoc = specimen(design, stylesheet, $('#preview-state').value);
    resizePreview();
  }
  refreshCode();
}
function downloadFile(name) {
  const url = URL.createObjectURL(new Blob([files[name]], { type: name.endsWith('.json') ? 'application/json' : name.endsWith('.css') ? 'text/css' : 'text/markdown' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('#status').textContent = `${name} downloaded.`;
}
function refreshFonts() {
  for (const picker of fontPickers) picker.refresh();
  update();
}

// Initialize controls before restoring a saved record so select options can be validated.
createRoleFields();
const fontPickers = ['bodyFont', 'headingFont'].map((id) => window.createFontPicker($(`#${id}`)));
const defaultFields = snapshot();
try {
  const saved = loadCookies();
  if (saved) {
    const fields = validateRecord(saved, saved.context?.additionalColors || []);
    importContext(saved.context);
    syncAdditionalOptions();
    applyFields(fields);
    $('#reset-design').hidden = false;
    setRestoreMessage('prior choices loaded from cookies, click reset to clear');
  }
} catch (error) {
  $('#reset-design').hidden = false;
  setRestoreMessage(`Saved choices could not be loaded. ${error.message}`);
}
refreshFonts();
window.addEventListener('fontcatalogready', refreshFonts);
$('#choices').addEventListener('submit', (event) => event.preventDefault());
for (const summary of [$('#preview-notice'), $('#errors')]) summary.addEventListener('click', (event) => {
  const link = event.target.closest('[data-error-field]');
  if (!link) return;
  const field = document.getElementById(link.dataset.errorField);
  if (!field) return;
  event.preventDefault();
  for (let parent = field.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.open = true;
  }
  if (!field.matches('input, select, textarea, button, [tabindex]')) field.setAttribute('tabindex', '-1');
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: 'center' });
});
$('#choices').addEventListener('click', (event) => {
  const button = event.target.closest('[data-add-summary]');
  if (!button) return;
  const field = document.getElementById(button.dataset.addSummary);
  const summary = choiceSummaries(snapshot())[field.id] || [];
  if (!summary.length) return;
  const text = summary.map((item) => '- ' + item).join('\n');
  field.value = field.value + (field.value ? (field.value.endsWith('\n\n') ? '' : field.value.endsWith('\n') ? '\n' : '\n\n') : '') + text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus({ preventScroll: true });
  field.setSelectionRange(field.value.length, field.value.length);
});
$('#choices').addEventListener('input', (event) => {
  const field = event.target;
  if (updateAdditionalColor(field)) return;
  if (field.type === 'color') {
    $(`#${field.id.replace('-picker', '')}`).value = field.value.toUpperCase();
    update();
    saveCookies(snapshot());
    return;
  }
  if (!field.name) return;
  if (field.name === 'shadowPreset' && field.value !== 'custom') $('#shadowValue').value = shadowPresets[field.value];
  if (field.name === 'shadowValue') $('#shadowPreset').value = 'custom';
  if (field.classList.contains('hex') && /^#[\da-f]{6}$/i.test(field.value)) $(`#${field.id}-picker`).value = field.value;
  update();
  saveCookies(snapshot());
});
$('#choices').addEventListener('change', (event) => {
  if (updateAdditionalColor(event.target)) return;
  if (event.target.name === 'shadowPreset' && event.target.value !== 'custom') $('#shadowValue').value = shadowPresets[event.target.value];
  if (event.target.type === 'color') {
    const field = $(`#${event.target.id.replace('-picker', '')}`);
    field.value = event.target.value.toUpperCase();
  } else if (!event.target.name) return;
  update();
  saveCookies(snapshot());
});
$('#import-design').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const sequence = ++importSequence;
  try {
    if (file.size > 1000000) throw new Error('Select a design.md or choices JSON file under 1MB.');
    const text = await file.text();
    let fields;
    let context;
    if (file.name.toLowerCase().endsWith('.json')) {
      const record = JSON.parse(text);
      fields = validateRecord(record, record.context?.additionalColors || []);
      context = record.context || null;
    } else {
      const imported = readMarkdown(text);
      fields = imported.fields;
      context = imported.context;
    }
    if (sequence !== importSequence) return;
    importContext(context);
    syncAdditionalOptions();
    applyFields(fields);
    update();
    saveCookies(fields);
    setRestoreMessage('design choices imported');
    $('#reset-design').hidden = false;
  } catch (error) {
    if (sequence === importSequence) setRestoreMessage(`Import could not be completed. ${error.message}`);
  } finally {
    event.target.value = '';
  }
});
$('#reset-design').addEventListener('click', () => {
  importSequence++;
  clearCookies();
  $('#choices').reset();
  for (const field of $$('.seed-field input[type="color"]')) field.value = $(`#${field.id.replace('-picker', '')}`).value;
  importContext(null);
  syncAdditionalOptions();
  $('#import-file').value = '';
  $('#reset-design').hidden = true;
  setRestoreMessage('');
  update();
  $('#status').textContent = 'Design reset. Saved choices cleared.';
});
$('#preview-width').addEventListener('input', resizePreview);
$('#preview-narrow').addEventListener('click', () => { $('#preview-width').value = $('#preview-width').min; resizePreview(); });
$('#preview-wide').addEventListener('click', () => { $('#preview-width').value = $('#preview-width').max; resizePreview(); });
$('#preview-state').addEventListener('change', update);
new ResizeObserver(resizePreview).observe($('#preview-canvas'));
$('#open-preview').addEventListener('click', () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(new Blob([specimen(designValues(snapshot()), files['tokens.css'], $('#preview-state').value)], { type: 'text/html' }));
  window.open(previewUrl, '_blank', 'noopener');
});
$('#export-format').addEventListener('change', refreshCode);
$$('[data-download]').forEach((button) => button.addEventListener('click', () => downloadFile(button.dataset.download)));
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(files[$('#export-format').value]);
    $('#status').textContent = 'File copied.';
  } catch {
    $('#code-output').focus();
    $('#code-output').select();
    $('#status').textContent = 'Select and copy the file contents.';
  }
});

$('#add-color').addEventListener('click', () => {
  let number = additionalColors.length + 1;
  while (additionalColors.some((color) => color.name === `extra-${number}`)) number++;
  additionalColors.push({ name: `extra-${number}`, value: '#808080' });
  renderAdditionalColors();
  update();
  saveCookies(snapshot());
});
$('#additional-colors').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-color]');
  if (!button) return;
  const index = Number(button.dataset.removeColor);
  const color = additionalColors[index];
  if (Object.values(snapshot()).includes(color.name)) {
    $('#status').textContent = 'Choose another color for roles using this additional color before removing it.';
    return;
  }
  additionalColors.splice(index, 1);
  renderAdditionalColors();
  update();
  saveCookies(snapshot());
});
