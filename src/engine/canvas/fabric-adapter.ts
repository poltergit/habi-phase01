import { Canvas, Ellipse, FabricImage, IText, Polygon, Rect, filters, type FabricObject } from "fabric";
import type { BlendMode, DocumentMockupGuide, DocumentObject, HabiDocument, ImageObject, TextObject } from "@/engine/document/model";
import { getImageAsset } from "@/storage/indexeddb/image-assets";

function toCanvasBlendMode(mode: BlendMode): GlobalCompositeOperation {
  return mode === "normal" ? "source-over" : mode;
}

type HabiFabricObject = FabricObject & {
  habiId?: string;
  habiType?: DocumentObject["type"];
  habiColorRole?: DocumentObject["colorRole"];
  habiPanelId?: DocumentObject["panelId"];
  habiMockupGuideId?: DocumentObject["mockupGuideId"];
  habiMockupView?: DocumentObject["mockupView"];
};

export function getFabricTextOptions(object: TextObject) {
  return {
    fontFamily: object.fontFamily,
    fontSize: object.fontSize,
    fontWeight: object.fontWeight,
    lineHeight: object.lineHeight,
    editable: true,
    charSpacing: object.fontSize > 0 ? (object.letterSpacing / object.fontSize) * 1000 : 0,
    textAlign: object.textAlign,
    fill: object.fill,
    stroke: object.stroke ?? undefined,
    strokeWidth: object.strokeWidth,
    fontStyle: object.fontStyle,
    underline: object.underline,
    paintFirst: "stroke" as const,
  };
}

export function createFabricObject(object: DocumentObject, layerOpacity = 1, layerLocked = false, layerBlendMode: BlendMode = "normal"): FabricObject | null {
  const common = {
    left: object.x,
    top: object.y,
    angle: object.rotation,
    flipX: object.flipX ?? false,
    flipY: object.flipY ?? false,
    opacity: object.opacity * layerOpacity,
    visible: object.visible,
    selectable: !object.locked && !layerLocked,
    evented: !object.locked && !layerLocked && object.visible,
    objectCaching: false,
  };

  let rendered: FabricObject;
  switch (object.type) {
    case "rectangle":
      rendered = new Rect({
        ...common,
        width: object.width,
        height: object.height,
        fill: object.fill,
        stroke: object.stroke ?? undefined,
        strokeWidth: object.strokeWidth,
        rx: object.cornerRadius,
        ry: object.cornerRadius,
      });
      break;
    case "ellipse":
      rendered = new Ellipse({
        ...common,
        width: object.width,
        height: object.height,
        fill: object.fill,
        stroke: object.stroke ?? undefined,
        strokeWidth: object.strokeWidth,
      });
      break;
    case "text":
      rendered = new IText(object.text, {
        ...common,
        width: object.width,
        height: object.height,
        ...getFabricTextOptions(object),
      });
      break;
    case "image":
      // Image assets are intentionally deferred until the asset store is implemented.
      return null;
  }

  (rendered as FabricObject & { globalCompositeOperation: GlobalCompositeOperation }).globalCompositeOperation = toCanvasBlendMode(layerBlendMode);
  const tagged = rendered as HabiFabricObject;
  tagged.habiId = object.id;
  tagged.habiType = object.type;
  tagged.habiColorRole = object.colorRole;
  tagged.habiPanelId = object.panelId;
  tagged.habiMockupGuideId = object.mockupGuideId;
  tagged.habiMockupView = object.mockupView;
  return rendered;
}

/**
 * Loads an image asset from local IndexedDB and creates a native Fabric image.
 * The original Blob remains untouched; only a temporary object URL is used for decoding.
 */
export async function createFabricImageObject(
  object: ImageObject,
  layerOpacity = 1,
  layerLocked = false,
  layerBlendMode: BlendMode = "normal",
): Promise<FabricImage> {
  const asset = await getImageAsset(object.assetId);
  if (!asset) {
    throw new Error(`Image asset "${object.name}" is missing from this device. Re-import the source image to restore it.`);
  }

  const sourceUrl = URL.createObjectURL(asset.source);
  try {
    const element = new Image();
    element.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      element.onload = () => resolve();
      element.onerror = () => reject(new Error(`Could not decode image asset "${object.name}".`));
      element.src = sourceUrl;
    });

    const cropLeft = object.cropLeft ?? 0;
    const cropTop = object.cropTop ?? 0;
    const cropWidth = object.cropWidth ?? 1;
    const cropHeight = object.cropHeight ?? 1;
    const cropPixelWidth = Math.max(1, object.sourceWidth * cropWidth);
    const cropPixelHeight = Math.max(1, object.sourceHeight * cropHeight);
    const rendered = new FabricImage(element, {
      left: object.x,
      top: object.y,
      cropX: object.sourceWidth * cropLeft,
      cropY: object.sourceHeight * cropTop,
      width: cropPixelWidth,
      height: cropPixelHeight,
      scaleX: object.width / cropPixelWidth,
      scaleY: object.height / cropPixelHeight,
      angle: object.rotation,
      flipX: object.flipX ?? false,
      flipY: object.flipY ?? false,
      opacity: object.opacity * layerOpacity,
      visible: object.visible,
      selectable: !object.locked && !layerLocked,
      evented: !object.locked && !layerLocked && object.visible,
      objectCaching: false,
    });
    const imageFilters = [];
    if (object.brightness) imageFilters.push(new filters.Brightness({ brightness: object.brightness }));
    if (object.contrast) imageFilters.push(new filters.Contrast({ contrast: object.contrast }));
    if (object.saturation) imageFilters.push(new filters.Saturation({ saturation: object.saturation }));
    if (imageFilters.length) {
      rendered.filters = imageFilters;
      rendered.applyFilters();
    }
    (rendered as FabricImage & { globalCompositeOperation: GlobalCompositeOperation }).globalCompositeOperation = toCanvasBlendMode(layerBlendMode);
    const tagged = rendered as FabricImage & HabiFabricObject;
    tagged.habiId = object.id;
    tagged.habiType = object.type;
    tagged.habiColorRole = object.colorRole;
    tagged.habiPanelId = object.panelId;
    tagged.habiMockupGuideId = object.mockupGuideId;
    tagged.habiMockupView = object.mockupView;
    return rendered;
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

export async function createFabricObjectAsync(
  object: DocumentObject,
  layerOpacity = 1,
  layerLocked = false,
  layerBlendMode: BlendMode = "normal",
): Promise<FabricObject | null> {
  if (object.type === "image") {
    return createFabricImageObject(object, layerOpacity, layerLocked, layerBlendMode);
  }
  return createFabricObject(object, layerOpacity, layerLocked, layerBlendMode);
}

/** Builds a non-interactive, canvas-space clip path for a garment print boundary. */
export function createMockupGuideClipPath(guide: DocumentMockupGuide): FabricObject {
  const common = {
    fill: "#000000",
    selectable: false,
    evented: false,
    absolutePositioned: true,
    objectCaching: false,
  };
  switch (guide.shape) {
    case "ellipse":
      return new Ellipse({ ...common, left: guide.x, top: guide.y, rx: guide.width / 2, ry: guide.height / 2 });
    case "rounded": {
      const radius = Math.min(guide.width, guide.height) * 0.08;
      return new Rect({ ...common, left: guide.x, top: guide.y, width: guide.width, height: guide.height, rx: radius, ry: radius });
    }
    case "diamond":
      return new Polygon([
        { x: guide.width / 2, y: 0 },
        { x: guide.width, y: guide.height / 2 },
        { x: guide.width / 2, y: guide.height },
        { x: 0, y: guide.height / 2 },
      ], { ...common, left: guide.x, top: guide.y });
    case "rectangle":
    default:
      return new Rect({ ...common, left: guide.x, top: guide.y, width: guide.width, height: guide.height });
  }
}

export async function renderDocumentObjects(canvas: Canvas, document: HabiDocument): Promise<void> {
  // Layer zero is the topmost layer in the panel. Fabric adds later objects above
  // earlier ones, so render layers in reverse order while preserving object order
  // within each layer. A missing image must not prevent the rest of the artwork
  // from rendering; report all missing/corrupt assets after the pass completes.
  const failures: string[] = [];
  for (const layer of [...document.layers].reverse()) {
    if (!layer.visible) continue;
    for (const object of document.objects) {
      if (object.layerId !== layer.id) continue;
      try {
        const rendered = await createFabricObjectAsync(object, layer.opacity, layer.locked, layer.blendMode);
        if (rendered) {
          const guide = object.mockupGuideId
            ? document.mockupGuides?.find((candidate) => candidate.id === object.mockupGuideId)
            : undefined;
          if (guide) {
            (rendered as FabricObject & { clipPath?: FabricObject }).clipPath = createMockupGuideClipPath(guide);
          }
          canvas.add(rendered);
        }
      } catch (error) {
        failures.push(error instanceof Error ? error.message : `Could not render "${object.name}".`);
      }
    }
  }
  if (failures.length) throw new Error(failures.join(" "));
}

export function snapshotDocumentFromCanvas(canvas: Canvas, document: HabiDocument, activeMockupView?: string): HabiDocument {
  const defaultLayer = document.layers[0];
  if (!defaultLayer) return document;

  // Preserve objects that are not currently represented on the canvas (e.g. hidden
  // layers and image assets awaiting the asset pipeline) instead of silently deleting them.
  const snapshots = new Map<string, DocumentObject>();
  for (const item of document.objects) {
    const layer = document.layers.find((candidate) => candidate.id === item.layerId);
    if (item.type === "image" || !layer?.visible || (activeMockupView && item.mockupView && item.mockupView !== activeMockupView)) snapshots.set(item.id, item);
  }

  for (const raw of canvas.getObjects()) {
    const object = raw as HabiFabricObject;
    const objectId = object.habiId;
    const objectType = object.habiType;
    if (!objectId || !objectType) continue;

    const original = document.objects.find((item) => item.id === objectId);
    const base = {
      id: objectId,
      layerId: original?.layerId ?? defaultLayer.id,
      name: original?.name ?? objectType.slice(0, 1).toUpperCase() + objectType.slice(1),
      x: object.left ?? 0,
      y: object.top ?? 0,
      width: Math.max(1, (object.width ?? 1) * (object.scaleX ?? 1)),
      height: Math.max(1, (object.height ?? 1) * (object.scaleY ?? 1)),
      rotation: object.angle ?? 0,
      flipX: object.flipX ?? false,
      flipY: object.flipY ?? false,
      opacity: original?.opacity ?? object.opacity ?? 1,
      visible: object.visible ?? true,
      locked: original?.locked ?? !object.selectable,
      colorRole: object.habiColorRole ?? original?.colorRole,
      panelId: object.habiPanelId ?? original?.panelId,
      mockupGuideId: object.habiMockupGuideId ?? original?.mockupGuideId,
      mockupView: object.habiMockupView ?? original?.mockupView,
    };

    if (object instanceof Rect) {
      snapshots.set(objectId, {
        ...base,
        type: "rectangle",
        fill: typeof object.fill === "string" ? object.fill : "#7f9cf5",
        stroke: typeof object.stroke === "string" ? object.stroke : null,
        strokeWidth: object.strokeWidth ?? 0,
        cornerRadius: object.rx ?? 0,
      });
    } else if (object instanceof Ellipse) {
      snapshots.set(objectId, {
        ...base,
        type: "ellipse",
        fill: typeof object.fill === "string" ? object.fill : "#7f9cf5",
        stroke: typeof object.stroke === "string" ? object.stroke : null,
        strokeWidth: object.strokeWidth ?? 0,
      });
    } else if (object instanceof FabricImage && original?.type === "image") {
      snapshots.set(objectId, {
        ...base,
        type: "image",
        assetId: original.assetId,
        mimeType: original.mimeType,
        sourceWidth: original.sourceWidth,
        sourceHeight: original.sourceHeight,
        cropLeft: original.cropLeft,
        cropTop: original.cropTop,
        cropWidth: original.cropWidth,
        cropHeight: original.cropHeight,
        brightness: original.brightness,
        contrast: original.contrast,
        saturation: original.saturation,
      });
    } else if (object instanceof IText) {
      const alignment = ["left", "center", "right"].includes(object.textAlign)
        ? object.textAlign as "left" | "center" | "right"
        : "left";
      snapshots.set(objectId, {
        ...base,
        type: "text",
        text: object.text,
        fontFamily: object.fontFamily || "Arial",
        fontSize: object.fontSize ?? 48,
        fontWeight: Number(object.fontWeight) || 400,
        lineHeight: object.lineHeight ?? 1.16,
        letterSpacing: ((object.charSpacing ?? 0) / 1000) * (object.fontSize ?? 48),
        textAlign: alignment,
        fill: typeof object.fill === "string" ? object.fill : "#ffffff",
        stroke: typeof object.stroke === "string" ? object.stroke : null,
        strokeWidth: object.strokeWidth ?? 0,
        fontStyle: object.fontStyle === "italic" ? "italic" : "normal",
        underline: object.underline ?? false,
      });
    }
  }

  // Keep the document's original object order so overlapping artwork retains its z-order.
  const existingIds = new Set(document.objects.map((object) => object.id));
  const ordered = document.objects.map((object) => snapshots.get(object.id) ?? object);
  const added = [...snapshots.values()].filter((object) => !existingIds.has(object.id));
  return { ...document, objects: [...ordered, ...added], updatedAt: Date.now() };
}
