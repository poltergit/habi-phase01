import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createProject, deleteProject, getProject, listProjects } from "@/storage/indexeddb/projects";

const input = { name: "Hoodie", width: 500, height: 600, unit: "mm" as const, dpi: 300 };

describe("project storage", () => {
  it("creates, reads, lists, and deletes projects", async () => {
    const a = await createProject(input);
    await new Promise((r) => setTimeout(r, 5));
    const b = await createProject({ ...input, name: "Jersey" });
    expect((await getProject(a.id))?.name).toBe("Hoodie");
    const list = await listProjects();
    expect(list.map((p) => p.name).slice(0, 2)).toEqual(["Jersey", "Hoodie"]);
    await deleteProject(a.id);
    expect(await getProject(a.id)).toBeNull();
    expect(await getProject(b.id)).not.toBeNull();
  });
});
