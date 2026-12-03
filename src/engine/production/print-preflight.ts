import type { HabiDocument } from "@/engine/document/model";

export type PreflightSeverity = "blocker" | "warning" | "info";
export interface PreflightFinding {
  id: string;
  severity: PreflightSeverity;
  title: string;
  detail: string;
  objectId?: string;
  panelId?: string;
}
export interface PrintPreflightOptions {
  targetDpi?: number;
}
export interface PrintPreflightReport {
  findings: PreflightFinding[];
  counts: Record<PreflightSeverity, number>;
  passed: boolean;
  targetDpi: number;
}

/**
 * Performs conservative, document-only checks. This is not a color-managed
 * proof or a substitute for printer/vendor specifications.
 */
export function runPrintPreflight(
  document: HabiDocument,
  options: PrintPreflightOptions = {},
): PrintPreflightReport {
  const targetDpi = options.targetDpi ?? 300;
  if (!Number.isFinite(targetDpi) || targetDpi < 1 || targetDpi > 1200) {
    throw new Error("Target resolution must be between 1 and 1200 DPI.");
  }

  const findings: PreflightFinding[] = [];
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  const visibleObjects = document.objects.filter((object) => object.visible && visibleLayerIds.has(object.layerId));

  if (document.dpi < targetDpi) {
    findings.push({
      id: "resolution-below-target",
      severity: "warning",
      title: "Document resolution is below the selected target",
      detail: `Document is ${document.dpi} DPI; the selected target is ${targetDpi} DPI. Confirm the print provider's requirements before production.`,
    });
  } else {
    findings.push({
      id: "resolution-meets-target",
      severity: "info",
      title: "Document resolution meets the selected target",
      detail: `Document is ${document.dpi} DPI against a ${targetDpi} DPI check. This does not guarantee output quality or printer compatibility.`,
    });
  }

  if (visibleObjects.length === 0) {
    findings.push({
      id: "no-visible-artwork",
      severity: "blocker",
      title: "No visible artwork",
      detail: "The document has no visible objects on visible layers.",
    });
  }

  const hiddenArtworkCount = document.objects.filter(
    (object) => object.visible && !visibleLayerIds.has(object.layerId),
  ).length;
  if (hiddenArtworkCount > 0) {
    findings.push({
      id: "hidden-layer-artwork",
      severity: "warning",
      title: "Artwork is on hidden layers",
      detail: `${hiddenArtworkCount} visible object(s) belong to hidden layers and will not appear in the current canvas view.`,
    });
  }

  const measuredPanels = document.panels.filter((panel) => panel.width !== null && panel.height !== null);
  const incompletePanels = document.panels.filter((panel) => panel.width === null || panel.height === null);
  if (incompletePanels.length > 0) {
    findings.push({
      id: "incomplete-panel-measurements",
      severity: "warning",
      title: "Garment panel measurements are incomplete",
      detail: `${incompletePanels.length} panel(s) are missing a width or height. Enter verified measurements before using panel specifications for production.`,
    });
  }
  if (measuredPanels.length > 0) {
    findings.push({
      id: "user-entered-panel-measurements",
      severity: "info",
      title: "Panel measurements are user-entered",
      detail: `${measuredPanels.length} panel(s) have dimensions. HABI does not independently verify measurements, fit, seam geometry, or grading.`,
    });
  }

  const outOfBounds = visibleObjects.filter((object) =>
    object.rotation === 0 && (
      object.x < 0 || object.y < 0 ||
      object.x + object.width > document.pixelWidth ||
      object.y + object.height > document.pixelHeight
    ),
  );
  for (const object of outOfBounds) {
    findings.push({
      id: `object-out-of-bounds-${object.id}`,
      severity: "warning",
      title: `“${object.name}” extends beyond the canvas`,
      detail: "Part of this unrotated object lies outside the document bounds. Review its placement or intended bleed.",
      objectId: object.id,
    });
  }

  findings.push({
    id: "color-output-not-profiled",
    severity: "info",
    title: "Color output has not been proofed",
    detail: "The document uses an sRGB working profile. Screen colors are not a guarantee of printed color; confirm the print provider's profile and proofing workflow.",
  });

  const counts = {
    blocker: findings.filter((finding) => finding.severity === "blocker").length,
    warning: findings.filter((finding) => finding.severity === "warning").length,
    info: findings.filter((finding) => finding.severity === "info").length,
  };
  return { findings, counts, passed: counts.blocker === 0, targetDpi };
}
