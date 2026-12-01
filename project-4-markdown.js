/* New records summarize choices; imported prose changes only through textareas. */
'use strict';
const descriptionSections = {
  intent: 'Overview',
  colorDescription: 'Colors',
  typeDescription: 'Typography',
  layoutDescription: 'Layout',
  layoutPlan: 'Responsive layout',
  elevationDescription: 'Elevation and Depth',
  componentDescription: 'Interaction, components and icons',
  componentNotes: 'Component notes',
  iconPlan: 'Icon usage'
};
let importedDocument = null;
let importedShades = {};
let additionalColors = [];

function proseSections(body) {
  const headings = [];
  let position = 0;
  let fence = '';
  for (const line of body.split(/(?<=\n)/)) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = '';
    } else if (!fence) {
      const match = line.match(/^#{1,6}\s+(.+?)\s*#*\s*(?:\r?\n)?$/);
      if (match) headings.push({ start: position, title: match[1].trim(), contentStart: position + line.length });
    }
    position += line.length;
  }
  const result = {};
  for (let index = 0; index < headings.length; index++) {
    const heading = headings[index];
    // Find the start of the following heading, preserving its full line.
    const next = headings[index + 1];
    const end = next ? next.start : body.length;
    if (!Object.hasOwn(result, heading.title)) {
      result[heading.title] = { start: heading.contentStart, end, value: body.slice(heading.contentStart, end).trim() };
    }
  }
  return result;
}
function descriptionValues(body) {
  const sections = proseSections(body);
  return Object.fromEntries(Object.entries(descriptionSections).map(([field, heading]) => [field, sections[heading]?.value || '']));
}
function choiceSummaries(fields) {
  const code = (value) => '`' + String(value).replaceAll('`', '').replace(/[\r\n]+/g, ' ') + '`';
  const role = (name) => {
    const choice = fields['role-' + name];
    return typeof choice === 'string' && choice.startsWith('@') ? 'inherits ' + code(choice.slice(1)) : code(choice);
  };
  const group = (name) => Object.entries(roleGroups[name]).map(([key, [label]]) => label.toLowerCase() + ': ' + role(key)).join('; ');
  return {
    colorDescription: [
      ...Object.entries(familyNames).map(([key, label]) => `${label} seed: ${code(fields[key + 'Seed'])}.`),
      'Each palette has numbered shades from 100 (lightest) to 900 (darkest); Greyscale runs from white to black.',
      ...additionalColors.map((color) => `Additional color ${code(color.name)}: ${code(color.value)}.`)
    ],
    typeDescription: [
      `Body font: ${code(fields.bodyFont)}, weight ${code(fields.bodyWeight)}; headings: ${code(fields.headingFont)}, weight ${code(fields.headingWeight)}.`,
      `Narrow/Mobile: ${fields.rootSize}px html base size and ${fields.typeScale} type scale at ${fields.minWidth}px screen width.`,
      `Wide: ${fields.wideRootSize}px html base size and ${fields.wideTypeScale} type scale at ${fields.maxWidth}px screen width.`,
      'CSS uses clamp() between the narrow and wide endpoints. Body text is 1rem; rem-based sizes follow the html base size.',
      `Line height: ${fields.lineHeight} for body text; ${fields.headingLineHeight} for headings.`,
      `Heading scale steps: ${headingTags.map((tag) => `${tag} = ${code(stepName(fields[tag]))}`).join('; ')}.`,
      `Page and alternate section colors: ${group('Page and alternate section colors')}.`
    ],
    layoutDescription: [
      `Base spacing unit: ${fields.space}px. Spacing tokens multiply this unit by ${spaceSteps.join(', ')} and scale with the html base size.`,
      `Maximum site width: ${fields.pageWidth}px. The main page container fits the available width on smaller screens.`,
      `Grid gap: ${code('space-' + fields.gridGap)}.`,
      `Narrow/Mobile content padding: ${code('space-' + fields.contentPadding)}; section spacing: ${code('space-' + fields.sectionSpacing)}.`,
      `Wide content padding: ${code('space-' + fields.wideContentPadding)}; section spacing: ${code('space-' + fields.wideSectionSpacing)}.`
    ],
    elevationDescription: [
      fields.useShadow ? `Box shadow (${fields.shadowPreset}): ${code(shadowValue(fields.shadowValue))}.` : 'Box shadows: off.',
      fields.useBorder ? `Border: ${fields.borderWidth}px ${fields.borderStyle}; color ${role('card-border')}.` : 'Borders: off.',
      fields.useRadius ? `Border radius: small ${fields.radiusSmall}px (example buttons); large ${fields.radiusLarge}px (example cards).` : 'Border radius: off (square corners).'
    ],
    componentDescription: [
      ...['Links', 'Focus indicator', 'Button', 'Navigation', 'Card', 'Icon'].map((name) => `${name}: ${group(name)}.`),
      'Card titles follow the card text color. The navigation site title uses the Brand seed.'
    ],
    iconPlan: fields.iconLibrary === 'none' ? ['Icon library: no icons planned.'] : (() => {
      const library = { lucide: ['Lucide', 'https://lucide.dev'], heroicons: ['Heroicons', 'https://heroicons.com'] }[fields.iconLibrary] || [fields.iconName || 'Other library', fields.iconUrl];
      return [`Icon library: ${code(library[0])}.`, ...(library[1] ? [`Icon library URL: ${code(library[1])}.`] : [])];
    })()
  };
}
function documentBody(fields) {
  if (!importedDocument) {
    const summaries = choiceSummaries(fields);
    return '\n# Design system\n\n' + Object.entries(descriptionSections).map(([field, heading]) => {
      const bullets = (summaries[field] || []).map((text) => '- ' + text).join('\n');
      return `## ${heading}\n\n` + [fields[field], bullets].filter(Boolean).join('\n\n');
    }).join('\n\n') + '\n';
  }
  const body = importedDocument.body;
  const sections = proseSections(body);
  const originalValues = descriptionValues(body);
  const edits = [];
  const additions = [];
  for (const [field, heading] of Object.entries(descriptionSections)) {
    if (fields[field] === originalValues[field]) continue;
    const section = sections[heading];
    if (section) {
      const original = body.slice(section.start, section.end);
      const leading = original.match(/^\s*/)[0];
      const trailing = original.trim() ? original.match(/\s*$/)[0] : ''; 
      edits.push({ start: section.start, end: section.end, text: leading + fields[field] + (trailing || '\n\n') });
    } else if (fields[field]) additions.push(`## ${heading}\n\n${fields[field]}`);
  }
  let updated = body;
  for (const edit of edits.sort((first, second) => second.start - first.start)) {
    updated = updated.slice(0, edit.start) + edit.text + updated.slice(edit.end);
  }
  return updated + (additions.length ? '\n\n' + additions.join('\n\n') + '\n' : '');
}
function frontMatter(fields) {
  const settings = { ...(importedDocument?.metadata.settings || {}), ...Object.fromEntries(Object.entries(fields).filter(([key]) => key !== 'name' && !descriptionSections[key] && !key.endsWith('Seed'))) };
  delete settings.name;
  delete settings.readingWidth;
  delete settings.iconSource;
  const seeds = Object.keys(familyNames).map((family) => ({ name: family, value: fields[family + 'Seed'] }));
  const shades = Object.keys(familyNames).map((family) => {
    const valid = /^#[\da-f]{6}$/i.test(fields[family + 'Seed']);
    const generated = valid ? shadeScale(fields[family + 'Seed']).shades : {};
    const saved = importedShades[family];
    const values = saved?.seed.toUpperCase() === fields[family + 'Seed'].toUpperCase() ? saved.values : generated;
    return { name: family, values: Object.entries(values).map(([step, value]) => ({ step: Number(step), value })) };
  });
  return {
    ...(importedDocument?.metadata || {}),
    format: 'mmp240-design-system', version: 1, project: 4,
    name: fields.name, settings, seeds, shades,
    additional_colors: additionalColors.map((color) => ({ ...color }))
  };
}
function exportMarkdown(fields) {
  const yaml = jsyaml.dump(frontMatter(fields), { schema: jsyaml.JSON_SCHEMA, noRefs: true, lineWidth: -1, sortKeys: false });
  return '---\n' + yaml + '---\n' + documentBody(fields);
}
function readMarkdown(text) {
  const match = text.match(/^\uFEFF?---[^\S\r\n]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[^\S\r\n]*(?:\r?\n|$)/);
  if (!match) throw new Error('This design.md has no front matter. Import a design.md exported by this version of the form, or your earlier choices JSON.');
  const metadata = jsyaml.load(match[1], { schema: jsyaml.JSON_SCHEMA });
  // Reject cyclic YAML aliases before retaining user-supplied metadata.
  JSON.stringify(metadata);
  if (!metadata || metadata.format !== 'mmp240-design-system' || metadata.version !== 1 || metadata.project !== 4) throw new Error('The front matter is not a supported Project 4 design system.');
  if (!metadata.settings || typeof metadata.settings !== 'object' || Array.isArray(metadata.settings)) throw new Error('Front matter needs a settings mapping.');
  if (!Array.isArray(metadata.seeds) || !Array.isArray(metadata.shades)) throw new Error('Front matter needs separate seeds and shades lists.');
  const fields = { ...defaultFields };
  for (const [key, value] of Object.entries(migrateIconFields({ ...metadata.settings }))) {
    if (!Object.hasOwn(fields, key) || descriptionSections[key] || key.endsWith('Seed')) continue;
    fields[key] = typeof fields[key] === 'boolean' ? value : String(value);
  }
  if (typeof metadata.name === 'string') fields.name = metadata.name;
  for (const family of Object.keys(familyNames)) {
    const entries = metadata.seeds.filter((entry) => entry?.name === family);
    if (entries.length !== 1 || typeof entries[0].value !== 'string') throw new Error(`Provide one seed value for ${family}.`);
    fields[family + 'Seed'] = entries[0].value;
  }
  const shadeRecord = {};
  for (const family of Object.keys(familyNames)) {
    const entries = metadata.shades.filter((entry) => entry?.name === family);
    if (entries.length > 1) throw new Error(`Duplicate shade list for ${family}.`);
    if (!entries.length) continue;
    const values = {};
    if (!Array.isArray(entries[0].values)) throw new Error(`Provide a values list for ${family} shades.`);
    for (const item of entries[0].values) {
      if (!Number.isInteger(item?.step) || item.step < 100 || item.step > 900 || item.step % 100 || typeof item.value !== 'string' || !/^#[\da-f]{6}$/i.test(item.value) || Object.hasOwn(values, item.step)) throw new Error(`Invalid or repeated shade in ${family}.`);
      values[item.step] = item.value.toUpperCase();
    }
    if (Object.keys(values).length !== 9) throw new Error(`Provide all nine numbered shades for ${family}.`);
    shadeRecord[family] = { seed: fields[family + 'Seed'], values };
  }
  const extraColors = metadata.additional_colors || [];
  validateAdditionalColors(extraColors);
  const body = text.slice(match[0].length);
  Object.assign(fields, descriptionValues(body));
  validateRecord({ format: 'mmp240-design-form-choices', version: 5, project: 4, fields }, extraColors);
  return { fields, context: { document: { metadata, body }, shades: shadeRecord, additionalColors: extraColors } };
}
function validateAdditionalColors(colors) {
  if (!Array.isArray(colors)) throw new Error('Additional colors must be a list.');
  const names = new Set();
  for (const color of colors) {
    if (!color || typeof color.name !== 'string' || !/^[a-z][a-z0-9-]*$/i.test(color.name) || typeof color.value !== 'string' || !/^#[\da-f]{6}$/i.test(color.value)) throw new Error('Each additional color needs a CSS name and a six-digit hex value.');
    if (names.has(color.name.toLowerCase()) || /^(?:white|black|greyscale-\d+|(?:primary|secondary|action|accent|neutral|brand)-\d+)$/.test(color.name.toLowerCase()) || Object.hasOwn(roleDefinitions, color.name)) throw new Error(`Additional color name ${color.name} is repeated or already used.`);
    names.add(color.name.toLowerCase());
  }
}
function importContext(context) {
  importedDocument = context?.document || null;
  importedShades = context?.shades || {};
  additionalColors = context?.additionalColors || [];
  renderAdditionalColors();
}
function savedContext() { return { document: importedDocument, shades: importedShades, additionalColors }; }
function renderAdditionalColors() {
  $('#additional-colors').innerHTML = additionalColors.map((color, index) => `<div class="additional-color" data-color-index="${index}"><div><label for="extra-name-${index}">Color name</label><input id="extra-name-${index}" data-color-key="name" value="${escapeHtml(color.name)}"></div><div><label for="extra-value-${index}">Hex value</label><input id="extra-value-${index}" data-color-key="value" value="${escapeHtml(color.value)}" maxlength="7"></div><button type="button" data-remove-color="${index}">Remove color</button></div>`).join('');
}
function syncAdditionalOptions() {
  const validColors = additionalColors.filter((color) => /^[a-z][a-z0-9-]*$/i.test(color.name) && /^#[\da-f]{6}$/i.test(color.value));
  for (const role of Object.keys(roleDefinitions)) {
    const select = $(`#role-${role}`);
    const selected = select.value;
    select.querySelectorAll('[data-additional-color]').forEach((option) => option.remove());
    for (const color of validColors) {
      if ([...select.options].some((option) => option.value === color.name)) continue;
      const option = document.createElement('option');
      option.value = color.name;
      option.textContent = `${color.name} ${color.value}`;
      option.dataset.additionalColor = 'true';
      select.append(option);
    }
    if ([...select.options].some((option) => option.value === selected)) select.value = selected;
  }
}
