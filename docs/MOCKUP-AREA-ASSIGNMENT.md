# Mockup Area Assignment and Editing

Mockup Studio layouts can be carried into a project as non-printing visual guides. Artwork objects may be associated with one of those guides from the editor toolbar.

## Select and edit an area

1. Create or open a project created from a reusable mockup.
2. Turn on **Mockup areas** if the guides are hidden.
3. Click a visible guide on the canvas. The selected area receives a stronger outline.
4. Edit its name, X/Y position, width, height, shape, or color in the editor toolbar.
5. Choose **Done** to leave area editing.

Geometry edits are kept inside the document canvas. Position and size values are expressed in document pixels. The guide keeps a minimum size of one pixel.

## Assign artwork

1. Select one artwork object on the canvas.
2. Choose a named mockup area in the editor toolbar.
3. Choose **Assign area**. The association is saved in the project document.
4. Use **Unassign** to remove the association without deleting or moving the artwork.

The selected area also reports how many artwork objects are currently associated with it.

## Data and rendering

- Each artwork object may store an optional `mockupGuideId`.
- The serializer validates that every assignment points to a guide in the same document.
- Fabric rendering and snapshots preserve the assignment.
- The guide remains a separate visual overlay and is not part of PNG export.
- Assignment is metadata only: it does not resize, reposition, mask, or clip the artwork.
- The original artwork remains editable and retains its existing transforms and layer.

## Current limitations

- Area geometry is edited through numeric toolbar controls; drag handles are not implemented yet.
- Artwork assignment is one object at a time.
- Assignment does not yet enforce geometric containment.
- No automatic fit, clipping mask, UV mapping, print boundary, or production measurement is implied.
- Multiple views are currently represented by the saved mockup reference; per-view editor switching is a later milestone.

This establishes direct selection and bounded geometry editing before introducing clipping or more advanced manipulation.

Geometry edits are covered by unit tests for bounds, positive dimensions, and invalid numeric values.
