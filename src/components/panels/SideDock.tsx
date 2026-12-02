"use client";

import { useRef, useState } from "react";
import { DOCK_MAX, DOCK_MIN, useWorkspace } from "@/state/workspace-store";
import type { HabiDocument, DocumentLayer } from "@/engine/document/model";

function createId() { return crypto.randomUUID(); }

export function SideDock({
  document,
  onDocumentChange,
  activeLayerId,
  onActiveLayerChange,
}: {
  document?: HabiDocument;
  onDocumentChange?: (document: HabiDocument) => void;
  activeLayerId?: string;
  onActiveLayerChange?: (id: string) => void;
}) {
  const visible = useWorkspace((state) => state.dockVisible);
  const width = useWorkspace((state) => state.dockWidth);
  const setWidth = useWorkspace((state) => state.setDockWidth);
  const toggle = useWorkspace((state) => state.toggleDock);
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const update = (layers: DocumentLayer[], objects = document?.objects, updatedAt = document?.updatedAt ?? 0) => {
    if (!document || !onDocumentChange) return;
    onDocumentChange({ ...document, layers, objects: objects ?? document.objects, updatedAt });
  };

  const addLayer = () => {
    if (!document) return;
    const layer: DocumentLayer = {
      id: createId(),
      name: `Layer ${document.layers.length + 1}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "normal",
    };
    update([layer, ...document.layers], document.objects, Date.now());
    onActiveLayerChange?.(layer.id);
  };

  const renameLayer = (layerId: string) => {
    const name = renameValue.trim();
    if (!name || !document) return;
    update(document.layers.map((layer) => layer.id === layerId ? { ...layer, name } : layer), document.objects, Date.now());
    setRenamingId(null);
  };

  const moveLayer = (index: number, offset: number) => {
    if (!document) return;
    const target = index + offset;
    if (target < 0 || target >= document.layers.length) return;
    const layers = [...document.layers];
    [layers[index], layers[target]] = [layers[target]!, layers[index]!];
    update(layers, document.objects, Date.now());
  };

  const removeLayer = (layerId: string) => {
    if (!document || document.layers.length <= 1) return;
    const remaining = document.layers.filter((layer) => layer.id !== layerId);
    const objects = document.objects.filter((object) => object.layerId !== layerId);
    update(remaining, objects, Date.now());
    if (activeLayerId === layerId) onActiveLayerChange?.(remaining[0]!.id);
  };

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
        <p className="px-3 py-2 text-muted">Select an object on the canvas. Object properties are the next editor milestone.</p>
      </section>
      <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-3 py-1">
          <h2 className="font-medium">Layers</h2>
          <button type="button" onClick={addLayer} disabled={!document} aria-label="Add layer" className="rounded px-2 py-1 text-accent hover:bg-raised disabled:opacity-40">+ Add</button>
        </div>
        {document ? (
          <div className="min-h-0 overflow-y-auto px-2 pb-2">
            {document.layers.map((layer, index) => {
              const count = document.objects.filter((object) => object.layerId === layer.id).length;
              const active = activeLayerId === layer.id;
              return (
                <div key={layer.id} className={`mb-1 rounded border px-2 py-2 text-xs ${active ? "border-accent bg-raised" : "border-transparent hover:bg-raised"}`}>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => onActiveLayerChange?.(layer.id)} aria-pressed={active} className="min-w-0 flex-1 truncate text-left font-medium">
                      {renamingId === layer.id ? (
                        <input autoFocus aria-label="Layer name" value={renameValue} onChange={(event) => setRenameValue(event.target.value)} onBlur={() => renameLayer(layer.id)} onKeyDown={(event) => { if (event.key === "Enter") renameLayer(layer.id); if (event.key === "Escape") setRenamingId(null); }} onClick={(event) => event.stopPropagation()} className="w-full rounded bg-canvas px-1 py-0.5" />
                      ) : layer.name}
                    </button>
                    <button type="button" aria-label={`Rename ${layer.name}`} title="Rename layer" onClick={() => { setRenamingId(layer.id); setRenameValue(layer.name); }} className="px-1 text-muted hover:text-ink">✎</button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1 text-muted">
                    <span>{count} {count === 1 ? "object" : "objects"}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" aria-label={`${layer.visible ? "Hide" : "Show"} ${layer.name}`} title={layer.visible ? "Hide layer" : "Show layer"} onClick={() => update(document.layers.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item), document.objects, Date.now())}>{layer.visible ? "◉" : "○"}</button>
                      <button type="button" aria-label={`${layer.locked ? "Unlock" : "Lock"} ${layer.name}`} title={layer.locked ? "Unlock layer" : "Lock layer"} onClick={() => update(document.layers.map((item) => item.id === layer.id ? { ...item, locked: !item.locked } : item), document.objects, Date.now())}>{layer.locked ? "▣" : "▢"}</button>
                      <button type="button" aria-label={`Move ${layer.name} up`} disabled={index === 0} onClick={() => moveLayer(index, -1)} className="disabled:opacity-30">↑</button>
                      <button type="button" aria-label={`Move ${layer.name} down`} disabled={index === document.layers.length - 1} onClick={() => moveLayer(index, 1)} className="disabled:opacity-30">↓</button>
                      <button type="button" aria-label={`Delete ${layer.name}`} disabled={document.layers.length <= 1} onClick={() => removeLayer(layer.id)} className="text-[var(--hb-danger)] disabled:opacity-30">×</button>
                    </div>
                  </div>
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
