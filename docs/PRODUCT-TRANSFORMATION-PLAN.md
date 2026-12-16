# Habi Product Transformation

**Direction:** Habi is becoming a general-purpose creative editing platform with apparel production as a specialist workflow—not an apparel-only editor.

## Product promise
One approachable workspace for creating and editing visual work: logos, brand assets, posters, flyers, social graphics, web visuals, banners and tarpaulins, illustrations, image compositions, apparel artwork, and production layouts.

Habi should serve a first-time user who has never opened a graphics editor and a working designer who needs precise, repeatable control. It should be useful locally before accounts, subscriptions, or cloud infrastructure are required.

## Product architecture
Three connected workspaces share one editable document model, asset library, and export pipeline:
1. **Design Studio** — general raster/vector composition, typography, shapes, images, layers, selection, alignment, color, and effects.
2. **Apparel Studio** — garment templates, user-created blank mockups, garment views/panels, print areas, colorways, personalization, and production checks.
3. **Image Lab** — source-image inspection, extraction proposals, crops, and derived assets with clear source provenance.
A future **Presentation / Preview** space can render approved work in mockups and client-ready review sheets. 3D apparel visualization remains a specialist capability and must not block everyday 2D design.

## Non-negotiable product rules
- Every visible control must work. Hide or clearly label tools that are not implemented; never use disabled controls as decoration.
- Keep source files and original image assets intact. Prefer non-destructive edits and reversible history.
- Save editable project data, not only flattened previews. Projects must eventually be portable between devices with their referenced assets.
- Local-first: IndexedDB/OPFS, offline editing, recovery, and explicit project export before cloud sync.
- Beginners get plain-language labels, clear defaults, contextual help, sensible presets, and progressive disclosure. Advanced controls remain discoverable without overwhelming a new user.
- Do not claim professional print accuracy without correct dimensions, color handling, bleed, safe areas, fonts, and supplier-approved specifications.
- Never ship bundled fonts, templates, mockups, or 3D assets without verified license and provenance.
- Accessibility is a product requirement: keyboard access, visible focus, semantic controls, readable contrast, reduced-motion support, and usable touch targets.

## Experience model
### Home / project hub
Lead with a clear create action; offer graphic, logo, poster/print, and apparel starting intentions; keep Image Lab and Mockup Studio discoverable; show searchable recent projects and explain local storage; use helpful empty states.
### New project
Offer practical canvas presets for logo, social, story, poster, flyer, screen/presentation, web visual, apparel starter, and large-format starter. Always expose custom dimensions, units, and DPI. Explain that presets are starting points and production dimensions/specifications must be confirmed with the provider.
### Editing workspace
Use familiar patterns: menus/contextual controls, left tools, central canvas, right properties/layers, and clear status/zoom. Use plain-language labels, contextual properties, keyboard access, and progressive guidance. Make undo/redo, save state, zoom, pan, selection, and export status obvious. Keep the canvas visually calm.

## Transformation roadmap
### Track 1 — Product foundation and usability (now)
- [x] Reposition the home screen around general creative work, not garment-only tasks.
- [x] Add common canvas presets and a clear custom-size path.
- [x] Remove the disabled placeholder tool rail; keep only functional editing actions in the canvas workspace.
- [ ] Add explicit save/autosave state, recovery, and reliable reopen behavior.
- [ ] Add project search/sort, duplicate, rename, and safe delete.
- [ ] Add first-run onboarding and contextual help tied to actual available features.
- [ ] Responsive layout, keyboard accessibility, and tablet-friendly controls.
### Track 2 — Core graphic editor
- [ ] Complete image import/render/edit/export round-trip for PNG/JPEG/WebP.
- [ ] Build robust selection, transform, crop, brush, eraser, and color sampling.
- [ ] Build vector paths, pen/node editing, fills, strokes, and reusable shapes.
- [ ] Upgrade typography: font discovery, text boxes, wrapping, alignment, spacing, outlines, and licensing-aware font handling.
- [ ] Groups, masks, clipping, adjustment layers, and supported effects.
- [ ] Rulers, guides, grids, snapping, artboards, and multi-artboard documents.
- [ ] Native project package with linked assets; PNG/JPEG/WebP/SVG/PDF export with clear capability boundaries.
### Track 3 — Everyday design workflows
- [ ] Logo/brand workspace with reusable palettes, logo variations, and export sizes.
- [ ] Poster/flyer/social templates with editable elements and custom dimensions.
- [ ] Large-format layout helpers with scale-aware units, bleed/safe-area guides, and supplier presets (never guessed).
- [ ] Website visual/artboard presets and reusable layout components.
- [ ] Presentation sheets, variation boards, and client review exports.
### Track 4 — Apparel as a specialist studio
- [ ] Complete editable blank mockup builder across garment categories.
- [ ] Verified flat garment templates, real measurements, print areas, and production exports.
- [ ] Garment-specific colorways, player kits, personalization, and panel workflows.
- [ ] Optional 3D garment visualization with real UV mapping and texture synchronization.
### Track 5 — Reliability and release quality
- [ ] Test real workflows end-to-end on desktop and tablet.
- [ ] Project portability, autosave/recovery, import validation, and backup/export.
- [ ] Performance with large canvases and image-heavy documents.
- [ ] Dependency and asset-license audit, privacy disclosures, and clear local/cloud boundaries.
- [ ] User documentation, accessible onboarding, and release checklist.

## Current honest baseline
Habi already has an editable document model, IndexedDB persistence, Fabric-based canvas, text and shape creation, layers, object properties, undo/redo, smart layout, repeat patterns, colorways, player-kit generation, garment panels, Mockup Studio, and Image Lab foundations. Recent work added image editing controls and canvas navigation. The disabled left-side placeholder tool rail has been removed so the interface no longer presents unavailable tools as if they were ready.

Important gaps remain: autosave/recovery and project portability are incomplete; not every file format is supported; verified garment assets are not bundled; and the full general-purpose raster/vector toolset is not complete. The product must communicate these boundaries honestly.

## Definition of a useful release
A user can start from a suitable canvas or custom size, import assets, create and edit text/shapes/images, organize layers, undo/redo, save and reopen without data loss, and export a valid output for the intended use. Apparel users can additionally work from measured templates and verified production specs. The interface explains the workflow without requiring prior graphics-software knowledge.
