import { Ellipse, IText, Rect } from "fabric";
import { describe, expect, it } from "vitest";
import { createFabricObject } from "@/engine/canvas/fabric-adapter";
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

  it("creates ellipses and editable text objects", () => {
    const ellipse = createFabricObject({
      ...base,
      type: "ellipse",
      fill: "#f2a7b5",
      stroke: null,
      strokeWidth: 0,
    });
    const text = createFabricObject({
      ...base,
      type: "text",
      text: "HABI",
      fontFamily: "Arial",
      fontSize: 48,
      fontWeight: 700,
      lineHeight: 1.16,
      letterSpacing: 0,
      textAlign: "left",
      fill: "#ffffff",
    });
    expect(ellipse).toBeInstanceOf(Ellipse);
    expect(text).toBeInstanceOf(IText);
    expect((text as IText).editable).toBe(true);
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
