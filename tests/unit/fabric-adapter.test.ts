import { Canvas, Ellipse, Rect } from "fabric";
import { describe, expect, it } from "vitest";
import { createFabricObject, getFabricTextOptions, renderDocumentObjects, snapshotDocumentFromCanvas } from "@/engine/canvas/fabric-adapter";
import { createDocument } from "@/engine/document/model";
import type { DocumentObject } from "@/engine/document/model";

const base = {
  id: "object-1",
  layerId: "layer-1",
  name: "Test object",
  x: 24,
  y: 36,
  width: 120,
  height: 80,
  rotation: 0,
  opacity: 1,
  visible: true,
  locked: false,
};

describe("Fabric canvas adapter", () => {
  it("creates a selectable rectangle from the document model", () => {
    const object: DocumentObject = {
      ...base,
      type: "rectangle",
      fill: "#7f9cf5",
      stroke: null,
      strokeWidth: 0,
      cornerRadius: 4,
    };
    const rendered = createFabricObject(object);
    expect(rendered).toBeInstanceOf(Rect);
    expect(rendered?.left).toBe(24);
    expect(rendered?.top).toBe(36);
    expect(rendered?.selectable).toBe(true);
  });

  it("preserves semantic garment color roles on rendered objects", () => {
    const rendered = createFabricObject({
      ...base, type: "rectangle", fill: "#111827", stroke: null, strokeWidth: 0, cornerRadius: 0, colorRole: "body",
    });
    expect((rendered as (typeof rendered & { habiColorRole?: string })).habiColorRole).toBe("body");
  });

  it("preserves garment panel assignments through Fabric snapshots", () => {
    const document = createDocument({ name: "Panel Adapter", width: 12, height: 16, unit: "in", dpi: 300 }, { id: "panel-doc", layerId: "panel-layer", now: 1 });
    const panel = { id: "front-panel", name: "Front Body", type: "front-body" as const, width: 12, height: 16, seamAllowance: 0.5, notes: "", createdAt: 1, updatedAt: 1 };
    const assigned = { ...document, panels: [panel], activePanelId: panel.id, objects: [{
      id: "panel-art", layerId: "panel-layer", panelId: panel.id, name: "Front Art", type: "rectangle" as const,
      x: 10, y: 20, width: 100, height: 80, rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    }] };
    const canvas = new Canvas(undefined, { width: 400, height: 400 });
    renderDocumentObjects(canvas, assigned);
    const snapshot = snapshotDocumentFromCanvas(canvas, assigned);
    expect(snapshot.objects[0]?.panelId).toBe(panel.id);
    canvas.dispose();
  });

  it("creates ellipse objects", () => {
    const ellipse = createFabricObject({
      ...base,
      type: "ellipse",
      fill: "#f2a7b5",
      stroke: null,
      strokeWidth: 0,
    });
    expect(ellipse).toBeInstanceOf(Ellipse);
  });

  it("respects layer locks and opacity", () => {
    const object: DocumentObject = {
      ...base,
      type: "rectangle",
      fill: "#7f9cf5",
      stroke: null,
      strokeWidth: 0,
      cornerRadius: 0,
    };
    const rendered = createFabricObject(object, 0.5, true);
    expect(rendered?.selectable).toBe(false);
    expect(rendered?.evented).toBe(false);
    expect(rendered?.opacity).toBe(0.5);
  });

  it("maps editable text composition properties to Fabric text options", () => {
    const options = getFabricTextOptions({
      ...base, type: "text", text: "42", fontFamily: "Impact", fontSize: 180, fontWeight: 900,
      lineHeight: 0.9, letterSpacing: -2, textAlign: "center", fill: "#f7f4e9",
      stroke: "#17263d", strokeWidth: 5, fontStyle: "italic", underline: true,
    });
    expect(options).toMatchObject({
      fontFamily: "Impact", fontWeight: 900, textAlign: "center", stroke: "#17263d",
      strokeWidth: 5, fontStyle: "italic", underline: true, paintFirst: "stroke",
    });
    expect(options.charSpacing).toBeCloseTo((-2 / 180) * 1000);
  });

  it("does not pretend image rendering exists before the asset pipeline", () => {
    const image: DocumentObject = {
      ...base,
      type: "image",
      assetId: "asset-1",
      mimeType: "image/png",
      sourceWidth: 200,
      sourceHeight: 100,
    };
    expect(createFabricObject(image)).toBeNull();
  });
});
