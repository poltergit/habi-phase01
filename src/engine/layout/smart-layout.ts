import type { DocumentObject } from "@/engine/document/model";

export type LayoutAlignment = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";
export type LayoutAxis = "horizontal" | "vertical";

export interface SnapTarget {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapResult {
  x: number;
  y: number;
  vertical: number | null;
  horizontal: number | null;
}

function closestSnap(current: number, candidates: number[], threshold: number) {
  let best: number | null = null;
  let distance = threshold + Number.EPSILON;
  for (const candidate of candidates) {
    const delta = candidate - current;
    if (Math.abs(delta) <= threshold && Math.abs(delta) < distance) {
      best = candidate;
      distance = Math.abs(delta);
    }
  }
  return best;
}

/** Snap a moving object's edges/center to canvas bounds and visible peer edges/centers. */
export function snapPosition(
  target: SnapTarget,
  peers: Pick<DocumentObject, "x" | "y" | "width" | "height">[],
  canvasWidth: number,
  canvasHeight: number,
  threshold = 8,
): SnapResult {
  const xCandidates = [0, canvasWidth / 2, canvasWidth];
  const yCandidates = [0, canvasHeight / 2, canvasHeight];
  for (const peer of peers) {
    xCandidates.push(peer.x, peer.x + peer.width / 2, peer.x + peer.width);
    yCandidates.push(peer.y, peer.y + peer.height / 2, peer.y + peer.height);
  }

  const targetX = [target.x, target.x + target.width / 2, target.x + target.width];
  const targetY = [target.y, target.y + target.height / 2, target.y + target.height];
  let snappedX = target.x;
  let snappedY = target.y;
  let vertical: number | null = null;
  let horizontal: number | null = null;
  let bestX = threshold + Number.EPSILON;
  let bestY = threshold + Number.EPSILON;

  for (const value of targetX) {
    const candidate = closestSnap(value, xCandidates, threshold);
    if (candidate !== null && Math.abs(candidate - value) < bestX) {
      bestX = Math.abs(candidate - value);
      snappedX = target.x + candidate - value;
      vertical = candidate;
    }
  }
  for (const value of targetY) {
    const candidate = closestSnap(value, yCandidates, threshold);
    if (candidate !== null && Math.abs(candidate - value) < bestY) {
      bestY = Math.abs(candidate - value);
      snappedY = target.y + candidate - value;
      horizontal = candidate;
    }
  }
  return { x: snappedX, y: snappedY, vertical, horizontal };
}

/** Return updated objects for an alignment operation; objects outside the selection are untouched. */
export function alignObjects(objects: DocumentObject[], ids: string[], alignment: LayoutAlignment): DocumentObject[] {
  const selected = objects.filter((object) => ids.includes(object.id));
  if (selected.length < 2) return objects;
  const left = Math.min(...selected.map((item) => item.x));
  const top = Math.min(...selected.map((item) => item.y));
  const right = Math.max(...selected.map((item) => item.x + item.width));
  const bottom = Math.max(...selected.map((item) => item.y + item.height));
  return objects.map((object) => {
    if (!ids.includes(object.id)) return object;
    switch (alignment) {
      case "left": return { ...object, x: left };
      case "center-x": return { ...object, x: Math.round((left + right) / 2 - object.width / 2) };
      case "right": return { ...object, x: right - object.width };
      case "top": return { ...object, y: top };
      case "center-y": return { ...object, y: Math.round((top + bottom) / 2 - object.height / 2) };
      case "bottom": return { ...object, y: bottom - object.height };
    }
  });
}

/** Distribute selected objects by equal gaps while preserving their current outer span. */
export function distributeObjects(objects: DocumentObject[], ids: string[], axis: LayoutAxis): DocumentObject[] {
  const selected = objects.filter((object) => ids.includes(object.id));
  if (selected.length < 3) return objects;
  const sorted = [...selected].sort((a, b) => axis === "horizontal" ? a.x - b.x : a.y - b.y);
  const start = axis === "horizontal" ? sorted[0]!.x : sorted[0]!.y;
  const last = sorted[sorted.length - 1]!;
  const end = axis === "horizontal" ? last.x + last.width : last.y + last.height;
  const totalSize = sorted.reduce((sum, item) => sum + (axis === "horizontal" ? item.width : item.height), 0);
  const gap = (end - start - totalSize) / (sorted.length - 1);
  const positions = new Map<string, number>();
  let cursor = start;
  for (const item of sorted) {
    positions.set(item.id, Math.round(cursor));
    cursor += (axis === "horizontal" ? item.width : item.height) + gap;
  }
  return objects.map((object) => {
    const position = positions.get(object.id);
    if (position === undefined) return object;
    return axis === "horizontal" ? { ...object, x: position } : { ...object, y: position };
  });
}
