import type { DocumentColorway, DocumentObject, GarmentColorRole } from "@/engine/document/model";
export function colorForRole(colorway: DocumentColorway, role: GarmentColorRole): string { return colorway.colors[role]; }
export function applyColorwayToObjects(objects: DocumentObject[], colorway: DocumentColorway): DocumentObject[] {
  return objects.map((object) => !("fill" in object) || !object.colorRole ? object : { ...object, fill: colorForRole(colorway, object.colorRole) } as DocumentObject);
}
export function cloneColorway(name: string, source: DocumentColorway, now = Date.now()): DocumentColorway {
  const normalized = name.trim();
  if (!normalized) throw new Error("Give the colorway a name.");
  if (normalized.length > 60) throw new Error("Colorway names must be 60 characters or fewer.");
  return { id: crypto.randomUUID(), name: normalized, description: `Variant based on ${source.name}`, builtin: false, colors: { ...source.colors }, createdAt: now, updatedAt: now };
}
