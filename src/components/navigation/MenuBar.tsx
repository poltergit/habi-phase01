"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { commands } from "@/engine/commands/registry";
import { formatShortcut } from "@/editor/shortcuts/keys";
import { useIsMac } from "@/hooks/useIsMac";
import { PRODUCT_NAME } from "@/lib/brand";
import { useWorkspace } from "@/state/workspace-store";

const MENUS: { label: string; items: string[] }[] = [
  { label: "File", items: ["file.new", "file.projects", "file.closeTab"] },
  { label: "View", items: ["view.toggleDock", "view.resetLayout"] },
  { label: "Help", items: ["help.shortcuts"] },
];

export function MenuBar() {
  const [open, setOpen] = useState<string | null>(null);
  const isMac = useIsMac();
  const root = useRef<HTMLElement>(null);
  // Re-render when state that drives "enabled" changes.
  useWorkspace((s) => s.activeDocId);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <nav ref={root} aria-label="Application menu" className="flex h-[var(--hb-menubar-h)] items-center gap-1 border-b border-line bg-panel px-2">
      <Link href="/" className="mr-2 px-1 font-semibold tracking-tight">{PRODUCT_NAME}</Link>
      <Link href="/image-lab" className="rounded px-2 py-1 text-muted hover:bg-raised hover:text-ink">Image Lab</Link>
      {MENUS.map((m) => (
        <div key={m.label} className="relative">
          <button
            aria-haspopup="menu" aria-expanded={open === m.label}
            onClick={() => setOpen(open === m.label ? null : m.label)}
            onMouseEnter={() => open && setOpen(m.label)}
            className="rounded px-2 py-1 hover:bg-raised aria-expanded:bg-raised"
          >{m.label}</button>
          {open === m.label && (
            <ul role="menu" className="absolute left-0 top-full z-20 min-w-56 rounded border border-line bg-panel py-1 shadow-lg">
              {m.items.map((id) => {
                const c = commands.get(id);
                if (!c) return null;
                const enabled = commands.isEnabled(id);
                return (
                  <li key={id} role="none">
                    <button
                      role="menuitem" disabled={!enabled}
                      onClick={() => { setOpen(null); commands.run(id); }}
                      className="flex w-full items-center justify-between gap-6 px-3 py-1 text-left hover:bg-raised disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      <span>{c.label}</span>
                      {c.shortcut && <span className="text-xs text-muted">{formatShortcut(c.shortcut, isMac)}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
}
