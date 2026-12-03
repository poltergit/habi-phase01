# HABI Guided Experience

## Purpose

The guide helps new users understand the project browser, editor, Image Lab, and production checks without replacing the workspace or forcing a tutorial.

## Interaction

- A persistent Guide control is available from the shared application shell.
- The guide opens as a compact, non-modal help panel and can be closed with its close button or Escape.
- Beginner guidance explains the next practical actions in plain language.
- Advanced guidance gives a concise overview of the broader production workflow and its limitations.
- The selected level is stored in local browser storage. If storage is unavailable, the guide still works for the current session.
- Context changes with the current shell: project browser or editor.

## Product safety and accuracy

- The guide explains that project and image data are stored locally in the current browser/device.
- Image Lab suggestions are described as contrast-based proposals, not semantic object recognition.
- Experimental background removal must be reviewed.
- HABI does not infer missing garment measurements. Production dimensions and cut specifications must be verified against approved patterns and shop requirements.
- The guide is intentionally non-modal so it does not trap focus or block canvas interaction.

## Next guided improvements

- Add before/after comparison for extracted image assets.
- Add contextual explanations beside complex production controls.
- Build an optional guided apparel setup sequence that uses actual user-entered garment specifications.
