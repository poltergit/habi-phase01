"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { ActiveSelection, Canvas, FabricImage, Point, StaticCanvas, type FabricObject } from "fabric";
import type { DocumentMockupGuide, DocumentObject, HabiDocument } from "@/engine/document/model";
import { alignObjects, distributeObjects, snapPosition } from "@/engine/layout/smart-layout";
import { createFabricImageObject, createFabricObject, createFabricObjectAsync, renderDocumentObjects, snapshotDocumentFromCanvas } from "@/engine/canvas/fabric-adapter";
import { saveProjectDocument } from "@/storage/indexeddb/projects";
import { addImageAsset } from "@/storage/indexeddb/image-assets";
import { buildPngExportPlan } from "@/engine/production/png-export";
import { findMockupAreaOverflow, updateMockupGuideGeometry } from "@/engine/mockup/mockup-guides";

function createId(): string {
  return crypto.randomUUID();
}

function getCurrentTimestamp(): number {
  return Date.now();
}

/** Adds the selected blank garment image as a locked, non-exporting editor reference. */
async function addMockupBase(canvas: Canvas, document: HabiDocument, view: string, includeInExport = false, opacity = 1, visible = true): Promise<void> {
  const source = document.mockup?.viewImages?.[view];
  if (!source || !visible) return;

  const element = new Image();
  element.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    element.onload = () => resolve();
    element.onerror = () => reject(new Error(`Could not load the ${view.toLowerCase()} garment mockup image.`));
    element.src = source;
  });

  const scale = Math.min(document.pixelWidth / element.naturalWidth, document.pixelHeight / element.naturalHeight);
  const image = new FabricImage(element, {
    left: (document.pixelWidth - element.naturalWidth * scale) / 2,
    top: (document.pixelHeight - element.naturalHeight * scale) / 2,
    scaleX: scale,
    scaleY: scale,
    selectable: false,
    evented: false,
    excludeFromExport: !includeInExport,
    opacity,
    objectCaching: false,
    hoverCursor: "default",
  });
  canvas.add(image);
  canvas.sendObjectToBack(image);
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
  const imageInputRef = useRef<HTMLInputElement>(null);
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
  const [activeMockupView, setActiveMockupView] = useState(document.mockup?.views[0] ?? "");
  const activeMockupViewRef = useRef(activeMockupView);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [guidesEnabled, setGuidesEnabled] = useState(true);
  const [mockupGuidesVisible, setMockupGuidesVisible] = useState(true);
  const [mockupPreviewVisible, setMockupPreviewVisible] = useState(true);
  const [mockupPreviewOpacity, setMockupPreviewOpacity] = useState(100);
  const [selectedMockupGuideId, setSelectedMockupGuideId] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [guides, setGuides] = useState<{ vertical: number | null; horizontal: number | null } | null>(null);
  const [viewportTransform, setViewportTransform] = useState<[number, number, number, number, number, number]>([1, 0, 0, 1, 0, 0]);
  const snapEnabledRef = useRef(true);
  const guidesEnabledRef = useRef(true);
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

  useEffect(() => { snapEnabledRef.current = snapEnabled; }, [snapEnabled]);
  useEffect(() => { guidesEnabledRef.current = guidesEnabled; }, [guidesEnabled]);

  useEffect(() => {
    onUndoRef.current = onUndo;
    onRedoRef.current = onRedo;
  }, [onUndo, onRedo]);

  // Layer edits are applied as a controlled canvas refresh. Ordinary object transforms
  // keep the same layer array reference, so they do not interrupt pointer interaction.
  useEffect(() => {
    const layersChanged = layersRef.current !== document.layers;
    const objectsChanged = syncedObjectsRef.current !== document.objects;
    const viewChanged = activeMockupViewRef.current !== activeMockupView;
    if (!layersChanged && !objectsChanged && !viewChanged) return;
    layersRef.current = document.layers;
    syncedObjectsRef.current = document.objects;
    activeMockupViewRef.current = activeMockupView;
    const canvas = fabricRef.current;
    if (!canvas) return;
    const selectionToRestore = selectedIds;
    let cancelled = false;
    isSyncingRef.current = true;
    canvas.clear();
    canvas.backgroundColor = document.background.type === "solid" ? document.background.color : "transparent";
    const viewDocument = activeMockupView ? { ...document, objects: document.objects.filter((item) => !item.mockupView || item.mockupView === activeMockupView) } : document;
    void addMockupBase(canvas, document, activeMockupView || document.mockup?.views[0] || "", false, mockupPreviewOpacity / 100, mockupPreviewVisible).then(() => renderDocumentObjects(canvas, viewDocument)).then(() => {
      if (cancelled) return;
      const restored = selectionToRestore
        .map((id) => canvas.getObjects().find((item) => (item as typeof item & { habiId?: string }).habiId === id))
        .filter((item): item is FabricObject => Boolean(item));
      if (restored.length === 1) canvas.setActiveObject(restored[0]!);
      else if (restored.length > 1) canvas.setActiveObject(new ActiveSelection(restored, { canvas }));
      canvas.requestRenderAll();
      setMessage("Unsaved changes");
    }).catch((error: unknown) => {
      if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not render an image asset.");
    }).finally(() => {
      if (!cancelled) isSyncingRef.current = false;
    });
    return () => { cancelled = true; };
  }, [document.layers, document.objects, document.background, document, selectedIds, activeMockupView, mockupPreviewVisible, mockupPreviewOpacity]);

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
    const initialViewDocument = activeMockupView ? { ...document, objects: document.objects.filter((item) => !item.mockupView || item.mockupView === activeMockupView) } : document;
    void addMockupBase(canvas, document, activeMockupView || document.mockup?.views[0] || "").then(() => renderDocumentObjects(canvas, initialViewDocument)).then(() => {
      if (fabricRef.current === canvas) canvas.requestRenderAll();
    }).catch((error: unknown) => {
      setMessage(error instanceof Error ? error.message : "Could not render an image asset.");
    });
    syncedObjectsRef.current = document.objects;
    layersRef.current = document.layers;

    const fit = () => {
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      canvas.setDimensions({ width, height });
      const scale = Math.min((width - 96) / document.pixelWidth, (height - 96) / document.pixelHeight, 1);
      const safeScale = Math.max(0.02, scale);
      const transform: [number, number, number, number, number, number] = [safeScale, 0, 0, safeScale, (width - document.pixelWidth * safeScale) / 2, (height - document.pixelHeight * safeScale) / 2];
      canvas.setViewportTransform(transform);
      setViewportTransform(transform);
      canvas.requestRenderAll();
    };

    // Mouse-wheel zoom follows the pointer so the detail under the cursor stays in place.
    const handleWheelZoom = (event: WheelEvent) => {
      event.preventDefault();
      const currentZoom = canvas.getZoom();
      const nextZoom = Math.min(4, Math.max(0.1, currentZoom * Math.exp(-event.deltaY * 0.0015)));
      if (Math.abs(nextZoom - currentZoom) < 0.0001) return;
      canvas.zoomToPoint(new Point(event.offsetX, event.offsetY), nextZoom);
      canvas.requestRenderAll();
      setViewportTransform([...canvas.viewportTransform] as [number, number, number, number, number, number]);
    };
    canvas.upperCanvasEl.addEventListener("wheel", handleWheelZoom, { passive: false });

    // Hold Space and drag to pan around the artboard without moving selected artwork.
    let spaceHeld = false;
    let panPointerId: number | null = null;
    let lastPanPoint: { x: number; y: number } | null = null;
    const surface = canvas.upperCanvasEl;
    const handlePanKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      spaceHeld = true;
      surface.style.cursor = "grab";
    };
    const handlePanKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      spaceHeld = false;
      if (panPointerId === null) surface.style.cursor = "";
    };
    const handlePanPointerDown = (event: PointerEvent) => {
      if (!spaceHeld || event.button !== 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      panPointerId = event.pointerId;
      lastPanPoint = { x: event.clientX, y: event.clientY };
      surface.setPointerCapture(event.pointerId);
      surface.style.cursor = "grabbing";
    };
    const handlePanPointerMove = (event: PointerEvent) => {
      if (panPointerId !== event.pointerId || !lastPanPoint) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const dx = event.clientX - lastPanPoint.x;
      const dy = event.clientY - lastPanPoint.y;
      const transform = [...canvas.viewportTransform] as [number, number, number, number, number, number];
      transform[4] += dx;
      transform[5] += dy;
      canvas.setViewportTransform(transform);
      canvas.requestRenderAll();
      setViewportTransform(transform);
      lastPanPoint = { x: event.clientX, y: event.clientY };
    };
    const finishPan = (event: PointerEvent) => {
      if (panPointerId !== event.pointerId) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId);
      panPointerId = null;
      lastPanPoint = null;
      surface.style.cursor = spaceHeld ? "grab" : "";
    };
    const resetPan = () => {
      spaceHeld = false;
      panPointerId = null;
      lastPanPoint = null;
      surface.style.cursor = "";
    };
    window.addEventListener("keydown", handlePanKeyDown);
    window.addEventListener("keyup", handlePanKeyUp);
    window.addEventListener("blur", resetPan);
    surface.addEventListener("pointerdown", handlePanPointerDown, true);
    surface.addEventListener("pointermove", handlePanPointerMove, true);
    surface.addEventListener("pointerup", finishPan, true);
    surface.addEventListener("pointercancel", finishPan, true);

    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    fit();

    const onModified = () => {
      if (isSyncingRef.current) return;
      const next = snapshotDocumentFromCanvas(canvas, documentRef.current, activeMockupViewRef.current);
      documentRef.current = next;
      syncedObjectsRef.current = next.objects;
      onDocumentChangeRef.current(next);
      setGuides(null);
      setMessage("Unsaved changes");
    };
    const onAdded = () => { if (!isSyncingRef.current) setMessage("Unsaved changes"); };
    const onSelection = () => {
      const activeObjects = canvas.getActiveObjects() as Array<{ habiId?: string }>;
      const ids = activeObjects.map((item) => item.habiId).filter((value): value is string => Boolean(value));
      setSelectedIds(ids);
      const selected = ids.length === 1
        ? documentRef.current.objects.find((item) => item.id === ids[0]) ?? null
        : null;
      onSelectionChangeRef.current?.(selected);
    };
    const onMoving = (event: { target?: FabricObject }) => {
      const target = event.target as (FabricObject & { habiId?: string }) | undefined;
      if (!target?.habiId || !target.set || !snapEnabledRef.current) { setGuides(null); return; }
      const current = documentRef.current;
      const result = snapPosition(
        { x: target.left ?? 0, y: target.top ?? 0, width: (target.width ?? 1) * (target.scaleX ?? 1), height: (target.height ?? 1) * (target.scaleY ?? 1) },
        current.objects.filter((item) => item.id !== target.habiId && item.visible),
        current.pixelWidth,
        current.pixelHeight,
        8 / Math.max(0.02, canvas.getZoom()),
      );
      target.set({ left: result.x, top: result.y });
      setGuides(guidesEnabledRef.current && (result.vertical !== null || result.horizontal !== null)
        ? { vertical: result.vertical, horizontal: result.horizontal }
        : null);
    };
    canvas.on("selection:created", onSelection);
    canvas.on("selection:updated", onSelection);
    canvas.on("selection:cleared", onSelection);
    canvas.on("object:modified", onModified);
    canvas.on("object:moving", onMoving);
    canvas.on("object:removed", onModified);
    canvas.on("text:changed", onModified);
    canvas.on("object:added", onAdded);

    return () => {
      observer.disconnect();
      canvas.upperCanvasEl.removeEventListener("wheel", handleWheelZoom);

      window.removeEventListener("keydown", handlePanKeyDown);
      window.removeEventListener("keyup", handlePanKeyUp);
      window.removeEventListener("blur", resetPan);
      surface.removeEventListener("pointerdown", handlePanPointerDown, true);
      surface.removeEventListener("pointermove", handlePanPointerMove, true);
      surface.removeEventListener("pointerup", finishPan, true);
      surface.removeEventListener("pointercancel", finishPan, true);
      surface.style.cursor = "";
      canvas.off("selection:created", onSelection);
      canvas.off("selection:updated", onSelection);
      canvas.off("selection:cleared", onSelection);
      canvas.off("object:modified", onModified);
      canvas.off("object:moving", onMoving);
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
      const command = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (command && key === "z") {
        event.preventDefault();
        if (event.shiftKey) onRedoRef.current?.();
        else onUndoRef.current?.();
        return;
      }
      const canvas = fabricRef.current;
      if (!canvas) return;
      // Familiar editor zoom shortcuts; keep them on the canvas rather than browser zoom.
      if (command && (key === "0" || key === "1" || key === "=" || key === "+" || key === "-")) {
        event.preventDefault();
        if (key === "0") {
          const stage = stageRef.current;
          if (stage) {
            const width = Math.max(1, stage.clientWidth);
            const height = Math.max(1, stage.clientHeight);
            const scale = Math.max(0.02, Math.min((width - 96) / documentRef.current.pixelWidth, (height - 96) / documentRef.current.pixelHeight, 1));
            const transform: [number, number, number, number, number, number] = [scale, 0, 0, scale, (width - documentRef.current.pixelWidth * scale) / 2, (height - documentRef.current.pixelHeight * scale) / 2];
            canvas.setViewportTransform(transform);
            setViewportTransform(transform);
          }
        } else {
          const nextZoom = key === "1" ? 1 : Math.min(4, Math.max(0.1, canvas.getZoom() * (key === "-" ? 1 / 1.2 : 1.2)));
          canvas.zoomToPoint(new Point(canvas.getWidth() / 2, canvas.getHeight() / 2), nextZoom);
          setViewportTransform([...canvas.viewportTransform] as [number, number, number, number, number, number]);
        }
        canvas.requestRenderAll();
        return;
      }
      const active = canvas.getActiveObject();
      if ((active as (typeof active & { isEditing?: boolean }) | null)?.isEditing) return;

      if (command && key === "a") {
        event.preventDefault();
        const current = documentRef.current;
        const visibleIds = new Set(current.objects.filter((item) => {
          const layer = current.layers.find((candidate) => candidate.id === item.layerId);
          return item.visible && !item.locked && layer?.visible && !layer.locked
            && (!item.mockupView || item.mockupView === activeMockupViewRef.current);
        }).map((item) => item.id));
        const selectable = canvas.getObjects().filter((item) => visibleIds.has((item as FabricObject & { habiId?: string }).habiId ?? ""));
        if (selectable.length) canvas.setActiveObject(new ActiveSelection(selectable, { canvas }));
        else canvas.discardActiveObject();
        canvas.requestRenderAll();
        return;
      }
      if (command && key === "j") {
        event.preventDefault();
        const selected = canvas.getActiveObjects() as Array<FabricObject & { habiId?: string }>;
        const ids = new Set(selected.map((item) => item.habiId).filter((id): id is string => Boolean(id)));
        const current = documentRef.current;
        const originals = current.objects.filter((item) => ids.has(item.id));
        if (!originals.length) return;
        void (async () => {
          try {
            const copies: DocumentObject[] = [];
            const rendered: FabricObject[] = [];
            for (const original of originals) {
              const copy = { ...original, id: createId(), name: `${original.name} copy`, x: original.x + 20, y: original.y + 20 } as DocumentObject;
              const layer = current.layers.find((item) => item.id === copy.layerId);
              if (!layer) continue;
              const fabricObject = await createFabricObjectAsync(copy, layer.opacity, layer.locked, layer.blendMode);
              if (fabricObject) { copies.push(copy); rendered.push(fabricObject); }
            }
            if (!copies.length || documentRef.current.id !== current.id) return;
            canvas.add(...rendered);
            canvas.discardActiveObject();
            if (rendered.length === 1) canvas.setActiveObject(rendered[0]!);
            else canvas.setActiveObject(new ActiveSelection(rendered, { canvas }));
            canvas.requestRenderAll();
            const next = { ...documentRef.current, objects: [...documentRef.current.objects, ...copies], updatedAt: getCurrentTimestamp() };
            documentRef.current = next;
            syncedObjectsRef.current = next.objects;
            onDocumentChangeRef.current(next);
            setMessage(`Duplicated ${copies.length} object${copies.length === 1 ? "" : "s"} · unsaved`);
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Could not duplicate the selection.");
          }
        })();
        return;
      }
      if (event.key === "Escape") {
        if (canvas.getActiveObject()) {
          event.preventDefault();
          canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
        return;
      }
      const nudge = ({
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      } as const)[event.key];
      if (nudge) {
        const selectedObject = canvas.getActiveObject();
        if (!selectedObject) return;
        event.preventDefault();
        const distance = event.shiftKey ? 10 : 1;
        selectedObject.set({
          left: (selectedObject.left ?? 0) + nudge[0] * distance,
          top: (selectedObject.top ?? 0) + nudge[1] * distance,
        });
        selectedObject.setCoords();
        canvas.requestRenderAll();
        canvas.fire("object:modified", { target: selectedObject });
        return;
      }
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const selected = canvas.getActiveObjects() as FabricObject[];
      if (!selected.length) return;
      event.preventDefault();
      canvas.remove(...selected);
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [document.id]);

  const zoomBy = (factor: number) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const nextZoom = Math.min(4, Math.max(0.1, canvas.getZoom() * factor));
    canvas.zoomToPoint(new Point(canvas.getWidth() / 2, canvas.getHeight() / 2), nextZoom);
    canvas.requestRenderAll();
    setViewportTransform([...canvas.viewportTransform] as [number, number, number, number, number, number]);
  };

  const setCanvasZoom = (zoom: number) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const nextZoom = Math.min(4, Math.max(0.1, zoom));
    canvas.zoomToPoint(new Point(canvas.getWidth() / 2, canvas.getHeight() / 2), nextZoom);
    canvas.requestRenderAll();
    setViewportTransform([...canvas.viewportTransform] as [number, number, number, number, number, number]);
  };

  const fitCanvasToStage = () => {
    const canvas = fabricRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const scale = Math.max(0.02, Math.min((width - 96) / documentRef.current.pixelWidth, (height - 96) / documentRef.current.pixelHeight, 1));
    const transform: [number, number, number, number, number, number] = [
      scale, 0, 0, scale,
      (width - documentRef.current.pixelWidth * scale) / 2,
      (height - documentRef.current.pixelHeight * scale) / 2,
    ];
    canvas.setViewportTransform(transform);
    canvas.requestRenderAll();
    setViewportTransform(transform);
  };

  const addObject = useCallback((object: DocumentObject) => {
    const canvas = fabricRef.current;
    const layer = documentRef.current.layers.find((item) => item.id === object.layerId);
    if (!canvas || !layer) return;
    const currentMockupView = activeMockupViewRef.current;
    const scopedObject = currentMockupView && documentRef.current.mockup?.views.length ? { ...object, mockupView: object.mockupView ?? currentMockupView } as DocumentObject : object;
    const rendered = createFabricObject(scopedObject, layer.opacity, layer.locked, layer.blendMode);
    if (!rendered) return;
    canvas.add(rendered);
    canvas.setActiveObject(rendered);
    canvas.requestRenderAll();
    const next = {
      ...documentRef.current,
      objects: [...documentRef.current.objects, scopedObject],
      updatedAt: getCurrentTimestamp(),
    };
    documentRef.current = next;
    syncedObjectsRef.current = next.objects;
    onDocumentChangeRef.current(next);
    onSelectionChangeRef.current?.(scopedObject);
    setMessage(currentMockupView ? `Added artwork to ${currentMockupView} · unsaved` : "Unsaved changes");
  }, []);

  const handleImageImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    const startingDocumentId = documentRef.current.id;
    try {
      const metadata = await addImageAsset(file);
      if (documentRef.current.id !== startingDocumentId) return;
      const current = documentRef.current;
      const layer = current.layers.find((item) => item.id === activeLayerId) ?? current.layers[0];
      const canvas = fabricRef.current;
      if (!layer || !canvas) throw new Error("Open a document layer before importing an image.");

      const scale = Math.min(
        1,
        (current.pixelWidth * 0.6) / metadata.sourceWidth,
        (current.pixelHeight * 0.6) / metadata.sourceHeight,
      );
      const width = Math.max(1, metadata.sourceWidth * scale);
      const height = Math.max(1, metadata.sourceHeight * scale);
      const object: DocumentObject = {
        id: createId(),
        layerId: layer.id,
        name: metadata.name,
        type: "image",
        ...(activeMockupView && current.mockup?.views.length ? { mockupView: activeMockupView } : {}),
        x: Math.max(0, (current.pixelWidth - width) / 2),
        y: Math.max(0, (current.pixelHeight - height) / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        assetId: metadata.id,
        mimeType: metadata.mimeType,
        sourceWidth: metadata.sourceWidth,
        sourceHeight: metadata.sourceHeight,
      };
      const rendered = await createFabricImageObject(object, layer.opacity, layer.locked, layer.blendMode);
      if (documentRef.current.id !== startingDocumentId) return;
      canvas.add(rendered);
      canvas.setActiveObject(rendered);
      canvas.requestRenderAll();
      const next = { ...documentRef.current, objects: [...documentRef.current.objects, object], updatedAt: getCurrentTimestamp() };
      documentRef.current = next;
      syncedObjectsRef.current = next.objects;
      onDocumentChangeRef.current(next);
      onSelectionChangeRef.current?.(object);
      setMessage("Image imported · unsaved");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not import this image.");
    }
  };

  const applyLayout = (objects: DocumentObject[], label: string) => {
    const next = { ...documentRef.current, objects, updatedAt: getCurrentTimestamp() };
    documentRef.current = next;
    syncedObjectsRef.current = next.objects;
    onDocumentChangeRef.current(next);
    setMessage(label);
  };

  const alignSelection = (mode: "left" | "center-x" | "right" | "top" | "center-y" | "bottom") => {
    if (selectedIds.length < 2) return;
    applyLayout(alignObjects(documentRef.current.objects, selectedIds, mode), "Aligned selection — unsaved");
  };

  const distributeSelection = (axis: "horizontal" | "vertical") => {
    if (selectedIds.length < 3) return;
    applyLayout(distributeObjects(documentRef.current.objects, selectedIds, axis), "Distributed selection — unsaved");
  };

  const updateMockupGuide = (guideId: string, patch: Partial<Omit<DocumentMockupGuide, "id">>) => {
    const current = documentRef.current;
    const guides = current.mockupGuides ?? [];
    const target = guides.find((guide) => guide.id === guideId);
    if (!target || (patch.name !== undefined && !patch.name.trim())) return;
    const nextGuide = updateMockupGuideGeometry(target, patch, current.pixelWidth, current.pixelHeight);
    documentRef.current = { ...current, mockupGuides: guides.map((guide) => guide.id === guideId ? nextGuide : guide) };
    applyLayout(documentRef.current.objects, `Updated mockup area: ${nextGuide.name} · unsaved`);
  };

  const activeMockupGuides = (document.mockupGuides ?? []).filter((guide) => !guide.mockupView || guide.mockupView === activeMockupView);
  const activeViewDocument = activeMockupView
    ? { ...document, objects: document.objects.filter((item) => !item.mockupView || item.mockupView === activeMockupView) }
    : document;
  const selectedMockupGuide = activeMockupGuides.find((guide) => guide.id === selectedMockupGuideId) ?? null;
  const selectedGuideArtworkCount = selectedMockupGuide
    ? activeViewDocument.objects.filter((item) => item.mockupGuideId === selectedMockupGuide.id).length
    : 0;
  const selectedGuideOverflow = selectedMockupGuide
    ? findMockupAreaOverflow(activeViewDocument, selectedMockupGuide)
    : [];

  const selectOverflowArtwork = (objectId: string) => {
    const canvas = fabricRef.current;
    const target = canvas?.getObjects().find((item) => (item as typeof item & { habiId?: string }).habiId === objectId);
    if (!canvas || !target) {
      setMessage("This artwork is not on the active garment view.");
      return;
    }
    canvas.setActiveObject(target);
    canvas.requestRenderAll();
    setSelectedIds([objectId]);
    const selected = documentRef.current.objects.find((item) => item.id === objectId) ?? null;
    onSelectionChangeRef.current?.(selected);
    setMessage("Selected artwork outside the print area.");
  };

  const assignSelectionToMockupArea = () => {
    if (!selectedIds.length || !selectedMockupGuideId) return;
    const current = documentRef.current;
    const guide = current.mockupGuides?.find((item) => item.id === selectedMockupGuideId);
    if (!guide) return;
    const selected = new Set(selectedIds);
    const objects = current.objects.map((item) => selected.has(item.id) ? { ...item, mockupGuideId: guide.id } : item);
    applyLayout(objects, `Assigned ${selectedIds.length} artwork item(s) to ${guide.name} · unsaved`);
  };

  const positionSelectionInMockupArea = (alignment: "center" | "top" | "bottom" | "left" | "right") => {
    if (!selectedIds.length || !selectedMockupGuideId) return;
    const current = documentRef.current;
    const guide = current.mockupGuides?.find((item) => item.id === selectedMockupGuideId);
    const selected = current.objects.filter((item) => selectedIds.includes(item.id));
    if (!guide || !selected.length) return;
    const bounds = {
      left: Math.min(...selected.map((item) => item.x)),
      top: Math.min(...selected.map((item) => item.y)),
      right: Math.max(...selected.map((item) => item.x + item.width)),
      bottom: Math.max(...selected.map((item) => item.y + item.height)),
    };
    const groupWidth = bounds.right - bounds.left;
    const groupHeight = bounds.bottom - bounds.top;
    const targetLeft = alignment === "left" ? guide.x : alignment === "right" ? guide.x + guide.width - groupWidth : guide.x + (guide.width - groupWidth) / 2;
    const targetTop = alignment === "top" ? guide.y : alignment === "bottom" ? guide.y + guide.height - groupHeight : guide.y + (guide.height - groupHeight) / 2;
    const left = Math.max(guide.x, Math.min(guide.x + guide.width - groupWidth, targetLeft));
    const top = Math.max(guide.y, Math.min(guide.y + guide.height - groupHeight, targetTop));
    const selectedSet = new Set(selectedIds);
    const objects = current.objects.map((item) => selectedSet.has(item.id)
      ? { ...item, x: item.x + left - bounds.left, y: item.y + top - bounds.top, mockupGuideId: guide.id }
      : item);
    applyLayout(objects, `Positioned ${selected.length} artwork item(s) in ${guide.name} · unsaved`);
  };

  const fitSelectionToMockupArea = () => {
    if (!selectedIds.length || !selectedMockupGuideId) return;
    const current = documentRef.current;
    const guide = current.mockupGuides?.find((item) => item.id === selectedMockupGuideId);
    const selected = current.objects.filter((item) => selectedIds.includes(item.id));
    if (!guide || !selected.length) return;
    const rotatedBounds = selected.map((item) => {
      const radians = (item.rotation * Math.PI) / 180;
      const halfWidth = item.width / 2;
      const halfHeight = item.height / 2;
      const cosine = Math.abs(Math.cos(radians));
      const sine = Math.abs(Math.sin(radians));
      const width = cosine * item.width + sine * item.height;
      const height = sine * item.width + cosine * item.height;
      const centerX = item.x + halfWidth;
      const centerY = item.y + halfHeight;
      return { left: centerX - width / 2, top: centerY - height / 2, right: centerX + width / 2, bottom: centerY + height / 2 };
    });
    const bounds = {
      left: Math.min(...rotatedBounds.map((item) => item.left)),
      top: Math.min(...rotatedBounds.map((item) => item.top)),
      right: Math.max(...rotatedBounds.map((item) => item.right)),
      bottom: Math.max(...rotatedBounds.map((item) => item.bottom)),
    };
    const groupWidth = Math.max(1, bounds.right - bounds.left);
    const groupHeight = Math.max(1, bounds.bottom - bounds.top);
    // Fit into a conservative inscribed rectangle so every corner remains inside curved or angled zones.
    const inset = guide.shape === "ellipse"
      ? { width: guide.width / Math.SQRT2, height: guide.height / Math.SQRT2 }
      : guide.shape === "diamond"
        ? { width: guide.width * 0.5, height: guide.height * 0.5 }
        : guide.shape === "rounded"
          ? (() => { const radius = Math.min(guide.width, guide.height) * 0.08; return { width: guide.width - radius * 2, height: guide.height - radius * 2 }; })()
          : { width: guide.width, height: guide.height };
    const safeWidth = Math.max(1, inset.width * 0.92);
    const safeHeight = Math.max(1, inset.height * 0.92);
    const scale = Math.min(safeWidth / groupWidth, safeHeight / groupHeight);
    const fittedWidth = groupWidth * scale;
    const fittedHeight = groupHeight * scale;
    const offsetX = guide.x + (guide.width - fittedWidth) / 2;
    const offsetY = guide.y + (guide.height - fittedHeight) / 2;
    const selectedSet = new Set(selectedIds);
    const objects = current.objects.map((item) => selectedSet.has(item.id)
      ? {
          ...item,
          x: offsetX + (item.x - bounds.left) * scale,
          y: offsetY + (item.y - bounds.top) * scale,
          width: item.width * scale,
          height: item.height * scale,
          ...(item.type === "text" ? {
            fontSize: Math.max(1, item.fontSize * scale),
            letterSpacing: item.letterSpacing * scale,
            strokeWidth: item.strokeWidth * scale,
          } : item.type === "rectangle" ? {
            cornerRadius: item.cornerRadius * scale,
            strokeWidth: item.strokeWidth * scale,
          } : item.type === "ellipse" ? {
            strokeWidth: item.strokeWidth * scale,
          } : {}),
          mockupGuideId: guide.id,
        }
      : item);
    applyLayout(objects, `Fitted ${selected.length} artwork item(s) inside ${guide.name} · unsaved`);
  };

  const unassignSelectionFromMockupArea = () => {
    if (!selectedIds.length) return;
    const current = documentRef.current;
    const selected = new Set(selectedIds);
    const objects = current.objects.map((item) => {
      if (!selected.has(item.id)) return item;
      const { mockupGuideId: _mockupGuideId, ...unassigned } = item;
      return unassigned;
    });
    applyLayout(objects, `Removed ${selectedIds.length} artwork item(s) from mockup area assignment · unsaved`);
  };

  const duplicateSelection = () => {
    if (!selectedIds.length) return;
    const selected = documentRef.current.objects.filter((item) => selectedIds.includes(item.id));
    const copies = selected.map((item) => ({ ...item, id: createId(), name: item.name + " copy", x: item.x + 24, y: item.y + 24 }));
    applyLayout([...documentRef.current.objects, ...copies], "Duplicated selection — unsaved");
    setSelectedIds(copies.map((item) => item.id));
  };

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
      stroke: null, strokeWidth: 0, fontStyle: "normal", underline: false,
    });
  };

  const exportMockupPng = async () => {
    const current = documentRef.current;
    const view = activeMockupView || current.mockup?.views[0] || "";
    if (!view || !current.mockup?.viewImages?.[view]) {
      setMessage("Add a garment image for this view in Mockup Builder before exporting a mockup preview.");
      return;
    }
    const plan = buildPngExportPlan(current);
    if (!plan.ready) {
      setMessage(plan.issues.join(" "));
      return;
    }

    const exportCanvas = new StaticCanvas(window.document.createElement("canvas"), {
      width: plan.width,
      height: plan.height,
      backgroundColor: current.background.type === "solid" ? current.background.color : "transparent",
      enableRetinaScaling: false,
    });

    try {
      await addMockupBase(exportCanvas as unknown as Canvas, current, view, true);
      const exportDocument = { ...current, objects: current.objects.filter((item) => !item.mockupView || item.mockupView === view) };
      await renderDocumentObjects(exportCanvas as unknown as Canvas, exportDocument);
      exportCanvas.renderAll();
      const anchor = window.document.createElement("a");
      anchor.href = exportCanvas.toDataURL({ format: "png", multiplier: 1 });
      anchor.download = plan.fileName.replace(/\\.png$/i, "") + "-mockup.png";
      anchor.click();
      setMessage(`Garment preview exported · ${plan.width} × ${plan.height} px`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Mockup preview export failed.");
    } finally {
      void exportCanvas.dispose();
    }
  };

  const exportPng = async () => {
    const current = documentRef.current;
    const plan = buildPngExportPlan(current);
    if (!plan.ready) {
      setMessage(plan.issues.join(" "));
      return;
    }

    const element = window.document.createElement("canvas");
    const exportCanvas = new StaticCanvas(element, {
      width: plan.width,
      height: plan.height,
      backgroundColor: current.background.type === "solid" ? current.background.color : "transparent",
      enableRetinaScaling: false,
    });

    try {
      const exportDocument = activeMockupView ? { ...current, objects: current.objects.filter((item) => !item.mockupView || item.mockupView === activeMockupView) } : current;
      await renderDocumentObjects(exportCanvas as unknown as Canvas, exportDocument);
      exportCanvas.renderAll();
      const dataUrl = exportCanvas.toDataURL({ format: "png", multiplier: 1 });
      const anchor = window.document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = plan.fileName;
      anchor.click();
      setMessage(`PNG exported · ${plan.width} × ${plan.height} px · ${plan.dpi} DPI`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "PNG export failed.");
    } finally {
      void exportCanvas.dispose();
    }
  };

  async function save() {
    setSaving(true);
    setMessage("Saving project…");
    try {
      const canvas = fabricRef.current;
      const current = canvas
        ? snapshotDocumentFromCanvas(canvas, documentRef.current, activeMockupView)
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
      <div className="flex h-10 shrink-0 items-center gap-2 overflow-x-auto whitespace-nowrap border-b border-line bg-panel px-3">
        <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl/Cmd + Z)" aria-label="Undo" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-35">↶</button>
        <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl/Cmd + Shift + Z)" aria-label="Redo" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-35">↷</button>
        <span className="mx-1 h-5 border-l border-line" />
        <button type="button" onClick={() => zoomBy(0.8)} title="Zoom out" aria-label="Zoom out" className="rounded border border-line px-2 py-1 hover:bg-raised">−</button>
        <button type="button" onClick={() => setCanvasZoom(1)} title="Actual size (100%)" className="min-w-14 rounded border border-line px-2 py-1 text-xs tabular-nums hover:bg-raised">{Math.round((viewportTransform[0] || 1) * 100)}%</button>
        <button type="button" onClick={() => zoomBy(1.25)} title="Zoom in" aria-label="Zoom in" className="rounded border border-line px-2 py-1 hover:bg-raised">+</button>
        <button type="button" onClick={fitCanvasToStage} title="Fit the full artboard in the workspace" className="rounded border border-line px-2 py-1 hover:bg-raised">Fit</button>
        {document.mockup?.views.length ? <>
          <span className="mx-1 h-5 border-l border-line" />
          <label className="flex items-center gap-1 text-xs text-muted">View
            <select aria-label="Active garment view" value={activeMockupView} onChange={(event) => { setActiveMockupView(event.target.value); setSelectedMockupGuideId(""); }} className="max-w-28 rounded border border-line bg-canvas px-2 py-1 text-xs text-ink">
              {document.mockup.views.map((view) => <option key={view} value={view}>{view}</option>)}
            </select>
          </label>
        </> : null}
        <span className="mx-1 h-5 border-l border-line" />
        <button type="button" onClick={addRectangle} className="rounded border border-line px-2 py-1 hover:bg-raised">Rectangle</button>
        <button type="button" onClick={addEllipse} className="rounded border border-line px-2 py-1 hover:bg-raised">Ellipse</button>
        <button type="button" onClick={addText} className="rounded border border-line px-2 py-1 hover:bg-raised">Text</button>
        {document.mockup?.views.length ? <label className="flex items-center gap-1 text-xs text-muted">Selected artwork
          <select aria-label="Selected artwork view" disabled={selectedIds.length !== 1} value={document.objects.find((item) => item.id === selectedIds[0])?.mockupView ?? "all"} onChange={(event) => {
            if (selectedIds.length !== 1) return;
            const targetView = event.target.value;
            const nextObjects = documentRef.current.objects.map((item) => {
              if (item.id !== selectedIds[0]) return item;
              if (targetView === "all") { const { mockupView: _view, ...shared } = item; return shared as DocumentObject; }
              return { ...item, mockupView: targetView } as DocumentObject;
            });
            applyLayout(nextObjects, targetView === "all" ? "Artwork shared across all views · unsaved" : `Artwork assigned to ${targetView} · unsaved`);
          }} className="max-w-32 rounded border border-line bg-canvas px-2 py-1 text-xs text-ink disabled:opacity-40">
            <option value="all">All views</option>
            {document.mockup.views.map((view) => <option key={view} value={view}>{view}</option>)}
          </select>
        </label> : null}
        <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImageImport} aria-label="Import image file" />
        <button type="button" onClick={() => imageInputRef.current?.click()} className="rounded border border-line px-2 py-1 hover:bg-raised">Import image</button>
        <span className="mx-1 h-5 border-l border-line" />
        <button type="button" onClick={() => setSnapEnabled((value) => !value)} aria-pressed={snapEnabled} title="Snap objects to canvas and artwork" className={`rounded border px-2 py-1 ${snapEnabled ? "border-accent text-accent" : "border-line text-muted"}`}>Snap {snapEnabled ? "On" : "Off"}</button>
        <button type="button" onClick={() => setGuidesEnabled((value) => !value)} aria-pressed={guidesEnabled} title="Show or hide temporary alignment guides" className={`rounded border px-2 py-1 ${guidesEnabled ? "border-accent text-accent" : "border-line text-muted"}`}>Guides</button>
        {document.mockupGuides?.length ? <button type="button" onClick={() => setMockupGuidesVisible((value) => !value)} aria-pressed={mockupGuidesVisible} title="Show or hide the non-printing areas from your mockup" className={`rounded border px-2 py-1 ${mockupGuidesVisible ? "border-accent text-accent" : "border-line text-muted"}`}>Mockup areas</button> : null}
        {document.mockup?.viewImages?.[activeMockupView || document.mockup.views[0] || ""] ? <>
          <button type="button" onClick={() => setMockupPreviewVisible((value) => !value)} aria-pressed={mockupPreviewVisible} title="Show or hide the blank garment reference without affecting exports" className={`rounded border px-2 py-1 ${mockupPreviewVisible ? "border-accent text-accent" : "border-line text-muted"}`}>Garment {mockupPreviewVisible ? "On" : "Off"}</button>
          <label className="flex items-center gap-1 text-xs text-muted" title="Adjust garment reference visibility while editing">Opacity
            <input aria-label="Garment mockup opacity" type="range" min="10" max="100" step="5" value={mockupPreviewOpacity} disabled={!mockupPreviewVisible} onChange={(event) => setMockupPreviewOpacity(Number(event.target.value))} className="w-20 accent-[var(--hb-accent)] disabled:opacity-40" />
            <span className="w-8 tabular-nums">{mockupPreviewOpacity}%</span>
          </label>
        </> : null}
        {selectedMockupGuide ? <>
          <span className="mx-1 h-5 border-l border-line" />
          <label className="flex items-center gap-1 text-[10px] text-muted">Name<input aria-label="Mockup area name" maxLength={60} value={selectedMockupGuide.name} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { name: event.target.value })} className="w-28 rounded border border-line bg-canvas px-1 py-1 text-xs text-ink" /></label>
          <label className="flex items-center gap-1 text-[10px] text-muted">X<input aria-label="Mockup area X" type="number" min="0" max={document.pixelWidth - 1} value={Math.round(selectedMockupGuide.x)} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { x: Number(event.target.value) })} className="w-16 rounded border border-line bg-canvas px-1 py-1 text-xs text-ink" /></label>
          <label className="flex items-center gap-1 text-[10px] text-muted">Y<input aria-label="Mockup area Y" type="number" min="0" max={document.pixelHeight - 1} value={Math.round(selectedMockupGuide.y)} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { y: Number(event.target.value) })} className="w-16 rounded border border-line bg-canvas px-1 py-1 text-xs text-ink" /></label>
          <label className="flex items-center gap-1 text-[10px] text-muted">W<input aria-label="Mockup area width" type="number" min="1" max={document.pixelWidth} value={Math.round(selectedMockupGuide.width)} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { width: Number(event.target.value) })} className="w-16 rounded border border-line bg-canvas px-1 py-1 text-xs text-ink" /></label>
          <label className="flex items-center gap-1 text-[10px] text-muted">H<input aria-label="Mockup area height" type="number" min="1" max={document.pixelHeight} value={Math.round(selectedMockupGuide.height)} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { height: Number(event.target.value) })} className="w-16 rounded border border-line bg-canvas px-1 py-1 text-xs text-ink" /></label>
          <select aria-label="Mockup area shape" value={selectedMockupGuide.shape} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { shape: event.target.value as DocumentMockupGuide["shape"] })} className="rounded border border-line bg-canvas px-1 py-1 text-xs text-ink"><option value="rectangle">Rect</option><option value="rounded">Rounded</option><option value="ellipse">Ellipse</option><option value="diamond">Diamond</option></select>
          <input aria-label="Mockup area color" type="color" value={selectedMockupGuide.color} onChange={(event) => updateMockupGuide(selectedMockupGuide.id, { color: event.target.value })} className="h-7 w-8 cursor-pointer rounded border border-line bg-canvas p-0.5" />
          <span className="text-[10px] text-muted">{selectedGuideArtworkCount} assigned</span>
          {selectedGuideOverflow.length ? <span role="status" aria-live="polite" title="Some assigned artwork extends beyond this print zone. Select an item to adjust it or use Fit to area." className="rounded bg-amber-500/10 px-2 py-1 text-[10px] font-medium text-amber-700 dark:text-amber-300">{selectedGuideOverflow.length} {selectedGuideOverflow.length === 1 ? "item exceeds" : "items exceed"} area</span> : selectedGuideArtworkCount ? <span className="rounded bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-700 dark:text-emerald-300">Within bounds</span> : null}
          {selectedGuideOverflow.length ? <div className="flex max-w-full flex-wrap items-center gap-1" aria-label="Artwork outside print area">{selectedGuideOverflow.map((item) => <button key={item.id} type="button" onClick={() => selectOverflowArtwork(item.id)} className="rounded border border-amber-500/40 bg-amber-500/5 px-2 py-1 text-[10px] text-amber-800 hover:bg-amber-500/15 dark:text-amber-200" title={`Select ${item.name}; crosses ${item.edges.join(", ")} edges`}>{item.name} · beyond {item.edges.join("/")}</button>)}</div> : null}
          <button type="button" onClick={() => setSelectedMockupGuideId("")} className="rounded border border-line px-2 py-1 text-xs hover:bg-raised">Done</button>
        </> : null}
        {document.mockupGuides?.length ? <>
          <select aria-label="Mockup area assignment target" value={selectedMockupGuideId} onChange={(event) => setSelectedMockupGuideId(event.target.value)} className="max-w-36 rounded border border-line bg-canvas px-2 py-1 text-xs text-ink">
            <option value="">Choose area…</option>
            {activeMockupGuides.map((guide) => <option key={guide.id} value={guide.id}>{guide.name}</option>)}
          </select>
          <button type="button" onClick={assignSelectionToMockupArea} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Associate the selected artwork with the chosen mockup area" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Assign area</button>
          <button type="button" onClick={fitSelectionToMockupArea} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Center and scale selected artwork to fit inside the chosen garment area" className="rounded border border-accent px-2 py-1 text-accent hover:bg-raised disabled:opacity-35">Fit to area</button>
          <button type="button" onClick={() => positionSelectionInMockupArea("center")} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Center selected artwork inside the chosen garment area without resizing" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Center in area</button>
          <button type="button" onClick={() => positionSelectionInMockupArea("top")} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Align selected artwork to the top edge of the chosen garment area" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Top</button>
          <button type="button" onClick={() => positionSelectionInMockupArea("bottom")} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Align selected artwork to the bottom edge of the chosen garment area" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Bottom</button>
          <button type="button" onClick={() => positionSelectionInMockupArea("left")} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Align selected artwork to the left edge of the chosen garment area" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Left</button>
          <button type="button" onClick={() => positionSelectionInMockupArea("right")} disabled={selectedIds.length < 1 || !selectedMockupGuideId} title="Align selected artwork to the right edge of the chosen garment area" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Right</button>
          <button type="button" onClick={unassignSelectionFromMockupArea} disabled={!selectedIds.some((id) => Boolean(document.objects.find((item) => item.id === id)?.mockupGuideId))} title="Remove the selected artwork's mockup area association" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Unassign</button>
        </> : null}
        <button type="button" onClick={duplicateSelection} disabled={selectedIds.length === 0} title="Duplicate selection (offset 24 px)" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Duplicate</button>
        <button type="button" onClick={() => alignSelection("left")} disabled={selectedIds.length < 2} title="Align left edges" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Align L</button>
        <button type="button" onClick={() => alignSelection("center-x")} disabled={selectedIds.length < 2} title="Align horizontal centers" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Center X</button>
        <button type="button" onClick={() => alignSelection("right")} disabled={selectedIds.length < 2} title="Align right edges" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Align R</button>
        <button type="button" onClick={() => alignSelection("top")} disabled={selectedIds.length < 2} title="Align top edges" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Align T</button>
        <button type="button" onClick={() => alignSelection("center-y")} disabled={selectedIds.length < 2} title="Align vertical centers" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Center Y</button>
        <button type="button" onClick={() => alignSelection("bottom")} disabled={selectedIds.length < 2} title="Align bottom edges" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Align B</button>
        <button type="button" onClick={() => distributeSelection("horizontal")} disabled={selectedIds.length < 3} title="Distribute equal horizontal gaps" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Distribute H</button>
        <button type="button" onClick={() => distributeSelection("vertical")} disabled={selectedIds.length < 3} title="Distribute equal vertical gaps" className="rounded border border-line px-2 py-1 hover:bg-raised disabled:opacity-35">Distribute V</button>
        <span className="ml-auto truncate text-xs text-muted" role="status">{message}</span>
        <button type="button" onClick={exportPng} aria-label="Export artwork PNG without the garment reference" title="Production artwork only: exports the design at document dimensions without the garment mockup image." className="rounded border border-accent px-3 py-1 font-medium text-accent">Artwork PNG</button>
        {document.mockup?.viewImages?.[activeMockupView || document.mockup.views[0] || ""] ? <button type="button" onClick={exportMockupPng} aria-label="Export garment mockup preview PNG with artwork" title="Presentation preview: combines the garment reference with this view's artwork. Not a production print file." className="rounded border border-line px-3 py-1 font-medium hover:bg-raised">Garment preview</button> : null}
        <button type="button" onClick={save} disabled={saving} className="rounded bg-accent px-3 py-1 font-medium text-[var(--hb-accent-ink)] disabled:opacity-50">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      <div ref={stageRef} className="habi-canvas-stage relative min-h-0 flex-1 overflow-hidden">
        <canvas ref={elementRef} aria-label="Design canvas" />
        {mockupGuidesVisible && document.mockupGuides?.length ? (
          <svg aria-label="Selectable non-printing mockup layout guides" className="pointer-events-none absolute inset-0 z-[9] h-full w-full" role="group">
            {activeMockupGuides.map((guide) => {
              const left = viewportTransform[4] + guide.x * viewportTransform[0];
              const top = viewportTransform[5] + guide.y * viewportTransform[3];
              const width = guide.width * viewportTransform[0];
              const height = guide.height * viewportTransform[3];
              const isSelected = selectedMockupGuideId === guide.id;
              const artworkCount = activeViewDocument.objects.filter((item) => item.mockupGuideId === guide.id).length;
              const common = { fill: guide.color, fillOpacity: isSelected ? 0.16 : 0.07, stroke: isSelected ? "#ffffff" : guide.color, strokeOpacity: 0.95, strokeWidth: isSelected ? 2.5 : 1.25, strokeDasharray: "6 4" };
              return <g key={guide.id} onClick={(event) => { event.stopPropagation(); setSelectedMockupGuideId(guide.id); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedMockupGuideId(guide.id); } }} role="button" tabIndex={0} aria-label={`Select mockup area ${guide.name}`} aria-pressed={isSelected} className="cursor-pointer" style={{ pointerEvents: "visiblePainted" }}>
                {guide.shape === "ellipse" ? <ellipse cx={left + width / 2} cy={top + height / 2} rx={width / 2} ry={height / 2} {...common} /> : guide.shape === "diamond" ? <polygon points={`${left + width / 2},${top} ${left + width},${top + height / 2} ${left + width / 2},${top + height} ${left},${top + height / 2}`} {...common} /> : <rect x={left} y={top} width={width} height={height} rx={guide.shape === "rounded" ? 8 : 0} {...common} />}
                <text x={left + 6} y={top + 16} fill={guide.color} fontSize="12" fontWeight="600" pointerEvents="none">{guide.name} · {artworkCount} artwork</text>
              </g>;
            })}
          </svg>
        ) : null}
        {guides && (() => {
          const transform = viewportTransform;
          return (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full">
              {guides.vertical !== null && <line x1={transform[4] + guides.vertical * transform[0]} x2={transform[4] + guides.vertical * transform[0]} y1="0" y2="100%" stroke="#ff6b9d" strokeWidth="1" strokeDasharray="4 3" />}
              {guides.horizontal !== null && <line x1="0" x2="100%" y1={transform[5] + guides.horizontal * transform[3]} y2={transform[5] + guides.horizontal * transform[3]} stroke="#ff6b9d" strokeWidth="1" strokeDasharray="4 3" />}
            </svg>
          );
        })()}
      </div>
    </section>
  );
}
