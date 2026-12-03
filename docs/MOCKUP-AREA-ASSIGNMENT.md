# Mockup Area Assignment

Mockup Studio layouts can be carried into a project as non-printing visual guides. Artwork objects may be associated with one of those guides from the editor toolbar.

## Workflow

1. Create or open a project created from a reusable mockup.
2. Select one artwork object on the canvas.
3. Choose a named mockup area in the editor toolbar.
4. Choose **Assign area**. The association is saved in the project document.
5. Use **Unassign** to remove the association without deleting or moving the artwork.

## Data and rendering

- Each artwork object may store an optional `mockupGuideId`.
- The serializer validates that every assignment points to a guide in the same document.
- Fabric rendering and snapshots preserve the assignment.
- The guide remains a separate visual overlay and is not part of PNG export.
- Assignment is metadata only: it does not resize, reposition, mask, or clip the artwork.
- The original artwork remains editable and retains its existing transforms and layer.

## Current limitations

- The initial workflow assigns one selected object at a time.
- The assignment does not yet enforce geometric containment.
- No automatic fit, clipping mask, UV mapping, print boundary, or production measurement is implied.
- Multiple views are currently represented by the saved mockup reference; per-view editor switching is a later milestone.

This deliberately establishes reliable association before introducing destructive or visually misleading clipping behavior.
