import { describe, expect, it } from "vitest";
import { generateRepeatPattern } from "@/engine/patterns/repeat-pattern";
import type { RepeatPatternDefinition } from "@/engine/document/model";

const definition: RepeatPatternDefinition = {
  id: "pattern-1", name: "Dot repeat", layerId: "layer-1", objectIds: [],
  config: {
    kind: "dots", seed: "TEAM-42", tileWidth: 240, tileHeight: 240,
    spacing: 60, scale: 1, density: 0.5, rotation: 0,
    palette: ["#17263d", "#f4c84a"],
  },
};

describe("repeat pattern engine", () => {
  it("generates the same editable layout from the same seed and parameters", () => {
    const first = generateRepeatPattern(definition, 720, 720);
    const second = generateRepeatPattern(definition, 720, 720);
    const geometry = (objects: ReturnType<typeof generateRepeatPattern>) =>
      objects.map((object) => ({ type: object.type, x: object.x, y: object.y, width: object.width, height: object.height, rotation: object.rotation, fill: "fill" in object ? object.fill : null }));
    expect(first.length).toBeGreaterThan(0);
    expect(geometry(first)).toEqual(geometry(second));
  });

  it("creates native editable rectangles and ellipses rather than a flattened image", () => {
    const dots = generateRepeatPattern(definition, 720, 720);
    expect(dots.every((object) => object.type === "ellipse")).toBe(true);
    const checker = generateRepeatPattern({ ...definition, config: { ...definition.config, kind: "checker" } }, 720, 720);
    expect(checker.length).toBeGreaterThan(0);
    expect(checker.every((object) => object.type === "rectangle")).toBe(true);
  });

  it("keeps generated object counts bounded for large documents", () => {
    const dense = { ...definition, config: { ...definition.config, spacing: 8, density: 1 } };
    expect(generateRepeatPattern(dense, 20000, 20000).length).toBeLessThanOrEqual(1500);
  });
});
