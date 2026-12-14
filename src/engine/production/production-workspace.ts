import type { GarmentPanel, GarmentPanelNotch, HabiDocument } from "@/engine/document/model";

export interface PanelProductionSnapshot {
  panelId: string;
  panelName: string;
  panelType: GarmentPanel["type"];
  measured: boolean;
  width: number | null;
  height: number | null;
  seamAllowance: number;
  grainAngle: number;
  notches: GarmentPanelNotch[];
  outline: NonNullable<GarmentPanel["outline"]>;
  cutWidth: number | null;
  cutHeight: number | null;
  assignedArtworkCount: number;
  visibleArtworkCount: number;
}

export interface ProductionWorkspaceSnapshot {
  panels: PanelProductionSnapshot[];
  unassignedArtworkCount: number;
  totalArtworkCount: number;
}

/**
 * Builds a factual production overview from explicitly entered panel data.
 * Cut dimensions add the entered seam allowance to each of the four edges;
 * they are estimates for review, not a validated cutting pattern.
 */
export function buildProductionWorkspaceSnapshot(document: HabiDocument): ProductionWorkspaceSnapshot {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  const panels = document.panels.map((panel): PanelProductionSnapshot => {
    const assigned = document.objects.filter((object) => object.panelId === panel.id);
    const measured = panel.width !== null && panel.height !== null;
    return {
      panelId: panel.id,
      panelName: panel.name,
      panelType: panel.type,
      measured,
      width: panel.width,
      height: panel.height,
      seamAllowance: panel.seamAllowance,
      grainAngle: panel.grainAngle ?? 0,
      notches: (panel.notches ?? []).map((notch) => ({ ...notch })),
      outline: panel.outline ?? "rectangle",
      cutWidth: measured ? panel.width! + panel.seamAllowance * 2 : null,
      cutHeight: measured ? panel.height! + panel.seamAllowance * 2 : null,
      assignedArtworkCount: assigned.length,
      visibleArtworkCount: assigned.filter((object) => object.visible && visibleLayerIds.has(object.layerId)).length,
    };
  });
  return {
    panels,
    unassignedArtworkCount: document.objects.filter((object) => object.panelId === undefined).length,
    totalArtworkCount: document.objects.length,
  };
}
