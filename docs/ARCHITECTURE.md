# Habi Architecture (Phase 00)

Source of truth for scope and rules: docs/MASTER-PROJECT-PROMPT.md (progress tracker in Section 23).

## Layering (dependencies point downward only)
1. app/, components/, editor/ : UI shell and editor interaction
2. state/ : runtime Zustand stores (never the project database)
3. engine/, apparel/, three/ : document model, rendering, apparel, 3D
4. file-system/, storage/ : import/export, IndexedDB/OPFS persistence
5. lib/, types/, utils/ : shared primitives (brand.ts lives here)

UI must not reach into rendering internals. Fabric.js is wrapped behind an engine/rendering interface so it can be replaced.

## Status
Phase 00: scaffold, tooling, tokens, brand constant.
Phase 01: workspace shell (commands + shortcuts, menus, tabs, dock, project browser with IndexedDB records). Canvas and editing arrive in Phase 02.

## Known limitations
No editor, storage, or file handling yet. Folders under src/ are empty placeholders for later phases.
