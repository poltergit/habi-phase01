import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { deserializeDocument, DocumentFormatError, serializeDocument } from "@/engine/document/serializer";

const input = {
  name: "Team Jersey",
  width: 12,
  height: 16,
  unit: "in" as const,
  dpi: 300,
};

describe("document model", () => {
  it("creates a pixel-sized document while preserving physical dimensions", () => {
    const document = createDocument(input, { id: "doc-1", layerId: "layer-1", now: 123 });
    expect(document.pixelWidth).toBe(3600);
    expect(document.pixelHeight).toBe(4800);
    expect(document.width).toBe(12);
    expect(document.unit).toBe("in");
    expect(document.layers[0]?.id).toBe("layer-1");
    expect(document.createdAt).toBe(123);
  });

  it("rejects invalid document input", () => {
    expect(() => createDocument({ ...input, width: 0 })).toThrow();
  });

  it("round-trips a document through the native serializer", () => {
    const document = createDocument(input, { id: "doc-1", layerId: "layer-1", now: 123 });
    expect(deserializeDocument(serializeDocument(document))).toEqual(document);
  });

  it("rejects malformed or unsupported project data", () => {
    expect(() => deserializeDocument("{broken")).toThrow(DocumentFormatError);
    expect(() => deserializeDocument(JSON.stringify({ format: "other", version: 1 }))).toThrow(DocumentFormatError);
  });

  it("migrates legacy text objects with additive typography defaults", () => {
    const document=createDocument(input,{id:"doc-legacy",layerId:"layer-legacy",now:123});
    const legacy={...document,objects:[{id:"txt",layerId:"layer-legacy",name:"Old text",type:"text",x:0,y:0,width:300,height:80,rotation:0,opacity:1,visible:true,locked:false,text:"OLD",fontFamily:"Arial",fontSize:48,fontWeight:700,lineHeight:1.16,letterSpacing:0,textAlign:"left",fill:"#fff"}]};
    const restored=deserializeDocument(JSON.stringify(legacy));
    expect(restored.objects[0]).toMatchObject({type:"text",stroke:null,strokeWidth:0,fontStyle:"normal",underline:false});
    expect(deserializeDocument(serializeDocument(restored))).toEqual(restored);
  });

  it("round-trips repeat pattern definitions and migrates older documents", () => {
    const document = createDocument(input, { id: "pattern-doc", layerId: "pattern-layer", now: 123 });
    const patterned = {
      ...document,
      patterns: [{
        id: "pattern-1", name: "Dots · seed-42", layerId: "pattern-layer", objectIds: [],
        config: { kind: "dots", seed: "seed-42", tileWidth: 480, tileHeight: 480, spacing: 120, scale: 1, density: 0.25, rotation: 0, palette: ["#17263d"] },
      }],
    };
    expect(deserializeDocument(serializeDocument(patterned))).toEqual(patterned);
    const { patterns: _patterns, ...legacy } = document;
    expect(deserializeDocument(JSON.stringify(legacy)).patterns).toEqual([]);
  });

  it("migrates legacy documents with default colorways and preserves semantic roles", () => {
    const document = createDocument(input, { id: "color-doc", layerId: "color-layer", now: 123 });
    const legacy = { ...document } as Record<string, unknown>;
    delete legacy.colorways; delete legacy.activeColorwayId;
    const restored = deserializeDocument(JSON.stringify(legacy));
    expect(restored.colorways.length).toBeGreaterThan(0);
    expect(restored.activeColorwayId).toBe(restored.colorways[0]?.id);
    const tagged = { ...restored, objects: [{ id: "body", layerId: "color-layer", name: "Body", type: "rectangle", x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false, fill: "#111827", stroke: null, strokeWidth: 0, cornerRadius: 0, colorRole: "body" }] };
    expect(deserializeDocument(serializeDocument(tagged)).objects[0]).toMatchObject({ colorRole: "body" });
  });

  it("round-trips player kits and migrates older documents without them", () => {
    const document = createDocument(input, { id: "player-kit-doc", layerId: "player-kit-layer", now: 123 });
    const legacy = { ...document } as Record<string, unknown>;
    delete legacy.playerKits;
    expect(deserializeDocument(JSON.stringify(legacy)).playerKits).toEqual([]);
    const playerKit = {
      id: "kit-1", playerName: "ALEX", number: "07", placement: "back-center", presetId: "player-number",
      objectIds: ["name-1", "number-1"], createdAt: 123, updatedAt: 123,
    };
    const withKit = { ...document, playerKits: [playerKit] };
    expect(deserializeDocument(serializeDocument(withKit)).playerKits).toEqual([playerKit]);
  });

  it("migrates legacy documents without garment panels and validates panel assignments", () => {
    const document = createDocument(input, { id: "panel-doc", layerId: "panel-layer", now: 123 });
    const legacy = { ...document } as Record<string, unknown>;
    delete legacy.panels; delete legacy.activePanelId;
    const restored = deserializeDocument(JSON.stringify(legacy));
    expect(restored.panels).toEqual([]);
    expect(restored.activePanelId).toBeNull();
    const panel = { id: "front", name: "Front Body", type: "front-body", width: 24, height: 28, seamAllowance: 0.5, notes: "Measured flat", createdAt: 123, updatedAt: 123 };
    const assigned = { ...document, panels: [panel], activePanelId: "front", objects: [{
      id: "art", layerId: "panel-layer", panelId: "front", name: "Front print", type: "rectangle",
      x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    }] };
    expect(deserializeDocument(serializeDocument(assigned))).toEqual(assigned);
    const outlined = { ...assigned, panels: [{ ...panel, outline: "tapered" }] };
    expect(deserializeDocument(serializeDocument(outlined)).panels[0]?.outline).toBe("tapered");
    expect(deserializeDocument(JSON.stringify(assigned)).panels[0]?.outline).toBeUndefined();
    expect(() => serializeDocument({ ...outlined, panels: [{ ...panel, outline: "circle" as never }] })).toThrow(DocumentFormatError);
    const grainlined = { ...assigned, panels: [{ ...panel, grainAngle: -45 }] };
    expect(deserializeDocument(serializeDocument(grainlined)).panels[0]?.grainAngle).toBe(-45);
    expect(() => serializeDocument({ ...grainlined, panels: [{ ...panel, grainAngle: 181 }] })).toThrow(DocumentFormatError);
    const notched = { ...assigned, panels: [{ ...panel, notches: [{ id: "notch-1", edge: "left", position: 40, kind: "double" }] }] };
    expect(deserializeDocument(serializeDocument(notched)).panels[0]?.notches).toEqual([{ id: "notch-1", edge: "left", position: 40, kind: "double" }]);
    expect(() => serializeDocument({ ...notched, panels: [{ ...panel, notches: [{ id: "notch-1", edge: "left", position: 140, kind: "double" }] }] })).toThrow(DocumentFormatError);
    expect(() => serializeDocument({ ...assigned, objects: assigned.objects.map((object) => ({ ...object, panelId: "missing" })) })).toThrow(DocumentFormatError);
  });

  it("round-trips non-destructive image crop bounds and rejects out-of-range crops", () => {
    const document = createDocument(input, { id: "crop-doc", layerId: "crop-layer", now: 123 });
    const image = { id: "crop-image", layerId: "crop-layer", name: "Logo", type: "image" as const, x: 10, y: 20, width: 300, height: 200, rotation: 0, opacity: 1, visible: true, locked: false, assetId: "asset-1", mimeType: "image/png", sourceWidth: 1000, sourceHeight: 800, cropLeft: 0.1, cropTop: 0.2, cropWidth: 0.7, cropHeight: 0.6 };
    const cropped = { ...document, objects: [image] };
    expect(deserializeDocument(serializeDocument(cropped))).toEqual(cropped);
    expect(() => serializeDocument({ ...cropped, objects: [{ ...image, cropLeft: 0.5, cropWidth: 0.7 }] })).toThrow(DocumentFormatError);
    expect(() => serializeDocument({ ...cropped, objects: [{ ...image, cropHeight: 0 }] })).toThrow(DocumentFormatError);
  });

  it("round-trips image adjustments and rejects values outside the supported range", () => {
    const document = createDocument(input, { id: "adjust-doc", layerId: "adjust-layer", now: 123 });
    const image = { id: "adjust-image", layerId: "adjust-layer", name: "Artwork", type: "image" as const, x: 0, y: 0, width: 200, height: 100, rotation: 0, opacity: 1, visible: true, locked: false, assetId: "asset-1", mimeType: "image/png", sourceWidth: 800, sourceHeight: 400, brightness: 0.25, contrast: -0.1, saturation: 0.4 };
    const adjusted = { ...document, objects: [image] };
    expect(deserializeDocument(serializeDocument(adjusted))).toEqual(adjusted);
    expect(() => serializeDocument({ ...adjusted, objects: [{ ...image, brightness: 1.1 }] })).toThrow(DocumentFormatError);
  });

  it("round-trips flipped artwork and rejects invalid flip values", () => {
    const document = createDocument(input, { id: "flip-doc", layerId: "flip-layer", now: 123 });
    const object = { id: "flip-art", layerId: "flip-layer", name: "Mirrored logo", type: "rectangle" as const, x: 10, y: 20, width: 100, height: 80, rotation: 0, flipX: true, flipY: false, opacity: 1, visible: true, locked: false, fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0 };
    const flipped = { ...document, objects: [object] };
    expect(deserializeDocument(serializeDocument(flipped))).toEqual(flipped);
    expect(() => serializeDocument({ ...flipped, objects: [{ ...object, flipX: "yes" as never }] })).toThrow(DocumentFormatError);
  });

  it("round-trips mockup area artwork assignments and rejects missing areas", () => {
    const document = createDocument(input, { id: "mockup-doc", layerId: "mockup-layer", now: 123 });
    const guide = { id: "front-print", name: "Front print", x: 100, y: 120, width: 800, height: 900, shape: "rounded" as const, color: "#7f9cf5" };
    const object = {
      id: "artwork", layerId: "mockup-layer", mockupGuideId: guide.id, name: "Front graphic",
      type: "rectangle" as const, x: 120, y: 140, width: 240, height: 180,
      rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
    };
    const assigned = { ...document, mockupGuides: [guide], objects: [object] };
    expect(deserializeDocument(serializeDocument(assigned))).toEqual(assigned);
    expect(() => serializeDocument({ ...assigned, mockupGuides: [] })).toThrow(DocumentFormatError);
  });

  it("rejects objects that point to missing layers", () => {
    const document = createDocument(input, { id: "doc-1", layerId: "layer-1", now: 123 });
    const invalid = {
      ...document,
      objects: [{
        id: "shape-1",
        layerId: "missing-layer",
        name: "Rectangle",
        type: "rectangle",
        x: 0, y: 0, width: 100, height: 100, rotation: 0,
        opacity: 1, visible: true, locked: false,
        fill: "#ffffff", stroke: null, strokeWidth: 0, cornerRadius: 0,
      }],
    };
    expect(() => serializeDocument(invalid)).toThrow(DocumentFormatError);
  });
});
