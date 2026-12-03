import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { buildPngExportPlan } from "@/engine/production/png-export";

describe("PNG export plan", () => {
  const base = createDocument(
    { name: "Club Kit / Front", width: 12, height: 16, unit: "in", dpi: 300 },
    { id: "doc", layerId: "layer", now: 1 },
  );
  const rectangle = {
    id: "art", layerId: "layer", name: "Chest mark", type: "rectangle" as const,
    x: 10, y: 10, width: 100, height: 60, rotation: 0, opacity: 1, visible: true, locked: false,
    fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
  };

  it("plans a native-size transparent PNG from visible artwork", () => {
    expect(buildPngExportPlan({ ...base, objects: [rectangle] })).toMatchObject({
      fileName: "Club-Kit-Front-3600x4800.png",
      width: 3600, height: 4800, dpi: 300,
      visibleArtworkCount: 1, unsupportedImageCount: 0, ready: true, issues: [],
    });
  });

  it("ignores hidden objects and objects on hidden layers", () => {
    const hiddenLayer = { ...base.layers[0]!, id: "hidden-layer", visible: false };
    const plan = buildPngExportPlan({
      ...base, layers: [...base.layers, hiddenLayer],
      objects: [{ ...rectangle, visible: false }, { ...rectangle, id: "hidden", layerId: "hidden-layer" }],
    });
    expect(plan.visibleArtworkCount).toBe(0);
    expect(plan.ready).toBe(false);
    expect(plan.issues).toContain("There is no visible artwork to export.");
  });

  it("blocks export when a visible image cannot be rendered", () => {
    const image = {
      ...rectangle, id: "photo", type: "image" as const, assetId: "asset-1",
      mimeType: "image/png", sourceWidth: 400, sourceHeight: 300,
    };
    const plan = buildPngExportPlan({ ...base, objects: [rectangle, image] });
    expect(plan.ready).toBe(false);
    expect(plan.unsupportedImageCount).toBe(1);
    expect(plan.issues[0]).toContain("1 visible image asset");
  });

  it("rejects unsafe dimensions", () => {
    const plan = buildPngExportPlan({ ...base, pixelWidth: 20001, objects: [rectangle] });
    expect(plan.ready).toBe(false);
    expect(plan.issues).toContain("Document width must be between 1 and 20,000 pixels.");
  });
});
