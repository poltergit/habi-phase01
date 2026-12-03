import { createMockupTemplate, type CreateMockupInput, type MockupTemplate } from "@/engine/mockups/model";
import { MOCKUP_STORE, withStore } from "./database";

export async function createMockup(input: CreateMockupInput): Promise<MockupTemplate> {
  const template = createMockupTemplate(input);
  await withStore(MOCKUP_STORE, "readwrite", (store) => store.add(template));
  return template;
}

export async function listMockups(): Promise<MockupTemplate[]> {
  const all = await withStore<MockupTemplate[]>(MOCKUP_STORE, "readonly", (store) => store.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteMockup(id: string): Promise<void> {
  await withStore(MOCKUP_STORE, "readwrite", (store) => store.delete(id));
}
