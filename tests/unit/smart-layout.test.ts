import { describe, expect, it } from "vitest";
import { alignObjects, distributeObjects, snapPosition } from "@/engine/layout/smart-layout";
import type { DocumentObject } from "@/engine/document/model";

const rect = (id: string, x: number, y: number, width = 20, height = 10): DocumentObject => ({
  id, layerId: "layer", name: id, type: "rectangle", x, y, width, height,
  rotation: 0, opacity: 1, visible: true, locked: false,
  fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
});

describe("smart layout", () => {
  it("snaps an object edge to the canvas center and reports the guide", () => {
    expect(snapPosition({ x: 48, y: 20, width: 20, height: 10 }, [], 100, 100, 3))
      .toEqual({ x: 50, y: 20, vertical: 50, horizontal: null });
  });

  it("snaps object edges to peer geometry", () => {
    expect(snapPosition({ x: 42, y: 50, width: 20, height: 10 }, [rect("peer", 10, 0, 32, 10)], 200, 200, 2).x)
      .toBe(42);
  });

  it("aligns only selected objects to the shared left edge", () => {
    const input = [rect("a", 10, 0), rect("b", 80, 0), rect("c", 140, 0)];
    const result = alignObjects(input, ["a", "b"], "left");
    expect(result.map((item) => item.x)).toEqual([10, 10, 140]);
  });

  it("distributes three objects with equal gaps without changing the outer span", () => {
    const input = [rect("a", 0, 0, 20), rect("b", 60, 0, 20), rect("c", 140, 0, 20)];
    const result = distributeObjects(input, ["a", "b", "c"], "horizontal");
    expect(result.map((item) => item.x)).toEqual([0, 70, 140]);
  });

  it("leaves the document unchanged when fewer than three objects are distributed", () => {
    const input = [rect("a", 0, 0), rect("b", 60, 0)];
    expect(distributeObjects(input, ["a", "b"], "horizontal")).toBe(input);
  });
});
