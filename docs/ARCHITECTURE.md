# Habi Architecture

Source of truth for product scope and engineering rules: docs/MASTER-PROJECT-PROMPT.md. The current milestone and verified progress are recorded in Section 23.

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
- Canvas currently renders rectangle, ellipse, and text objects. Users can add these objects, select them, move/resize/rotate them, and explicitly save the edited document locally.
- Layer panel now supports creating, renaming, reordering, hiding/showing, locking/unlocking, selecting an active layer, and deleting a layer with its contents. The final remaining layer cannot be deleted.
- Layer changes refresh the Fabric canvas from the document model; normal object transforms do not trigger that refresh.
- Image objects are represented in the document schema but are not rendered until asset storage and image import are implemented.

## Persistence boundaries

Zustand stores transient workspace state only. IndexedDB stores project metadata and the serialized editable document in the same project record. Image objects reference assets by ID; binary image data must be stored separately and must not be embedded in Zustand or the document JSON.

## Rendering boundaries

The canvas adapter translates the versioned Habi document model to Fabric objects. Fabric runtime objects are not the native project format. Saving snapshots supported Fabric objects back into the document model and validates them through the serializer.

## Verification status

TypeScript, ESLint, and 26 unit/integration tests passed on the prior CI run. The latest Playwright run exposed a strict-mode ambiguity in the project-reopen test selector; the selector has been narrowed to the project button's name prefix. Layer-management changes are awaiting a fresh CI run, including browser verification.

## Known limitations

- Save is currently explicit; autosave and crash recovery are not implemented.
- Only rectangle, ellipse, and text objects are rendered. Image assets are not yet supported.
- The Properties panel remains a placeholder; editable object properties are not yet wired.
- Undo/redo history is not implemented.
- Project import/export and native .habi packaging are not implemented.
- No verified garment flat templates, presentation mockups, or 3D garment models are bundled yet.
- Browser verification is still required before marking the full layer system complete.
