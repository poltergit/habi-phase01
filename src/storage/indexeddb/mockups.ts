import { createMockupTemplate, type CreateMockupInput, type MockupTemplate } from "@/engine/mockups/model";
import { MOCKUP_STORE, withStore } from "./database";

export async function createMockup(input: CreateMockupInput): Promise<MockupTemplate> {
  const template = createMockupTemplate(input);
  await withStore(MOCKUP_STORE, "readwrite", (store) => store.add(template));
  return template;
}

export async function updateMockup(id: string, input: CreateMockupInput): Promise<MockupTemplate> {
  const existing = await withStore<MockupTemplate | undefined>(MOCKUP_STORE, "readonly", (store) => store.get(id));
  if (!existing) throw new Error("This mockup no longer exists. Refresh your library and try again.");
  const updated = createMockupTemplate(input, Date.now(), id);
  updated.createdAt = existing.createdAt;
  await withStore(MOCKUP_STORE, "readwrite", (store) => store.put(updated));
  return updated;
}

export async function listMockups(): Promise<MockupTemplate[]> {
  const all = await withStore<MockupTemplate[]>(MOCKUP_STORE, "readonly", (store) => store.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteMockup(id: string): Promise<void> {
  await withStore(MOCKUP_STORE, "readwrite", (store) => store.delete(id));
}
