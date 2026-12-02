"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, Ellipse, FabricText, Rect, type FabricObject } from "fabric";
import type { DocumentObject, HabiDocument } from "@/engine/document/model";
import { saveProjectDocument } from "@/storage/indexeddb/projects";

type CanvasObject = FabricObject & { habiId?: string; habiType?: DocumentObject["type"] };

function id(): string {
  return crypto.randomUUID();
}

function toFabricObject(object: DocumentObject, layerOpacity: number): FabricObject | null {
  const common = {
    left: object.x,
    top: object.y,
    angle: object.rotation,
    opacity: object.opacity * layerOpacity,
    visible: object.visible,
    selectable: !object.locked,
    evented: !object.locked && object.visible,
    objectCaching: false,
  };

  let rendered: FabricObject;
  switch (object.type) {
    case "rectangle":
      rendered = new Rect({
        ...common,
        width: object.width,
        height: object.height,
        fill: object.fill,
        stroke: object.stroke ?? undefined,
        strokeWidth: object.strokeWidth,
        rx: object.cornerRadius,
        ry: object.cornerRadius,
      });
      break;
    case "ellipse":
      rendered = new Ellipse({
        ...common,
        width: object.width,
        height: object.height,
        fill: object.fill,
        stroke: object.stroke ?? undefined,
        strokeWidth: object.strokeWidth,
      });
      break;
    case "text":
      rendered = new FabricText(object.text, {
        ...common,
        width: object.width,
        height: object.height,
        fontFamily: object.fontFamily,
        fontSize: object.fontSize,
        fontWeight: object.fontWeight,
        lineHeight: object.lineHeight,
        charSpacing: object.fontSize > 0 ? (object.letterSpacing / object.fontSize) * 1000 : 0,
        textAlign: object.textAlign,
        fill: object.fill,
      });
      break;
    case "image":
      return null;
  }

  const tagged = rendered as CanvasObject;
  tagged.habiId = object.id;
  tagged.habiType = object.type;
  return rendered;
}

function snapshotCanvas(canvas: Canvas, document: HabiDocument): HabiDocument {
  const objects: DocumentObject[] = [];
  const defaultLayer = document.layers[0];
  if (!defaultLayer) return document;

  for (const raw of canvas.getObjects()) {
    const object = raw as CanvasObject;
    if (!object.habiId || !object.habiType) continue;

    const base = {
      id: object.habiId,
      layerId: defaultLayer.id,
      name: object.habiType[0].toUpperCase() + object.habiType.slice(1),
      x: object.left ?? 0,
      y: object.top ?? 0,
      width: Math.max(1, (object.width ?? 1) * (object.scaleX ?? 1)),
      height: Math.max(1, (object.height ?? 1) * (object.scaleY ?? 1)),
      rotation: object.angle ?? 0,
      opacity: object.opacity ?? 1,
      visible: object.visible ?? true,
      locked: !object.selectable,
    };

    if (object instanceof Rect) {
      objects.push({
        ...base,
        type: "rectangle",
        fill: typeof object.fill === "string" ? object.fill : "#7f9cf5",
        stroke: typeof object.stroke === "string" ? object.stroke : null,
        strokeWidth: object.strokeWidth ?? 0,
        cornerRadius: object.rx ?? 0,
      });
    } else if (object instanceof Ellipse) {
      objects.push({
        ...base,
        type: "ellipse",
        fill: typeof object.fill === "string" ? object.fill : "#7f9cf5",
        stroke: typeof object.stroke === "string" ? object.stroke : null,
        strokeWidth: object.strokeWidth ?? 0,
      });
    } else if (object instanceof FabricText) {
      objects.push({
        ...base,
        type: "text",
        text: object.text,
        fontFamily: object.fontFamily || "Arial",
        fontSize: object.fontSize ?? 48,
        fontWeight: Number(object.fontWeight) || 400,
        lineHeight: object.lineHeight ?? 1.16,
        letterSpacing: ((object.charSpacing ?? 0) / 1000) * (object.fontSize ?? 48),
        textAlign: object.textAlign ?? "left",
        fill: typeof object.fill === "string" ? object.fill : "#ffffff",
      });
    }
  }

  return { ...document, objects, updatedAt: Date.now() };
}

export function EditorCanvas({
  document,
  onDocumentChange,
}: {
  document: HabiDocument;
  onDocumentChange: (document: HabiDocument) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const elementRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const documentRef = useRef(document);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("All changes are local until saved.");

  useEffect(() => {
    documentRef.current = document;
  }, [document]);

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

    for (const object of document.objects) {
      const layer = document.layers.find((item) => item.id === object.layerId);
      if (!layer || !layer.visible) continue;
      const rendered = toFabricObject(object, layer.opacity);
      if (rendered) canvas.add(rendered);
    }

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
      const next = snapshotCanvas(canvas, documentRef.current);
      documentRef.current = next;
      onDocumentChange(next);
      setMessage("Unsaved changes");
    };
    canvas.on("object:modified", onModified);
    canvas.on("object:added", () => {
      if (canvas.getObjects().length > 0) setMessage("Unsaved changes");
    });

    return () => {
      observer.disconnect();
      canvas.off("object:modified", onModified);
      fabricRef.current = null;
      void canvas.dispose();
    };
  // The editor mounts one canvas per opened document. Changes are applied through canvas events.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document.id]);

  const addObject = useCallback((object: DocumentObject) => {
    const canvas = fabricRef.current;
    const layer = documentRef.current.layers.find((item) => item.id === object.layerId);
    if (!canvas || !layer) return;
    const rendered = toFabricObject(object, layer.opacity);
    if (!rendered) return;
    canvas.add(rendered);
    canvas.setActiveObject(rendered);
    canvas.requestRenderAll();
    const next = { ...documentRef.current, objects: [...documentRef.current.objects, object], updatedAt: Date.now() };
    documentRef.current = next;
    onDocumentChange(next);
    setMessage("Unsaved changes");
  }, [onDocumentChange]);

  const addRectangle = () => {
    const layer = documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: id(), layerId: layer.id, name: "Rectangle",
      type: "rectangle", x: 120, y: 120, width: 420, height: 260,
      rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#7f9cf5", stroke: null, strokeWidth: 0, cornerRadius: 8,
    });
  };

  const addEllipse = () => {
    const layer = documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: id(), layerId: layer.id, name: "Ellipse",
      type: "ellipse", x: 180, y: 180, width: 280, height: 280,
      rotation: 0, opacity: 1, visible: true, locked: false,
      fill: "#f2a7b5", stroke: null, strokeWidth: 0,
    });
  };

  const addText = () => {
    const layer = documentRef.current.layers[0];
    if (!layer) return;
    addObject({
      id: id(), layerId: layer.id, name: "Text",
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
      const current = canvas ? snapshotCanvas(canvas, documentRef.current) : documentRef.current;
      await saveProjectDocument(current.id, current);
      documentRef.current = current;
      onDocumentChange(current);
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
