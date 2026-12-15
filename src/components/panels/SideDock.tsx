"use client";

import { useEffect, useRef, useState } from "react";
import { DOCK_MAX, DOCK_MIN, useWorkspace } from "@/state/workspace-store";
import type { BlendMode, DocumentObject, DocumentObjectPatch, HabiDocument, DocumentLayer } from "@/engine/document/model";
import { createDesignRecipeFromObject, createRecipePatch, type DesignRecipe } from "@/engine/styles/design-recipes";
import { deleteDesignRecipe, listDesignRecipes, saveDesignRecipe } from "@/storage/indexeddb/recipes";
import { createTypographyPresetPatch, TYPOGRAPHY_PRESETS } from "@/engine/text/typography";
import type { RepeatPatternDefinition, RepeatPatternKind, GarmentColorRole, DocumentColorway } from "@/engine/document/model";
import { GARMENT_COLOR_ROLES } from "@/engine/document/model";
import { applyColorwayToObjects, cloneColorway } from "@/engine/colorways/colorway-engine";
import { generateRepeatPattern, REPEAT_PATTERN_PALETTES, type RepeatPatternPalette } from "@/engine/patterns/repeat-pattern";
import { createPlayerKitArtwork } from "@/engine/apparel/player-kit";
import type { PlayerKitPlacement, PlayerKitPresetId, DocumentPlayerKit, GarmentPanelType, GarmentPanelEdge, GarmentPanelOutline } from "@/engine/document/model";
import { GARMENT_PANEL_TYPES } from "@/engine/document/model";
import { createGarmentPanel, addStarterGarmentPanels, updateGarmentPanel, removeGarmentPanel } from "@/engine/apparel/garment-panels";
import { runPrintPreflight } from "@/engine/production/print-preflight";
import { buildProductionWorkspaceSnapshot } from "@/engine/production/production-workspace";
import { SeamAllowanceDiagram } from "@/components/panels/SeamAllowanceDiagram";
import { ProductionSheetPreview } from "@/components/panels/ProductionSheetPreview";

function createId() { return crypto.randomUUID(); }
function currentTimestamp() { return Date.now(); }

export function SideDock({
  document,
  onDocumentChange,
  activeLayerId,
  onActiveLayerChange,
  selectedObject,
  onObjectUpdate,
}: {
  document?: HabiDocument;
  onDocumentChange?: (document: HabiDocument) => void;
  activeLayerId?: string;
  onActiveLayerChange?: (id: string) => void;
  selectedObject?: DocumentObject | null;
  onObjectUpdate?: (id: string, patch: DocumentObjectPatch) => void;
}) {
  const visible = useWorkspace((state) => state.dockVisible);
  const width = useWorkspace((state) => state.dockWidth);
  const setWidth = useWorkspace((state) => state.setDockWidth);
  const toggle = useWorkspace((state) => state.toggleDock);
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [recipes, setRecipes] = useState<DesignRecipe[]>([]);
  const [recipeName, setRecipeName] = useState("");
  const [recipeMessage, setRecipeMessage] = useState("Loading style kits…");
  const [patternKind, setPatternKind] = useState<RepeatPatternKind>("dots");
  const [patternSeed, setPatternSeed] = useState("HABI-01");
  const [patternTileSize, setPatternTileSize] = useState(600);
  const [patternSpacing, setPatternSpacing] = useState(150);
  const [patternScale, setPatternScale] = useState(1);
  const [patternDensity, setPatternDensity] = useState(0.2);
  const [patternRotation, setPatternRotation] = useState(0);
  const [patternPalette, setPatternPalette] = useState<RepeatPatternPalette>("Signal");
  const [patternMessage, setPatternMessage] = useState("");
  const [colorwayName, setColorwayName] = useState("");
  const [colorwayMessage, setColorwayMessage] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [playerNumber, setPlayerNumber] = useState("07");
  const [playerKitPlacement, setPlayerKitPlacement] = useState<PlayerKitPlacement>("back-center");
  const [playerKitPreset, setPlayerKitPreset] = useState<PlayerKitPresetId>("player-number");
  const [playerKitMessage, setPlayerKitMessage] = useState("");
  const [panelMessage, setPanelMessage] = useState("");
  const [preflightTargetDpi, setPreflightTargetDpi] = useState(300);
  const [showProductionSheet, setShowProductionSheet] = useState(false);
  const preflightReport = document ? runPrintPreflight(document, { targetDpi: preflightTargetDpi }) : null;
  const productionSnapshot = document ? buildProductionWorkspaceSnapshot(document) : null;
  const activeColorway = document?.colorways.find((item) => item.id === document.activeColorwayId) ?? document?.colorways[0];

  useEffect(() => {
    let cancelled = false;
    listDesignRecipes().then((items) => {
      if (!cancelled) { setRecipes(items); setRecipeMessage(""); }
    }).catch((error: unknown) => {
      if (!cancelled) setRecipeMessage(error instanceof Error ? error.message : "Could not load style kits.");
    });
    return () => { cancelled = true; };
  }, []);

  const saveSelectedRecipe = async () => {
    if (!selectedObject) return;
    try {
      const recipe = createDesignRecipeFromObject(recipeName || selectedObject.name + " Style", selectedObject);
      await saveDesignRecipe(recipe);
      setRecipes((current) => [...current, recipe].sort((a, b) => Number(b.builtin) - Number(a.builtin) || a.name.localeCompare(b.name)));
      setRecipeName("");
      setRecipeMessage("Style kit saved on this device.");
    } catch (error) {
      setRecipeMessage(error instanceof Error ? error.message : "Could not save this style kit.");
    }
  };

  const applyRecipe = (recipe: DesignRecipe) => {
    if (!selectedObject || !onObjectUpdate) return;
    onObjectUpdate(selectedObject.id, createRecipePatch(recipe, selectedObject));
    setRecipeMessage(`Applied ${recipe.name} to ${selectedObject.name}.`);
  };

  const applyRecipeColor = (recipe: DesignRecipe, role: keyof DesignRecipe["palette"]) => {
    if (!selectedObject || !onObjectUpdate || !("fill" in selectedObject)) return;
    onObjectUpdate(selectedObject.id, { fill: recipe.palette[role] });
    setRecipeMessage(`Applied ${role} color from ${recipe.name}.`);
  };

  const removeRecipe = async (recipe: DesignRecipe) => {
    try {
      await deleteDesignRecipe(recipe.id);
      setRecipes((current) => current.filter((item) => item.id !== recipe.id));
      setRecipeMessage(`${recipe.name} removed.`);
    } catch (error) {
      setRecipeMessage(error instanceof Error ? error.message : "Could not remove this style kit.");
    }
  };

  const selectColorway = (colorwayId: string) => {
    if (!document || !onDocumentChange) return;
    const colorway = document.colorways.find((item) => item.id === colorwayId);
    if (!colorway) return;
    onDocumentChange({ ...document, activeColorwayId: colorway.id, objects: applyColorwayToObjects(document.objects, colorway), updatedAt: currentTimestamp() });
    setColorwayMessage(`Applied ${colorway.name} across tagged artwork.`);
  };
  const updateColorwayColor = (role: GarmentColorRole, color: string) => {
    if (!document || !onDocumentChange || !activeColorway) return;
    const updated: DocumentColorway = { ...activeColorway, colors: { ...activeColorway.colors, [role]: color }, updatedAt: currentTimestamp() };
    onDocumentChange({ ...document, colorways: document.colorways.map((item) => item.id === updated.id ? updated : item), objects: applyColorwayToObjects(document.objects, updated), updatedAt: currentTimestamp() });
    setColorwayMessage(`Updated ${role} and refreshed assigned artwork.`);
  };
  const saveColorwayCopy = () => {
    if (!document || !onDocumentChange || !activeColorway) return;
    try {
      const copy = cloneColorway(colorwayName || `${activeColorway.name} · Custom`, activeColorway);
      onDocumentChange({ ...document, colorways: [...document.colorways, copy], activeColorwayId: copy.id, updatedAt: currentTimestamp() });
      setColorwayName("");
      setColorwayMessage(`Saved ${copy.name} as a custom variant.`);
    } catch (error) { setColorwayMessage(error instanceof Error ? error.message : "Could not save this colorway."); }
  };
  const removeColorway = (colorway: DocumentColorway) => {
    if (!document || !onDocumentChange || colorway.builtin || document.colorways.length <= 1) return;
    const remaining = document.colorways.filter((item) => item.id !== colorway.id);
    const next = remaining.find((item) => item.id === document.activeColorwayId) ?? remaining[0]!;
    onDocumentChange({ ...document, colorways: remaining, activeColorwayId: next.id, objects: applyColorwayToObjects(document.objects, next), updatedAt: currentTimestamp() });
    setColorwayMessage(`Removed ${colorway.name}; applied ${next.name}.`);
  };

  const addPanel = () => {
    if (!document || !onDocumentChange) return;
    const panel = createGarmentPanel("Custom Panel", "custom");
    onDocumentChange({ ...document, panels: [...document.panels, panel], activePanelId: panel.id, updatedAt: currentTimestamp() });
    setPanelMessage("Panel added. Enter actual measurements when available.");
  };
  const addStarterPanels = () => {
    if (!document || !onDocumentChange || document.panels.length > 0) return;
    try {
      onDocumentChange(addStarterGarmentPanels(document));
      setPanelMessage("Six blank panel records added. No garment dimensions have been assumed.");
    } catch (error) { setPanelMessage(error instanceof Error ? error.message : "Could not add starter panels."); }
  };
  const selectPanel = (panelId: string) => {
    if (!document || !onDocumentChange) return;
    onDocumentChange({ ...document, activePanelId: panelId, updatedAt: currentTimestamp() });
  };
  const editActivePanel = (patch: Parameters<typeof updateGarmentPanel>[2]) => {
    if (!document || !onDocumentChange || !document.activePanelId) return;
    try {
      onDocumentChange({ ...document, panels: updateGarmentPanel(document.panels, document.activePanelId, patch, currentTimestamp()), updatedAt: currentTimestamp() });
      setPanelMessage("Panel specification updated.");
    } catch (error) { setPanelMessage(error instanceof Error ? error.message : "Could not update panel."); }
  };
  const deletePanel = (panelId: string) => {
    if (!document || !onDocumentChange) return;
    onDocumentChange(removeGarmentPanel(document, panelId, currentTimestamp()));
    setPanelMessage("Panel removed. Assigned artwork was kept and unassigned.");
  };

  const generatePlayerKit = () => {
    if (!document || !onDocumentChange || !activeColorway) return;
    const layer = document.layers.find((item) => item.id === activeLayerId) ?? document.layers[0];
    if (!layer) return;
    try {
      const created = createPlayerKitArtwork({
        document, layerId: layer.id, playerName, number: playerNumber,
        placement: playerKitPlacement, presetId: playerKitPreset,
        colors: activeColorway.colors,
      });
      onDocumentChange({
        ...document,
        objects: [...document.objects, ...created.objects],
        playerKits: [...document.playerKits, created.playerKit],
        updatedAt: currentTimestamp(),
      });
      setPlayerName("");
      setPlayerKitMessage(`Generated editable kit for ${created.playerKit.playerName} · #${created.playerKit.number}.`);
    } catch (error) {
      setPlayerKitMessage(error instanceof Error ? error.message : "Could not generate this player kit.");
    }
  };

  const removePlayerKit = (kit: DocumentPlayerKit) => {
    if (!document || !onDocumentChange) return;
    const objectIds = new Set(kit.objectIds);
    onDocumentChange({
      ...document,
      objects: document.objects.filter((object) => !objectIds.has(object.id)),
      playerKits: document.playerKits.filter((item) => item.id !== kit.id),
      updatedAt: currentTimestamp(),
    });
    setPlayerKitMessage(`Removed ${kit.playerName} · #${kit.number}.`);
  };

  const generatePattern = () => {
    if (!document || !onDocumentChange) return;
    const layer = document.layers.find((item) => item.id === activeLayerId) ?? document.layers[0];
    if (!layer) return;
    const seed = patternSeed.trim() || "HABI";
    const definition: RepeatPatternDefinition = {
      id: createId(),
      name: `${patternKind.charAt(0).toUpperCase() + patternKind.slice(1)} · ${seed}`,
      layerId: layer.id,
      config: {
        kind: patternKind, seed, tileWidth: patternTileSize, tileHeight: patternTileSize,
        spacing: patternSpacing, scale: patternScale, density: patternDensity,
        rotation: patternRotation, palette: [...REPEAT_PATTERN_PALETTES[patternPalette]],
      },
      objectIds: [],
    };
    const objects = generateRepeatPattern(definition, document.pixelWidth, document.pixelHeight);
    if (objects.length === 0) {
      setPatternMessage("No shapes generated. Increase density or adjust spacing.");
      return;
    }
    const savedDefinition = { ...definition, objectIds: objects.map((object) => object.id) };
    onDocumentChange({
      ...document,
      objects: [...document.objects, ...objects],
      patterns: [...document.patterns, savedDefinition],
      updatedAt: currentTimestamp(),
    });
    setPatternMessage(`${objects.length} editable shapes generated · seed ${seed}`);
  };

  const regeneratePattern = (pattern: RepeatPatternDefinition) => {
    if (!document || !onDocumentChange) return;
    const objects = generateRepeatPattern(pattern, document.pixelWidth, document.pixelHeight);
    const oldIds = new Set(pattern.objectIds);
    const nextPattern = { ...pattern, objectIds: objects.map((object) => object.id) };
    onDocumentChange({
      ...document,
      objects: [...document.objects.filter((object) => !oldIds.has(object.id)), ...objects],
      patterns: document.patterns.map((item) => item.id === pattern.id ? nextPattern : item),
      updatedAt: currentTimestamp(),
    });
    setPatternMessage(`Regenerated ${pattern.name} from seed ${pattern.config.seed}`);
  };

  const removePattern = (pattern: RepeatPatternDefinition) => {
    if (!document || !onDocumentChange) return;
    const ids = new Set(pattern.objectIds);
    onDocumentChange({
      ...document,
      objects: document.objects.filter((object) => !ids.has(object.id)),
      patterns: document.patterns.filter((item) => item.id !== pattern.id),
      updatedAt: currentTimestamp(),
    });
    setPatternMessage(`${pattern.name} removed`);
  };

  const update = (layers: DocumentLayer[], objects = document?.objects, updatedAt = document?.updatedAt ?? 0, patterns = document?.patterns) => {
    if (!document || !onDocumentChange) return;
    onDocumentChange({ ...document, layers, objects: objects ?? document.objects, patterns: patterns ?? document.patterns, updatedAt });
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
    update([layer, ...document.layers], document.objects, currentTimestamp());
    onActiveLayerChange?.(layer.id);
  };

  const renameLayer = (layerId: string) => {
    const name = renameValue.trim();
    if (!name || !document) return;
    update(document.layers.map((layer) => layer.id === layerId ? { ...layer, name } : layer), document.objects, currentTimestamp());
    setRenamingId(null);
  };

  const moveLayer = (index: number, offset: number) => {
    if (!document) return;
    const target = index + offset;
    if (target < 0 || target >= document.layers.length) return;
    const layers = [...document.layers];
    [layers[index], layers[target]] = [layers[target]!, layers[index]!];
    update(layers, document.objects, currentTimestamp());
  };

  const removeLayer = (layerId: string) => {
    if (!document || document.layers.length <= 1) return;
    const remaining = document.layers.filter((layer) => layer.id !== layerId);
    const objects = document.objects.filter((object) => object.layerId !== layerId);
    update(remaining, objects, currentTimestamp(), document.patterns.filter((pattern) => pattern.layerId !== layerId));
    if (activeLayerId === layerId) onActiveLayerChange?.(remaining[0]!.id);
  };

  if (!visible) {
    return <button onClick={toggle} aria-label="Show side panels" className="w-5 border-l border-line bg-panel text-muted hover:text-ink">&lsaquo;</button>;
  }

  return (
    <aside aria-label="Side panels" style={{ width }} className="relative flex h-full min-h-0 shrink-0 flex-col overflow-y-auto border-l border-line bg-panel">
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
      <section aria-label="Properties" className="flex max-h-[42vh] min-h-[220px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-1">
          <h2 className="font-medium">Properties</h2>
          {selectedObject && <span className="text-[10px] uppercase tracking-wide text-accent">{selectedObject.type}</span>}
        </div>
        {selectedObject && onObjectUpdate ? (
          <div className="min-h-0 space-y-3 overflow-y-auto px-3 pb-3 text-xs">
            <label className="block space-y-1">
              <span className="text-muted">Object name</span>
              <input aria-label="Object name" value={selectedObject.name} onChange={(event) => onObjectUpdate(selectedObject.id, { name: event.target.value })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" />
            </label>
            <div>
              <div className="mb-1 flex items-center justify-between"><span className="font-medium">Transform</span><span className="text-muted">px / degrees</span></div>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["X", "x"], ["Y", "y"], ["Width", "width"], ["Height", "height"], ["Rotation", "rotation"],
                ] as const).map(([label, key]) => (
                  <label key={key} className="space-y-1">
                    <span className="text-muted">{label}</span>
                    <input aria-label={label} type="number" step={key === "rotation" ? 1 : 1} value={selectedObject[key]} onChange={(event) => onObjectUpdate(selectedObject.id, { [key]: Number(event.target.value) })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" />
                  </label>
                ))}
              </div>
              <label className="mt-2 block space-y-1">
                <span className="flex justify-between text-muted"><span>Opacity</span><span>{Math.round(selectedObject.opacity * 100)}%</span></span>
                <input aria-label="Object opacity" type="range" min="0" max="1" step="0.01" value={selectedObject.opacity} onChange={(event) => onObjectUpdate(selectedObject.id, { opacity: Number(event.target.value) })} className="w-full accent-[var(--hb-accent)]" />
              </label>
              <div className="mt-2 grid grid-cols-2 gap-1">
                <button type="button" onClick={() => onObjectUpdate(selectedObject.id, { x: Math.round(((document?.pixelWidth ?? 0) - selectedObject.width) / 2) })} className="rounded border border-line px-2 py-1 hover:bg-raised">Center X</button>
                <button type="button" onClick={() => onObjectUpdate(selectedObject.id, { y: Math.round(((document?.pixelHeight ?? 0) - selectedObject.height) / 2) })} className="rounded border border-line px-2 py-1 hover:bg-raised">Center Y</button>
                <button type="button" aria-label="Flip horizontal" aria-pressed={Boolean(selectedObject.flipX)} onClick={() => onObjectUpdate(selectedObject.id, { flipX: !selectedObject.flipX })} className={`rounded border px-2 py-1 ${selectedObject.flipX ? "border-accent text-accent" : "border-line hover:bg-raised"}`}>Flip H</button>
                <button type="button" aria-label="Flip vertical" aria-pressed={Boolean(selectedObject.flipY)} onClick={() => onObjectUpdate(selectedObject.id, { flipY: !selectedObject.flipY })} className={`rounded border px-2 py-1 ${selectedObject.flipY ? "border-accent text-accent" : "border-line hover:bg-raised"}`}>Flip V</button>
              </div>
            </div>
            <div className="border-t border-line pt-2">
              <span className="mb-2 block font-medium">Appearance</span>
              {"fill" in selectedObject && (
                <label className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-muted">Fill</span>
                  <input aria-label="Fill color" type="color" value={selectedObject.fill} onChange={(event) => onObjectUpdate(selectedObject.id, { fill: event.target.value })} className="h-7 w-12 cursor-pointer rounded border border-line bg-canvas" />
                </label>
              )}
              <label className="mb-2 flex items-center justify-between gap-2">
                <span className="text-muted">Garment panel</span>
                <select aria-label="Garment panel assignment" value={selectedObject.panelId ?? ""} onChange={(event) => onObjectUpdate(selectedObject.id, { panelId: event.target.value || undefined })} className="max-w-[145px] rounded border border-line bg-canvas px-2 py-1.5 text-ink">
                  <option value="">Unassigned</option>
                  {(document?.panels ?? []).map((panel) => <option key={panel.id} value={panel.id}>{panel.name}</option>)}
                </select>
              </label>
              {"fill" in selectedObject && (
                <label className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-muted">Garment color role</span>
                  <select aria-label="Garment color role" value={selectedObject.colorRole ?? ""} onChange={(event) => {
                    const role = event.target.value as GarmentColorRole | "";
                    onObjectUpdate(selectedObject.id, { colorRole: role || undefined, ...(role && activeColorway ? { fill: activeColorway.colors[role] } : {}) });
                  }} className="max-w-[145px] rounded border border-line bg-canvas px-2 py-1.5 text-ink">
                    <option value="">Unassigned</option>
                    {GARMENT_COLOR_ROLES.map((role) => <option key={role} value={role}>{role.charAt(0).toUpperCase() + role.slice(1)}</option>)}
                  </select>
                </label>
              )}
              {"stroke" in selectedObject && (
                <>
                  <label className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-muted">Stroke</span>
                    <input aria-label="Stroke color" type="color" value={selectedObject.stroke ?? "#000000"} onChange={(event) => onObjectUpdate(selectedObject.id, { stroke: event.target.value })} className="h-7 w-12 cursor-pointer rounded border border-line bg-canvas" />
                  </label>
                  <label className="mb-2 block space-y-1">
                    <span className="text-muted">Stroke width</span>
                    <input aria-label="Stroke width" type="number" min="0" max="100" value={selectedObject.strokeWidth} onChange={(event) => onObjectUpdate(selectedObject.id, { strokeWidth: Math.max(0, Number(event.target.value)) })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" />
                  </label>
                </>
              )}
            </div>
            {selectedObject.type === "image" && (
              <>
              <div className="border-t border-line pt-2">
                <div className="mb-2 flex items-center justify-between"><span className="font-medium">Image crop</span><button type="button" onClick={() => onObjectUpdate(selectedObject.id, { cropLeft: 0, cropTop: 0, cropWidth: 1, cropHeight: 1 })} className="rounded border border-line px-2 py-1 hover:bg-raised">Reset</button></div>
                <p className="mb-2 text-[10px] leading-relaxed text-muted">Crop is non-destructive. The original image stays intact; adjust the visible source area.</p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ["Left", "cropLeft", selectedObject.cropLeft ?? 0],
                    ["Top", "cropTop", selectedObject.cropTop ?? 0],
                    ["Width", "cropWidth", selectedObject.cropWidth ?? 1],
                    ["Height", "cropHeight", selectedObject.cropHeight ?? 1],
                  ] as const).map(([label, key, value]) => (
                    <label key={key} className="space-y-1"><span className="text-muted">{label} · %</span><input aria-label="Crop value" type="number" min={key === "cropWidth" || key === "cropHeight" ? 1 : 0} max={100} step={1} value={Math.round(value * 100)} onChange={(event) => {
                      const nextValue = Math.max(key === "cropWidth" || key === "cropHeight" ? 0.01 : 0, Math.min(1, Number(event.target.value) / 100));
                      const currentLeft = selectedObject.cropLeft ?? 0;
                      const currentTop = selectedObject.cropTop ?? 0;
                      const currentWidth = selectedObject.cropWidth ?? 1;
                      const currentHeight = selectedObject.cropHeight ?? 1;
                      if (key === "cropLeft") onObjectUpdate(selectedObject.id, { cropLeft: Math.min(nextValue, 1 - currentWidth) });
                      else if (key === "cropTop") onObjectUpdate(selectedObject.id, { cropTop: Math.min(nextValue, 1 - currentHeight) });
                      else if (key === "cropWidth") onObjectUpdate(selectedObject.id, { cropWidth: Math.min(nextValue, 1 - currentLeft) });
                      else onObjectUpdate(selectedObject.id, { cropHeight: Math.min(nextValue, 1 - currentTop) });
                    }} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
                  ))}
                </div>
              </div>
              <div className="border-t border-line pt-2">
                <div className="mb-2 flex items-center justify-between"><span className="font-medium">Image adjustments</span><button type="button" onClick={() => onObjectUpdate(selectedObject.id, { brightness: 0, contrast: 0, saturation: 0 })} className="rounded border border-line px-2 py-1 hover:bg-raised">Reset</button></div>
                <p className="mb-2 text-[10px] text-muted">Non-destructive tonal and color adjustments.</p>
                {([
                  ["Brightness", "brightness", selectedObject.brightness ?? 0],
                  ["Contrast", "contrast", selectedObject.contrast ?? 0],
                  ["Saturation", "saturation", selectedObject.saturation ?? 0],
                ] as const).map(([label, key, value]) => (
                  <label key={key} className="mb-2 block space-y-1"><span className="flex justify-between text-muted"><span>{label}</span><span>{Math.round(value * 100)}</span></span><input aria-label={label} type="range" min="-100" max="100" step="1" value={Math.round(value * 100)} onChange={(event) => onObjectUpdate(selectedObject.id, { [key]: Number(event.target.value) / 100 })} className="w-full accent-[var(--hb-accent)]" /></label>
                ))}
              </div>
              </>
            )}
            {selectedObject.type === "text" && (
 <div className="border-t border-line pt-2">
  <span className="mb-2 block font-medium">Typography Composition</span>
  <label className="mb-2 block space-y-1"><span className="text-muted">Content</span><textarea aria-label="Text content" rows={2} value={selectedObject.text} onChange={event=>onObjectUpdate(selectedObject.id,{text:event.target.value})} className="w-full resize-y rounded border border-line bg-canvas px-2 py-1.5 text-ink"/></label>
  <div className="mb-2 grid grid-cols-2 gap-1"><button type="button" onClick={()=>onObjectUpdate(selectedObject.id,{text:selectedObject.text.toLocaleUpperCase()})} className="rounded border border-line px-2 py-1">UPPERCASE</button><button type="button" onClick={()=>onObjectUpdate(selectedObject.id,{text:selectedObject.text.toLocaleLowerCase()})} className="rounded border border-line px-2 py-1">lowercase</button></div>
  <div className="mb-2 grid grid-cols-2 gap-1">{TYPOGRAPHY_PRESETS.map(p=><button key={p.id} type="button" aria-label={`Apply ${p.name} typography`} title={p.description} onClick={()=>onObjectUpdate(selectedObject.id,createTypographyPresetPatch(p.id,selectedObject))} className="rounded border border-line bg-canvas px-2 py-2 text-left hover:border-accent"><span className="block text-[10px] font-semibold">{p.name}</span><span className="block text-[9px] text-muted">{p.description}</span></button>)}</div>
  <label className="mb-2 block space-y-1"><span className="text-muted">Font family</span><input aria-label="Font family" value={selectedObject.fontFamily} onChange={event=>onObjectUpdate(selectedObject.id,{fontFamily:event.target.value})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"/></label>
  <div className="grid grid-cols-2 gap-2">
   <label className="space-y-1"><span className="text-muted">Size</span><input aria-label="Font size" type="number" min="1" max="1000" value={selectedObject.fontSize} onChange={event=>onObjectUpdate(selectedObject.id,{fontSize:Math.max(1,Number(event.target.value))})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"/></label>
   <label className="space-y-1"><span className="text-muted">Weight</span><select aria-label="Font weight" value={selectedObject.fontWeight} onChange={event=>onObjectUpdate(selectedObject.id,{fontWeight:Number(event.target.value)})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">{[300,400,500,600,700,800,900].map(w=><option key={w} value={w}>{w}</option>)}</select></label>
   <label className="space-y-1"><span className="text-muted">Line height</span><input aria-label="Line height" type="number" min="0.5" max="4" step="0.05" value={selectedObject.lineHeight} onChange={event=>onObjectUpdate(selectedObject.id,{lineHeight:Math.max(0.5,Number(event.target.value))})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"/></label>
   <label className="space-y-1"><span className="text-muted">Tracking</span><input aria-label="Letter spacing" type="number" min="-20" max="100" step="0.5" value={selectedObject.letterSpacing} onChange={event=>onObjectUpdate(selectedObject.id,{letterSpacing:Number(event.target.value)})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"/></label>
  </div>
  <div className="mt-2 grid grid-cols-2 gap-2">
   <label className="space-y-1"><span className="text-muted">Alignment</span><select aria-label="Text alignment" value={selectedObject.textAlign} onChange={event=>onObjectUpdate(selectedObject.id,{textAlign:event.target.value as "left"|"center"|"right"})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
   <label className="space-y-1"><span className="text-muted">Style</span><select aria-label="Font style" value={selectedObject.fontStyle} onChange={event=>onObjectUpdate(selectedObject.id,{fontStyle:event.target.value as "normal"|"italic"})} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"><option value="normal">Normal</option><option value="italic">Italic</option></select></label>
  </div>
  <div className="mt-2 border-t border-line pt-2"><span className="mb-2 block font-medium">Outline &amp; finish</span>
   <label className="mb-2 flex items-center justify-between gap-2"><span className="text-muted">Outline color</span><input aria-label="Text outline color" type="color" value={selectedObject.stroke??"#000000"} onChange={event=>onObjectUpdate(selectedObject.id,{stroke:event.target.value})} className="h-7 w-12 cursor-pointer rounded border border-line bg-canvas"/></label>
   <label className="mb-2 block space-y-1"><span className="text-muted">Outline width · {selectedObject.strokeWidth}px</span><input aria-label="Text outline width" type="range" min="0" max="20" step="0.5" value={selectedObject.strokeWidth} onChange={event=>onObjectUpdate(selectedObject.id,{strokeWidth:Number(event.target.value)})} className="w-full accent-[var(--hb-accent)]"/></label>
   <label className="flex items-center gap-2 text-muted"><input aria-label="Underline text" type="checkbox" checked={selectedObject.underline} onChange={event=>onObjectUpdate(selectedObject.id,{underline:event.target.checked})}/>Underline</label>
  </div>
 </div>
)}
          </div>
        ) : (
          <div className="px-3 py-4 text-center text-xs text-muted">
            <div className="mb-1 text-lg">✳</div>
            <p>Choose an object on the canvas to reveal its controls.</p>
            <p className="mt-1 text-[10px]">Geometry, color, and type tools adapt to your selection.</p>
          </div>
        )}
      </section>
      <section aria-label="Garment Panel Navigator" className="flex max-h-[310px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2"><h2 className="font-medium">Garment Panel Navigator</h2><span className="text-[10px] text-muted">{document?.panels.length ?? 0} panels</span></div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          <div className="flex gap-1">
            <button type="button" onClick={addStarterPanels} disabled={!document || !onDocumentChange || document.panels.length > 0} className="flex-1 rounded border border-line px-2 py-1.5 disabled:opacity-40">Add blank shirt set</button>
            <button type="button" onClick={addPanel} disabled={!document || !onDocumentChange} className="flex-1 rounded border border-accent px-2 py-1.5 text-accent disabled:opacity-40">+ Custom panel</button>
          </div>
          <p className="text-[10px] text-muted">Starter panels are blank records only. Dimensions must come from your actual pattern or garment measurements.</p>
          {(document?.panels ?? []).map((panel) => <div key={panel.id} className={`flex items-center gap-1 rounded border px-2 py-1.5 ${document?.activePanelId === panel.id ? "border-accent bg-raised" : "border-line"}`}>
            <button type="button" onClick={() => selectPanel(panel.id)} aria-pressed={document?.activePanelId === panel.id} className="min-w-0 flex-1 text-left"><span className="block truncate font-medium">{panel.name}</span><span className="block text-[10px] text-muted">{panel.width !== null && panel.height !== null ? `${panel.width} × ${panel.height} ${document?.unit}` : "Dimensions not entered"}</span></button>
            <button type="button" aria-label={`Remove ${panel.name}`} onClick={() => deletePanel(panel.id)} className="px-1 text-[var(--hb-danger)]">×</button>
          </div>)}
          {(() => {
            const panel = document?.panels.find((item) => item.id === document.activePanelId);
            if (!panel) return <p className="text-[10px] text-muted">Choose a panel to edit its specification.</p>;
            return <div className="space-y-2 rounded border border-line bg-canvas/60 p-2">
              <label className="block space-y-1"><span className="text-muted">Panel name</span><input aria-label="Panel name" value={panel.name} onChange={(event) => editActivePanel({ name: event.target.value })} maxLength={60} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
              <label className="block space-y-1"><span className="text-muted">Panel type</span><select aria-label="Panel type" value={panel.type} onChange={(event) => editActivePanel({ type: event.target.value as GarmentPanelType })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">{GARMENT_PANEL_TYPES.map((type) => <option key={type} value={type}>{type.replace("-", " ")}</option>)}</select></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1"><span className="text-muted">Width · {document?.unit}</span><input aria-label="Panel width" type="number" min="0.01" step="0.01" value={panel.width ?? ""} onChange={(event) => editActivePanel({ width: event.target.value === "" ? null : Number(event.target.value) })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
                <label className="space-y-1"><span className="text-muted">Height · {document?.unit}</span><input aria-label="Panel height" type="number" min="0.01" step="0.01" value={panel.height ?? ""} onChange={(event) => editActivePanel({ height: event.target.value === "" ? null : Number(event.target.value) })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
              </div>
              <label className="block space-y-1"><span className="text-muted">Panel outline</span><select aria-label="Panel outline" value={panel.outline ?? "rectangle"} onChange={(event) => editActivePanel({ outline: event.target.value as GarmentPanelOutline })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"><option value="rectangle">Rectangle · straight sides</option><option value="trapezoid">Trapezoid · wider hem</option><option value="tapered">Tapered · narrower hem</option><option value="angled">Angled · asymmetric hem</option></select><span className="text-[9px] text-muted">Choose a four-sided construction reference; measurements remain user-entered.</span></label>
               <label className="block space-y-1"><span className="text-muted">Seam allowance · {document?.unit}</span><input aria-label="Seam allowance" type="number" min="0" step="0.1" value={panel.seamAllowance} onChange={(event) => editActivePanel({ seamAllowance: Number(event.target.value) })} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
              <label className="block space-y-1"><span className="flex items-center justify-between text-muted"><span>Grainline angle</span><span>{panel.grainAngle ?? 0}°</span></span><input aria-label="Grainline angle" type="range" min="-180" max="180" step="1" value={panel.grainAngle ?? 0} onChange={(event) => editActivePanel({ grainAngle: Number(event.target.value) })} className="w-full accent-[var(--hb-accent)]" /><span className="flex justify-between text-[9px] text-muted"><span>−180°</span><span>0° · lengthwise</span><span>180°</span></span></label>
              <div className="space-y-2 border-t border-line pt-2">
                <div className="flex items-center justify-between"><span className="font-medium">Alignment notches</span><span className="text-[10px] text-muted">{panel.notches?.length ?? 0}/40</span></div>
                <p className="text-[10px] text-muted">Add matching marks along panel edges to help align pieces during assembly.</p>
                {(panel.notches ?? []).map((notch, index) => (
                  <div key={notch.id} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-1">
                    <select aria-label={`Notch ${index + 1} edge`} value={notch.edge} onChange={(event) => editActivePanel({ notches: (panel.notches ?? []).map((item) => item.id === notch.id ? { ...item, edge: event.target.value as GarmentPanelEdge } : item) })} className="min-w-0 rounded border border-line bg-canvas px-1 py-1.5 text-ink">
                      <option value="top">Top</option><option value="right">Right</option><option value="bottom">Bottom</option><option value="left">Left</option>
                    </select>
                    <label className="sr-only" htmlFor={`notch-position-${notch.id}`}>Notch position percentage</label>
                    <input id={`notch-position-${notch.id}`} aria-label={`Notch ${index + 1} position percent`} type="number" min="0" max="100" step="1" value={notch.position} onChange={(event) => editActivePanel({ notches: (panel.notches ?? []).map((item) => item.id === notch.id ? { ...item, position: Number(event.target.value) } : item) })} className="min-w-0 rounded border border-line bg-canvas px-1 py-1.5 text-ink" />
                    <select aria-label={`Notch ${index + 1} style`} value={notch.kind} onChange={(event) => editActivePanel({ notches: (panel.notches ?? []).map((item) => item.id === notch.id ? { ...item, kind: event.target.value as "single" | "double" } : item) })} className="min-w-0 rounded border border-line bg-canvas px-1 py-1.5 text-ink">
                      <option value="single">Single</option><option value="double">Double</option>
                    </select>
                    <button type="button" aria-label={`Remove notch ${index + 1}`} onClick={() => editActivePanel({ notches: (panel.notches ?? []).filter((item) => item.id !== notch.id) })} className="px-1 text-[var(--hb-danger)]">×</button>
                  </div>
                ))}
                <button type="button" disabled={(panel.notches?.length ?? 0) >= 40} onClick={() => editActivePanel({ notches: [...(panel.notches ?? []), { id: createId(), edge: "top", position: 50, kind: "single" }] })} className="w-full rounded border border-line px-2 py-1.5 text-left text-[10px] hover:bg-raised disabled:opacity-40">+ Add alignment notch</button>
              </div>
              <label className="block space-y-1"><span className="text-muted">Construction / measurement notes</span><textarea aria-label="Panel notes" rows={2} value={panel.notes} onChange={(event) => editActivePanel({ notes: event.target.value })} maxLength={1000} className="w-full resize-y rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
              <p role="status" className="text-[10px] text-muted">{panel.width !== null && panel.height !== null ? "User-entered dimensions · not independently verified" : panel.width !== null || panel.height !== null ? "Partial measurement · complete the remaining dimension" : "Unmeasured · enter dimensions when known"}</p>
              {panelMessage && <p className="text-[10px] text-muted">{panelMessage}</p>}
            </div>;
          })()}
        </div>
      </section>
      <section aria-label="Panel Production Workspace" className="flex max-h-[340px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="font-medium">Panel Production Workspace</h2>
          <span className="text-[10px] text-muted">{productionSnapshot?.panels.length ?? 0} panels</span>
        </div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          {productionSnapshot && productionSnapshot.panels.length > 0 ? productionSnapshot.panels.map((panel) => (
            <button key={panel.panelId} type="button" onClick={() => selectPanel(panel.panelId)} aria-pressed={document?.activePanelId === panel.panelId}
              className={`w-full rounded border p-2 text-left ${document?.activePanelId === panel.panelId ? "border-accent bg-raised" : "border-line bg-canvas/50"}`}>
              <span className="flex items-center justify-between gap-2">
                <strong className="truncate">{panel.panelName}</strong>
                <span className="shrink-0 text-[10px] text-muted">{panel.panelType.replaceAll("-", " ")}</span>
              </span>
              <span className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-muted">
                <span>{panel.measured ? `Blank: ${panel.width} × ${panel.height} ${document?.unit}` : "Measurements not entered"}</span><span>Grainline {panel.grainAngle}°</span>
                <span>{panel.assignedArtworkCount} artwork · {panel.visibleArtworkCount} visible</span>
              </span>
              <span className="mt-1 block text-[10px] text-muted">
                {panel.measured
                  ? `Cut estimate: ${panel.cutWidth} × ${panel.cutHeight} ${document?.unit} (allowance each edge)`
                  : "Cut estimate unavailable until width and height are entered"}
              </span>
            </button>
          )) : <p className="rounded border border-dashed border-line p-3 text-center text-muted">Add garment panels in Garment Panel Navigator to build a production overview.</p>}
          {(() => {
            const activePanel = document?.panels.find((panel) => panel.id === document.activePanelId);
            if (!activePanel || activePanel.width === null || activePanel.height === null) return null;
            return <SeamAllowanceDiagram panel={activePanel} unit={document?.unit ?? "in"} />;
          })()}
          <button type="button" onClick={() => setShowProductionSheet((current) => !current)} disabled={!document || !productionSnapshot?.panels.length} aria-expanded={showProductionSheet} className="w-full rounded border border-accent px-2 py-2 text-left text-[11px] text-accent disabled:opacity-40">
            {showProductionSheet ? "Hide production sheet preview" : "Open multi-panel production sheet"}
          </button>
          {showProductionSheet && document && productionSnapshot && <ProductionSheetPreview document={document} snapshot={productionSnapshot} />}
          {productionSnapshot && <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-line bg-canvas/60 p-2"><strong className="block">{productionSnapshot.totalArtworkCount}</strong><span className="text-[10px] text-muted">Total artwork</span></div>
            <div className="rounded border border-line bg-canvas/60 p-2"><strong className="block">{productionSnapshot.unassignedArtworkCount}</strong><span className="text-[10px] text-muted">Unassigned artwork</span></div>
          </div>}
          <p className="text-[10px] leading-relaxed text-muted">Cut estimates add the entered seam allowance to every edge. Confirm construction method, actual pattern geometry, fabric behavior and supplier requirements before cutting. This is not a pattern-drafting or grading system.</p>
        </div>
      </section>
      <section aria-label="Print Preflight" className="flex max-h-[300px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="font-medium">Print Preflight</h2>
          <span className={preflightReport?.passed ? "text-[10px] text-emerald-400" : "text-[10px] text-[var(--hb-danger)]"}>
            {preflightReport ? (preflightReport.passed ? "No blockers" : "Blocked") : "No document"}
          </span>
        </div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span className="text-muted">Resolution target</span>
            <select aria-label="Preflight target resolution" value={preflightTargetDpi} onChange={(event) => setPreflightTargetDpi(Number(event.target.value))} className="rounded border border-line bg-canvas px-2 py-1.5 text-ink">
              <option value={150}>150 DPI</option><option value={200}>200 DPI</option><option value={300}>300 DPI</option><option value={600}>600 DPI</option>
            </select>
          </label>
          {preflightReport && <>
            <div className="grid grid-cols-3 gap-1 text-center">
              <div className="rounded border border-line bg-canvas/60 p-1"><strong className="block text-[var(--hb-danger)]">{preflightReport.counts.blocker}</strong><span className="text-[9px] text-muted">Blockers</span></div>
              <div className="rounded border border-line bg-canvas/60 p-1"><strong className="block text-amber-300">{preflightReport.counts.warning}</strong><span className="text-[9px] text-muted">Warnings</span></div>
              <div className="rounded border border-line bg-canvas/60 p-1"><strong className="block text-muted">{preflightReport.counts.info}</strong><span className="text-[9px] text-muted">Notes</span></div>
            </div>
            {preflightReport.findings.map((finding) => (
              <article key={finding.id} className="rounded border border-line bg-canvas/50 p-2">
                <div className="flex items-start gap-2">
                  <span aria-hidden="true" className={finding.severity === "blocker" ? "text-[var(--hb-danger)]" : finding.severity === "warning" ? "text-amber-300" : "text-muted"}>
                    {finding.severity === "blocker" ? "●" : finding.severity === "warning" ? "▲" : "i"}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{finding.title}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{finding.detail}</p>
                  </div>
                </div>
              </article>
            ))}
            <p className="text-[10px] leading-relaxed text-muted">Advisory checks only. This is not a print certification, color proof, garment-pattern validation, or export readiness guarantee.</p>
          </>}
        </div>
      </section>
      <section aria-label="Colorway Studio" className="flex max-h-[280px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2"><h2 className="font-medium">Colorway Studio</h2><span className="text-[10px] text-muted">{document?.colorways.length ?? 0} variants</span></div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          <label className="block space-y-1"><span className="text-muted">Active colorway</span>
            <select aria-label="Active colorway" value={activeColorway?.id ?? ""} onChange={(event) => selectColorway(event.target.value)} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">
              {(document?.colorways ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {activeColorway && <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {GARMENT_COLOR_ROLES.map((role) => <label key={role} className="flex items-center justify-between gap-2"><span className="capitalize text-muted">{role}</span><input aria-label={`Colorway ${role} color`} type="color" value={activeColorway.colors[role]} onChange={(event) => updateColorwayColor(role, event.target.value)} className="h-6 w-10 cursor-pointer rounded border border-line bg-canvas" /></label>)}
          </div>}
          <div className="flex gap-1"><input aria-label="Custom colorway name" value={colorwayName} onChange={(event) => setColorwayName(event.target.value)} placeholder="Name a variant copy" maxLength={60} className="min-w-0 flex-1 rounded border border-line bg-canvas px-2 py-1.5 text-ink" /><button type="button" onClick={saveColorwayCopy} disabled={!activeColorway} className="rounded border border-accent px-2 py-1 text-accent disabled:opacity-40">Save copy</button></div>
          {activeColorway && !activeColorway.builtin && <button type="button" onClick={() => removeColorway(activeColorway)} className="w-full rounded border border-line px-2 py-1 text-[var(--hb-danger)]">Delete custom variant</button>}
          <p className="text-[10px] text-muted">Assign semantic roles to artwork in Properties. Switching or editing a colorway recolors assigned objects while keeping them editable.</p>
          {colorwayMessage && <p role="status" className="text-[10px] text-muted">{colorwayMessage}</p>}
        </div>
      </section>
      <section aria-label="Player Kit Builder" className="flex max-h-[270px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="font-medium">Player Kit Builder</h2>
          <span className="text-[10px] text-muted">{document?.playerKits.length ?? 0} kits</span>
        </div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          <label className="block space-y-1"><span className="text-muted">Player name</span>
            <input aria-label="Player name" value={playerName} onChange={(event) => setPlayerName(event.target.value)} maxLength={24} placeholder="e.g. QUINIT" className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-muted">Jersey number</span>
              <input aria-label="Jersey number" value={playerNumber} onChange={(event) => setPlayerNumber(event.target.value)} inputMode="numeric" maxLength={3} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" />
            </label>
            <label className="space-y-1"><span className="text-muted">Number treatment</span>
              <select aria-label="Number treatment" value={playerKitPreset} onChange={(event) => setPlayerKitPreset(event.target.value as PlayerKitPresetId)} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">
                <option value="player-number">Player Number</option><option value="varsity-outline">Varsity Outline</option><option value="speedline">Speedline</option><option value="condensed-stack">Condensed Stack</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1"><span className="text-muted">Canvas placement preset</span>
            <select aria-label="Player kit placement" value={playerKitPlacement} onChange={(event) => setPlayerKitPlacement(event.target.value as PlayerKitPlacement)} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">
              <option value="back-center">Back · Center stack</option><option value="front-center">Front · Center stack</option><option value="left-sleeve">Left sleeve · Compact</option><option value="right-sleeve">Right sleeve · Compact</option>
            </select>
          </label>
          <button type="button" onClick={generatePlayerKit} disabled={!document || !onDocumentChange || !activeColorway} className="w-full rounded bg-accent px-3 py-2 font-medium text-[var(--hb-accent-ink)] disabled:opacity-40">Generate editable player kit</button>
          <p className="text-[10px] text-muted">Creates separate editable name and number text objects using the active colorway. Placement is proportional to this canvas, not a verified garment template.</p>
          {playerKitMessage && <p role="status" className="text-[10px] text-muted">{playerKitMessage}</p>}
          {(document?.playerKits ?? []).map((kit) => (
            <article key={kit.id} className="flex items-center justify-between gap-2 rounded border border-line bg-canvas/60 p-2">
              <div className="min-w-0"><p className="truncate font-medium">{kit.playerName} · #{kit.number}</p><p className="text-[10px] text-muted">{kit.placement.replace("-", " ")} · {kit.presetId}</p></div>
              <button type="button" aria-label={`Remove ${kit.playerName} kit`} onClick={() => removePlayerKit(kit)} className="px-2 text-[var(--hb-danger)]">×</button>
            </article>
          ))}
        </div>
      </section>
      <section aria-label="Style Kits" className="flex max-h-[180px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="font-medium">Style Kits</h2>
          <span className="text-[10px] text-muted">{recipes.length} saved</span>
        </div>
        <div className="px-3 pb-2">
          <div className="flex gap-1">
            <input aria-label="Style kit name" value={recipeName} onChange={(event) => setRecipeName(event.target.value)} placeholder={selectedObject ? selectedObject.name + " Style" : "Name this style kit"} className="min-w-0 flex-1 rounded border border-line bg-canvas px-2 py-1.5 text-xs text-ink" />
            <button type="button" onClick={saveSelectedRecipe} disabled={!selectedObject} className="rounded border border-accent px-2 py-1 text-xs text-accent disabled:opacity-40">Save</button>
          </div>
          <p className="mt-1 text-[10px] text-muted">{selectedObject ? "Capture this object's color, type, and shape styling." : "Select an object to save its styling as a reusable kit."}</p>
        </div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3">
          {recipes.map((recipe) => (
            <article key={recipe.id} className="rounded border border-line bg-canvas/60 p-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{recipe.name}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{recipe.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => applyRecipe(recipe)} disabled={!selectedObject} className="rounded bg-raised px-2 py-1 text-[10px] text-ink disabled:opacity-40">Apply</button>
                  {!recipe.builtin && <button type="button" onClick={() => void removeRecipe(recipe)} aria-label={`Delete ${recipe.name}`} className="px-1 text-xs text-muted hover:text-[var(--hb-danger)]">×</button>}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {(Object.keys(recipe.palette) as Array<keyof DesignRecipe["palette"]>).map((role) => (
                  <button key={role} type="button" title={`Apply ${role} color`} aria-label={`Apply ${role} color from ${recipe.name}`} onClick={() => applyRecipeColor(recipe, role)} disabled={!selectedObject || !("fill" in selectedObject)} className="h-5 min-w-5 flex-1 rounded border border-white/10 disabled:cursor-not-allowed disabled:opacity-40" style={{ backgroundColor: recipe.palette[role] }} />
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[9px] uppercase tracking-wide text-muted">
                <span>{recipe.category}</span><span>{recipe.typography.headingSize}px · {recipe.spacing.base}px base</span>
              </div>
            </article>
          ))}
          {recipeMessage && <p role="status" className="text-[10px] text-muted">{recipeMessage}</p>}
        </div>
      </section>
      <section aria-label="Repeat Pattern Lab" className="flex max-h-[200px] shrink-0 flex-col border-b border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="font-medium">Repeat Pattern Lab</h2>
          <span className="text-[10px] text-muted">{document?.patterns.length ?? 0} saved</span>
        </div>
        <div className="min-h-0 space-y-2 overflow-y-auto px-3 pb-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-muted">Motif</span><select aria-label="Pattern motif" value={patternKind} onChange={(event) => setPatternKind(event.target.value as RepeatPatternKind)} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink"><option value="dots">Dot field</option><option value="stripes">Stripes</option><option value="checker">Checker</option><option value="grid">Grid</option><option value="confetti">Confetti</option></select></label>
            <label className="space-y-1"><span className="text-muted">Palette</span><select aria-label="Pattern palette" value={patternPalette} onChange={(event) => setPatternPalette(event.target.value as RepeatPatternPalette)} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink">{Object.keys(REPEAT_PATTERN_PALETTES).map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          </div>
          <label className="block space-y-1"><span className="text-muted">Seed</span><input aria-label="Pattern seed" value={patternSeed} onChange={(event) => setPatternSeed(event.target.value)} maxLength={120} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-muted">Tile size · px</span><input aria-label="Pattern tile size" type="number" min="32" max="10000" step="16" value={patternTileSize} onChange={(event) => setPatternTileSize(Math.min(10000, Math.max(32, Number(event.target.value))))} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
            <label className="space-y-1"><span className="text-muted">Spacing · px</span><input aria-label="Pattern spacing" type="number" min="8" max="2000" step="8" value={patternSpacing} onChange={(event) => setPatternSpacing(Math.min(2000, Math.max(8, Number(event.target.value))))} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
          </div>
          <label className="block space-y-1"><span className="flex justify-between text-muted"><span>Density</span><span>{Math.round(patternDensity * 100)}%</span></span><input aria-label="Pattern density" type="range" min="0.05" max="1" step="0.05" value={patternDensity} onChange={(event) => setPatternDensity(Number(event.target.value))} className="w-full accent-[var(--hb-accent)]" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-muted">Motif scale</span><input aria-label="Pattern scale" type="number" min="0.1" max="4" step="0.1" value={patternScale} onChange={(event) => setPatternScale(Math.min(4, Math.max(0.1, Number(event.target.value))))} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
            <label className="space-y-1"><span className="text-muted">Rotation</span><input aria-label="Pattern rotation" type="number" min="-180" max="180" step="5" value={patternRotation} onChange={(event) => setPatternRotation(Math.max(-180, Math.min(180, Number(event.target.value))))} className="w-full rounded border border-line bg-canvas px-2 py-1.5 text-ink" /></label>
          </div>
          <button type="button" onClick={generatePattern} disabled={!document || !onDocumentChange} className="w-full rounded bg-accent px-3 py-2 font-medium text-[var(--hb-accent-ink)] disabled:opacity-40">Generate editable repeat</button>
          {patternMessage && <p role="status" className="text-[10px] text-muted">{patternMessage}</p>}
          <div className="space-y-1">
            {(document?.patterns ?? []).map((pattern) => (
              <article key={pattern.id} className="rounded border border-line bg-canvas/60 p-2">
                <div className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="truncate font-medium">{pattern.name}</p><p className="text-[10px] text-muted">{pattern.objectIds.length} editable objects · seed {pattern.config.seed}</p></div><div className="flex gap-1"><button type="button" aria-label={`Regenerate ${pattern.name}`} onClick={() => regeneratePattern(pattern)} className="rounded border border-line px-2 py-1">↻</button><button type="button" aria-label={`Remove ${pattern.name}`} onClick={() => removePattern(pattern)} className="rounded border border-line px-2 py-1 text-[var(--hb-danger)]">×</button></div></div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section aria-label="Layers" className="flex max-h-[28vh] shrink-0 flex-col">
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
                      <button type="button" aria-label={`${layer.visible ? "Hide" : "Show"} ${layer.name}`} title={layer.visible ? "Hide layer" : "Show layer"} onClick={() => update(document.layers.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item), document.objects, currentTimestamp())}>{layer.visible ? "◉" : "○"}</button>
                      <button type="button" aria-label={`${layer.locked ? "Unlock" : "Lock"} ${layer.name}`} title={layer.locked ? "Unlock layer" : "Lock layer"} onClick={() => update(document.layers.map((item) => item.id === layer.id ? { ...item, locked: !item.locked } : item), document.objects, currentTimestamp())}>{layer.locked ? "▣" : "▢"}</button>
                      <button type="button" aria-label={`Move ${layer.name} up`} disabled={index === 0} onClick={() => moveLayer(index, -1)} className="disabled:opacity-30">↑</button>
                      <button type="button" aria-label={`Move ${layer.name} down`} disabled={index === document.layers.length - 1} onClick={() => moveLayer(index, 1)} className="disabled:opacity-30">↓</button>
                      <button type="button" aria-label={`Delete ${layer.name}`} disabled={document.layers.length <= 1} onClick={() => removeLayer(layer.id)} className="text-[var(--hb-danger)] disabled:opacity-30">×</button>
                    </div>
                  </div>
                  {active && <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2 border-t border-line/70 pt-2">
                    <label className="min-w-0 space-y-1"><span className="flex justify-between text-[10px] text-muted"><span>Layer opacity</span><span>{Math.round(layer.opacity * 100)}%</span></span><input aria-label="Layer opacity" type="range" min="0" max="1" step="0.01" value={layer.opacity} onChange={(event) => update(document.layers.map((item) => item.id === layer.id ? { ...item, opacity: Number(event.target.value) } : item), document.objects, currentTimestamp())} className="w-full accent-[var(--hb-accent)]" /></label>
                    <label className="space-y-1"><span className="block text-[10px] text-muted">Blend</span><select aria-label="Layer blend mode" value={layer.blendMode} onChange={(event) => update(document.layers.map((item) => item.id === layer.id ? { ...item, blendMode: event.target.value as BlendMode } : item), document.objects, currentTimestamp())} className="max-w-28 rounded border border-line bg-canvas px-1.5 py-1 text-[10px] text-ink"><option value="normal">Normal</option><option value="multiply">Multiply</option><option value="screen">Screen</option><option value="overlay">Overlay</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="color-dodge">Color Dodge</option><option value="color-burn">Color Burn</option><option value="hard-light">Hard Light</option><option value="soft-light">Soft Light</option><option value="difference">Difference</option><option value="exclusion">Exclusion</option></select></label>
                  </div>}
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
