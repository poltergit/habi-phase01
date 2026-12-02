import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { DocumentHistory } from "@/engine/history/document-history";

const base = createDocument({
  name: "History test",
  width: 12,
  height: 16,
  unit: "in",
  dpi: 300,
}, { id: "history-doc", layerId: "layer-1", now: 100 });

describe("document command history", () => {
  it("undoes and redoes document edits", () => {
    const changed = { ...base, name: "New name", updatedAt: 200 };
    const history = new DocumentHistory();
    history.record(base, changed, "Rename document", { timestamp: 200 });

    expect(history.availability().canUndo).toBe(true);
    expect(history.undo()).toEqual(base);
    expect(history.availability().canRedo).toBe(true);
    expect(history.redo()).toEqual(changed);
  });

  it("coalesces consecutive changes to the same property", () => {
    const first = { ...base, name: "A", updatedAt: 200 };
    const second = { ...base, name: "AB", updatedAt: 300 };
    const history = new DocumentHistory();
    history.record(base, first, "Edit text", { coalesceKey: "text:1", timestamp: 200 });
    history.record(first, second, "Edit text", { coalesceKey: "text:1", timestamp: 300 });

    expect(history.undo()).toEqual(base);
    expect(history.availability().canUndo).toBe(false);
    expect(history.redo()).toEqual(second);
  });

  it("clears redo history when a new edit follows undo", () => {
    const changed = { ...base, name: "Changed", updatedAt: 200 };
    const later = { ...base, name: "Later", updatedAt: 300 };
    const history = new DocumentHistory();
    history.record(base, changed, "Rename", { timestamp: 200 });
    history.undo();
    history.record(base, later, "Rename again", { timestamp: 300 });

    expect(history.availability().canRedo).toBe(false);
    expect(history.undo()).toEqual(base);
  });

  it("bounds history size", () => {
    const history = new DocumentHistory(2);
    let previous = base;
    for (let index = 1; index <= 3; index += 1) {
      const next = { ...base, name: `Version ${index}`, updatedAt: index };
      history.record(previous, next, "Edit", { timestamp: index });
      previous = next;
    }

    expect(history.undo()?.name).toBe("Version 2");
    expect(history.undo()?.name).toBe("Version 1");
    expect(history.undo()).toBeNull();
  });
});
