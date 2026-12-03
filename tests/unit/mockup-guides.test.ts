import { describe, expect, it } from "vitest";
import { updateMockupGuideGeometry } from "@/engine/mockup/mockup-guides";

const guide = {
  id: "front",
  name: "Front print",
  x: 100,
  y: 120,
  width: 800,
  height: 900,
  shape: "rounded" as const,
  color: "#7f9cf5",
};

describe("mockup guide geometry", () => {
  it("updates geometry while preserving the guide identity and style", () => {
    expect(updateMockupGuideGeometry(guide, { x: 200, width: 600 }, 1200, 1600)).toEqual({
      ...guide, x: 200, width: 600,
    });
  });

  it("keeps guides within document bounds and enforces positive dimensions", () => {
    expect(updateMockupGuideGeometry(guide, { x: 1500, y: -20, width: 0, height: 5000 }, 1200, 1600)).toMatchObject({
      x: 1199, y: 0, width: 1, height: 1600,
    });
  });

  it("rejects non-finite geometry and invalid document dimensions", () => {
    expect(() => updateMockupGuideGeometry(guide, { x: Number.NaN }, 1200, 1600)).toThrow(/finite/);
    expect(() => updateMockupGuideGeometry(guide, {}, 0, 1600)).toThrow(/positive finite/);
  });
});
