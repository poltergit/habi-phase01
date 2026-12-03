import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MenuBar } from "@/components/navigation/MenuBar";
import { commands } from "@/engine/commands/registry";

afterEach(cleanup);

describe("MenuBar", () => {
  it("runs a command from a menu item and disables unavailable ones", () => {
    const run = vi.fn();
    const off = commands.register(
      { id: "file.new", label: "New project...", shortcut: "alt+n", run },
      { id: "file.closeTab", label: "Close tab", enabled: () => false, run: vi.fn() },
    );
    render(<MenuBar />);
    fireEvent.click(screen.getByRole("button", { name: "File" }));
    expect(screen.getByRole("menuitem", { name: /Close tab/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("menuitem", { name: /New project/ }));
    expect(run).toHaveBeenCalledOnce();
    off();
  });
});
