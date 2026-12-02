# Document Model

## Purpose

The document model is the editable source of truth for every project. It is independent of React, Zustand, and the canvas renderer. Rendering libraries must translate this model to and from their own runtime objects; they must not become the permanent storage format.

## Current schema (version 1)

A document stores:
- Stable document identity and name.
- Physical dimensions and unit, DPI, and derived pixel dimensions.
- An sRGB color-profile declaration and transparent/solid background.
- Ordered layers with visibility, lock, opacity, and blend-mode metadata.
- Typed editable objects (rectangle, ellipse, text, image) with transforms and layer references.
- Creation and update timestamps.

Image objects refer to assets by ID. Binary image data belongs in the asset storage system, not in Zustand or the document JSON.

## Serialization

The serializer validates the model before producing JSON. Deserialization parses and validates untrusted input before returning a typed document. Unsupported schema versions and invalid layer/object references are rejected with a dedicated format error.

The native project package will later combine this JSON with its referenced assets. This first milestone serializes the document model only; it does not yet provide project-file packaging, asset persistence, autosave, or recovery.

## Boundaries and next work

- The model does not depend on Fabric.js.
- Canvas rendering and interaction adapters are Phase 02 follow-up work.
- Command-based history and document persistence must operate on model changes, not opaque canvas snapshots.
- Future schema changes require explicit versioning and migration functions; do not silently reinterpret older project data.
