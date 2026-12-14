import type { GarmentPanel, GarmentPanelType, HabiDocument } from "@/engine/document/model";
export const STARTER_GARMENT_PANELS: ReadonlyArray<{ name: string; type: Exclude<GarmentPanelType, "custom"> }> = [
  { name: "Front Body", type: "front-body" }, { name: "Back Body", type: "back-body" },
  { name: "Left Sleeve", type: "left-sleeve" }, { name: "Right Sleeve", type: "right-sleeve" },
  { name: "Collar", type: "collar" }, { name: "Cuff", type: "cuff" },
];
export function createGarmentPanel(name: string, type: GarmentPanelType, now = Date.now(), id = crypto.randomUUID()): GarmentPanel {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 60) throw new Error("Panel name must be 1 to 60 characters.");
  if (!Number.isFinite(now) || !id.trim()) throw new Error("Panel identity and timestamp must be valid.");
  return { id, name: cleanName, type, width: null, height: null, seamAllowance: 0, grainAngle: 0, notes: "", createdAt: now, updatedAt: now };
}
export function addStarterGarmentPanels(document: HabiDocument, now = Date.now(), createId = () => crypto.randomUUID()) {
  if (document.panels.length > 0) throw new Error("Starter panels can only be added to an empty panel collection.");
  const panels = STARTER_GARMENT_PANELS.map((item, index) => createGarmentPanel(item.name, item.type, now + index, createId()));
  return { ...document, panels, activePanelId: panels[0]?.id ?? null, updatedAt: now };
}
export function updateGarmentPanel(
  panels: GarmentPanel[], panelId: string,
  patch: Partial<Pick<GarmentPanel, "name" | "type" | "width" | "height" | "seamAllowance" | "grainAngle" | "notches" | "notes" | "outline">>,
  now = Date.now(),
): GarmentPanel[] {
  const current = panels.find((panel) => panel.id === panelId);
  if (!current) throw new Error("The selected garment panel no longer exists.");
  const next = { ...current, ...patch, updatedAt: now };
  if (!next.name.trim() || next.name.length > 60) throw new Error("Panel name must be 1 to 60 characters.");
  if (next.width !== null && (!Number.isFinite(next.width) || next.width <= 0)) throw new Error("Panel width must be greater than zero.");
  if (next.height !== null && (!Number.isFinite(next.height) || next.height <= 0)) throw new Error("Panel height must be greater than zero.");
  if (!Number.isFinite(next.seamAllowance) || next.seamAllowance < 0) throw new Error("Seam allowance cannot be negative.");
  if (next.grainAngle !== undefined && (!Number.isFinite(next.grainAngle) || next.grainAngle < -180 || next.grainAngle > 180)) throw new Error("Grainline angle must be between -180 and 180 degrees.");
  if (next.outline !== undefined && !["rectangle", "trapezoid", "tapered", "angled"].includes(next.outline)) throw new Error("Choose a supported four-sided panel outline.");
  if (next.notches !== undefined && (next.notches.length > 40 || next.notches.some((notch) => !notch.id.trim() || !["top", "right", "bottom", "left"].includes(notch.edge) || !Number.isFinite(notch.position) || notch.position < 0 || notch.position > 100 || !["single", "double"].includes(notch.kind)) || new Set(next.notches.map((notch) => notch.id)).size !== next.notches.length)) throw new Error("Notches must have unique IDs, valid edges, and positions from 0 to 100.");
  if (next.notes.length > 1000) throw new Error("Panel notes must be 1000 characters or fewer.");
  return panels.map((panel) => panel.id === panelId ? next : panel);
}
export function removeGarmentPanel(document: HabiDocument, panelId: string, now = Date.now()): HabiDocument {
  if (!document.panels.some((panel) => panel.id === panelId)) return document;
  return {
    ...document, panels: document.panels.filter((panel) => panel.id !== panelId),
    activePanelId: document.activePanelId === panelId ? null : document.activePanelId,
    objects: document.objects.map((object) => {
      if (object.panelId !== panelId) return object;
      const { panelId: _removedPanelId, ...unassigned } = object;
      return unassigned;
    }),
    updatedAt: now,
  };
}
