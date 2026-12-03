const DB_NAME = "habi";
const DB_VERSION = 4;
export const PROJECT_STORE = "projects";
export const DESIGN_RECIPE_STORE = "designRecipes";
export const IMAGE_ASSET_STORE = "imageAssets";
export const MOCKUP_STORE = "mockups";

export function openHabiDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Local storage (IndexedDB) is not available in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PROJECT_STORE)) database.createObjectStore(PROJECT_STORE, { keyPath: "id" });
      if (!database.objectStoreNames.contains(DESIGN_RECIPE_STORE)) database.createObjectStore(DESIGN_RECIPE_STORE, { keyPath: "id" });
      if (!database.objectStoreNames.contains(IMAGE_ASSET_STORE)) database.createObjectStore(IMAGE_ASSET_STORE, { keyPath: "id" });
      if (!database.objectStoreNames.contains(MOCKUP_STORE)) database.createObjectStore(MOCKUP_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local storage."));
  });
}

export async function withStore<T>(storeName: string, mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openHabiDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = fn(transaction.objectStore(storeName));
      let result!: T;
      let requestCompleted = false;
      request.onsuccess = () => { result = request.result; requestCompleted = true; };
      request.onerror = () => reject(request.error ?? new Error("Local storage request failed."));
      transaction.oncomplete = () => requestCompleted ? resolve(result) : reject(new Error("Local storage transaction completed without a result."));
      transaction.onerror = () => reject(transaction.error ?? new Error("Local storage transaction failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Local storage transaction aborted."));
    });
  } finally {
    database.close();
  }
}
