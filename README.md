# MMP 240 Design System Forms

Build-free MMP 240 forms for selecting typography, color, line height, page width, and spacing. Projects 1, 2, and 4 export a stylesheet, `design-tokens.json`, and `design.md`. Project 1 exports `style.css`; Project 2 exports `tokens.css`.

## Pages and LMS links

- `index.html` is the home page with a card linking to each form.
- `project-1.html` is the Project 1 form. Its exports use direct CSS declarations.
- `project-4.html` is the Project 4 form with fluid typography, numbered palettes, component roles, and editable choices backup.
- `project-2.html` is the Project 2 form. Its exports use CSS custom properties and include grid gap and section spacing.

Every page has navigation to the home page and all project forms and marks the current page. Link directly to the appropriate form from the LMS. After publishing, the form URLs will be:

- Project 1: https://profstein.github.io/design-system-form/project-1.html
- Project 2: https://profstein.github.io/design-system-form/project-2.html

The site root will become the home page. Existing LMS links to the root should be updated to the Project 1 URL when this version is published.

## Files

- `index.html` contains the home page.
- `project-1.html` and `project-2.html` contain the separate forms.
- `styles.css` styles the form.
- `app.js` handles shared choices, preview, contrast feedback, and Project 1 exports.
- `project-2.js` supplies the Project 2 CSS and design guide exports; shared JSON export code adds Project 2 layout tokens.
- `fonts.js` includes the complete local Google Fonts metadata fallback and shared CSS2 URL generator, then refreshes metadata from `fonts.json` when possible.
- `fonts.json` stores supported variants and variable axes, as well as family names and categories.

There are no packages, framework, build step, or server-side data. Open `index.html` and follow a project card, use VS Code Live Server, or use GitHub Pages; all three use the same complete local font catalog.

## Student workflow

1. Choose one body font and one headings font. Set the base (root) font size, a named type scale, and a size for each heading.
2. Choose default and alternate colors, action/hover colors, and button text. Review the normal-text contrast checks (six for Project 1, ten for Project 2). Project 2 groups default and alternate palettes separately, with independent link, hover, and button text colors.
3. Choose default line height, page width, and spacing rhythm. For Project 2, enter body and heading line heights in Typography (defaults: 1.5 and 1.15), enter any positive page width in pixels in Layout, and choose grid gap, section spacing, and content padding from the spacing scale. Name and Description share Step 00, followed by Typography (Step 1), Color Palette (Step 2), and Spacing (Step 3). The exported `html` rule sets the root size, so the rem sizes scale together when it changes.
4. Download all three files. Put the exported stylesheet (`style.css` for Project 1, `tokens.css` for Project 2), `design.md`, and `design-tokens.json` in the website repository.
5. Link the CSS from every HTML page and import the token JSON into the prepared Figma variable mode. For Project 2, link `tokens.css` before your own stylesheet (such as `style.css`), and add project-specific rules and responsive image styles yourself.

Projects 1 and 2 process choices in the browser and do not save them when the page is closed. Project 4 saves edited choices in cookies and uses design.md as its portable backup. The font catalog is a convenience list, not a guarantee that a font or weight is available in every Figma workspace.

## Figma token import

The JSON follows the DTCG subset supported by Figma’s native variable import: sRGB color values, single-family font strings, and pixel dimensions. It contains one variable mode’s values. In the prepared course file, right-click the existing variable mode and choose **Import mode**. Matching names and types update; importing does not create text styles or bind variables to unbound layers.

## Publishing later

This folder is already its own Git repository. It can be published as a GitHub Pages site without converting it to a framework project.

## Project 2 stylesheet

Variables follow the Project 2 reference naming: `--text-size-*`, `--base-family`, `--headings-family`, `--line-height-base`, `--line-height-headings`, `--primary-text`, `--primary-background`, `--alternate-text`, `--alternate-background`, `--action`, and `--action-hover`. The existing form palette is preserved, including `--button-text`.

The `:root` block separates Typographic Styles, Color Styles, Spacing Units, and Layout Styles. `--page-width` controls the maximum container width; `--grid-gap`, `--section-spacing`, and `--content-padding` reference chosen spacing variables. Project 2 offers 4px, 5px, and 8px base units; its spacing variables use multipliers 1, 2, 3, 4, 6, 8, 12, 16, 24, and 32 (for example, `--space-4` is four times the base). Section spacing starts at space-4; content padding starts at space-2; grid gap offers the full scale. Content padding applies inside every section. There is no separate `--line-length`. Grid gap and content padding default to space-4. The example grid layout and default-section border appear only in the live preview and are excluded from the stylesheet download.

The live example uses the generated CSS plus preview-only grid layout and border rules. Project 2's JSON exports include matching layout dimensions in pixels for Figma; its Markdown references CSS variables rather than repeating resolved values. It keeps the design intention, selected heading mappings, basic color and layout guidance, do/don't reminders, and contrast pairings targeting WCAG AAA ideally and AA at minimum without reporting measured ratios. Component descriptions and Copilot configuration are left for a later project.

## Version path

- `project-3-design-system` is the working branch for the three-page site and updated Project 2 form.
- `version-2-css-variables` preserves the earlier variable-export prototype.
- `backup/pre-cleanup-main` preserves the earlier local development history recovered during cleanup.
- Changes remain local until reviewed and published.

## Project 4

Open `project-4.html` through a local web server or GitHub Pages. `project-4.js` and `project-4.css` implement this form using the shared font catalog and base form styles. The course guide links to https://profstein.github.io/design-system-form/project-4.html and carries no separate form copy.

Project 4 uses `font-picker.js` for an editable font combobox instead of the browser’s native datalist popup. Both font fields filter the bundled catalog on each keystroke, put prefix matches first, and show up to 30 suggestions. Select with the pointer or arrow keys and Enter; Escape, Tab, or leaving the field closes the list. The picker also refreshes when the async catalog arrives, and works with the bundled catalog when that request fails. Selecting a font updates the saved choices, preview, CSS, and Figma exports through the form’s usual input handling.

To check browser behavior with Playwright available to Node, start the local server and run `node tests/font-picker.browser.cjs`. The script tests installed Edge and Chrome plus Playwright WebKit; install WebKit with `npx playwright install webkit`. Set `DESIGN_FORM_URL` if using a different server URL. These browser checks are separate from `node --test tests/*.test.mjs`.

- Set narrow and wide html base sizes and scale ratios. The generator accounts for the fluid root when calculating rem-based heading clamps. Spacing follows the root, with optional endpoint padding and section spacing.
- Maximum site width is one pixel cap, shared by both Figma modes; it does not scale with the html base size. On smaller screens the container fits the available width. Prose measure is left to content-specific containers in students’ own CSS; the form does not generate a blanket paragraph max-width. Earlier backups that contain the retired prose-width setting remain importable, and that setting is omitted from subsequent exports.
- Choose primary, secondary, action, accent, and neutral seeds. Each exact seed is placed at 100–900 according to OKLab lightness. Other shades vary OKLCH lightness while retaining hue and chroma. Generated endpoints normally target 92% and 35% lightness, extending around extreme seeds. Chroma is reduced only as needed to fit sRGB, and shades export as hex. Assign palette swatches to page, link, navigation, button, card, and icon roles. Page colors appear under Typography; component colors appear under Components and Icons. Elevation and Depth controls shared border and shadow tokens, applied to the preview card.
- Inspect default, hover, and focus examples at narrow, wide, and intermediate widths. The embedded preview stays at 100% at the selected layout width; scroll horizontally when it is wider than the panel. Use Open full-size example for a separate tab when the panel is difficult to view.
- Invalid choices pause the preview at its last valid state. Both the preview notice and export section list the affected fields, correction instructions, and links that focus the matching inputs (opening a collapsed section when needed). Messages cover seed/additional color formats, duplicate color names, font selection, numeric limits, custom-library URLs, and shadow syntax. Errors clear as the inputs are corrected; `design.md` remains available as a draft download.
- Export `tokens.css`, `design.md`, and `Narrow.tokens.json` and `Wide.tokens.json`. Use the separate download buttons and import each file into its corresponding Narrow or Wide mode. Verify font availability and text-style bindings in the course file.
- Project 4 Figma typography separates the reusable scale from its assignments: `font/size/{xs,sm,md,lg,xl,2xl,3xl}` stores pixel dimensions. `font/line-height/base/{size}` and `font/line-height/headings/{size}` store each endpoint’s font size multiplied by the corresponding body or heading multiplier, also in pixels. All 14 line-height variables have Line height enabled in their scopes and are bound to the example text. These replace the former `font/leading/…` paths and percentage reference values. The form and CSS retain unitless line-height multipliers. `font/element/{body,small,h1…h6}` stores each assigned size name as text; `font/specimen/{element}` stores readable pixel font-size and line-height labels that update on import. Figma cannot turn a text assignment into numeric bindings: when an element’s assigned size changes, rebind its font size and line height to the matching named variables shown by the labels. Importing new base sizes, ratios, or line-height multipliers updates existing bindings automatically.
- Download `design.md` and restore it with **Import Design**. YAML front matter holds settings, a seeds list, separate numbered shades, and additional colors. Additional colors appear in the form and role selectors. Imported shade values are retained until that family’s seed changes. Earlier choices JSON versions 1–5 remain importable. Invalid imports are rejected before changing the form.
- Edits are saved in year-long, page-scoped cookies. Initial defaults are not saved automatically. A returning visit shows the cookie message and Reset. Reset clears this form's cookies and restores defaults. Import shows “design choices imported.” Cookie failures appear in the export status and the portable backup remains available.
- Imported prose is preserved. Each recognized section’s text appears in its description field; editing it replaces only that section’s text. Settings changes update front matter without adding explanations or correcting descriptions. Unrecognized sections and other untouched prose remain intact. New documents contain only students’ descriptions. Optional Add Color/Type/Layout/Elevation Summary buttons append current settings as editable bullets to the corresponding textarea. These are ordinary student-controlled prose: exports never add, refresh, or remove summaries automatically. Imported lists remain intact. Students with reorganized documents can copy updated front matter into their existing file. Older Markdown without the supported front matter cannot restore the form; use its earlier choices JSON instead.
- `project-4-markdown.js` handles the Markdown record. The vendored js-yaml library and its license are in `vendor/`; no build step or remote dependency is required.
- Icon choices include Lucide, Heroicons, Other library, and no icons. Lucide and Heroicons show bundled example icons; Other library has separate `iconName` and `iconUrl` settings plus the existing usage description. `design.md` stores and restores these fields, without automatically adding library details to the prose. Earlier `iconSource` name/URL fields are migrated on Markdown, JSON, and cookie import. Imported prose is still preserved. The five preview Heroicons are v2.2.0 outline SVGs from the official repository; their bundle and MIT license are in `vendor/heroicons.js` and `vendor/heroicons-LICENSE.txt`.

The form reports the course targets of text contrast greater than 4.5:1 and main body text at least 7:1, plus 3:1 checks for focus and meaningful icons. These calculations cover selected opaque pairings. Students still test rendered pages, keyboard behavior, zoom, and responsive layouts.

## Google Fonts weights and metadata

All three forms request every available weight for the body and heading families, including supported italic styles. Variable fonts use the actual `wght` range; static fonts list exact available styles. The same family is requested only once. Existing weight controls choose the default CSS weight; they do not limit the downloaded styles.

Project 4's heading-weight control offers 100–900 in steps of 100. Selecting a weight outside a family's supported set does not add it to the Google Fonts request; the browser matches the CSS weight against the font's available weights. Refresh the form and download a new stylesheet to replace an older import that requested only a family's default style.

The published form needs no API key. The bundled catalog was refreshed from Google's public font metadata at `https://fonts.google.com/metadata/fonts` on November 27, 2026. That website endpoint is not the documented Developer API; subsequent maintainer refreshes can use the official Developer API with a key.

To refresh from the Developer API, set `GOOGLE_FONTS_API_KEY` in your local environment, then run:

```sh
node scripts/refresh-fonts.mjs
```

The script requests `capability=VF` so Google returns variable axis ranges. It regenerates both `fonts.json` and the fallback in `fonts.js`. The key is not written to either file. Alternatively, import a previously downloaded Developer API or Google website metadata response:

```sh
node scripts/refresh-fonts.mjs --input /path/to/google-fonts-response.json
```

Edit shared URL behavior in `scripts/font-runtime.js`, then refresh to rebuild `fonts.js`. Run `node --test tests/fonts.test.mjs` to check static, variable, italic, duplicate-family, and offline behavior. Font stylesheets are still fetched by the browser from Google; the local fallback supplies metadata, not font binaries.

## Project 4 Figma drop shadow export

Both mode files include `effect/shadow-position-x`, `shadow-position-y`, `shadow-blur`, `shadow-spread` (pixel dimensions), `shadow-alpha` (0–100 percentage), and `shadow-color` (sRGB with alpha) to match the starter file’s Custom effect. The full CSS remains in `effect/box-shadow`, `tokens.css`, and the Markdown front matter. Presets populate Custom with their current values; the separate Light/Medium/Heavy Figma styles remain fixed.

The browser resolves the first CSS shadow at each endpoint, including em/rem, calc(), named/HSL/modern colors, and variables defined in the generated CSS. Multiple shadows export only the first; inset is approximated as an outer drop shadow because Custom is a drop-shadow style. Conversion limits are recorded in token descriptions. Disabled shadows, `none`, and unresolved variables export zero geometry and transparent color. Relative lengths use the corresponding endpoint’s root size and viewport width; viewport-height units use an 800px reference viewport. Wide-gamut colors are converted to sRGB. Custom properties that are defined only in the student's own stylesheet cannot be resolved by the form.

Project 4 additional colors remain in `design.md` and `tokens.css` but are excluded from both Figma palette exports. Built-in numbered palettes retain their family/shade paths. Existing semantic roles still export the resolved color when assigned an additional color, without creating a new palette variable. Font family and weight values can import correctly while Figma retains a stale named font style on a text layer. Refresh that layer’s font style to match its selected weight, preserving its family and weight variable bindings.
