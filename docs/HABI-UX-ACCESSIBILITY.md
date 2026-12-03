# HABI UX and accessibility baseline

## Design direction

HABI is a production-oriented creative workspace, not a marketing landing page. The Scrolltide AI Studio skill is primarily a scrollytelling and scroll-driven website workflow. Its guidance is adapted selectively rather than copied wholesale:

- Use one quiet, tinted charcoal ground and one functional accent colour.
- Keep panels neutral; let the user's artwork provide visual richness.
- Use clear hierarchy, concise action labels, and specific explanations.
- Use restrained 200–400 ms interaction feedback, with reduced-motion support.
- Check responsive layouts at 390, 768, 1280, and 1920 CSS pixels.
- Preserve keyboard focus visibility, semantic landmarks, labelled controls, and live status feedback.

Pinned scroll films, parallax, and scroll-jacking are intentionally not introduced into the editor. They would compete with the user's artwork and make a precision workspace harder to operate.

## Image Lab interaction model

The main workflow is presented as three plain-language steps:

1. Add an image.
2. Choose an area.
3. Save what is needed.

Technical details are progressively disclosed. The two current output actions are described by their result:
- Remove a plain background: experimental border-connected colour removal.
- Save this area only: a rectangular crop that preserves the pixels inside its bounds.

The UI explains that automatic suggestions are not reliable object recognition and that the original image is never overwritten. Errors and processing updates are announced through accessible status regions.

## Project browser

The first screen offers two understandable starting points: create a garment project or prepare an image. Empty, loading, and error states explain what the user can do next.

## Quality checks

The Playwright suite checks the first-use path and horizontal overflow at 390, 768, 1280, and 1920 px. Global styles honour prefers-reduced-motion; controls use visible focus indicators and touch-friendly target heights.
