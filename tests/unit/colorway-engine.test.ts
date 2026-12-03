import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { applyColorwayToObjects, cloneColorway } from "@/engine/colorways/colorway-engine";
describe("colorway engine", () => {
  const doc = createDocument({ name: "Kit", width: 12, height: 16, unit: "in", dpi: 300 }, { id: "doc", layerId: "layer", now: 10 });
  const colorway = doc.colorways[0]!;
  const tagged = { id: "shape", layerId: "layer", name: "Body", type: "rectangle" as const, x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false, fill: "#000000", stroke: null, strokeWidth: 0, cornerRadius: 0, colorRole: "body" as const };
  const untagged = { ...tagged, id: "other", colorRole: undefined };
  it("recolors semantic roles while leaving unassigned artwork unchanged", () => {
    const result = applyColorwayToObjects([tagged, untagged], colorway);
    expect(result[0]).toMatchObject({ fill: colorway.colors.body, colorRole: "body" });
    expect(result[1]).toMatchObject({ fill: "#000000" });
  });
  it("creates an independent custom colorway copy", () => {
    const copy = cloneColorway("Tournament Away", colorway, 99);
    expect(copy).toMatchObject({ name: "Tournament Away", builtin: false, createdAt: 99, colors: colorway.colors });
    expect(copy.colors).not.toBe(colorway.colors);
    expect(() => cloneColorway(" ", colorway)).toThrow();
  });
});
