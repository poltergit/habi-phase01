import type { ProjectRecord } from "@/types/project";
import type { NewDocumentInput } from "@/engine/document/new-document";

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

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Local storage request failed."));
    });
  } finally {
    db.close();
  }
}

export async function createProject(input: NewDocumentInput): Promise<ProjectRecord> {
  const now = Date.now();
  const record: ProjectRecord = { id: crypto.randomUUID(), ...input, createdAt: now, updatedAt: now };
  await withStore("readwrite", (s) => s.add(record));
  return record;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const all = await withStore<ProjectRecord[]>("readonly", (s) => s.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<ProjectRecord | null> {
  return (await withStore<ProjectRecord | undefined>("readonly", (s) => s.get(id))) ?? null;
}

export async function deleteProject(id: string): Promise<void> {
  await withStore("readwrite", (s) => s.delete(id));
}
