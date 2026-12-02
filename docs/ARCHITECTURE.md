# Habi Architecture

Source of truth for product scope and engineering rules: docs/MASTER-PROJECT-PROMPT.md. The current milestone and verified progress are recorded in Section 23.

## Layering (dependencies point downward only)

1. app/, components/, editor/: UI shell and editor interaction
2. state/: runtime Zustand stores (never the project database)
3. engine/, apparel/, three/: document model, rendering, apparel, and 3D systems
4. file-system/, storage/: import/export, IndexedDB/OPFS persistence
5. lib/, types/, utils/: shared primitives

UI must not reach into rendering internals. Fabric.js is an implementation detail behind a rendering adapter. The document model is the persistent source of truth and must remain independent of Fabric.js.

## Current implementation

- Phase 00: Next.js/TypeScript foundation, Tailwind tokens, brand constants, test tooling, and initial folder structure.
- Phase 01: application shell, menus, shortcuts, tabs, resizable/collapsible side dock, project browser, and IndexedDB project metadata.
- Phase 02 (in progress): versioned editable document model and validated JSON serialization have been added on branch phase-02/document-model. These are not yet connected to project persistence or the editor route.
- Canvas rendering, selection/transforms, full layer operations, command history, and native project package persistence remain outstanding.

## Persistence boundaries

Zustand stores transient workspace state only. IndexedDB stores projects and will later store document JSON and binary assets separately. Image objects reference asset IDs; large image data must not be embedded in the document model or runtime state.

## Verification status

The repository's existing Phase 01 tracker records TypeScript, ESLint, Vitest, and build checks from the earlier Claude session. The Phase 01 Playwright end-to-end test was written but not executed. The Phase 02 branch changes have not yet been run through typecheck, lint, tests, or a browser build in this session.

## Known limitations

- The editor route still displays document metadata rather than a canvas.
- Toolbar tools remain intentionally disabled until their engine milestones are implemented.
- Properties and Layers panels are empty-state shells.
- Project records currently persist metadata only; the editable document model is not yet stored.
- Open document tabs are runtime state and do not restore their complete state across reloads.
- No verified garment flat templates, presentation mockups, or 3D garment models are bundled yet.
