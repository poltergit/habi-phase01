import type { DocumentMockupGuide } from "@/engine/document/model";

export type MockupGuidePatch = Partial<Omit<DocumentMockupGuide, "id">>;

/** Apply editable guide geometry while keeping it inside the document bounds. */
export function updateMockupGuideGeometry(
  guide: DocumentMockupGuide,
  patch: MockupGuidePatch,
  documentWidth: number,
  documentHeight: number,
): DocumentMockupGuide {
  if (!Number.isFinite(documentWidth) || !Number.isFinite(documentHeight) || documentWidth < 1 || documentHeight < 1) {
    throw new Error("Mockup area document dimensions must be positive finite numbers.");
  }
  const next = { ...guide, ...patch };
  if (![next.x, next.y, next.width, next.height].every(Number.isFinite)) {
    throw new Error("Mockup area geometry must use finite numbers.");
  }
  next.x = Math.max(0, Math.min(documentWidth - 1, next.x));
  next.y = Math.max(0, Math.min(documentHeight - 1, next.y));
  next.width = Math.max(1, Math.min(documentWidth - next.x, next.width));
  next.height = Math.max(1, Math.min(documentHeight - next.y, next.height));
  return next;
}
