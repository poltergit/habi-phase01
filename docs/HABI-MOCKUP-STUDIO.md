# HABI Mockup Studio

## Product intent

Mockups are user-owned reusable starting points, not a fixed catalogue of garment templates. Users can create mockups for existing or entirely custom categories, name their views, define their own design panels, and choose canvas dimensions and resolution.

## Current first milestone

- A dedicated Mockup Studio at `/mockups`.
- Category suggestions plus free-form custom categories.
- User-defined canvas size, unit, DPI, views, and panel/design-area names.
- Local IndexedDB persistence and category filtering.
- Use a saved mockup to create a new editable project with its panel structure.
- Deleting a mockup does not delete projects previously created from it.

## Data and safety

- Mockup templates are stored separately from projects and image assets.
- Existing IndexedDB data is preserved by upgrading the database version and adding a new object store.
- Canvas dimensions are not garment measurements. Panel dimensions remain unspecified until entered by the user.
- A created project receives a copy of the mockup's setup; later template deletion or changes do not mutate that project.

## Planned expansion

- Visual mockup builder with editable panel shapes, silhouette drawing, guides, and front/back/side arrangement.
- Save a mockup from an existing project.
- Duplicate, edit, export, import, and share mockup definitions.
- Apparel-category starter kits that remain fully editable.
- Optional 2D/3D presentation views, clearly separated from production pattern geometry.
