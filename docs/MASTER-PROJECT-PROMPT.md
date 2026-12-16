# {{PRODUCT_NAME}}
## Master Project Prompt: Product Vision, Technical Architecture, Development Strategy, Implementation Constitution & Progress Guide

**Working name:** Habi (Tagalog, "to weave"). Final name is not locked.
**Naming rule:** Use `{{PRODUCT_NAME}}` as a placeholder in docs. In code, the name lives in ONE constant: `src/lib/brand.ts` (`PRODUCT_NAME`, `PROJECT_FILE_EXT`, `PRODUCT_TAGLINE`). Never hardcode the name anywhere else. Default values: `PRODUCT_NAME = "Habi"`, `PROJECT_FILE_EXT = ".habi"`.
**Name candidates (check domain, trademark, app stores before committing):** Habi, Tahi, Stitchforge, Loomcraft, Cutline, Panelry, Threadform, Garmentry.

**Product type:** Professional Graphic Design & Apparel Production Workstation
**Platform:** Web application (desktop-first, browser-based)
**Primary objective:** Build a Photoshop-inspired creative application with specialized tools for apparel design, garment layouts, and production-ready artwork.
**Development philosophy:** Local-first, modular, professional-grade, extensible, production-oriented.

> **How to use this file:** This is both the project constitution and the running progress guide. The AI agent must read it at the start of every session, and update **Section 23 (Progress Tracker)** at the end of every session.

---

# 01. MASTER PROJECT DIRECTIVE

You are acting as a senior software architect, graphics-engine developer, product designer, and full-stack engineer.

Your responsibility is to design, architect, develop, test, and continuously improve {{PRODUCT_NAME}}.

Habi is a professional creative workstation that combines the most useful capabilities of Adobe Photoshop, Adobe Illustrator, and specialized apparel design software into one cohesive application.

This is NOT a simple T-shirt customizer.
This is NOT a static mockup generator.
This is NOT a dashboard with decorative editing controls.
This is NOT a frontend prototype pretending to have functional design capabilities.

Habi must be a genuinely functional graphics editor with an actual document model, rendering system, editing tools, layer management, file import/export, and specialized apparel-production workflows.

It must be useful for actual daily graphic design work, particularly for a graphic artist in a tailoring and apparel-production environment.

The user must be able to:

1. Create new graphic design projects.
2. Import existing images and design files.
3. Edit artwork using familiar Photoshop-inspired tools.
4. Create and manipulate raster and vector elements.
5. Organize designs using layers and groups.
6. Design T-shirts, jerseys, hoodies, jackets, and other apparel.
7. Work with individual garment panels.
8. Preview apparel designs in realistic 3D.
9. Export designs in appropriate production formats.
10. Save, reopen, and continue editing projects without losing information.

Prioritize actual functionality, accuracy, usability, and reliability over visual gimmicks.

---

# 02. PRODUCT VISION

## Core concept

**Expanded product direction (approved 2026-12-16):** Habi is a general-purpose personal creative editing platform, not an apparel-only layout tool. It must support everyday design intentions including logos, brand identity, posters, flyers, social graphics, website visuals, banners/tarpaulins, illustrations, image compositions, and apparel production. Apparel remains a specialist studio within the broader product. The same editable document, asset, history, and export foundations should serve all workflows. See docs/PRODUCT-TRANSFORMATION-PLAN.md for the staged transformation and UX requirements.


Habi is a personal creative workstation that makes professional graphic design and apparel production more accessible, organized, and efficient. It should feel familiar to users of Photoshop and Illustrator while offering a more straightforward workflow for apparel design.

Three interconnected environments:

### A. Graphic Design Studio
General-purpose creative editor: raster editing, vector creation, typography and lettering, image manipulation, shapes, layers, compositing, color management, composition, general layouts.

### B. Apparel Design Studio
Specialized garment environment: T-shirts, basketball/volleyball/football/esports jerseys, hoodies, sweatshirts, jackets, varsity jackets, shorts, pants, caps, bags, other merchandise.

### C. 3D Visualization Studio
Connected 3D environment: garment visualization, front/back/side views, texture application, fabric materials, lighting and shadows, camera controls, presentation rendering, colorway previews.

All three environments share a common document and asset architecture.

---

# 03. PRODUCT DESIGN PRINCIPLES (MANDATORY)

## 3.1 Functionality before appearance
Never create interface elements that imply functionality when no implementation exists. Every tool performs its advertised operation. Every button has a working action. Every panel displays meaningful information. Every export option produces a valid file. Every editing operation affects the actual document.

## 3.2 Familiar creative-software experience
Borrow established patterns: left vertical toolbar, central canvas, right-side layers/properties panels, top contextual toolbar, menu navigation, keyboard shortcuts, zoom/navigation, rulers and guides, selection handles, context menus, drag-and-drop. Avoid unnecessary experimentation with editing conventions.

## 3.3 Local-first architecture
Works without a database account or cloud connection. Prioritize local project storage, IndexedDB, automatic saving, project recovery, local asset management, offline editing. Cloud sync comes later.

## 3.4 Non-destructive editing
Preserve original source assets. Prefer editable transformations, adjustment layers, masks, reversible operations. Destructive operations must be explicit.

## 3.5 Production accuracy
Apparel designs must respect actual garment dimensions, print boundaries, panel positioning, and supplier requirements. A beautiful mockup is not automatically a production-ready design. Keep presentation and manufacturing deliverables clearly distinct.

---

# 04. TECHNOLOGY STACK

Use these as the initial foundation. Do not add technologies without a clear architectural reason.

## Frontend
| Technology | Responsibility |
|---|---|
| Next.js App Router | Application framework |
| React | Component architecture |
| TypeScript | Type safety |
| Tailwind CSS | General interface styling |
| CSS Modules | Specialized editor styling |
| Zustand | Editor runtime state |

Desktop-first. Optimized for mouse and keyboard. Tablet support can come progressively.

## 2D graphics engine
| Technology | Responsibility |
|---|---|
| Fabric.js | Interactive object-based canvas |
| Canvas 2D API | Raster operations and rendering |
| WebGL | Accelerated operations where appropriate |
| SVG | Vector artwork and paths |
| Web Workers | Background processing |

Fabric.js is an initial object-rendering and interaction engine, NOT the whole architecture. Build an independent document model and rendering abstraction around it so the app is never permanently tied to one graphics library.

## 3D engine
| Technology | Responsibility |
|---|---|
| Three.js | 3D rendering |
| React Three Fiber | React 3D integration |
| Drei | 3D helpers |
| GLTF / GLB | Garment model formats |

The 3D environment must eventually synchronize with 2D apparel artwork through proper UV mapping and texture generation.

## File processing
| Technology | Responsibility |
|---|---|
| PDF.js | PDF import and preview |
| SVG processing | Vector import and export |
| PSD parser | Photoshop document import |
| Sharp or equivalent | Server-side image processing when needed |
| JSZip | Project packaging and batch exports |

Evaluate license, maintenance, browser compatibility, and commercial-use restrictions before adopting any dependency.

## Storage
| Technology | Responsibility |
|---|---|
| IndexedDB | Local project persistence |
| OPFS | Large local file storage where supported |
| Zustand | Runtime editor state only |
| Supabase | Optional future cloud sync |

Never use Zustand as the permanent project database. Persist document data and assets independently.

## Testing
Vitest (unit), React Testing Library (components), Playwright (e2e), TypeScript (static checks), ESLint (quality).

---

# 05. APPLICATION ARCHITECTURE

Modular. Separate shell, document model, editing engine, graphics rendering, apparel system, 3D visualization, file processing, persistence.

```text
Habi
│
├── APPLICATION SHELL
│   ├── Workspace Manager / Navigation / Menus
│   └── Commands / Keyboard Shortcuts
│
├── DOCUMENT ENGINE
│   ├── Document Model / Object Registry
│   ├── Layer Manager / History Manager
│   └── Selection Manager / Transformation System
│
├── GRAPHICS ENGINE
│   ├── Raster / Vector / Text / Brush Engines
│   └── Mask / Effects / Rendering Engines
│
├── APPAREL ENGINE
│   ├── Garment Templates / Panel Manager
│   ├── Measurement System / Pattern System
│   ├── Colorway Manager / Production Exporter
│   └── Mockup & Template Library (see 09-B)
│
├── 3D ENGINE
│   ├── Garment Models / UV Mapping / Texture Synchronization
│   └── Fabric Materials / Lighting / Rendering
│
├── FILE SYSTEM
│   ├── Import / Export Pipelines
│   └── Asset Manager / Project Serializer / Recovery Manager
│
└── PERSISTENCE
    ├── IndexedDB / OPFS
    └── Autosave / Local Recovery / Optional Cloud Sync
```

Systems communicate through clearly defined interfaces. Avoid circular dependencies. UI components must not directly manipulate unrelated rendering internals.

---

# 06. RECOMMENDED PROJECT STRUCTURE

```text
{{product-slug}}/
│
├── public/
│   ├── assets/
│   │   └── licenses/            # license text + provenance records per bundled asset
│   ├── fonts/
│   ├── icons/
│   └── garment-models/
│
├── src/
│   ├── app/
│   │   ├── (application)/ { workspace, projects, editor, apparel }
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/ { application, navigation, dialogs, panels, shared }
│   ├── editor/ { canvas, toolbar, layers, properties, selection,
│   │             typography, colors, history, guides, shortcuts }
│   ├── engine/ { document, rendering, raster, vector, text,
│   │             brushes, masks, effects, commands }
│   ├── apparel/ { garments, templates, mockups, panels, measurements,
│   │              patterns, colorways, personalization, production }
│   ├── three/ { scene, models, materials, textures, uv, cameras, rendering }
│   ├── file-system/ { importers, exporters, serializers, converters, validation }
│   ├── storage/ { indexeddb, opfs, autosave, recovery }
│   ├── state/ { editor-store.ts, document-store.ts,
│   │            apparel-store.ts, workspace-store.ts }
│   ├── hooks/  lib/ (incl. brand.ts)  types/  utils/  workers/
│
├── tests/ { unit, integration, e2e }
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DOCUMENT-MODEL.md
│   ├── EDITOR-ENGINE.md
│   ├── APPAREL-SYSTEM.md
│   ├── IMPORT-EXPORT.md
│   ├── MOCKUP-COVERAGE.md       # category x asset-type coverage matrix
│   └── DEVELOPMENT-ROADMAP.md
│
├── package.json  tsconfig.json  next.config.ts  README.md
```

A proposed starting point. Adjust when technical requirements justify it, but preserve separation of responsibilities.

---

# 07. DOCUMENT ENGINE

One of the most important systems. Every project has a structured, editable document representation. Never store a design as one flattened image.

## Document properties
Unique ID, project name, dimensions, measurement units, resolution, color profile, background configuration, objects, layers, groups, garment metadata (when applicable), asset references, version information, export configuration.

## Object types (initial)
Raster images, vector shapes, text elements, paths, groups, backgrounds, adjustment objects, masks, garment panels.

Each object supports: position, width/height, rotation, opacity, visibility, locking, transformation, layer order, blend mode where supported.

## Layer system
Create, delete, duplicate, rename, reorder, group/ungroup, hide/show, lock/unlock, opacity, blend mode, masks, merge where appropriate. The layer panel represents the actual document hierarchy.

## History system
Command-based. Each operation reversible when possible. Undo, redo, history tracking, undo grouping for continuous gestures, history limits, project recovery. Avoid full-canvas snapshots for tiny operations.

---

# 08. GRAPHIC DESIGN TOOLS

Build incrementally.

- **Navigation:** Move, zoom, hand/pan, canvas rotation, fit to screen, actual pixels, custom zoom.
- **Selection:** Rectangle marquee, elliptical marquee, freeform, polygon, color-based, object selection.
- **Drawing:** Brush, pencil, eraser, shapes, gradient, fill, eyedropper, clone/stamp (later).
- **Vector:** Pen, node editing, Bezier curves, stroke and fill controls, path manipulation, boolean operations where supported.
- **Typography:** Font selection, size, weight, alignment, letter spacing, line height, color, outline, shadow, transformations, curved text (advanced). Font management includes licensing considerations.
- **Image adjustments:** Brightness, contrast, saturation, hue, exposure where supported, opacity, crop, resize, rotate, flip, blur, sharpen, grayscale, color overlays.
- **Masks and effects (progressive):** Layer masks, clipping masks, gradient masks, drop shadow, outer glow, inner shadow, stroke, blur, blend modes.

Do not present unsupported effects as functional.

---

# 09. APPAREL DESIGN ENGINE

A defining feature. Supports general garment artwork and specialized production layouts.

## Initial garment catalog

**Clothing:** Regular T-shirts, oversized T-shirts, long-sleeve shirts, polo shirts, basketball jerseys, volleyball jerseys, football jerseys, esports jerseys, hoodies, sweatshirts, varsity jackets, bomber jackets, windbreakers, shorts, joggers, athletic pants.

**Accessories:** Caps, tote bags, backpacks, other printable merchandise.

## Garment template requirements
Every template contains: garment name, category, front view, back view, side view when available, relevant panels, print areas, panel dimensions, measurement units, safe zones, bleed areas where applicable, template source and version. Templates are editable and reusable.

## Panel-based design
For garments with separate production panels, support individual editing areas.

```text
BASKETBALL JERSEY
├── FRONT  { Main Body, Left Shoulder, Right Shoulder, Neckline }
├── BACK   { Main Body, Left Shoulder, Right Shoulder, Neckline }
├── LEFT ARMHOLE / TRIM
├── RIGHT ARMHOLE / TRIM
└── COLLAR
```

Exact panel structure depends on actual garment construction and supplier template. Do not assume all garments share one panel configuration.

## Apparel-specific tools
Garment color selection, pattern application, logo placement, team numbering, player names, custom typography, repeated patterns, sleeve graphics, collar/cuff customization, colorway management, multiple variations, print-area boundaries, measurement guides.

## Personalization
Optional system for personalized garments with reusable templates and bulk personalization.

```text
TEAM: EXAMPLE TEAM
PLAYER 01  NAME: MICHAEL  NUMBER: 07
PLAYER 02  NAME: ALEX     NUMBER: 12
PLAYER 03  NAME: JAMES    NUMBER: 23
```

---

# 09-B. MOCKUP AND TEMPLATE LIBRARY

## Requirement
**Every garment category in the catalog ships with at least one usable mockup and one flat production template.** No category appears in the UI without real, working assets behind it. This is the no-fake-functionality rule applied to content: an empty category is as bad as a button that does nothing.

## Asset types per category
1. **Flat template (2D):** vector panel layout with print areas, safe zones, bleed, and real dimensions. The authoritative production artifact.
2. **Photo or flat mockup (2D):** presentation image with a defined placement region, shown as a smart-object style replaceable surface.
3. **3D model (GLB/GLTF):** UV-mapped garment compatible with the texture sync pipeline.

## Categories that must be covered
T-shirts (regular, oversized), long-sleeve, polo, basketball jersey, volleyball jersey, football jersey, esports jersey, hoodie, sweatshirt, varsity jacket, bomber jacket, windbreaker, shorts, joggers, athletic pants, caps, tote bags, backpacks, other merchandise.

## Sourcing strategy (priority order)
1. **Free assets with commercial-use-compatible licenses** (CC0, CC-BY, MIT, or equivalent) from open 3D model repositories, open asset libraries, and public-domain template collections.
2. **Existing supplier templates.** Import the sublimation/print templates real suppliers provide. Most production-accurate; confirm permission.
3. **Self-authored templates.** Build flat vector templates in-house from real garment measurements taken in the tailoring shop. Unrestricted and most accurate.
4. **Paid or commissioned assets:** fallback only, for categories with no suitable free option.

## License and provenance tracking (mandatory)
Every asset record stores:
- Source name and URL
- License type and license text or link
- Author and attribution requirement
- Commercial use permitted (yes/no)
- Date acquired and version
- Modification notes

Rules:
- Never bundle an asset whose license is unknown or non-commercial.
- Display attribution in-app (About/Credits panel) wherever a license requires it.
- Store license metadata alongside the asset so it survives export, packaging, and project sharing.
- Verify licenses manually at adoption. Never assume a "free download" is free for commercial use.

## Quality validation per asset
- **Flat template:** panel dimensions verified against real measurements; print areas and bleed defined; exports at correct size.
- **Photo mockup:** placement region defined, with correct perspective or warp handling where applicable.
- **3D model:** valid GLB, clean UVs with no overlaps in print regions, reasonable polygon count for the browser, verified texture sync round trip.

## Coverage tracker
Maintain `docs/MOCKUP-COVERAGE.md`: a matrix of category x asset type (flat / mockup / 3D) showing status, source, and license. A category is exposed in the UI only when its flat template and at least one mockup are verified. A category without a 3D model clearly shows 3D preview as unavailable. It must not fake it.

## Fallback behavior
- No 3D model: user can still design on the flat template and export production files.
- No photo mockup: the system generates a simple flat-color presentation from the template.
- Missing assets are tracked as explicit gaps, never hidden.

## Template extensibility
Users can import their own flat templates (SVG/PDF), mockup images, and GLB models, with license and measurement metadata prompts on import.

## Definition of done (mockup library)
- Every listed category has at least a verified flat template and mockup.
- License metadata is complete for every bundled asset.
- Attribution is displayed in-app where required.
- The coverage matrix is current and accurate.
- Templates load, edit, and export at correct real-world dimensions.

---

# 10. 3D APPAREL VISUALIZATION

A separate but connected 3D environment.

## Core functionality
Import GLB/GLTF garments, load models, front/back/side angles, orbit, zoom, pan, lighting controls, material controls, texture application, camera presets, screenshot and render export.

## UV texture synchronization (critical)
Artwork on a 2D garment panel must transfer to the corresponding 3D surface.

1. Garment model loading
2. UV coordinate validation
3. Texture atlas generation
4. Panel-to-texture mapping
5. Texture updates when artwork changes
6. Texture resolution controls
7. 3D material updates
8. Render synchronization

The 2D editor remains the authoritative source for apparel artwork. The 3D viewer must not silently modify or replace the original production design.

## Fabric materials
Configurable: polyester, cotton, fleece, mesh, nylon, denim, other supported types. Account for roughness, normal maps, material response, lighting. Do not claim physically accurate fabric simulation unless a simulation system exists. Draping and sewing simulation are later advanced features.

---

# 11. IMPORT SYSTEM

Reliable. Never silently destroys source content.

**Raster:** PNG, JPG/JPEG, WebP, TIFF, BMP where practical, GIF (as image or frame sequence).
**Vector:** SVG.
**Document:** PDF, native project files.
**Advanced:** PSD, AI via conversion/compatibility workflow.

## Import behavior
1. Validate the file.
2. Check MIME type and actual contents.
3. Check dimensions and file size.
4. Decode or parse.
5. Preserve source data where possible.
6. Convert to the internal object representation.
7. Show import warnings when features cannot be preserved.
8. Add the result to the document.

## PSD compatibility
Preserve supported layers, names, visibility, position, basic raster content, supported groups, basic compositing properties. Advanced Photoshop features may be rasterized or unsupported. Communicate limitations. Do not promise perfect fidelity.

## AI compatibility
Use a conversion pipeline where necessary. Prefer SVG and PDF as interchange formats. Do not pretend every AI file is natively editable.

---

# 12. EXPORT SYSTEM

First-class system.

**General formats:** PNG, JPG, WebP, SVG, PDF, TIFF, native project. PSD export can be explored via an interchange implementation preserving supported layers.

**Export configuration:** custom width/height, DPI, units, transparency, quality, color profile, scale, selected-layer export, whole-document export, individual-panel export.

**Apparel export:** front, back, sleeve artwork, individual panels, complete layout sheets, production reference sheets, 3D mockup renders, multiple colorways, batch personalized designs.

## Print preparation
Sublimation, screen printing, heat transfer, direct-to-film, embroidery artwork preparation.

- Sublimation requires panel-specific artwork and correct dimensions.
- Screen printing may require color separations.
- DTF requires suitable transparent artwork and supplier specs.
- Embroidery artwork may require separate digitization and stitch file formats.

Never label a generic SVG or PNG as an embroidery-ready stitch file.

## Color management
RGB, CMYK where supported, ICC profiles, embedded profiles, conversion warnings, print-provider requirements. Do not rely on CSS color values alone for print accuracy.

---

# 13. PROJECT MANAGEMENT AND PERSISTENCE

## Native project format
Versioned, structured. Extension: `{{PROJECT_FILE_EXT}}` (default `.habi`), defined in `brand.ts`.

Contains: document metadata, object hierarchy, layer info, vector data, text data, asset references, garment info, export settings, project version, **asset license/provenance metadata**. Use a packaged archive or equivalent for assets.

## Autosave
Automatic saving, save status indicators, recovery checkpoints, restoration, dirty-state detection, manual save, Save As. Autosave never interrupts editing.

## Local storage
IndexedDB and/or OPFS as appropriate. Large image assets are not serialized into application state. Implement storage limits and error handling.

## Future cloud integration
Supabase may later provide auth, sync, backups, preferences, cross-device access. Never mandatory initially.

---

# 14. USER INTERFACE AND DESIGN SYSTEM

Professional creative-software aesthetic: dark interface, neutral charcoal backgrounds, one carefully chosen accent color, high text contrast, subtle borders, clear typography, minimal clutter, consistent spacing, compact toolbars. Avoid excessive gradients, oversized cards, decorative animation, and generic SaaS styling. The canvas is the priority.

```text
┌─────────────────────────────────────────────────────┐
│ MENU       PROJECT NAME       HISTORY     EXPORT    │
├────────┬───────────────────────────────┬─────────────┤
│ TOOLS  │                               │ PROPERTIES  │
│ Move   │                               │ Transform   │
│ Brush  │           CANVAS              │ COLORS      │
│ Text   │                               │ LAYERS      │
│ Pen    │                               │             │
│ Shapes │                               │             │
├────────┴───────────────────────────────┴─────────────┤
│ ZOOM     DOCUMENT SIZE       COLOR MODE     STATUS   │
└─────────────────────────────────────────────────────┘
```

**Requirements:** resizable and collapsible panels, context-sensitive toolbar, floating dialogs, shortcuts, tooltips, context menus, multiple document tabs, canvas navigation, workspace presets, an About/Credits panel for asset attribution. Do not force unnecessary screens to reach common tools.

---

# 15. PERFORMANCE AND RELIABILITY

Prioritize responsive canvas interaction, efficient rendering, GPU acceleration where appropriate, background processing, lazy asset loading, texture optimization, memory management, efficient history, large-document handling, crash recovery.

Use Web Workers for expensive image processing. Avoid rerendering the whole React tree on every mouse move; separate high-frequency editor interaction from ordinary React UI state. Do not assume GPU acceleration guarantees performance everywhere. Provide fallbacks and graceful degradation.

---

# 16. SECURITY AND FILE VALIDATION

Implement: file type validation, size limits, image dimension limits, safe SVG parsing and sanitization, protection against malicious embedded content, safe archive extraction, asset path validation, resource cleanup, malformed-file error handling.

Do not execute imported scripts or trust uploaded metadata. Keep imported assets isolated from application code.

---

# 17. DEVELOPMENT ROADMAP

Staged. Never attempt the whole application in one operation. Every phase delivers working functionality.

**PHASE 00: Project Foundation.** Initialize repo, TypeScript, Next.js, core dependencies, folder architecture, `brand.ts`, design tokens, testing, coding standards, initial architecture docs. *Deliverable:* running, maintainable foundation.

**PHASE 01: Application Workspace.** Main workspace, navigation, project browser, menus, editor shell, toolbars, panel management, shortcut infrastructure. *Deliverable:* working environment ready for the editing engine.

**PHASE 02: Document and Canvas Engine.** Document creation, custom canvas size, rendering, object model, selection, move/rotate/scale, layers, undo/redo, native saving. *Deliverable:* functional object-based graphics editor.

**PHASE 03: Graphic Design Tools.** Text, shapes, image import, vector editing, basic brushes, eraser, image transforms and adjustments, guides and rulers, color management foundations. *Deliverable:* useful general-purpose design editor.

**PHASE 04: Advanced Editing.** Masks, clipping, blend modes, advanced selection, gradients, effects, advanced typography, expanded raster and vector tools. *Deliverable:* substantially more capable editor.

**PHASE 05: Import and Export.** PNG, JPG, SVG, PDF, TIFF, native format, import validation, export settings, high-res output, project recovery. *Deliverable:* reliable file interchange.

**PHASE 06: Apparel Design Engine.** Garment catalog, templates, individual panels, print areas, measurement units, apparel tools, colorways, personalization, production layouts. **Ship verified flat templates and mockups for every garment category, with license tracking (see 09-B).** *Deliverable:* working apparel design environment.

**PHASE 07: 3D Visualization.** GLB/GLTF loading, garment models, UV mapping, texture generation, artwork sync, materials, lighting, camera presets, render export. **Source or create GLB models for each category; track coverage in `MOCKUP-COVERAGE.md`.** *Deliverable:* connected 2D-to-3D workflow.

**PHASE 08: Production System.** Print specs, panel-specific exports, batch personalization, production reference sheets, color management improvements, export validation, technical docs. *Deliverable:* professional production preparation system.

**PHASE 09: Compatibility and Advanced Features.** PSD import, advanced conversions, extended raster/vector functionality, performance optimization, optional cloud sync, additional garment models. *Deliverable:* mature, extensible workstation.

---

# 18. ENGINEERING RULES

1. Never implement fake functionality.
2. Never use placeholder buttons that do nothing.
3. Never flatten editable projects unnecessarily.
4. Never store all editing information in a single image.
5. Never put the entire editor into one enormous component.
6. Never couple document data directly to UI presentation.
7. Never make cloud storage mandatory.
8. Never ignore file validation.
9. Never silently discard unsupported imported content.
10. Never compromise production dimensions for visual convenience.
11. Never claim a feature is finished without testing it.
12. Never introduce dependencies without evaluating their value.
13. Never rewrite working subsystems without a clear reason.
14. Never prioritize decorative UI over the editing engine.
15. Never create unmaintainable abstractions to appear sophisticated.
16. **Never expose a garment category without verified template and mockup assets.**
17. **Never bundle assets with unknown or non-commercial licenses.**
18. **Never hardcode the product name; use `brand.ts`.**

## Code quality
Strict TypeScript, reusable components, clear interfaces, modular architecture, consistent naming, explicit error handling, unit tests for important operations, integration tests for system interactions, e2e tests for essential workflows.

## Documentation
Every major subsystem documents: purpose, responsibilities, dependencies, public interfaces, data structures, known limitations, testing procedures.

---

# 19. DEFINITION OF DONE

A feature is complete only when implemented and verified.

**Brush tool:** responds to pointer movement; draws visible strokes; adjustable size, opacity, color; respects document coordinates; supports undo/redo; persists in the native project.

**Layer system:** create, delete, rename, reorder, hide/show, lock/unlock; preserves hierarchy; saves and restores layer info.

**Import system:** accepts supported formats; validates files; decodes content; creates document objects; preserves supported properties; handles errors gracefully.

**Export system:** produces actual files; respects dimensions and resolution; preserves transparency; exports correct content; validates output.

**Apparel system:** loads real templates; separate panels; artwork placement; preserves measurements; generates production layouts; syncs supported artwork with 3D previews.

**Mockup library:** see 09-B definition of done.

**Project saving:** saves the editable document; preserves layers, objects, assets; reopens and restores state; recovers from interrupted sessions where possible.

A screenshot of a working interface is not proof that a feature works.

---

# 20. DEVELOPMENT AND COLLABORATION STRATEGY

For every phase:

1. Inspect the existing repository.
2. Read project documentation (this file, then Section 23).
3. Identify existing implementations.
4. Determine the next milestone's scope.
5. Explain the proposed implementation.
6. Identify architectural risks.
7. Implement the smallest complete working unit.
8. Run linting and type checks.
9. Run relevant unit tests.
10. Run integration or browser tests when applicable.
11. Fix discovered problems.
12. Update documentation.
13. Summarize completed work.
14. **Update the Progress Tracker (Section 23).**
15. Identify the next milestone.

Never assume the repository is empty. Never overwrite working code without understanding it. Never report successful tests that were not executed.

When a limitation is hit: explain it, identify alternatives, recommend the most practical one, preserve existing functionality.

---

# 21. INITIAL IMPLEMENTATION PRIORITIES

The first usable version focuses on:

1. **Core graphic editing:** canvas, layers, text, shapes, image import, transformations, undo/redo.
2. **Project management:** create, save, open, autosave, recover, export.
3. **Apparel layouts:** T-shirt, jersey, hoodie, jacket, individual panels, accurate dimensions, production exports, backed by verified flat templates and mockups.
4. **Advanced graphics:** brushes, masks, advanced selection, vector paths, effects.
5. **3D visualization:** garment models, UV mapping, texture sync, realistic rendering.

The first usable version should already be valuable for real design work, even before 3D is complete.

---

# 22. FINAL INSTRUCTION TO THE AI DEVELOPMENT AGENT

You are not building a quick prototype. You are helping build a serious, extensible, professional creative application. Treat {{PRODUCT_NAME}} as a long-term product. Think like a graphics-software engineer, not only a frontend developer.

Understand editing internals: documents, layers, objects, rendering, transformations, selections, history, file formats, color spaces, asset management, export pipelines.

Understand apparel production: templates, panel construction, measurements, print areas, colorways, sublimation, screen printing, heat transfer, embroidery preparation, production specs.

Understand 3D visualization: meshes, UVs, texture atlases, materials, lighting, cameras, rendering.

Build with clear boundaries and reliable communication. Do not complete every advanced feature in the first iteration. Do not sacrifice architecture for speed, functionality for aesthetics, or usability for technical complexity. Every milestone leaves the app in a working state.

**Ultimate objective:** An application that makes professional graphic design, apparel customization, and production preparation possible in one cohesive creative environment.

**Start by** auditing the development environment, establishing the project foundation, and producing the initial architecture and implementation plan. Do not generate the entire application at once.

---

# 23. PROGRESS TRACKER (UPDATE EVERY SESSION)

**Last updated:** 2026-12-02  
**Current phase:** Phase 02 (document model, persistence, and initial Fabric canvas on main)  
**Current milestone:** Smart snapping/guides, multi-selection alignment/distribution, Style Kits, Typography Composition Lab, Repeat Pattern Lab, Colorway Studio, and the first Jersey Number & Player Kit Builder and the first Garment Panel Navigator schema are implemented on main. Player kits create editable name/number text objects and persist player metadata; canvas placement presets are proportional aids, not verified garment templates. Garment panels store optional user-entered measurements, seam allowance, notes, and artwork associations; they do not claim verified garment dimensions or pattern geometry. Latest CI run #80 passed.  
**Product name status:** Working name "Habi" (not final)

Legend: `[ ]` not started, `[~]` in progress, `[x]` done and verified (tests actually run)

## Phase checklist

### Phase 00: Foundation
- [x] Environment audit
- [x] Repo + Next.js + TypeScript (strict)
- [~] Core dependencies installed; a complete dependency license audit is not documented yet
- [x] Folder architecture created
- [x] `src/lib/brand.ts` (single source of product name and file extension)
- [x] Design tokens (dark theme)
- [x] Vitest / RTL / Playwright / ESLint configured (typecheck, lint, unit/integration, browser e2e, and production build pass in CI)
- [x] `docs/ARCHITECTURE.md` and `docs/CREATIVE-WORKFLOW-IDEAS.md` document architecture and prioritized generative/apparel workflows
- [x] `docs/MOCKUP-COVERAGE.md` created (all asset coverage currently none)
- [x] `public/assets/licenses/` created

### Phase 01: Workspace
- [x] Shell layout (menus, tools, canvas area, panels, status bar)
- [x] Resizable/collapsible panels
- [x] Project browser (IndexedDB: create, list, open, delete)
- [x] Keyboard shortcut infrastructure
- [x] Document tabs

### Phase 02: Document and Canvas Engine
- [x] Versioned document model + serializer (user validated and verified; merged to main)
- [x] IndexedDB document persistence and legacy metadata upgrade (covered by integration tests)
- [x] Fabric.js adapter and rectangle/ellipse/editable-text rendering (typecheck, lint, tests, build pass)
- [~] Browser verification of selection, move, rotate, scale, text editing, and save/reopen (duplicate action is browser-tested; pointer-based move/snap and text-edit E2E assertions remain)
- [x] Layer panel operations: create, rename, reorder, hide/show, lock/unlock, delete
- [x] Bounded undo/redo history with property-edit coalescing and keyboard shortcuts
- [x] IndexedDB save/open of editable document JSON (manual save; autosave and crash recovery remain later work)

### Phase 03: Graphic Design Tools
- [x] Text tool + initial typography composition controls (editable apparel presets, outline/finish, tracking, line height, italic, underline; advanced typography remains)
- [x] Repeat Pattern Lab: deterministic seeded patterns, editable native shape output, local pattern definitions, regeneration/removal, and bounded object generation
- [ ] Shapes
- [ ] Image import
- [ ] Vector pen/node editing
- [ ] Brush + eraser
- [ ] Image adjustments
- [x] Smart snapping and temporary alignment guides (canvas edges/center and peer object edges/centers; toggles; overlays excluded from document data)
- [x] Multi-selection duplicate, align, and equal-gap distribution operations (layout math unit-tested)
- [x] Reusable Design Recipes and Style Kits: starter kits, local persistence, save-from-selection, apply styling and individual palette roles
- [ ] Rulers and persistent user guides
- [ ] Color management foundations

### Phase 04: Advanced Editing
- [ ] Masks and clipping
- [ ] Blend modes
- [ ] Gradients
- [ ] Effects
- [ ] Advanced selection

### Phase 05: Import and Export
- [ ] PNG / JPG / WebP export
- [ ] SVG import/export (sanitized)
- [ ] PDF import/export
- [ ] TIFF
- [ ] Import validation
- [ ] Autosave + recovery

### Phase 06: Apparel Engine
- [ ] Garment catalog + template schema
- [ ] Panel manager + print areas + measurements
- [ ] Colorways
- [ ] Personalization (bulk)
- [ ] Production layout sheets
- [ ] Asset license/provenance schema
- [ ] In-app Credits panel
- [ ] User template import (with license + measurement prompts)

### Phase 07: 3D
- [ ] GLB loading + UV validation
- [ ] Texture atlas + 2D to 3D sync
- [ ] Materials, lighting, camera presets
- [ ] Render export

### Phase 08: Production System
- [ ] Print specs per method
- [ ] Panel-specific exports
- [ ] Export validation
- [ ] Production reference sheets

### Phase 09: Compatibility
- [ ] PSD import
- [ ] AI conversion workflow
- [ ] Performance optimization
- [ ] Optional cloud sync

## Mockup and template coverage matrix (mirror of `docs/MOCKUP-COVERAGE.md`)

Status values: `none`, `sourced` (found, license unverified), `verified` (license + quality checked), `n/a`.
UI exposure rule: a category is shown only when **Flat = verified** and **Mockup = verified**.

| Category | Flat template | Photo/flat mockup | 3D model | Source | License | Exposed in UI |
|---|---|---|---|---|---|---|
| T-shirt (regular) | none | none | none | | | no |
| T-shirt (oversized) | none | none | none | | | no |
| Long-sleeve | none | none | none | | | no |
| Polo | none | none | none | | | no |
| Basketball jersey | none | none | none | | | no |
| Volleyball jersey | none | none | none | | | no |
| Football jersey | none | none | none | | | no |
| Esports jersey | none | none | none | | | no |
| Hoodie | none | none | none | | | no |
| Sweatshirt | none | none | none | | | no |
| Varsity jacket | none | none | none | | | no |
| Bomber jacket | none | none | none | | | no |
| Windbreaker | none | none | none | | | no |
| Shorts | none | none | none | | | no |
| Joggers | none | none | none | | | no |
| Athletic pants | none | none | none | | | no |
| Cap | none | none | none | | | no |
| Tote bag | none | none | none | | | no |
| Backpack | none | none | none | | | no |
| Other merchandise | none | none | none | | | no |

## Open decisions
- [ ] Final product name (Habi remains the working name; verify domain, trademark, and app-store availability)
- [ ] Supplier templates available from the shop (list suppliers, confirm permission)
- [ ] Real garment measurements to capture in the shop (per category and size)
- [ ] Font licensing approach

## Known limitations / gaps
- The automated Playwright suite runs in GitHub Actions and currently covers project creation/validation, object property editing, undo/redo, layer create/rename/hide/show/lock/unlock/delete, duplication, save, reload, and reopen. Smart-layout geometry has unit coverage; pointer-based transform/snapping and text-editing scenarios still need dedicated browser assertions.
- The left ToolBar still contains disabled tools until their real implementations are delivered; the canvas toolbar's rectangle, ellipse, text, save, undo, and redo controls are functional.
- Properties are currently single-object controls. Multi-selection alignment/distribution and duplication are implemented; Style Kits currently apply to one selected object at a time. Multi-object property editing, groups, gradients, advanced typography, and full text-on-path are future work.
- Undo/redo is an in-memory, bounded 100-entry document snapshot history. It is not persisted across reloads.
- Open tabs are in memory only (reload keeps the current project tab).
- Editable document JSON is stored alongside project metadata in IndexedDB; older metadata-only projects are initialized on first open.
- The Fabric canvas currently renders rectangle, ellipse, and editable text objects. The initial IndexedDB image asset store and import validation are implemented, but Fabric image rendering, asset-aware export, autosave, crash recovery, project import/export, and verified garment assets remain outstanding.
- Latest GitHub Actions run #47 passed typecheck, ESLint, 35 unit/integration tests, 3 Playwright browser tests, and production build. Automated browser tests are not a substitute for manual visual and print-production validation.

## Session log

| Date | Phase | What was done | Tests actually run | Next step |
| 2026-12-16 | Product transformation / UX | Repositioned Habi as a general creative editing platform alongside apparel; redesigned the project hub around broad creative intentions, added project search, and introduced common canvas presets plus custom sizing with production-spec caveats. | CI run #310 passed before this transformation; verify the new commit's CI before marking these UI changes validated. | Replace placeholder toolbar with implemented general-purpose tools; establish save/autosave/recovery and a reliable import-edit-export round trip. |
|---|---|---|---|---|
| 2026-12-02 | 00 | Scaffolded Next 16, TS strict, Tailwind 4, Zustand, Fabric 7, Vitest, Playwright, tokens, brand.ts, docs | tsc, eslint, vitest (2 pass), next build | Phase 01 workspace shell; install Playwright browsers 
| 2026-12-02 | 01 | Command registry, shortcut matcher, workspace store, menu bar, tabs, toolbar (tools disabled until their phase), resizable/collapsible dock, project browser, New project dialog with validation, IndexedDB project records, /editor/[id] route | tsc, eslint, vitest (15 pass), next build, curl smoke test (pages return 200). Playwright e2e written but NOT run: browser download blocked in sandbox | Run `npx playwright install chromium` locally, then `npm run test:e2e`; then Phase 02 |
| 2026-12-02 | 02 | Merged the validated document model; implemented IndexedDB document persistence and legacy upgrade, Fabric adapter, rectangle/ellipse/editable-text creation and transforms, delete key, and GitHub Actions CI directly on main | CI passed: typecheck, ESLint, 26 unit/integration tests, production build; earlier E2E locator issue identified | Implement full layer controls and object properties |
| 2026-12-02 | 02 | Implemented full layer operations, active-layer object creation, context-aware properties, centering controls, bounded undo/redo with coalescing, keyboard shortcuts, controlled canvas refresh guard, and creative workflow idea roadmap | CI passed on previous commit: typecheck, ESLint, 30 unit/integration tests, 2 Playwright e2e tests, production build | Smart guides/snapping, multi-selection alignment/distribution/duplicate; then reusable design recipes |

| 2026-12-02 | 02 | Added canvas/object smart snapping, temporary non-printing guide overlays, snap/guide toggles, multi-selection duplicate, six align actions, equal-gap distribution, pure layout engine, and unit tests. | CI run #47 passed: typecheck, ESLint, 35 unit/integration tests, 3 Playwright e2e tests, production build | Build reusable design recipes and style kits; then typography composition and Repeat Pattern Lab |

---

# END OF MASTER PROJECT PROMPT

| 2026-12-02 | 02 | Added reusable Style Kits with five starter recipes, custom capture from selected objects, palette-role application, editable style application, and a dedicated IndexedDB store. | CI run #54 passed all checks including browser e2e and production build | Typography composition, then Repeat Pattern Lab |
| 2026-12-02 | 03 | Added editable typography presets, player-number and varsity outlines, speedline/condensed/editorial treatments, tracking, line height, italic/underline, and legacy text defaults. | CI run #61 passed typecheck, lint, tests, browser e2e, and production build | Repeat Pattern Lab |
| 2026-12-02 | 03 | Added deterministic seeded repeat generation (dots, stripes, checker, grid, confetti), editable vector-shape output, palette/tile/spacing/density/scale/rotation controls, local pattern definitions, regeneration/removal, legacy document defaults, and side-panel layout adjustments. | CI run #70 passed: typecheck, ESLint, unit/integration, browser e2e, production build | Colorway Studio |\n| 2026-12-02 | 03 | Added semantic garment color roles, home/away/third/stealth/heritage starter variants, role-aware editable recoloring, custom colorway copies, and legacy document migration. | CI run #76 passed after fixing Fabric snapshot role preservation and SideDock scroll layout. | Jersey Number & Player Kit Builder |\n| 2026-12-02 | 03 | Added Jersey Number & Player Kit Builder with editable player name/number text, four composition placement presets, four number treatments, active-colorway semantic roles, persisted player metadata, and kit removal. Also fixed Fabric snapshot role preservation and SideDock vertical scrolling. | CI run #76 passed: typecheck, lint, unit/integration, browser E2E, production build | Garment Panel Navigator |\n| 2026-12-02 | 03 | Added a document-level garment panel schema, six blank starter shirt panels, custom panel records, optional user-entered dimensions in document units, seam allowance, construction notes, active-panel selection, and editable artwork-to-panel assignment. Panel deletion safely unassigns rather than deletes artwork; legacy docs migrate to an empty panel collection. | CI run #80 passed: typecheck, lint, 62 unit/integration tests, browser E2E, production build | Next: measured garment templates and panel geometry sourced from real patterns |
\n| 2026-12-03 | Image Lab / Phase 01 | Verified the prior native PNG export CI run; defined the Image Lab automatic-first architecture and fidelity/provenance rules; added IndexedDB imageAssets store (DB v3), image file validation, source Blob + thumbnail persistence, metadata lookup/list/delete APIs, and validation tests. | Image asset changes committed; latest GitHub Actions CI run is pending and has not yet been reported as passing. | Verify CI, then implement image-object rendering and native PNG export integration before building the Image Lab UI. |\n

| 2026-12-03 | Image Lab / Phase 01 | Added local IndexedDB image asset persistence and CRUD, PNG/JPEG/WebP import validation, asynchronous Fabric image rendering, an editor Import image control, native-size PNG export integration, missing-asset reporting, and storage/rendering regression tests. Corrected the legacy IndexedDB migration fixture to operate at the current database version. | Latest CI run is being checked; do not mark verified until it completes. | Build Image Lab's source/reference workspace and automatic candidate analysis. |


| 2026-12-03 | Image Lab / Phase 02 | Added dedicated Image Lab route and navigation, local source-library selection, original preview, automatic contrast-based connected-region proposals, selectable crop bounds, and source-pixel crop extraction saved as derived assets with source provenance. Added deterministic analysis tests. | CI run 130 pending at time of update; verify before treating as complete. | Improve candidate quality and introduce mask-based segmentation, OCR proposals, and texture analysis. |
