import { describe, expect, it } from "vitest";
import { findMockupAreaOverflow, updateMockupGuideGeometry } from "@/engine/mockup/mockup-guides";

const guide = {
  id: "front", name: "Front print", x: 100, y: 120, width: 800, height: 900,
  shape: "rounded" as const, color: "#7f9cf5",
};
const layer = { id: "layer-1", name: "Artwork", visible: true, locked: false, opacity: 1, blendMode: "normal" as const };
const artwork = (patch: Record<string, unknown> = {}) => ({
  id: "art-1", layerId: "layer-1", name: "Logo", type: "rectangle" as const,
  x: 200, y: 200, width: 100, height: 80, rotation: 0, opacity: 1,
  visible: true, locked: false, fill: "#fff", stroke: null, strokeWidth: 0, cornerRadius: 0,
  mockupGuideId: "front", ...patch,
});

describe("mockup guide geometry", () => {
  it("updates geometry while preserving the guide identity and style", () => {
    expect(updateMockupGuideGeometry(guide, { x: 200, width: 600 }, 1200, 1600)).toEqual({ ...guide, x: 200, width: 600 });
  });
  it("keeps guides within document bounds and enforces positive dimensions", () => {
    expect(updateMockupGuideGeometry(guide, { x: 1500, y: -20, width: 0, height: 5000 }, 1200, 1600)).toMatchObject({ x: 1199, y: 0, width: 1, height: 1600 });
  });
  it("rejects non-finite geometry and invalid document dimensions", () => {
    expect(() => updateMockupGuideGeometry(guide, { x: Number.NaN }, 1200, 1600)).toThrow(/finite/);
    expect(() => updateMockupGuideGeometry(guide, {}, 0, 1600)).toThrow(/positive finite/);
  });
  it("reports artwork crossing print-area edges", () => {
    const document = { layers: [layer], objects: [artwork({ x: 80, y: 200, width: 120, height: 80 })] } as never;
    expect(findMockupAreaOverflow(document, guide)).toEqual([{ id: "art-1", name: "Logo", edges: ["left"] }]);
  });
  it("accounts for rotation and ignores hidden or unassigned artwork", () => {
    const document = { layers: [layer], objects: [
      artwork({ x: 100, y: 120, width: 800, height: 40, rotation: 45 }),
      artwork({ id: "hidden", visible: false, x: 0 }),
      artwork({ id: "unassigned", mockupGuideId: undefined, x: 0 }),
    ] } as never;
    expect(findMockupAreaOverflow(document, guide)).toMatchObject([{ id: "art-1" }]);
  });
  it("does not report overflow when artwork fits inside the assigned area", () => {
    const document = { layers: [layer], objects: [artwork()] } as never;
    expect(findMockupAreaOverflow(document, guide)).toEqual([]);
  });
  it("detects corners outside an elliptical print area even when they remain inside its rectangle", () => {
    const ellipse = { ...guide, shape: "ellipse" as const, x: 0, y: 0, width: 200, height: 200 };
    const document = { layers: [layer], objects: [artwork({ x: 5, y: 5, width: 40, height: 40 })] } as never;
    expect(findMockupAreaOverflow(document, ellipse)).toHaveLength(1);
  });
  it("detects artwork crossing a diamond corner but accepts artwork near its center", () => {
    const diamond = { ...guide, shape: "diamond" as const, x: 0, y: 0, width: 200, height: 200 };
    const outside = { layers: [layer], objects: [artwork({ x: 5, y: 5, width: 30, height: 30 })] } as never;
    const inside = { layers: [layer], objects: [artwork({ x: 70, y: 70, width: 30, height: 30 })] } as never;
    expect(findMockupAreaOverflow(outside, diamond)).toHaveLength(1);
    expect(findMockupAreaOverflow(inside, diamond)).toEqual([]);
  });
  it("uses rounded corners rather than the rectangular outer bounds", () => {
    const rounded = { ...guide, x: 0, y: 0, width: 200, height: 200 };
    const document = { layers: [layer], objects: [artwork({ x: 1, y: 1, width: 10, height: 10 })] } as never;
    expect(findMockupAreaOverflow(document, rounded)).toHaveLength(1);
  });
});
