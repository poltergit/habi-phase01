import type { HabiDocument } from "@/engine/document/model";

export interface PngExportPlan {
  fileName: string;
  width: number;
  height: number;
  dpi: number;
  visibleArtworkCount: number;
  unsupportedImageCount: number;
  ready: boolean;
  issues: string[];
}

/** Describes a native-size PNG export without changing the source document. */
export function buildPngExportPlan(document: HabiDocument): PngExportPlan {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  const visibleObjects = document.objects.filter((object) => object.visible && visibleLayerIds.has(object.layerId));
  const unsupportedImageCount = visibleObjects.filter((object) => object.type === "image").length;
  const issues: string[] = [];

  if (!Number.isInteger(document.pixelWidth) || document.pixelWidth < 1 || document.pixelWidth > 20000) {
    issues.push("Document width must be between 1 and 20,000 pixels.");
  }
  if (!Number.isInteger(document.pixelHeight) || document.pixelHeight < 1 || document.pixelHeight > 20000) {
    issues.push("Document height must be between 1 and 20,000 pixels.");
  }
  if (visibleObjects.length === 0) issues.push("There is no visible artwork to export.");
  if (unsupportedImageCount > 0) {
    issues.push(`${unsupportedImageCount} visible image asset(s) cannot be exported yet because image asset rendering is not available.`);
  }

  const safeName = document.name.trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "habi-design";
  return {
    fileName: `${safeName}-${document.pixelWidth}x${document.pixelHeight}.png`,
    width: document.pixelWidth,
    height: document.pixelHeight,
    dpi: document.dpi,
    visibleArtworkCount: visibleObjects.length,
    unsupportedImageCount,
    ready: issues.length === 0,
    issues,
  };
}
