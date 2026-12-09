import type { DocumentMockupGuide, HabiDocument } from "@/engine/document/model";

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

export interface MockupAreaOverflow {
  id: string;
  name: string;
  edges: Array<"top" | "right" | "bottom" | "left">;
}

type Edge = MockupAreaOverflow["edges"][number];

function pointFitsGuide(x: number, y: number, guide: DocumentMockupGuide): boolean {
  const halfWidth = guide.width / 2;
  const halfHeight = guide.height / 2;
  const dx = Math.abs(x - (guide.x + halfWidth));
  const dy = Math.abs(y - (guide.y + halfHeight));
  if (guide.shape === "ellipse") {
    return (dx / halfWidth) ** 2 + (dy / halfHeight) ** 2 <= 1.000001;
  }
  if (guide.shape === "diamond") {
    return dx / halfWidth + dy / halfHeight <= 1.000001;
  }
  if (guide.shape === "rounded") {
    const radius = Math.min(halfWidth, halfHeight) * 0.08;
    const nearestX = Math.max(guide.x + radius, Math.min(x, guide.x + guide.width - radius));
    const nearestY = Math.max(guide.y + radius, Math.min(y, guide.y + guide.height - radius));
    return (x - nearestX) ** 2 + (y - nearestY) ** 2 <= radius ** 2 + 0.001;
  }
  return x >= guide.x - 0.001 && x <= guide.x + guide.width + 0.001
    && y >= guide.y - 0.001 && y <= guide.y + guide.height + 0.001;
}

function edgeForPoint(x: number, y: number, guide: DocumentMockupGuide): Edge {
  const dx = (x - (guide.x + guide.width / 2)) / Math.max(guide.width, 1);
  const dy = (y - (guide.y + guide.height / 2)) / Math.max(guide.height, 1);
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "top" : "bottom";
}

/** Finds assigned, visible artwork whose rotated corners extend beyond its actual print-area shape. */
export function findMockupAreaOverflow(
  document: Pick<HabiDocument, "objects" | "layers">,
  guide: DocumentMockupGuide,
): MockupAreaOverflow[] {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  return document.objects.flatMap((object) => {
    if (object.mockupGuideId !== guide.id || !object.visible || !visibleLayerIds.has(object.layerId)) return [];
    const radians = (object.rotation * Math.PI) / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const centerX = object.x + object.width / 2;
    const centerY = object.y + object.height / 2;
    const corners = [
      [-object.width / 2, -object.height / 2],
      [object.width / 2, -object.height / 2],
      [object.width / 2, object.height / 2],
      [-object.width / 2, object.height / 2],
    ].map(([localX, localY]) => ({
      x: centerX + localX! * cosine - localY! * sine,
      y: centerY + localX! * sine + localY! * cosine,
    }));
    const edges = [...new Set(corners
      .filter((point) => !pointFitsGuide(point.x, point.y, guide))
      .map((point) => edgeForPoint(point.x, point.y, guide)))];
    return edges.length ? [{ id: object.id, name: object.name, edges }] : [];
  });
}
