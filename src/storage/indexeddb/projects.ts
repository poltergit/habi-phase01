import type { ProjectRecord } from "@/types/project";
import type { NewDocumentInput } from "@/engine/document/new-document";
import { createDocument, type HabiDocument } from "@/engine/document/model";
import { deserializeDocument, serializeDocument } from "@/engine/document/serializer";

import { PROJECT_STORE, withStore } from "./database";

export async function createProject(input: NewDocumentInput): Promise<ProjectRecord> {
  const now = Date.now();
  const document = createDocument(input, { now });
  const record: ProjectRecord = {
    id: document.id,
    name: document.name,
    width: document.width,
    height: document.height,
    unit: document.unit,
    dpi: document.dpi,
    createdAt: now,
    updatedAt: now,
    documentJson: serializeDocument(document),
  };
  await withStore(PROJECT_STORE, "readwrite", (store) => store.add(record));
  return record;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const all = await withStore<ProjectRecord[]>(PROJECT_STORE, "readonly", (store) => store.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<ProjectRecord | null> {
  return (await withStore<ProjectRecord | undefined>(PROJECT_STORE, "readonly", (store) => store.get(id))) ?? null;
}

/** Loads the editable document, upgrading metadata-only projects in place on first open. */
export async function getProjectDocument(id: string): Promise<HabiDocument | null> {
  const project = await getProject(id);
  if (!project) return null;

  if (project.documentJson) {
    const document = deserializeDocument(project.documentJson);
    if (document.id !== project.id) {
      throw new Error("The saved document ID does not match its project record.");
    }
    return document;
  }

  const document = createDocument({
    name: project.name,
    width: project.width,
    height: project.height,
    unit: project.unit,
    dpi: project.dpi,
  }, { id: project.id, now: project.createdAt });

  await saveProjectDocument(id, document);
  return document;
}

/** Persists the editable document and its project metadata as one IndexedDB record update. */
export async function saveProjectDocument(id: string, document: HabiDocument): Promise<void> {
  if (document.id !== id) throw new Error("Cannot save a document under a different project ID.");
  const existing = await getProject(id);
  if (!existing) throw new Error("This project no longer exists on this device.");

  const updatedAt = Date.now();
  const record: ProjectRecord = {
    ...existing,
    name: document.name,
    width: document.width,
    height: document.height,
    unit: document.unit,
    dpi: document.dpi,
    updatedAt,
    documentJson: serializeDocument({ ...document, updatedAt }),
  };
  await withStore(PROJECT_STORE, "readwrite", (store) => store.put(record));
}

export async function deleteProject(id: string): Promise<void> {
  await withStore(PROJECT_STORE, "readwrite", (store) => store.delete(id));
}
