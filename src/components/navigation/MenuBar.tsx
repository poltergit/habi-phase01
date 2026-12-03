"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname() ?? "/";
  const root = useRef<HTMLElement>(null);
  useWorkspace((state) => state.activeDocId);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <nav ref={root} aria-label="Main navigation" className="flex min-h-[var(--hb-menubar-h)] flex-wrap items-center gap-1 border-b border-line bg-panel px-2 py-1">
      <Link href="/" className="mr-2 rounded px-2 py-2 font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" aria-label={PRODUCT_NAME + " home"}>{PRODUCT_NAME}</Link>
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className="min-h-9 rounded-full px-3 py-2 text-sm text-muted transition-colors duration-200 hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink motion-reduce:transition-none">Projects</Link>
      <Link href="/image-lab" aria-current={pathname.startsWith("/image-lab") ? "page" : undefined} className="min-h-9 rounded-full px-3 py-2 text-sm text-muted transition-colors duration-200 hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink motion-reduce:transition-none">Image Lab</Link>
      <Link href="/mockups" aria-current={pathname.startsWith("/mockups") ? "page" : undefined} className="min-h-9 rounded-full px-3 py-2 text-sm text-muted transition-colors duration-200 hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink motion-reduce:transition-none">Mockup Studio</Link>
      {MENUS.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            type="button"
            aria-expanded={open === menu.label}
            aria-controls={"navigation-" + menu.label.toLowerCase()}
            onClick={() => setOpen(open === menu.label ? null : menu.label)}
            onMouseEnter={() => { if (open) setOpen(menu.label); }}
            className="min-h-9 rounded-full px-3 py-2 text-sm hover:bg-raised aria-expanded:bg-raised"
          >{menu.label}</button>
          {open === menu.label && (
            <ul
              id={"navigation-" + menu.label.toLowerCase()}
              role="menu"
              onKeyDown={(event) => {
                if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
                const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'));
                if (!items.length) return;
                event.preventDefault();
                const current = items.indexOf(document.activeElement as HTMLButtonElement);
                const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
                  : event.key === "ArrowDown" ? (current + 1) % items.length
                  : (current - 1 + items.length) % items.length;
                items[next]?.focus();
              }}
              className="absolute left-0 top-full z-30 min-w-56 rounded-xl border border-line bg-panel py-1 shadow-xl"
            >
              {menu.items.map((id) => {
                const command = commands.get(id);
                if (!command) return null;
                const enabled = commands.isEnabled(id);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!enabled}
                      onClick={() => { setOpen(null); commands.run(id); }}
                      className="flex min-h-10 w-full items-center justify-between gap-6 px-3 py-2 text-left text-sm hover:bg-raised disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                      <span>{command.label}</span>
                      {command.shortcut && <span className="text-xs text-muted">{formatShortcut(command.shortcut, isMac)}</span>}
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
