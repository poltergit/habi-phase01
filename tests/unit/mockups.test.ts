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

  it("allows arbitrary user-defined categories", () => {
    expect(validateMockupInput({ ...valid, category: "Cosplay / stagewear" })).toEqual([]);
  });
});
