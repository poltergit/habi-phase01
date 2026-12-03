"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { commands } from "@/engine/commands/registry";
import { useWorkspace } from "@/state/workspace-store";
import { isMacPlatform } from "@/hooks/useIsMac";
import { matchesShortcut } from "./keys";

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
}

/** Registers the application commands and the global keyboard handler. */
export function useAppCommands(): void {
  const router = useRouter();

  useEffect(() => {
    const ws = () => useWorkspace.getState();
    const unregister = commands.register(
      { id: "file.new", label: "New project...", shortcut: "alt+n", run: () => ws().setNewProjectOpen(true) },
      { id: "file.projects", label: "Project browser", shortcut: "alt+o", run: () => router.push("/") },
      {
        id: "file.closeTab", label: "Close tab", shortcut: "alt+w",
        enabled: () => ws().activeDocId !== null,
        run: () => {
          const id = ws().activeDocId;
          if (!id) return;
          const next = ws().closeDocument(id);
          router.push(next ? `/editor/${next}` : "/");
        },
      },
      { id: "view.toggleDock", label: "Toggle side panels", shortcut: "alt+p", run: () => ws().toggleDock() },
      { id: "view.resetLayout", label: "Reset panel layout", run: () => ws().resetLayout() },
      { id: "help.shortcuts", label: "Keyboard shortcuts", shortcut: "mod+/", run: () => ws().setShortcutsOpen(true) },
    );

    const isMac = isMacPlatform();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e.target)) return;
      const cmd = commands.list().find((c) => c.shortcut && matchesShortcut(e, c.shortcut, isMac));
      if (cmd && commands.run(cmd.id)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); unregister(); };
  }, [router]);
}
