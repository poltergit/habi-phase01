import type { DocumentMockupGuide, HabiDocument } from "@/engine/document/model";

export interface MockupAreaOverflow {
  id: string;
  name: string;
  edges: Array<"top" | "right" | "bottom" | "left">;
}

/** Finds assigned, visible artwork whose rotated bounds extend beyond a print area. */
export function findMockupAreaOverflow(
  document: Pick<HabiDocument, "objects" | "layers">,
  guide: DocumentMockupGuide,
): MockupAreaOverflow[] {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  return document.objects.flatMap((object) => {
    if (object.mockupGuideId !== guide.id || !object.visible || !visibleLayerIds.has(object.layerId)) return [];
    const radians = (object.rotation * Math.PI) / 180;
    const cosine = Math.abs(Math.cos(radians));
    const sine = Math.abs(Math.sin(radians));
    const width = cosine * object.width + sine * object.height;
    const height = sine * object.width + cosine * object.height;
    const centerX = object.x + object.width / 2;
    const centerY = object.y + object.height / 2;
    const left = centerX - width / 2;
    const right = centerX + width / 2;
    const top = centerY - height / 2;
    const bottom = centerY + height / 2;
    const edges: MockupAreaOverflow["edges"] = [];
    if (top < guide.y - 0.5) edges.push("top");
    if (right > guide.x + guide.width + 0.5) edges.push("right");
    if (bottom > guide.y + guide.height + 0.5) edges.push("bottom");
    if (left < guide.x - 0.5) edges.push("left");
    return edges.length ? [{ id: object.id, name: object.name, edges }] : [];
  });
}

