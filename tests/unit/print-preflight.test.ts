import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { runPrintPreflight } from "@/engine/production/print-preflight";

describe("print preflight", () => {
  const base = createDocument(
    { name: "Preflight", width: 12, height: 16, unit: "in", dpi: 300 },
    { id: "doc", layerId: "layer", now: 10 },
  );
  const artwork = {
    id: "art", layerId: "layer", name: "Body mark", type: "rectangle" as const,
    x: 20, y: 20, width: 100, height: 100, rotation: 0, opacity: 1,
    visible: true, locked: false, fill: "#ffffff", stroke: null,
    strokeWidth: 0, cornerRadius: 0,
  };

  it("reports a clean visible document without claiming print certification", () => {
    const report = runPrintPreflight({ ...base, objects: [artwork] });
    expect(report.passed).toBe(true);
    expect(report.counts.blocker).toBe(0);
    expect(report.findings.some((finding) => finding.id === "color-output-not-profiled")).toBe(true);
  });

  it("blocks documents with no visible artwork", () => {
    const report = runPrintPreflight(base);
    expect(report.passed).toBe(false);
    expect(report.findings).toContainEqual(expect.objectContaining({ id: "no-visible-artwork", severity: "blocker" }));
  });

  it("warns about low resolution, incomplete panels, hidden layers, and overflow", () => {
    const panel = {
      id: "panel", name: "Front Body", type: "front-body" as const,
      width: 12, height: null, seamAllowance: 0, notes: "", createdAt: 10, updatedAt: 10,
    };
    const hiddenLayer = { ...base.layers[0]!, id: "hidden", visible: false };
    const report = runPrintPreflight({
      ...base,
      dpi: 150,
      layers: [...base.layers, hiddenLayer],
      objects: [
        artwork,
        { ...artwork, id: "overflow", x: base.pixelWidth - 20, layerId: "layer" },
        { ...artwork, id: "hidden-art", layerId: "hidden" },
      ],
      panels: [panel],
    });
    expect(report.counts.warning).toBeGreaterThanOrEqual(4);
    expect(report.findings.some((finding) => finding.id === "resolution-below-target")).toBe(true);
    expect(report.findings.some((finding) => finding.id === "incomplete-panel-measurements")).toBe(true);
    expect(report.findings.some((finding) => finding.id === "hidden-layer-artwork")).toBe(true);
    expect(report.findings.some((finding) => finding.objectId === "overflow")).toBe(true);
  });

  it("ignores rotated bounds rather than making a false axis-aligned claim", () => {
    const report = runPrintPreflight({
      ...base,
      objects: [{ ...artwork, x: -10, rotation: 15 }],
    });
    expect(report.findings.some((finding) => finding.objectId === "art")).toBe(false);
  });

  it("validates the selected target resolution", () => {
    expect(() => runPrintPreflight(base, { targetDpi: 0 })).toThrow("Target resolution must be between 1 and 1200 DPI.");
  });
});
