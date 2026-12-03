# HABI Creative Workflow Ideas

A curated idea bank for making HABI useful in real apparel-design work. Ideas are intentionally prioritized by practical value, editability, and whether they can be built on the current local-first architecture. This is a product direction document, not a claim that these features already exist.

## Product principle

Generative should mean more than random decoration. A generator must produce editable, understandable design elements, expose meaningful controls, and let the designer retain authorship. Prefer deterministic generation with a seed and clear parameters over opaque one-click output.

## Near-term: make the core editor feel like a creative instrument

### 1. Smart alignment and composition guides
- Snap to canvas edges, center lines, object edges, and equal spacing.
- Show temporary distance measurements while moving objects.
- Align selected objects left, center, right, top, middle, or bottom.
- Add safe-area, bleed, and print-area guides as document overlays rather than artwork.
- Let users toggle snapping and guide visibility independently.

### 2. Design recipe / reusable style kit
- Save a named combination of palette, typography, stroke styles, spacing, and common motifs.
- Apply a recipe to a new design without flattening its objects.
- Include starter recipes for esports, athletic, minimalist, streetwear, and event merchandise, but keep them editable and avoid locking the user into presets.
- Store recipes locally first; later support import/export as JSON.

### 3. Typography composition lab
- Explore athletic number treatments, condensed headlines, outlined type, layered shadows, tracking, and stacked wordmarks.
- Keep text editable as text wherever possible.
- Add curved and path-following type only after a proper vector path model exists.
- Provide a live type specimen with the selected font and actual project colors.
- Initial implementation includes editable player-number, varsity-outline, speedline, condensed-stack, outline-study, and editorial-label treatments with tracking, line-height, italic, underline, and outline controls.

### 4. Repeat Pattern Lab
- Generate seamless geometric, stripe, grid, dot, wave, and abstract repeat patterns.
- Controls: tile size, spacing, rotation, density, symmetry, palette, motif scale, and seed.
- Preview the tile boundary and repeated fabric field.
- Store generated motifs as editable vector groups or a pattern definition, not a single flattened bitmap.
- Initial Repeat Pattern Lab now stores the seed and parameters in the document while generating bounded, editable rectangle/ellipse objects across the canvas.

### 5. Colorway Studio
- Define named palettes and garment colorways.
- Preview several combinations side by side.
- Map semantic roles (body, sleeve, collar, cuff, trim, number, outline) to palette slots.
- Swap a palette slot and update every linked object without destroying manual overrides.
- Export a colorway contact sheet when export support exists.

## Apparel-specific workflows

### 6. Jersey Number and Player Kit Builder
- Create consistent player names and numbers with reusable typography rules.
- Configure front number, back number, player name, sponsor marks, outline layers, and placement guides.
- Generate a roster from CSV only after the document and asset pipelines can preserve all generated variants.
- Keep each number, name, and sponsor as editable objects.
- Initial implementation generates independent editable player-name and number text objects, records player metadata in the document, and applies the active colorway's lettering/number/trim roles. Canvas placement presets are proportional composition aids, not verified garment-panel coordinates; CSV rosters and garment-template placement remain future work.

### 7. Garment Panel Navigator
- First-stage implementation stores front/back body, left/right sleeve, collar, cuff, pocket, and custom panel records. Starter panels are blank records only.
- Optional width and height use the document's unit; seam allowance and construction/measurement notes are stored per panel. Dimensions are explicitly user-entered and not independently verified.
- Editable artwork can be assigned to a panel; deleting a panel keeps artwork and clears its association.
- Next: source verified templates from actual measured patterns, then define panel outlines, seam lines, grain direction, print-safe areas, and panel-specific workspaces. Do not fabricate standard dimensions or claim production-ready pattern geometry.
- Represent front, back, sleeves, collar, cuffs, and trims as explicit panels.
- Show the selected panel's dimensions, safe area, bleed, and print method.
- Keep each panel's artwork grouped and exportable independently.
- Use verified supplier or self-measured templates; never guess production dimensions.

### 8. Print Preflight
- Check artwork dimensions, DPI, safe margins, bleed, missing fonts, unsupported objects, and color-profile assumptions.
- Distinguish warnings from blocking errors.
- Generate a production checklist for sublimation, DTF, screen printing, or other selected process.
- Never claim a generic PNG/SVG is embroidery-ready stitch data or that RGB preview colors guarantee exact print output.

### 9. Apparel Colorway and Variant Matrix
- Compare multiple body/trim/graphic combinations in one workspace.
- Link design elements to semantic color roles.
- Create client-facing variation boards from real project states.
- Keep each variant editable and traceable to its source design.

## Generative systems that preserve authorship

### 10. Seeded Graphic Generator
- Create controlled geometric compositions, line systems, abstract motifs, and repeatable backgrounds.
- Expose seed, symmetry, scale, density, rotation, palette, and complexity.
- Allow pinning individual generated elements while regenerating the rest.
- Every output remains a named editable group.

### 11. Controlled Variation Explorer
- Generate a small grid of deliberate alternatives from one design.
- Vary only selected dimensions (palette, motif density, type scale, layout balance).
- Keep the original untouched and let the user promote a variation into a new project or artboard.
- Avoid unbounded random output; explain which parameters changed.

### 12. Layout Assistant
- Offer suggestions such as balance, hierarchy, spacing, and alignment based on actual object bounds.
- Show suggestions as optional guides or proposed object moves.
- Never silently rewrite the user's composition.
- Start with deterministic geometry rules; consider AI-assisted suggestions later as an optional layer.

## Presentation and production

### 13. Client Presentation Board
- Assemble selected design variants, colorways, notes, and mockup angles into a review sheet.
- Add a clean presentation mode that hides editing chrome.
- Use only verified mockup assets; label 3D preview as unavailable when no suitable model exists.

### 14. Mockup Stage
- Place approved artwork on a 2D mockup or supported 3D garment.
- Provide front/back/side views, lighting presets, and neutral backgrounds.
- Keep the production artwork authoritative; presentation edits must not mutate source artwork.

### 15. Production Job Sheet
- Record client, garment type, sizes, quantity, print method, panel list, dimensions, and approved colorway.
- Generate a checklist and reference sheet from verified document data.
- Keep customer and order data local until a real persistence/security plan exists.

## Recommended implementation order

1. Finish and stabilize object editing, layer controls, properties, and undo/redo.
2. Add smart guides, snapping, align/distribute, and duplicate.
3. Add native editable groups and reusable style recipes.
4. Build typography composition and the Repeat Pattern Lab.
5. Add the semantic colorway model and Jersey Number/Player Kit Builder.
6. Build garment panel schemas from real measurements and licensed templates.
7. Add print preflight before expanding export formats.
8. Add mockup/presentation workflows only when verified assets exist.

## Architecture guardrails

- Generated output must remain editable and serializable in the native HABI document.
- Prefer deterministic generation and store seeds plus parameters for reproducibility.
- Keep artwork, garment template geometry, presentation mockups, and production settings as separate concepts.
- Never expose unsupported tools as working buttons.
- Never fabricate supplier measurements, asset provenance, licensing, print accuracy, or 3D coverage.
- Local-first remains the default; cloud features are optional and should not block core design work.


Colorway Studio adds document-level home/away/third/stealth/heritage variants with semantic
body, sleeve, trim, accent, number, lettering, and detail roles. Assigned artwork remains
editable and is recolored from the active variant.
