import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { addStarterGarmentPanels, createGarmentPanel, removeGarmentPanel, updateGarmentPanel } from "@/engine/apparel/garment-panels";
const document = createDocument({ name: "Panel Study", width: 24, height: 30, unit: "in", dpi: 300 }, { id: "doc", layerId: "layer", now: 10 });
describe("garment panel schema", () => {
  it("creates blank starter panel records without assumed measurements", () => {
    const result = addStarterGarmentPanels(document, 100, () => "panel-id");
    expect(result.panels).toHaveLength(6);
    expect(result.panels[0]).toMatchObject({ name: "Front Body", type: "front-body", width: null, height: null, seamAllowance: 0, grainAngle: 0 });
    expect(result.activePanelId).toBe("panel-id");
  });
  it("validates independently entered dimensions and seam allowance", () => {
    const panel = createGarmentPanel("Front Body", "front-body", 100, "front");
    const withWidth = updateGarmentPanel([panel], "front", { width: 24 }, 101);
    const measured = updateGarmentPanel(withWidth, "front", { height: 28, seamAllowance: 0.5, notes: "Measured flat" }, 102);
    expect(measured[0]).toMatchObject({ width: 24, height: 28, seamAllowance: 0.5, notes: "Measured flat" });
    expect(() => updateGarmentPanel(measured, "front", { width: -1 })).toThrow("Panel width must be greater than zero.");
    expect(() => updateGarmentPanel(measured, "front", { seamAllowance: -0.1 })).toThrow("Seam allowance cannot be negative.");
    expect(updateGarmentPanel(measured, "front", { grainAngle: 45 }, 103)[0]?.grainAngle).toBe(45);
    expect(() => updateGarmentPanel(measured, "front", { grainAngle: 181 })).toThrow("Grainline angle must be between -180 and 180 degrees.");
    const shaped = updateGarmentPanel(measured, "front", { outline: "trapezoid" }, 104);
    expect(shaped[0]?.outline).toBe("trapezoid");
    expect(() => updateGarmentPanel(measured, "front", { outline: "circle" as never })).toThrow("Choose a supported four-sided panel outline.");
    const withNotch = updateGarmentPanel(measured, "front", { notches: [{ id: "n1", edge: "left", position: 35, kind: "double" }] }, 104);
    expect(withNotch[0]?.notches).toEqual([{ id: "n1", edge: "left", position: 35, kind: "double" }]);
    expect(() => updateGarmentPanel(measured, "front", { notches: [{ id: "n1", edge: "top", position: 101, kind: "single" }] })).toThrow("Notches must have unique IDs, valid edges, and positions from 0 to 100.");
    expect(() => updateGarmentPanel(measured, "front", { notches: [{ id: "n1", edge: "top", position: 50, kind: "single" }, { id: "n1", edge: "bottom", position: 50, kind: "double" }] })).toThrow("Notches must have unique IDs, valid edges, and positions from 0 to 100.");
  });
  it("unassigns but preserves artwork when a panel is removed", () => {
    const panel = createGarmentPanel("Back Body", "back-body", 100, "back");
    const assigned = { ...document, panels: [panel], activePanelId: "back", objects: [{
      id: "art", layerId: "layer", panelId: "back", name: "Artwork", type: "rectangle" as const,
      x: 0, y: 0, width: 10, height: 10, rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    }] };
    const result = removeGarmentPanel(assigned, "back", 200);
    expect(result.panels).toEqual([]);
    expect(result.activePanelId).toBeNull();
    expect(result.objects[0]).not.toHaveProperty("panelId");
    expect(result.objects).toHaveLength(1);
  });
});
