"use client";
import { useIsMac } from "@/hooks/useIsMac";
import { Dialog } from "@/components/application/Dialog";
import { commands } from "@/engine/commands/registry";
import { formatShortcut } from "@/editor/shortcuts/keys";
import { useWorkspace } from "@/state/workspace-store";

export function ShortcutsDialog() {
  const close = () => useWorkspace.getState().setShortcutsOpen(false);
  const isMac = useIsMac();
  const list = commands.list().filter((c) => c.shortcut);
  return (
    <Dialog title="Keyboard shortcuts" onClose={close}>
      <ul className="flex flex-col gap-1">
        {list.map((c) => (
          <li key={c.id} className="flex justify-between">
            <span>{c.label}</span>
            <kbd className="rounded border border-line bg-raised px-1.5 text-xs">{formatShortcut(c.shortcut!, isMac)}</kbd>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
