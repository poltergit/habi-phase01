# Image Lab Architecture & Delivery Plan

**Product direction:** recover everything useful from a supplied reference image.
**Primary workflow:** automatic analysis and extraction, with manual review/refinement available.
**Implementation principle:** preserve the original, distinguish source pixels from reconstructed content, and never silently claim that an approximation is an exact recovery.

## Goals

Image Lab should help an apparel layout artist turn a flattened reference (often AI-generated) into a collection of reusable assets: graphics, textures, patterns, typography, logos, shapes, and decorative elements. The output must integrate with Habi's editable document model and local asset library.

Image Lab is not a one-click promise of perfect decomposition. A flattened image contains no reliable layer history. When objects overlap, share colors, or obscure one another, the original boundaries and hidden pixels may be unrecoverable.

## User journey

1. Import PNG, JPEG, or WebP reference artwork.
2. Preserve the original image as an immutable source asset.
3. Run automatic analysis and show categorized candidate regions.
4. Inspect a candidate with its mask and transparent extraction preview.
5. Refine the mask or crop when automatic segmentation is imperfect.
6. Save the extracted result as a new asset, retaining a link to its source and extraction metadata.
7. Insert selected assets into Habi Studio as independent image objects.
8. Arrange assets across garment panels and use the normal document/export workflow.

## Architecture boundaries

```
Image Lab UI
  -> Analysis Orchestrator
       -> Pre-processing / Color & Edge Analysis
       -> OCR Adapter
       -> Segmentation Adapter
       -> Texture / Pattern Heuristics
       -> Candidate Ranking & Categorization
  -> Extraction Engine
       -> Mask / Crop / Alpha Composition
       -> Optional Cleanup / Upscale / Vector Approximation
  -> Asset Library (IndexedDB, binary blobs)
  -> Habi Document (assetId references)
  -> Fabric Renderer / Export Pipeline
```

UI components must not call model runtimes directly. Analysis adapters return normalized candidates and are replaceable independently of the workspace.

## Asset model

Binary source and derivative image data belong in a dedicated IndexedDB object store, never in Zustand or serialized project JSON.

An asset record should include:
- Stable asset ID and display name
- MIME type, source dimensions, byte size, creation time
- Original/source Blob and a preview thumbnail Blob
- Provenance: source asset ID, extraction method, candidate category, mask/processing metadata, and whether reconstruction was applied (future extension)

Project objects reference assets by ID. Asset deletion must not silently invalidate a project: implement reference checks or explicit confirmation/orphan handling before adding deletion to the UI.

Initial accepted formats: PNG, JPEG, WebP. Initial guardrails: 40 MB per source file and 12,000 pixels per dimension. These are application limits, not production print specifications.

## Analysis strategy

Use a replaceable, browser-first pipeline:
- Deterministic image preprocessing and color/edge/contour analysis for inexpensive, explainable candidates.
- OCR adapter for text-region proposals; OCR text is a suggestion, not guaranteed editable typography.
- Segmentation adapter for object masks. Evaluate browser-compatible models and ONNX Runtime Web only after benchmarking model quality, model size, memory, and device performance.
- Texture/pattern heuristics for repeated regions and candidate swatches. Seamless repeat reconstruction is a separate operation and must be previewed.
- Candidate scoring/categorization that communicates uncertainty rather than presenting guesses as facts.

Do not add a mandatory paid inference API. Optional remote inference may be considered later with explicit user consent and clear privacy disclosure.

## Extraction fidelity labels

Every extraction must be traceable to one of these categories:
- **Source pixels:** a crop or pixel-preserving operation from the uploaded reference.
- **Segmented source pixels:** original pixels isolated using a generated or refined mask.
- **Reconstructed:** pixels generated or filled by an algorithm/model.
- **Vector approximation:** traced/converted geometry that approximates the raster source.

Do not label reconstructed or vector-approximated content as an exact original. Keep the untouched reference available throughout the workflow.

## Integration requirements

- Extend the IndexedDB schema with a dedicated image asset store.
- Add import, lookup, listing, and safe deletion APIs.
- Render image objects asynchronously in the Fabric adapter without blocking canvas setup.
- Preserve asset-backed objects through document snapshotting and serialization.
- Make image rendering work in native-size PNG export; preserve transparency and layer opacity.
- Ensure project save/reopen works when the referenced assets remain in the local library.
- Add missing-asset handling instead of silently dropping image objects.

## Staged delivery

### Phase 00 — Foundation audit
- Verify the existing PNG export commit and CI.
- Review document serialization, IndexedDB upgrade path, Fabric adapter, and export planner.
- Define asset records and processing interfaces.
- Keep existing projects backward compatible.

### Phase 01 — Image Asset Engine
- Add IndexedDB image asset store.
- Validate imports and decode dimensions.
- Preserve original bytes and generate thumbnails.
- Implement CRUD and metadata APIs.
- Add image rendering to the editor and export pipeline.
- Test persistence, reopen, missing assets, and transparency.

### Phase 02 — Image Lab Workspace
- Add workspace navigation and reference upload.
- Build source preview, analysis status, candidate list, and extraction preview.
- Preserve original reference and allow candidate review.

### Phase 03 — Automatic Detection
- Add preprocessing, color/edge analysis, OCR, and a replaceable segmentation adapter.
- Generate categorized candidate regions and masks.
- Benchmark browser model candidates before selecting a production model.

### Phase 04 — Extraction & Refinement
- Produce transparent PNG derivatives.
- Add mask refinement, crop adjustment, edge cleanup, and quality indicators.
- Add optional reconstruction and vector approximation as explicitly labeled operations.

### Phase 05 — Apparel Reconstruction Assistant
- Group candidates by likely visual role.
- Offer advisory front/back/sleeve/collar/panel suggestions.
- Let the artist confirm panel assignment and place assets in the editor.

### Phase 06 — Quality & Performance
- Process large images in workers where appropriate.
- Add cancellation, progress, memory guardrails, and repeatable test fixtures.
- Validate asset lifecycle and production exports.

## Acceptance criteria

- Original image bytes remain unchanged after analysis and extraction.
- Unsupported, corrupt, oversized, and over-dimension images are rejected with actionable errors.
- Assets survive page reload and project reopen.
- Image objects render and export at native document dimensions with transparency preserved.
- Every extracted asset identifies its source and fidelity category.
- Automatic analysis can return multiple candidate types without requiring manual region selection first.
- User can reject, refine, or ignore any candidate.
- No production-ready or exact-recovery claim is made without evidence.

## Current implementation status

- Phase 00 audit: completed for the current repository snapshot.
- Phase 01: IndexedDB image asset storage, source/thumbnail records, import validation, metadata CRUD, asynchronous Fabric rendering, editor image import, and native-size PNG rendering integration are implemented. Assets are stored locally and referenced by document object IDs; missing assets fail visibly rather than disappearing.
- Phase 02: initial Image Lab route and workspace are implemented with local-library source selection, original-reference preview, automatic contrast-based connected-region proposals, candidate bounds, and traceable crop extraction.
- A first transparent extraction path uses border-connected color-key flood fill. It clears alpha only for pixels similar to the sampled outer-border color and connected to the image edge; retained RGB pixels remain source pixels. It is not semantic segmentation and can remove artwork that touches the edge or shares the background color.
- Crop and transparent extraction operations are guarded at 12 million pixels per operation to limit browser memory use. Large images remain importable and previewable, but an extraction may require a smaller candidate or source.
- Candidate labels currently use only graphic/shape heuristics; the analyzer does not claim to detect textures. OCR, true model-based segmentation, texture classification, editable/feathered masks, and reconstruction remain future work.
