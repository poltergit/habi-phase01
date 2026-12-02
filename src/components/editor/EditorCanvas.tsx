"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "fabric";
import type { DocumentObject, HabiDocument } from "@/engine/document/model";
import { createFabricObject, renderDocumentObjects, snapshotDocumentFromCanvas } from "@/engine/canvas/fabric-adapter";
import { saveProjectDocument } from "@/storage/indexeddb/projects";

function createId(): string {
  return crypto.randomUUID();
}

export function EditorCanvas({
  document,
  onDocumentChange,
  activeLayerId,
  onSelectionChange,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}: {
  document: HabiDocument;
  onDocumentChange: (document: HabiDocument) => void;
  activeLayerId?: string;
  onSelectionChange?: (object: DocumentObject | null) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const documentRef = useRef(document);
  const layersRef = useRef(document.layers);
  const syncedObjectsRef = useRef(document.objects);
  const isSyncingRef = useRef(false);
  const onSelectionChangeRef = useRef(onSelectionChange);
  const onUndoRef = useRef(onUndo);
  const onRedoRef = useRef(onRedo);
  const onDocumentChangeRef = useRef(onDocumentChange);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("All changes are local until saved.");

  useEffect(() => {
    documentRef.current = document;
  }, [document]);

  useEffect(() => {
    onDocumentChangeRef.current = onDocumentChange;
  }, [onDocumentChange]);

  useEffect(() => {
    onSelectionChangeRef.current = onSelectionChange;
  }, [onSelectionChange]);

  useEffect(() => {
    onUndoRef.current = onUndo;
    onRedoRef.current = onRedo;
  }, [onUndo, onRedo]);

  // Layer edits are applied as a controlled canvas refresh. Ordinary object transforms
  // keep the same layer array reference, so they do not interrupt pointer interaction.
  useEffect(() => {
    const layersChanged = layersRef.current !== document.layers;
    const objectsChanged = syncedObjectsRef.current !== document.objects;
    if (!layersChanged && !objectsChanged) return;
    layersRef.current = document.layers;
    syncedObjectsRef.current = document.objects;
    const canvas = fabricRef.current;
    if (!canvas) return;
    const selectedId = (canvas.getActiveObject() as { habiId?: string } | undefined)?.habiId;
    isSyncingRef.current = true;
    try {
      canvas.clear();
      canvas.backgroundColor = document.background.type === "solid" ? document.background.color : "transparent";
      renderDocumentObjects(canvas, document);
      const restored = selectedId ? canvas.getObjects().find((item) => (item as typeof item & { habiId?: string }).habiId === selectedId) : undefined;
      if (restored) canvas.setActiveObject(restored);
      canvas.requestRenderAll();
    } finally {
      isSyncingRef.current = false;
    }
    setMessage("Unsaved changes");
  }, [document.layers, document.objects, document.background, document]);

  useEffect(() => {
    const element = elementRef.current;
    const stage = stageRef.current;
    if (!element || !stage) return;

    const canvas = new Canvas(element, {
      selection: true,
      preserveObjectStacking: true,
      backgroundColor: document.background.type === "solid" ? document.background.color : "transparent",
      enableRetinaScaling: true,
    });
    fabricRef.current = canvas;
    renderDocumentObjects(canvas, document);
    syncedObjectsRef.current = document.objects;
    layersRef.current = document.layers;

    const fit = () => {
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      canvas.setDimensions({ width, height });
      const scale = Math.min((width - 96) / document.pixelWidth, (height - 96) / document.pixelHeight, 1);
      const safeScale = Math.max(0.02, scale);
      canvas.setViewportTransform([
        safeScale, 0, 0, safeScale,
        (width - document.pixelWidth * safeScale) / 2,
        (height - document.pixelHeight * safeScale) / 2,
      ]);
      canvas.requestRenderAll();
    };

    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    fit();

    const onModified = () => {
      if (isSyncingRef.current) return;
      const next = snapshotDocumentFromCanvas(canvas, documentRef.current);
      documentRef.current = next;
      syncedObjectsRef.current = next.objects;
      onDocumentChangeRef.current(next);
      setMessage("Unsaved changes");
    };
    const onAdded = () => { if (!isSyncingRef.current) setMessage("Unsaved changes"); };
    const onSelection = () => {
      const active = canvas.getActiveObject() as { habiId?: string } | undefined;
      const selected = active?.habiId
        ? documentRef.current.objects.find((item) => item.id === active.habiId) ?? null
        : null;
      onSelectionChangeRef.current?.(selected);
    };
    canvas.on("selection:created", onSelection);
    canvas.on("selection:updated", onSelection);
    canvas.on("selection:cleared", onSelection);
    canvas.on("object:modified", onModified);
    canvas.on("object:removed", onModified);
    canvas.on("text:changed", onModified);
    canvas.on("object:added", onAdded);

    return () => {
      observer.disconnect();
      canvas.off("selection:created", onSelection);
      canvas.off("selection:updated", onSelection);
      canvas.off("selection:cleared", onSelection);
      canvas.off("object:modified", onModified);
      canvas.off("object:removed", onModified);
      canvas.off("text:changed", onModified);
      canvas.off("object:added", onAdded);
      fabricRef.current = null;
      void canvas.dispose();
    };
  // One Fabric instance is created per document. Document changes are applied through canvas events.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) onRedoRef.current?.();
        else onUndoRef.current?.();
        return;
      }
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const canvas = fabricRef.current;
      const active = canvas?.getActiveObject();
      if (!canvas || !active || (active as typeof active & { isEditing?: boolean }).isEditing) return;
      event.preventDefault();
      canvas.remove(active);
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [document.id]);

  const addObject = useCallback((object: DocumentObject) => {
    const canvas = fabricRef.current;
    const layer = documentRef.current.layers.find((item) => item.id === object.layerId);
    if (!canvas || !layer) return;
    const rendered = createFabricObject(object, layer.opacity, layer.locked);
    if (!rendered) return;
    canvas.add(rendered);
    canvas.setActiveObject(rendered);
    canvas.requestRenderAll();
    const next = {
      ...documentRef.current,
      objects: [...documentRef.current.objects, object],
      updatedAt: Date.now(),
    };
    documentRef.current = next;
    syncedObjectsRef.current = next.objects;
    onDocumentChangeRef.current(next);
    onSelectionChangeRef.current?.(object);
    setMessage("Unsaved changes");
  }, []);

  const addRectangle = () => {
    const layer = documentRef.current.layers.find((item) => item.id === activeLayerId) ?? documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: createId(), layerId: layer.id, name: "Rectangle",
      type: "rectangle", x: 120, y: 120, width: 420, height: 260,
      rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#7f9cf5", stroke: null, strokeWidth: 0, cornerRadius: 8,
    });
  };

  const addEllipse = () => {
    const layer = documentRef.current.layers.find((item) => item.id === activeLayerId) ?? documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: createId(), layerId: layer.id, name: "Ellipse",
      type: "ellipse", x: 180, y: 180, width: 280, height: 280,
      rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#f2a7b5", stroke: null, strokeWidth: 0,
    });
  };

  const addText = () => {
    const layer = documentRef.current.layers.find((item) => item.id === activeLayerId) ?? documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: createId(), layerId: layer.id, name: "Text",
      type: "text", x: 160, y: 160, width: 720, height: 100,
      rotation: 0, opacity: 1, visible: true, locked: false,
      text: "YOUR DESIGN", fontFamily: "Arial", fontSize: 72,
      fontWeight: 700, lineHeight: 1.16, letterSpacing: 0,
      textAlign: "left", fill: "#ffffff",
    });
  };

  async function save() {
    setSaving(true);
    setMessage("Saving project…");
    try {
      const canvas = fabricRef.current;
      const current = canvas
        ? snapshotDocumentFromCanvas(canvas, documentRef.current)
        : documentRef.current;
      await saveProjectDocument(current.id, current);
      documentRef.current = current;
      syncedObjectsRef.current = current.objects;
      setMessage("Saved on this device");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex h-full min-h-0 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-panel px-3">
        <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl/Cmd + Z)" aria-label="Undo" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-35">↶</button>
        <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl/Cmd + Shift + Z)" aria-label="Redo" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-35">↷</button>
        <span className="mx-1 h-5 border-l border-line" />
        <button type="button" onClick={addRectangle} className="rounded border border-line px-2 py-1 hover:bg-raised">Rectangle</button>
        <button type="button" onClick={addEllipse} className="rounded border border-line px-2 py-1 hover:bg-raised">Ellipse</button>
        <button type="button" onClick={addText} className="rounded border border-line px-2 py-1 hover:bg-raised">Text</button>
        <span className="ml-auto truncate text-xs text-muted" role="status">{message}</span>
        <button type="button" onClick={save} disabled={saving} className="rounded bg-accent px-3 py-1 font-medium text-[var(--hb-accent-ink)] disabled:opacity-50">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      <div ref={stageRef} className="habi-canvas-stage relative min-h-0 flex-1 overflow-hidden">
        <canvas ref={elementRef} aria-label="Design canvas" />
      </div>
    </section>
  );
}
