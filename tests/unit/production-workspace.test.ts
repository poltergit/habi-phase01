import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { createGarmentPanel } from "@/engine/apparel/garment-panels";
import { buildProductionWorkspaceSnapshot } from "@/engine/production/production-workspace";

describe("production workspace snapshot", () => {
  const base = createDocument(
    { name: "Production", width: 24, height: 30, unit: "in", dpi: 300 },
    { id: "doc", layerId: "layer", now: 10 },
  );

  it("calculates cut dimensions from measured dimensions and per-edge allowance", () => {
    const panel = { ...createGarmentPanel("Front Body", "front-body", 20, "front"), width: 24, height: 30, seamAllowance: 0.5, grainAngle: 90, notches: [{ id: "n1", edge: "top" as const, position: 25, kind: "single" as const }], outline: "trapezoid" as const };
    const snapshot = buildProductionWorkspaceSnapshot({ ...base, panels: [panel] });
    expect(snapshot.panels[0]).toMatchObject({
      measured: true, width: 24, height: 30, seamAllowance: 0.5, grainAngle: 90, outline: "trapezoid", notches: [{ id: "n1", edge: "top", position: 25, kind: "single" }],
      cutWidth: 25, cutHeight: 31, assignedArtworkCount: 0, visibleArtworkCount: 0,
    });
  });

  it("keeps cut dimensions unavailable until both measurements exist", () => {
    const panel = { ...createGarmentPanel("Sleeve", "left-sleeve", 20, "sleeve"), width: 12 };
    const snapshot = buildProductionWorkspaceSnapshot({ ...base, panels: [panel] });
    expect(snapshot.panels[0]).toMatchObject({ measured: false, cutWidth: null, cutHeight: null });
  });

  it("counts assigned, visible, and unassigned artwork separately", () => {
    const panel = createGarmentPanel("Back", "back-body", 20, "back");
    const hiddenLayer = { ...base.layers[0]!, id: "hidden", visible: false };
    const artwork = {
      id: "art", layerId: "layer", panelId: "back", name: "Back mark", type: "rectangle" as const,
      x: 0, y: 0, width: 10, height: 10, rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    };
    const snapshot = buildProductionWorkspaceSnapshot({
      ...base,
      panels: [panel],
      layers: [...base.layers, hiddenLayer],
      objects: [
        artwork,
        { ...artwork, id: "hidden-art", layerId: "hidden" },
        { ...artwork, id: "unassigned", panelId: undefined },
      ],
    });
    expect(snapshot.panels[0]).toMatchObject({ assignedArtworkCount: 2, visibleArtworkCount: 1 });
    expect(snapshot).toMatchObject({ unassignedArtworkCount: 1, totalArtworkCount: 3 });
  });

  it("returns an empty but valid snapshot when no panels or artwork exist", () => {
    expect(buildProductionWorkspaceSnapshot(base)).toEqual({
      panels: [], unassignedArtworkCount: 0, totalArtworkCount: 0,
    });
  });
});
