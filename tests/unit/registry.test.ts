import { describe, expect, it, vi } from "vitest";
import { CommandRegistry } from "@/engine/commands/registry";

describe("CommandRegistry", () => {
  it("runs enabled commands and skips disabled ones", () => {
    const r = new CommandRegistry();
    const run = vi.fn();
    r.register({ id: "a", label: "A", run }, { id: "b", label: "B", enabled: () => false, run });
    expect(r.run("a")).toBe(true);
    expect(r.run("b")).toBe(false);
    expect(r.run("missing")).toBe(false);
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("unregisters only its own commands", () => {
    const r = new CommandRegistry();
    const off = r.register({ id: "a", label: "A", run: () => {} });
    off();
    expect(r.get("a")).toBeUndefined();
  });
});
