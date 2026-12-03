import { describe, expect, it } from "vitest";
import { createMockupTemplate, validateMockupInput } from "@/engine/mockups/model";

const valid = {
  name: "Training jersey", category: "Teamwear", description: "Home kit layout",
  width: 2400, height: 2400, unit: "px" as const, dpi: 300,
  views: ["Front", "Back"], panelNames: ["Front body", "Back body", "Sleeves"],
};

describe("mockup templates", () => {
  it("supports custom categories, views, and user-defined panels", () => {
    const template = createMockupTemplate(valid, 123, "mockup-1");
    expect(template.category).toBe("Teamwear");
    expect(template.views).toEqual(["Front", "Back"]);
    expect(template.panels.map((panel) => panel.name)).toEqual(["Front body", "Back body", "Sleeves"]);
    expect(template.panels.every((panel) => panel.width === null && panel.height === null)).toBe(true);
    expect(template.panels[0]).toMatchObject({ x: 5, y: 5, layoutWidth: 27, layoutHeight: 27, shape: "rounded" });
  });

  it("persists custom visual panel geometry and shape", () => {
    const template = createMockupTemplate({
      ...valid,
      panelLayouts: [{ x: 12, y: 18, width: 30, height: 40, shape: "ellipse", color: "#abcdef" }, ...valid.panelNames.slice(1).map((_, index) => ({ x: 5 + index * 30, y: 5, width: 20, height: 20, shape: "diamond" as const, color: "#123456" }))],
    }, 123, "mockup-visual");
    expect(template.panels[0]).toMatchObject({ x: 12, y: 18, layoutWidth: 30, layoutHeight: 40, width: null, height: null, shape: "ellipse", color: "#abcdef" });
  });

  it("removes duplicate view and panel names without inventing measurements", () => {
    const template = createMockupTemplate({ ...valid, views: ["Front", "Front"], panelNames: ["Body", "Body"] }, 123, "mockup-2");
    expect(template.views).toEqual(["Front"]);
    expect(template.panels).toHaveLength(1);
    expect(template.panels[0]?.width).toBeNull();
  });

  it("rejects missing category, dimensions, views, and panels", () => {
    expect(validateMockupInput({ ...valid, category: "", width: 0, views: [], panelNames: [] })).toHaveLength(4);
  });

  it("rejects visual panels that overflow the artboard", () => {
    const layouts = valid.panelNames.map(() => ({ x: 90, y: 0, width: 20, height: 20, shape: "rectangle" as const, color: "#ffffff" }));
    expect(validateMockupInput({ ...valid, panelLayouts: layouts })).toContain("One or more visual panel layouts are outside the mockup canvas or invalid.");
  });

  it("allows arbitrary user-defined categories", () => {
    expect(validateMockupInput({ ...valid, category: "Cosplay / stagewear" })).toEqual([]);
  });
});
