import type { ProjectRecord } from "@/types/project";
import type { NewDocumentInput } from "@/engine/document/new-document";
import { createDocument, type HabiDocument } from "@/engine/document/model";
import { deserializeDocument, serializeDocument } from "@/engine/document/serializer";

const DB_NAME = "habi";
const DB_VERSION = 1;
const STORE = "projects";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Local storage (IndexedDB) is not available in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open local storage."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = fn(transaction.objectStore(STORE));
      let result!: T;
      let requestCompleted = false;

      request.onsuccess = () => {
        result = request.result;
        requestCompleted = true;
      };
      request.onerror = () => reject(request.error ?? new Error("Local storage request failed."));
      transaction.oncomplete = () => {
        if (requestCompleted) resolve(result);
        else reject(new Error("Local storage transaction completed without a result."));
      };
      transaction.onerror = () => reject(transaction.error ?? new Error("Local storage transaction failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Local storage transaction aborted."));
    });
  } finally {
    db.close();
  }
}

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
  await withStore("readwrite", (store) => store.add(record));
  return record;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const all = await withStore<ProjectRecord[]>("readonly", (store) => store.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<ProjectRecord | null> {
  return (await withStore<ProjectRecord | undefined>("readonly", (store) => store.get(id))) ?? null;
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
  await withStore("readwrite", (store) => store.put(record));
}

export async function deleteProject(id: string): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id));
}
