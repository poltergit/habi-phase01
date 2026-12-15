import "fake-indexeddb/auto";
import { Ellipse, Polygon, Rect, type Canvas, type FabricObject } from "fabric";
import { describe, expect, it } from "vitest";
import { createFabricObject, createMockupGuideClipPath, getFabricTextOptions, renderDocumentObjects, snapshotDocumentFromCanvas } from "@/engine/canvas/fabric-adapter";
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
    const guide = { id: "front-print", name: "Front print", x: 0, y: 0, width: 800, height: 900, shape: "rectangle" as const, color: "#7f9cf5" };
    const assigned = { ...document, panels: [panel], activePanelId: panel.id, mockupGuides: [guide], objects: [{
      ...base, id: "panel-art", panelId: panel.id, mockupGuideId: guide.id, name: "Front Art", type: "rectangle" as const,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    }] };
    const rendered = createFabricObject(assigned.objects[0]!);
    const mockCanvas = { getObjects: () => rendered ? [rendered] : [] } as unknown as Canvas;
    const snapshot = snapshotDocumentFromCanvas(mockCanvas, assigned);
    expect(snapshot.objects[0]?.panelId).toBe(panel.id);
    expect(snapshot.objects[0]?.mockupGuideId).toBe(guide.id);
  });

  it("creates print-boundary clip paths for all supported garment guide shapes", () => {
    const baseGuide = { id: "print", name: "Front print", x: 20, y: 30, width: 240, height: 320, color: "#7f9cf5" };
    expect(createMockupGuideClipPath({ ...baseGuide, shape: "rectangle" })).toBeInstanceOf(Rect);
    expect(createMockupGuideClipPath({ ...baseGuide, shape: "rounded" })).toBeInstanceOf(Rect);
    expect(createMockupGuideClipPath({ ...baseGuide, shape: "ellipse" })).toBeInstanceOf(Ellipse);
    expect(createMockupGuideClipPath({ ...baseGuide, shape: "diamond" })).toBeInstanceOf(Polygon);
  });

  it("clips assigned artwork to its print boundary during canvas rendering", async () => {
    const document = createDocument({ name: "Clipped artwork", width: 12, height: 16, unit: "in", dpi: 300 }, { id: "clip-doc", layerId: "clip-layer", now: 1 });
    const guide = { id: "clip-zone", name: "Chest print", x: 40, y: 50, width: 300, height: 360, shape: "ellipse" as const, color: "#7f9cf5" };
    const object: DocumentObject = { ...base, id: "clipped-shape", layerId: document.layers[0]!.id, mockupGuideId: guide.id, type: "rectangle", fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0 };
    const added: FabricObject[] = [];
    const canvas = { add: (item: FabricObject) => added.push(item) } as unknown as Canvas;
    await renderDocumentObjects(canvas, { ...document, mockupGuides: [guide], objects: [object] });
    expect(added).toHaveLength(1);
    expect(added[0]?.clipPath).toBeInstanceOf(Ellipse);
    expect(added[0]?.clipPath?.absolutePositioned).toBe(true);
  });

  it("preserves horizontal and vertical flips on canvas objects and snapshots", () => {
    const object: DocumentObject = { ...base, type: "rectangle", flipX: true, flipY: true, fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0 };
    const rendered = createFabricObject(object);
    expect(rendered?.flipX).toBe(true);
    expect(rendered?.flipY).toBe(true);
    const document = createDocument({ name: "Flip test", width: 12, height: 16, unit: "in", dpi: 300 }, { id: "flip-snapshot", layerId: "layer-1", now: 1 });
    const canvas = { getObjects: () => rendered ? [rendered] : [] } as unknown as Canvas;
    const snapshot = snapshotDocumentFromCanvas(canvas, { ...document, objects: [object] });
    expect(snapshot.objects[0]).toMatchObject({ flipX: true, flipY: true });
  });

  it("applies non-destructive brightness, contrast, and saturation image filters", async () => {
    const { addImageAsset } = await import("@/storage/indexeddb/image-assets");
    const { createFabricImageObject } = await import("@/engine/canvas/fabric-adapter");
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
    await addImageAsset({ id: "adjust-asset", name: "adjust.png", mimeType: "image/png", size: blob.size, source: blob, createdAt: 1 });
    const originalImage = globalThis.Image;
    class FakeImage { decoding = ""; naturalWidth = 100; naturalHeight = 100; onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_value: string) { queueMicrotask(() => this.onload?.()); } }
    globalThis.Image = FakeImage as unknown as typeof Image;
    try {
      const rendered = await createFabricImageObject({ ...base, type: "image", assetId: "adjust-asset", mimeType: "image/png", sourceWidth: 100, sourceHeight: 100, brightness: 0.2, contrast: -0.3, saturation: 0.5 });
      expect(rendered.filters).toHaveLength(3);
    } finally { globalThis.Image = originalImage; }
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

  it("applies Photoshop-style blend modes to rendered layer objects", () => {
    const object: DocumentObject = { ...base, type: "rectangle", fill: "#7f9cf5", stroke: null, strokeWidth: 0, cornerRadius: 0 };
    const rendered = createFabricObject(object, 0.8, false, "multiply");
    expect((rendered as (typeof rendered & { globalCompositeOperation: string })).globalCompositeOperation).toBe("multiply");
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

  it("continues rendering other artwork when a referenced image asset is missing", async () => {
    const document = createDocument(
      { name: "Missing asset", width: 12, height: 16, unit: "in", dpi: 300 },
      { id: "missing-asset-doc", layerId: "missing-asset-layer", now: 1 },
    );
    const image: DocumentObject = {
      ...base,
      layerId: document.layers[0]!.id,
      id: "missing-image",
      type: "image",
      assetId: "asset-that-does-not-exist",
      mimeType: "image/png",
      sourceWidth: 200,
      sourceHeight: 100,
    };
    const shape: DocumentObject = {
      ...base,
      layerId: document.layers[0]!.id,
      id: "still-visible",
      type: "rectangle",
      fill: "#ffffff",
      stroke: null,
      strokeWidth: 0,
      cornerRadius: 0,
    };
    const added: FabricObject[] = [];
    const canvas = { add: (object: FabricObject) => added.push(object) } as unknown as Canvas;

    await expect(renderDocumentObjects(canvas, { ...document, objects: [image, shape] }))
      .rejects.toThrow(/missing from this device/);
    expect(added).toHaveLength(1);
    expect(added[0]).toBeInstanceOf(Rect);
  });

  it("keeps synchronous shape creation separate from asynchronous image loading", () => {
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
