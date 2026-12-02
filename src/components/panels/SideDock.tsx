"use client";

import { useRef } from "react";
import { DOCK_MAX, DOCK_MIN, useWorkspace } from "@/state/workspace-store";
import type { HabiDocument } from "@/engine/document/model";

export function SideDock({ document }: { document?: HabiDocument }) {
  const visible = useWorkspace((state) => state.dockVisible);
  const width = useWorkspace((state) => state.dockWidth);
  const setWidth = useWorkspace((state) => state.setDockWidth);
  const toggle = useWorkspace((state) => state.toggleDock);
  const drag = useRef<{ x: number; w: number } | null>(null);

  if (!visible) {
    return <button onClick={toggle} aria-label="Show side panels" className="w-5 border-l border-line bg-panel text-muted hover:text-ink">&lsaquo;</button>;
  }

  return (
    <aside aria-label="Side panels" style={{ width }} className="relative flex shrink-0 flex-col border-l border-line bg-panel">
      <div
        role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize side panels"
        aria-valuemin={DOCK_MIN} aria-valuemax={DOCK_MAX} aria-valuenow={width}
        onPointerDown={(event) => { drag.current = { x: event.clientX, w: width }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={(event) => { if (drag.current) setWidth(drag.current.w + (drag.current.x - event.clientX)); }}
        onPointerUp={() => { drag.current = null; }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") setWidth(width + 16);
          if (event.key === "ArrowRight") setWidth(width - 16);
        }}
        className="absolute -left-1 top-0 h-full w-2 cursor-col-resize hover:bg-accent/40"
      />
      <header className="flex items-center justify-between border-b border-line px-3 py-1">
        <span className="text-muted">Panels</span>
        <button onClick={toggle} aria-label="Hide side panels" className="px-1 text-muted hover:text-ink">&rsaquo;</button>
      </header>
      <section aria-label="Properties" className="flex min-h-0 flex-1 flex-col border-b border-line">
        <h2 className="px-3 py-1 font-medium">Properties</h2>
        <p className="px-3 py-2 text-muted">Select an object on the canvas. Editable object properties are the next editor milestone.</p>
      </section>
      <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
        <h2 className="px-3 py-1 font-medium">Layers</h2>
        {document ? (
          <div className="min-h-0 overflow-y-auto px-2 pb-2">
            {document.layers.map((layer) => {
              const count = document.objects.filter((object) => object.layerId === layer.id).length;
              return (
                <div key={layer.id} className="flex items-center justify-between gap-2 rounded px-2 py-2 text-xs hover:bg-raised">
                  <span className="min-w-0 truncate">{layer.name}</span>
                  <span className="shrink-0 text-muted">{count} {count === 1 ? "object" : "objects"}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="px-3 py-2 text-muted">Open a document to inspect its layers.</p>
        )}
      </section>
    </aside>
  );
}
