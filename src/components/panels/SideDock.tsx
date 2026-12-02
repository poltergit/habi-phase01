"use client";
import { useRef } from "react";
import { DOCK_MAX, DOCK_MIN, useWorkspace } from "@/state/workspace-store";

export function SideDock() {
  const visible = useWorkspace((s) => s.dockVisible);
  const width = useWorkspace((s) => s.dockWidth);
  const setWidth = useWorkspace((s) => s.setDockWidth);
  const toggle = useWorkspace((s) => s.toggleDock);
  const drag = useRef<{ x: number; w: number } | null>(null);

  if (!visible) {
    return <button onClick={toggle} aria-label="Show side panels" className="w-5 border-l border-line bg-panel text-muted hover:text-ink">&lsaquo;</button>;
  }
  return (
    <aside aria-label="Side panels" style={{ width }} className="relative flex shrink-0 flex-col border-l border-line bg-panel">
      <div
        role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize side panels"
        aria-valuemin={DOCK_MIN} aria-valuemax={DOCK_MAX} aria-valuenow={width}
        onPointerDown={(e) => { drag.current = { x: e.clientX, w: width }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current) setWidth(drag.current.w + (drag.current.x - e.clientX)); }}
        onPointerUp={() => { drag.current = null; }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setWidth(width + 16);
          if (e.key === "ArrowRight") setWidth(width - 16);
        }}
        className="absolute -left-1 top-0 h-full w-2 cursor-col-resize hover:bg-accent/40"
      />
      <header className="flex items-center justify-between border-b border-line px-3 py-1">
        <span className="text-muted">Panels</span>
        <button onClick={toggle} aria-label="Hide side panels" className="px-1 text-muted hover:text-ink">&rsaquo;</button>
      </header>
      {[
        { title: "Properties", empty: "Select an object to see its properties. Object editing arrives in Phase 02." },
        { title: "Layers", empty: "Layers appear here once the document engine is added in Phase 02." },
      ].map((p) => (
        <section key={p.title} aria-label={p.title} className="flex min-h-0 flex-1 flex-col border-b border-line">
          <h2 className="px-3 py-1 font-medium">{p.title}</h2>
          <p className="px-3 py-2 text-muted">{p.empty}</p>
        </section>
      ))}
    </aside>
  );
}
