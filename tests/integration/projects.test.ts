import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
  createProject,
  deleteProject,
  getProject,
  getProjectDocument,
  listProjects,
  saveProjectDocument,
} from "@/storage/indexeddb/projects";

const input = { name: "Hoodie", width: 500, height: 600, unit: "mm" as const, dpi: 300 };

describe("project storage", () => {
  it("creates, reads, lists, and deletes projects", async () => {
    const a = await createProject(input);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const b = await createProject({ ...input, name: "Jersey" });
    expect((await getProject(a.id))?.name).toBe("Hoodie");
    const list = await listProjects();
    expect(list.map((project) => project.name).slice(0, 2)).toEqual(["Jersey", "Hoodie"]);
    await deleteProject(a.id);
    expect(await getProject(a.id)).toBeNull();
    expect(await getProject(b.id)).not.toBeNull();
  });

  it("persists editable document contents and restores them", async () => {
    const project = await createProject(input);
    const document = await getProjectDocument(project.id);
    expect(document).not.toBeNull();
    if (!document) return;

    const layer = document.layers[0];
    expect(layer).toBeDefined();
    document.objects.push({
      id: "shape-1",
      layerId: layer!.id,
      name: "Test rectangle",
      type: "rectangle",
      x: 24,
      y: 36,
      width: 120,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fill: "#7f9cf5",
      stroke: null,
      strokeWidth: 0,
      cornerRadius: 4,
    });

    await saveProjectDocument(project.id, document);
    const restored = await getProjectDocument(project.id);
    expect(restored?.objects).toHaveLength(1);
    expect(restored?.objects[0]?.id).toBe("shape-1");
    expect((await getProject(project.id))?.updatedAt).toBeGreaterThanOrEqual(project.updatedAt);
  });

  it("upgrades an older metadata-only project when it is opened", async () => {
    const project = await createProject(input);
    const stored = await getProject(project.id);
    expect(stored).not.toBeNull();
    if (!stored) return;

    const legacy = { ...stored };
    delete legacy.documentJson;
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("habi", 1);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("projects", "readwrite");
        transaction.objectStore("projects").put(legacy);
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onerror = () => { db.close(); reject(transaction.error); };
      };
      request.onerror = () => reject(request.error);
    });

    const upgraded = await getProjectDocument(project.id);
    expect(upgraded?.id).toBe(project.id);
    expect((await getProject(project.id))?.documentJson).toBeTruthy();
  });
});
