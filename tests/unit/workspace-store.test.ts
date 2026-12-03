import { beforeEach, describe, expect, it } from "vitest";
import { DOCK_DEFAULT, DOCK_MAX, DOCK_MIN, useWorkspace } from "@/state/workspace-store";

const doc = (id: string) => ({ id, name: id, width: 1, height: 1, unit: "px" });

describe("workspace store", () => {
  beforeEach(() => useWorkspace.setState({ openDocs: [], activeDocId: null, dockVisible: true, dockWidth: DOCK_DEFAULT }));

  it("opens tabs once and activates them", () => {
    const s = useWorkspace.getState();
    s.openDocument(doc("a")); s.openDocument(doc("b")); s.openDocument(doc("a"));
    expect(useWorkspace.getState().openDocs).toHaveLength(2);
    expect(useWorkspace.getState().activeDocId).toBe("a");
  });
  it("closing the active tab activates a neighbor, then null", () => {
    const s = useWorkspace.getState();
    s.openDocument(doc("a")); s.openDocument(doc("b")); s.openDocument(doc("c")); s.setActiveDoc("b");
    expect(s.closeDocument("b")).toBe("c");
    expect(s.closeDocument("c")).toBe("a");
    expect(s.closeDocument("a")).toBeNull();
  });
  it("clamps dock width and resets layout", () => {
    const s = useWorkspace.getState();
    s.setDockWidth(9999); expect(useWorkspace.getState().dockWidth).toBe(DOCK_MAX);
    s.setDockWidth(1); expect(useWorkspace.getState().dockWidth).toBe(DOCK_MIN);
    s.toggleDock(); s.resetLayout();
    expect(useWorkspace.getState().dockVisible).toBe(true);
    expect(useWorkspace.getState().dockWidth).toBe(DOCK_DEFAULT);
  });
});
