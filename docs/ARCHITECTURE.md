# Habi Architecture

Source of truth for product scope and engineering rules: docs/MASTER-PROJECT-PROMPT.md. Creative workflow concepts and recommended sequencing: docs/CREATIVE-WORKFLOW-IDEAS.md. The current milestone and verified progress are recorded in Section 23.

## Layering (dependencies point downward only)

1. app/, components/, editor/: UI shell and editor interaction
2. state/: transient runtime Zustand stores
3. engine/, apparel/, three/: document model, rendering, apparel, and 3D systems
4. storage/, file-system/: IndexedDB/OPFS persistence and import/export
5. lib/, types/, utils/: shared primitives

UI must not reach into rendering internals. Fabric.js is an implementation detail behind the editor canvas adapter. The Habi document model is the persistent source of truth and must remain independent of Fabric.js.

## Current implementation

- Phase 00: Next.js/TypeScript foundation, Tailwind tokens, brand constants, test tooling, and initial folder structure.
- Phase 01: application shell, menus, shortcuts, tabs, resizable/collapsible side dock, project browser, and IndexedDB project metadata.
- Phase 02: versioned editable document model, validated JSON serialization, IndexedDB document persistence, metadata-only project upgrade on first open, and a Fabric.js canvas adapter.
- Canvas renders rectangle, ellipse, and text objects. Users can add, select, move, resize, rotate, edit text, and explicitly save the editable document locally.
- Layer panel supports create, rename, reorder, hide/show, lock/unlock, active-layer selection, and deletion with its contents. The final layer cannot be deleted. New objects are created on the active layer.
- Properties panel is selection-aware: name, transform, opacity, fill, stroke, and text typography controls; canvas centering shortcuts are available.
- Style Kits: five editable starter recipes plus custom kits saved locally in IndexedDB. Each kit carries a four-role palette, typography defaults, shape stroke/corner settings, and spacing tokens. Kits can be captured from a selected object, applied as editable properties, or used to apply individual palette colors.
- Smart layout: moving objects snap to canvas edges/center and peer object edges/centers with temporary non-printing alignment overlays. Snapping and overlay visibility can be toggled independently.
- Multi-selection layout actions: duplicate, six edge/center alignments, and equal-gap horizontal/vertical distribution. These operations update the editable document model and participate in document history.
- Document history supports undo/redo, a bounded 100-entry stack, and coalescing consecutive edits to the same property. Toolbar buttons and Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z are available. Text inputs retain their native undo behavior.
- Controlled canvas refreshes suppress internal Fabric events so rendering updates do not become accidental document edits or history entries.
- Image objects are represented in the document schema. The initial local image asset store and import validation now exist; Fabric image rendering and PNG export integration remain outstanding.
- Garment Panel Navigator: document-level panel records cover front/back body, left/right sleeve, collar, cuff, pocket, and custom types. Width, height, seam allowance, and notes are stored in the document unit; dimensions are optional and explicitly user-entered. A blank starter shirt set contains labels only, not assumed measurements. Editable artwork can reference a panel ID; removing a panel clears the association without deleting artwork. Legacy documents migrate to an empty panel collection.

## Persistence boundaries

Zustand stores transient workspace state only. IndexedDB stores project metadata and serialized editable documents in the projects store, reusable design recipes in a separate designRecipes store, and image source/thumbnail Blobs in the imageAssets store (database version 3). Image objects reference assets by ID; binary image data must not be embedded in Zustand or document JSON. Undo/redo history is currently in-memory and is reset when a project is reopened.

## Rendering boundaries

The canvas adapter translates the versioned Habi document model to Fabric objects. Fabric runtime objects are not the native project format. Saving snapshots supported Fabric objects back into the document model and validates them through the serializer. React document state drives the canvas; canvas-originated object edits are snapshotted back into the model. Controlled document refreshes are guarded from generating duplicate modification events.

## Verification status

Latest GitHub Actions run #80 passed: typecheck, ESLint, 62 unit/integration tests, browser end-to-end tests, and production build. The run includes garment panel schema validation, Fabric panel-assignment snapshot coverage, and the panel specification persistence browser flow. Browser coverage includes project creation/validation, object property editing, undo/redo, layer operations, save/reload/reopen, and duplicating selected artwork. Smart-layout snapping/alignment/distribution geometry is covered by unit tests.

## Known limitations

- Style Kits currently apply to one selected object at a time; multi-object style application and recipe editing/renaming are future work.
- Save is currently explicit; autosave and crash recovery are not implemented.
- Only rectangle, ellipse, and text objects are currently rendered. Image asset persistence/import foundations exist, but Fabric image rendering and native PNG image export are not yet supported.
- Properties remain single-object controls; multi-selection transforms and grouping, advanced fills, gradients, and richer typography remain future work. Alignment/distribution actions operate on Fabric multi-selection and persist object coordinates.
- Undo/redo history is in-memory, bounded, and not restored across reloads. It stores document snapshots; a more granular command representation may be warranted as asset-heavy documents arrive.
- Project import/export and native .habi packaging are not implemented.
- No verified garment flat templates, presentation mockups, or 3D garment models are bundled yet. The Garment Panel Navigator stores user-entered measurements only; it does not provide production pattern shapes, grading, seam geometry, or verified fit data.
- Manual visual review on the user's target device is still recommended; automated browser tests do not replace design/production validation.


## Typography composition

Text remains a first-class editable document object. `src/engine/text/typography.ts`
provides deterministic apparel type treatments. Fabric renders text fill, stroke, font style,
underline, line height, and tracking. The serializer supplies additive defaults for older text
objects, and outlines remain editable text strokes rather than flattened artwork. Curved type
remains deferred until a vector path model exists.


## Repeat pattern engine

Repeat patterns are stored as document-level definitions containing a motif kind, seed,
tile dimensions, spacing, scale, density, rotation, palette, and the IDs of their generated
objects. The generator is deterministic for a given seed and parameter set, but emits ordinary
editable rectangle and ellipse objects across the document field. The object count is bounded
to protect canvas responsiveness. Regeneration replaces only objects owned by that definition;
removal deletes its generated objects and definition. Older documents are upgraded with an
empty pattern-definition list.


## Colorway model

Documents contain named colorway variants with semantic garment color roles (body, sleeve,
trim, accent, number, lettering, and detail). Fill-capable artwork objects may be assigned
one role. Applying or editing a colorway updates only assigned objects, preserving native
editable geometry and typography. Colorway definitions and the active variant are stored in
the document. Legacy documents receive the starter colorway set during deserialization.
\n## Image Lab\n\nThe Image Lab product direction, asset model, analysis boundaries, fidelity labels, integration requirements, and staged delivery plan are documented in `docs/IMAGE-LAB-ARCHITECTURE.md`. Image Lab is automatic-first and targets graphics, textures, patterns, typography, logos, shapes, and decorative elements. The original reference remains immutable; extracted assets retain provenance and distinguish source pixels, segmented source pixels, reconstruction, and vector approximation.\n

## Local image asset engine

Imported PNG, JPEG, and WebP files are stored as original Blobs in the IndexedDB `imageAssets` store, with separate PNG thumbnails and metadata. Documents reference these assets by `assetId`; they do not embed or rewrite the source image bytes. The Fabric adapter loads referenced assets asynchronously and applies document transforms, visibility, object opacity, and layer opacity. Native-size PNG export uses the same renderer. A missing or corrupt image is reported explicitly while other valid artwork continues to render. The asset library is local to the browser profile; moving a project to another device requires a future asset-package workflow.
