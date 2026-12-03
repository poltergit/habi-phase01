"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MOCKUP_CATEGORY_SUGGESTIONS, validateMockupInput, type MockupPanelLayout, type MockupPanelShape, type MockupTemplate } from "@/engine/mockups/model";
import { createMockup, deleteMockup, listMockups, updateMockup } from "@/storage/indexeddb/mockups";
import { createProject, getProjectDocument, saveProjectDocument } from "@/storage/indexeddb/projects";
import { createGarmentPanel } from "@/engine/apparel/garment-panels";
import { useWorkspace } from "@/state/workspace-store";
import type { Unit } from "@/types/project";

const inputClass = "mt-1 min-h-10 w-full rounded-lg border border-line bg-raised px-3 py-2 text-sm text-ink";
const starter = { name: "My apparel mockup", category: "T-shirts", description: "", garmentColor: "#f7f7f2", width: "1920", height: "1920", unit: "px" as Unit, dpi: "300", views: "Front\nBack" };
type MockupPanelDraft = MockupPanelLayout & { id: string; name: string; visible: boolean };

function silhouetteKind(category: string): "top" | "jersey" | "jacket" | "polo" | "hoodie" | "pants" | "dress" | "cap" | "bag" | "shoe" {
  const value = category.toLowerCase();
  if (/hood|sweatshirt/.test(value)) return "hoodie";
  if (/jersey|teamwear|sportswear/.test(value)) return "jersey";
  if (/jacket|outerwear|windbreaker|coat/.test(value)) return "jacket";
  if (/polo/.test(value)) return "polo";
  if (/pant|short|trouser/.test(value)) return "pants";
  if (/dress|skirt/.test(value)) return "dress";
  if (/cap|hat|headwear/.test(value)) return "cap";
  if (/bag|tote|accessor/.test(value)) return "bag";
  if (/shoe|footwear/.test(value)) return "shoe";
  return "top";
}

function GarmentSilhouette({ category, view, garmentColor = "#f7f7f2" }: { category: string; view: string; garmentColor?: string }) {
  const kind = silhouetteKind(category);
  const side = /left|right|side|profile/i.test(view);
  const back = /back/i.test(view);
  const common = { fill: garmentColor, fillOpacity: 0.96, stroke: "#aeb5c0", strokeOpacity: 0.95, strokeWidth: 0.8, strokeLinejoin: "round" as const };
  if (kind === "pants") return <g {...common}><path d="M29 12 H71 L68 48 L64 91 H48 L46 53 L43 91 H27 L32 48 Z" /><path d="M29 12 H71 M50 13 V51" fill="none" /></g>;
  if (kind === "dress") return <g {...common}><path d="M42 12 H58 L62 28 L72 38 L83 91 H17 L27 38 L38 28 Z" /><path d="M42 12 Q50 22 58 12" fill="none" /></g>;
  if (kind === "cap") return <g {...common}><path d="M20 53 Q23 20 50 18 Q77 20 80 53 Z" /><path d="M20 53 Q49 44 83 58 Q67 76 34 63 Z" /><path d="M50 19 V48" fill="none" /></g>;
  if (kind === "bag") return <g {...common}><rect x="22" y="34" width="56" height="57" rx="7" /><path d="M36 36 V28 Q36 12 50 12 Q64 12 64 28 V36" fill="none" /></g>;
  if (kind === "shoe") return <g {...common}><path d="M13 61 Q26 59 37 34 L51 42 Q57 57 76 61 Q88 64 88 79 H13 Z" /><path d="M13 72 H88 M39 43 L49 51 M47 39 L57 49" fill="none" /></g>;
  if (side) return <g {...common}><path d="M43 12 Q58 10 62 24 L68 37 L63 46 L70 91 H27 L34 48 L28 38 L35 24 Z" /><path d="M35 24 L18 48 L27 54 L39 38 M62 24 L78 48 L69 54 L58 38" fill="none" /></g>;
  if (kind === "hoodie") return <g {...common}><path d="M39 15 Q50 2 61 15 L68 25 L82 36 L75 53 L68 48 L72 91 H28 L32 48 L25 53 L18 36 L32 25 Z" /><path d="M39 15 Q50 31 61 15 M43 26 L40 43 M57 26 L60 43 M42 58 Q50 64 58 58 L58 91 H42 Z" fill="none" /><path d="M42 58 Q50 64 58 58 M50 65 V73 M42 91 H58" fill="none" stroke="#aeb5c0" strokeWidth=".55" /></g>;
  if (kind === "jersey") return <g {...common}><path d="M38 13 Q50 23 62 13 L72 23 L87 34 L78 56 L67 49 L71 91 H29 L33 49 L22 56 L13 34 L28 23 Z" /><path d="M38 13 Q50 26 62 13 M30 25 L39 38 M70 25 L61 38 M50 39 V91" fill="none" stroke="#aeb5c0" strokeWidth=".7" /><path d="M42 55 H58 V75 H42 Z" fill="none" stroke="#aeb5c0" strokeWidth=".55" /></g>;
  if (kind === "jacket") return <g {...common}><path d="M38 13 Q50 23 62 13 L70 24 L84 36 L76 54 L67 48 L71 91 H29 L33 48 L24 54 L16 36 L30 24 Z" /><path d="M38 13 L45 27 L50 23 L55 27 L62 13 M50 23 V91 M35 58 H46 M54 58 H65 M42 15 L46 27 M58 15 L54 27" fill="none" stroke="#aeb5c0" strokeWidth=".7" /><circle cx="52" cy="38" r=".8" fill="#8b929c"/><circle cx="52" cy="50" r=".8" fill="#8b929c"/><circle cx="52" cy="62" r=".8" fill="#8b929c"/></g>;
  if (kind === "polo") return <g {...common}><path d="M38 13 Q50 23 62 13 L70 24 L84 36 L76 54 L67 48 L71 91 H29 L33 48 L24 54 L16 36 L30 24 Z" /><path d="M38 13 L45 28 L50 23 L55 28 L62 13 M50 23 V39 M46 31 L50 39 L54 31" fill="none" stroke="#aeb5c0" strokeWidth=".7" /><circle cx="52" cy="33" r=".65" fill="#8b929c"/></g>;
  return <g {...common}><path d="M38 13 Q50 23 62 13 L70 24 L84 36 L76 54 L67 48 L71 91 H29 L33 48 L24 54 L16 36 L30 24 Z" /><path d={back ? "M38 13 Q50 23 62 13 M50 23 V91" : "M38 13 Q50 23 62 13 M50 23 V91 M42 15 Q50 29 58 15"} fill="none" stroke="#aeb5c0" strokeWidth=".7" /></g>;
}

const starterPanels: MockupPanelDraft[] = ["Front Body", "Back Body", "Left Sleeve", "Right Sleeve", "Collar"].map((name, index) => ({
  id: `draft-${index + 1}`, name, x: 5 + (index % 3) * 32, y: 5 + Math.floor(index / 3) * 32,
  width: 27, height: 27, shape: "rounded" as MockupPanelShape, visible: true,
  color: ["#91a9ff", "#80cdb9", "#e5b66d", "#d99ac8", "#8db9df"][index]!,
}));

export default function MockupsPage() {
  const router = useRouter();
  const [items, setItems] = useState<MockupTemplate[] | null>(null);
  const [form, setForm] = useState(starter);
  const [panels, setPanels] = useState<MockupPanelDraft[]>(starterPanels);
  const [viewLayouts, setViewLayouts] = useState<Record<string, MockupPanelDraft[]>>({ Front: starterPanels.map((panel) => ({ ...panel })), Back: starterPanels.map((panel) => ({ ...panel })) });
  const [viewImages, setViewImages] = useState<Record<string, string>>({});
  const [selectedPanel, setSelectedPanel] = useState(0);
  const [activeView, setActiveView] = useState("Front");
  const [newPanelName, setNewPanelName] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [gesture, setGesture] = useState<{ index: number; mode: "move" | "resize"; startX: number; startY: number; x: number; y: number; width: number; height: number } | null>(null);

  const refresh = useCallback(() => {
    listMockups().then(setItems).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load your mockups."));
  }, []);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const categories = useMemo(() => ["All categories", ...Array.from(new Set((items ?? []).map((item) => item.category))).sort()], [items]);
  const visibleItems = (items ?? []).filter((item) => categoryFilter === "All categories" || item.category === categoryFilter);
  const availableViews = form.views.split("\n").map((value) => value.trim()).filter(Boolean);
  const currentView = availableViews.includes(activeView) ? activeView : availableViews[0] ?? "Front";
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const switchView = (nextView: string) => {
    if (nextView === currentView) return;
    const savedCurrent = panels.map((panel) => ({ ...panel }));
    const nextPanels = (viewLayouts[nextView] ?? savedCurrent).map((panel) => ({ ...panel }));
    setViewLayouts((current) => ({ ...current, [currentView]: savedCurrent, [nextView]: nextPanels }));
    setPanels(nextPanels);
    setSelectedPanel(0);
    setGesture(null);
    setActiveView(nextView);
  };
  const updatePanel = (index: number, patch: Partial<MockupPanelLayout> & { name?: string }) => {
    setPanels((current) => current.map((panel, panelIndex) => {
      if (panelIndex !== index) return panel;
      const next = { ...panel, ...patch };
      next.x = Math.max(0, Math.min(next.x, 100 - next.width));
      next.y = Math.max(0, Math.min(next.y, 100 - next.height));
      next.width = Math.max(5, Math.min(next.width, 100 - next.x));
      next.height = Math.max(5, Math.min(next.height, 100 - next.y));
      return next;
    }));
  };
  const addPanel = () => {
    if (!newPanelName.trim() || panels.length >= 40) return;
    const index = panels.length;
    setPanels((current) => [...current, {
      id: `draft-${Date.now()}`, name: newPanelName.trim().slice(0, 60),
      x: 8 + (index % 3) * 30, y: 8 + (Math.floor(index / 3) % 3) * 30,
      width: 24, height: 24, shape: "rounded", visible: true, color: ["#91a9ff", "#80cdb9", "#e5b66d", "#d99ac8"][index % 4]!,
    }]);
    setSelectedPanel(index); setNewPanelName("");
  };
  const removePanel = (index: number) => {
    if (panels.length <= 1) return;
    setPanels((current) => current.filter((_, i) => i !== index));
    setSelectedPanel((current) => Math.max(0, current > index ? current - 1 : Math.min(current, panels.length - 2)));
  };

  async function saveTemplate(event: React.FormEvent) {
    event.preventDefault(); setError(null);
    const input = {
      name: form.name, category: form.category, description: form.description, garmentColor: form.garmentColor,
      width: Number(form.width), height: Number(form.height), unit: form.unit, dpi: Number(form.dpi),
      views: form.views.split("\n").map((value) => value.trim()).filter(Boolean),
      panelNames: panels.map((panel) => panel.name ?? "Design area"),
      panelLayouts: panels.map(({ x, y, width, height, shape, color, visible }) => ({ x, y, width, height, shape, color, visible })),
      viewImages: Object.fromEntries(availableViews.filter((view) => viewImages[view]).map((view) => [view, viewImages[view]!])),
      viewLayouts: Object.fromEntries(availableViews.map((view) => {
        const viewPanels = (view === currentView ? panels : viewLayouts[view] ?? panels).map((panel) => ({ ...panel }));
        return [view, {
          panelNames: viewPanels.map((panel) => panel.name),
          panelLayouts: viewPanels.map(({ x, y, width, height, shape, color, visible }) => ({ x, y, width, height, shape, color, visible })),
        }];
      })),
    };
    const errors = validateMockupInput(input);
    if (errors.length) { setError(errors.join(" ")); return; }
    setBusy(true);
    try {
      if (editingId) await updateMockup(editingId, input);
      else await createMockup(input);
      setForm(starter); setPanels(starterPanels); setViewLayouts({ Front: starterPanels.map((panel) => ({ ...panel })), Back: starterPanels.map((panel) => ({ ...panel })) }); setViewImages({}); setSelectedPanel(0); setActiveView("Front"); setEditingId(null); setExpanded(false); refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this mockup.");
    } finally { setBusy(false); }
  }

  function editTemplate(template: MockupTemplate) {
    setError(null);
    setEditingId(template.id);
    setForm({
      name: template.name, category: template.category, description: template.description, garmentColor: template.garmentColor ?? "#f7f7f2",
      width: String(template.width), height: String(template.height), unit: template.unit,
      dpi: String(template.dpi), views: template.views.join("\n"),
    });
    const legacyPanels = template.panels.map((panel) => ({
      id: panel.id, name: panel.name, x: panel.x, y: panel.y,
      width: panel.layoutWidth, height: panel.layoutHeight, shape: panel.shape, color: panel.color, visible: panel.visible ?? true,
    }));
    const restoredLayouts = Object.fromEntries(template.views.map((view) => {
      const saved = template.viewLayouts?.[view];
      const source = saved?.length ? saved : template.panels;
      return [view, source.map((panel) => ({
        id: panel.id, name: panel.name, x: panel.x, y: panel.y,
        width: panel.layoutWidth, height: panel.layoutHeight, shape: panel.shape, color: panel.color, visible: panel.visible ?? true,
      }))];
    }));
    setViewLayouts(restoredLayouts);
    setViewImages({ ...(template.viewImages ?? {}) });
    setPanels(restoredLayouts[template.views[0] ?? "Front"] ?? legacyPanels);
    setSelectedPanel(0);
    setActiveView(template.views[0] ?? "Front");
    setNewPanelName("");
    setExpanded(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(starter);
    setPanels(starterPanels);
    setViewLayouts({ Front: starterPanels.map((panel) => ({ ...panel })), Back: starterPanels.map((panel) => ({ ...panel })) });
    setViewImages({});
    setSelectedPanel(0);
    setActiveView("Front");
    setError(null);
  }

  async function createProjectFromTemplate(template: MockupTemplate) {
    setBusy(true); setError(null);
    try {
      const project = await createProject({ name: template.name, width: template.width, height: template.height, unit: template.unit, dpi: template.dpi });
      const document = await getProjectDocument(project.id);
      if (!document) throw new Error("The new project could not be loaded.");
      const panelsForProject = template.panels.map((panel, index) => createGarmentPanel(panel.name, "custom", Date.now() + index));
      const layoutsByView = template.viewLayouts ?? Object.fromEntries(template.views.map((view) => [view, template.panels]));
      const mockupGuides = template.views.flatMap((view) =>
        (layoutsByView[view] ?? template.panels).filter((panel) => panel.visible !== false).map((panel) => ({
          id: panel.id, name: panel.name, mockupView: view,
          x: (panel.x / 100) * document.pixelWidth,
          y: (panel.y / 100) * document.pixelHeight,
          width: (panel.layoutWidth / 100) * document.pixelWidth,
          height: (panel.layoutHeight / 100) * document.pixelHeight,
          shape: panel.shape, color: panel.color,
        })),
      );
      const nextDocument = { ...document, panels: panelsForProject, activePanelId: panelsForProject[0]?.id ?? null, mockupGuides, mockup: { templateId: template.id, category: template.category, garmentColor: template.garmentColor ?? "#f7f7f2", views: [...template.views], viewImages: { ...(template.viewImages ?? {}) } } };
      await saveProjectDocument(project.id, nextDocument);
      useWorkspace.getState().openDocument({ id: project.id, name: project.name, width: project.width, height: project.height, unit: project.unit });
      router.push("/editor/" + project.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create a project from this mockup.");
      setBusy(false);
    }
  }

  async function removeTemplate(template: MockupTemplate) {
    if (!window.confirm(`Delete the "${template.name}" mockup? Existing projects created from it will not be affected.`)) return;
    try { await deleteMockup(template.id); refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this mockup."); }
  }

  const active = panels[selectedPanel];
  return (
    <div className="mx-auto min-h-full max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Your reusable foundations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Mockup Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Build a visual design foundation for any product category. Arrange your own panels, shapes, and views, then reuse the layout in new projects.</p></div>
        <Link href="/" className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm hover:bg-raised">Back to projects</Link>
      </header>

      <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-panel">
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left sm:px-5">
          <span><span className="block font-semibold">{editingId ? "Edit saved mockup" : "Visual mockup builder"}</span><span className="mt-0.5 block text-xs text-muted">Add design areas, select their shape, and arrange them on your canvas.</span></span>
          <span aria-hidden="true" className="text-xl text-accent">{expanded ? "−" : "+"}</span>
        </button>
        {expanded && <form onSubmit={saveTemplate} className="border-t border-line p-4 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,1.1fr)]">
            <div className="grid content-start gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Mockup name<input required maxLength={80} className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Performance jersey layout" /></label>
              <label className="text-sm font-medium">Category<input required list="mockup-categories" maxLength={60} className={inputClass} value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Choose or type your own" /><datalist id="mockup-categories">{MOCKUP_CATEGORY_SUGGESTIONS.map((category) => <option key={category} value={category} />)}</datalist></label>
              <label className="text-sm font-medium">Blank garment color<input aria-label="Blank garment base color" type="color" className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-line bg-raised p-1" value={form.garmentColor} onChange={(e) => set("garmentColor", e.target.value)} /><span className="mt-1 block text-xs font-normal text-muted">Start with white, or choose a base color.</span></label>
              <label className="text-sm font-medium sm:col-span-2">Description <span className="font-normal text-muted">(optional)</span><input maxLength={500} className={inputClass} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What is this mockup intended for?" /></label>
              <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                <label className="text-sm font-medium">Canvas width<input required type="number" min="1" max="20000" className={inputClass} value={form.width} onChange={(e) => set("width", e.target.value)} /></label>
                <label className="text-sm font-medium">Canvas height<input required type="number" min="1" max="20000" className={inputClass} value={form.height} onChange={(e) => set("height", e.target.value)} /></label>
                <label className="text-sm font-medium">Unit<select className={inputClass} value={form.unit} onChange={(e) => set("unit", e.target.value as Unit)}><option value="px">Pixels</option><option value="mm">Millimeters</option><option value="cm">Centimeters</option><option value="in">Inches</option></select></label>
                <label className="text-sm font-medium">Resolution (DPI)<input required type="number" min="72" max="1200" className={inputClass} value={form.dpi} onChange={(e) => set("dpi", e.target.value)} /></label>
              </div>
              <label className="text-sm font-medium sm:col-span-2">Views <span className="font-normal text-muted">— one per line</span><textarea required rows={2} className={inputClass} value={form.views} onChange={(e) => set("views", e.target.value)} placeholder={"Front\nBack\nSide"} /></label>
            </div>

            <div className="rounded-xl border border-line bg-app p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Garment layout · {currentView}</h2><p className="text-xs text-muted">Choose a view, then drag or resize its design areas.</p></div><span className="rounded-full bg-raised px-2 py-1 text-xs text-muted">{panels.length} areas</span></div>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Garment view">{availableViews.map((view) => <button key={view} type="button" aria-pressed={currentView === view} onClick={() => switchView(view)} className={`min-h-8 rounded-full border px-3 text-xs ${currentView === view ? "border-accent bg-accent/15 text-ink" : "border-line text-muted hover:bg-raised"}`}>{view}</button>)}</div><div className="mt-3 rounded-lg border border-line bg-panel p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Garment base · {currentView}</p><p className="text-xs text-muted">Upload the actual blank product photo or render for this view. PNG, JPEG, or WebP · max 9 MB.</p></div>{viewImages[currentView] && <button type="button" onClick={() => setViewImages((current) => { const next = { ...current }; delete next[currentView]; return next; })} className="text-xs text-[var(--hb-danger)]">Remove image</button>}</div><label className="mt-2 inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-line px-3 text-xs font-medium hover:bg-raised"> {viewImages[currentView] ? "Replace garment image" : "Upload blank garment image"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ""; if (!file) return; if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 9 * 1024 * 1024) { setError("Choose a PNG, JPEG, or WebP garment image under 9 MB."); return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setViewImages((current) => ({ ...current, [currentView]: reader.result as string })); }; reader.onerror = () => setError("Could not read that garment image."); reader.readAsDataURL(file); }} /></label><span className="ml-2 text-xs text-muted">{viewImages[currentView] ? "Custom garment base active" : "Using category illustration"}</span></div><svg viewBox="0 0 100 100" role="group" aria-label={"Mockup canvas showing " + currentView + " view"} onPointerMove={(event) => {
                if (!gesture) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                const dx = ((event.clientX - gesture.startX) / bounds.width) * 100;
                const dy = ((event.clientY - gesture.startY) / bounds.height) * 100;
                if (gesture.mode === "move") updatePanel(gesture.index, { x: gesture.x + dx, y: gesture.y + dy });
                else updatePanel(gesture.index, { width: gesture.width + dx, height: gesture.height + dy });
              }} onPointerUp={() => setGesture(null)} onPointerCancel={() => setGesture(null)} className="mt-3 max-h-[420px] w-full touch-none rounded-lg border border-line bg-[#15171b]">
                <defs><pattern id="mockup-grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M 5 0 L 0 0 0 5" fill="none" stroke="#ffffff" strokeOpacity=".07" strokeWidth=".15" /></pattern></defs>
                <rect width="100" height="100" fill="url(#mockup-grid)" />{viewImages[currentView] ? <image href={viewImages[currentView]} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet" /> : <GarmentSilhouette category={form.category} view={currentView} garmentColor={form.garmentColor} />}
                {panels.map((panel, index) => {
                  if (!panel.visible) return null;
                  const common = { fill: panel.color, fillOpacity: selectedPanel === index ? 0.8 : 0.42, stroke: selectedPanel === index ? "#ffffff" : panel.color, strokeWidth: selectedPanel === index ? 0.9 : 0.35 };
                  return <g key={panel.id ?? index} role="button" tabIndex={0} aria-label={"Select and drag " + (panel.name ?? "design area")} aria-pressed={selectedPanel === index} onClick={() => setSelectedPanel(index)} onPointerDown={(event) => {
                    if ((event.target as SVGElement).dataset.resizeHandle) return;
                    event.preventDefault(); setSelectedPanel(index);
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setGesture({ index, mode: "move", startX: event.clientX, startY: event.clientY, x: panel.x, y: panel.y, width: panel.width, height: panel.height });
                  }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedPanel(index); } }} className="cursor-move">
                    {panel.shape === "ellipse" ? <ellipse cx={panel.x + panel.width / 2} cy={panel.y + panel.height / 2} rx={panel.width / 2} ry={panel.height / 2} {...common} /> : panel.shape === "diamond" ? <polygon points={`${panel.x + panel.width / 2},${panel.y} ${panel.x + panel.width},${panel.y + panel.height / 2} ${panel.x + panel.width / 2},${panel.y + panel.height} ${panel.x},${panel.y + panel.height / 2}`} {...common} /> : <rect x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx={panel.shape === "rounded" ? 2 : 0} {...common} />}
                    <text x={panel.x + panel.width / 2} y={panel.y + panel.height / 2} fill="#111827" fontSize="3.1" textAnchor="middle" dominantBaseline="middle" pointerEvents="none">{(panel.name ?? "Area").slice(0, 15)}</text>
                    {selectedPanel === index ? <circle data-resize-handle="true" cx={panel.x + panel.width} cy={panel.y + panel.height} r="2.2" fill="#ffffff" stroke="#111827" strokeWidth=".7" className="cursor-nwse-resize" onPointerDown={(event) => {
                      event.preventDefault(); event.stopPropagation();
                      event.currentTarget.ownerSVGElement!.setPointerCapture(event.pointerId);
                      setGesture({ index, mode: "resize", startX: event.clientX, startY: event.clientY, x: panel.x, y: panel.y, width: panel.width, height: panel.height });
                    }} /> : null}
                  </g>;
                })}
              </svg>
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Select design area">
                {panels.map((panel, index) => <button key={panel.id ?? index} type="button" aria-pressed={selectedPanel === index} onClick={() => setSelectedPanel(index)} className={`min-h-9 rounded-full border px-3 text-xs ${selectedPanel === index ? "border-accent bg-accent/15 text-ink" : "border-line text-muted hover:bg-raised"}`}>{panel.name ?? "Design area"}{panel.visible ? "" : " · hidden"}</button>)}
              </div>
              {active && <div className="mt-4 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Edit selected area</h3><button type="button" disabled={panels.length <= 1} onClick={() => removePanel(selectedPanel)} className="text-xs text-[var(--hb-danger)] disabled:opacity-40">Remove area</button></div>
                <label className="mt-3 block text-xs font-medium">Area name<input className={inputClass} maxLength={60} value={active.name ?? ""} onChange={(e) => updatePanel(selectedPanel, { name: e.target.value })} /></label>
                <button type="button" aria-pressed={active.visible} onClick={() => updatePanel(selectedPanel, { visible: !active.visible })} className="mt-3 min-h-9 rounded-lg border border-line px-3 text-xs hover:bg-raised">{active.visible ? "Hide this area in this view" : "Show this area in this view"}</button>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {(["x", "y", "width", "height"] as const).map((key) => <label key={key} className="text-xs font-medium capitalize">{key} · %<input type="number" min={key === "width" || key === "height" ? 5 : 0} max="100" className={inputClass} value={Math.round(active[key])} onChange={(e) => updatePanel(selectedPanel, { [key]: Number(e.target.value) })} /></label>)}
                  <label className="text-xs font-medium">Shape<select className={inputClass} value={active.shape} onChange={(e) => updatePanel(selectedPanel, { shape: e.target.value as MockupPanelShape })}><option value="rectangle">Rectangle</option><option value="rounded">Rounded</option><option value="ellipse">Ellipse</option><option value="diamond">Diamond</option></select></label>
                  <label className="text-xs font-medium">Area color<input type="color" className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-line bg-raised p-1" value={active.color} onChange={(e) => updatePanel(selectedPanel, { color: e.target.value })} /></label>
                </div>
              </div>}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <input aria-label="New design area name" maxLength={60} className="min-h-10 min-w-0 flex-1 rounded-lg border border-line bg-raised px-3 text-sm text-ink" value={newPanelName} onChange={(e) => setNewPanelName(e.target.value)} placeholder="Add a design area…" />
                <button type="button" disabled={!newPanelName.trim() || panels.length >= 40} onClick={addPanel} className="min-h-10 rounded-lg border border-line px-4 text-sm font-medium hover:bg-raised disabled:opacity-40">Add area</button>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="max-w-2xl text-xs leading-5 text-muted">Your design areas are layout guides over a category-based garment illustration. Views are reusable presentation views, not production sewing patterns.</p>
            <div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className="min-h-11 rounded-full bg-accent px-5 font-semibold text-[var(--hb-accent-ink)] disabled:opacity-50">{busy ? "Saving…" : editingId ? "Save changes" : "Save reusable mockup"}</button>{editingId && <button type="button" onClick={cancelEditing} disabled={busy} className="min-h-11 rounded-full border border-line px-5 text-sm hover:bg-raised">Cancel edit</button>}</div>
          </div>
        </form>}
      </section>

      {error && <p role="alert" className="mt-4 rounded-xl border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-4 py-3 text-sm text-[var(--hb-danger)]">{error}</p>}

      <section className="mt-9" aria-labelledby="saved-mockups-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="saved-mockups-heading" className="text-xl font-semibold">Your mockup library</h2><p className="mt-1 text-sm text-muted">Reusable visual layouts you have created.</p></div><label className="text-xs text-muted">Filter category<select aria-label="Filter mockups by category" className="ml-2 min-h-9 rounded-lg border border-line bg-raised px-2 text-sm text-ink" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label></div>
        {items === null ? <p role="status" className="mt-4 rounded-xl border border-line bg-panel p-6 text-sm text-muted">Loading your mockups…</p> : visibleItems.length === 0 ? <div className="mt-4 rounded-2xl border border-dashed border-line bg-panel px-5 py-10 text-center"><h3 className="font-semibold">No mockups in this view yet</h3><p className="mt-1 text-sm text-muted">Create one above. Add and arrange the areas that make sense for your product.</p></div> : <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleItems.map((template) => <article key={template.id} className="rounded-2xl border border-line bg-panel p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-accent">{template.category}</p><h3 className="mt-1 truncate font-semibold">{template.name}</h3><p className="mt-1 text-xs leading-5 text-muted">{template.description || "Custom reusable visual layout"}</p></div><span aria-hidden="true" className="rounded-lg bg-raised px-2 py-1 text-lg">✳</span></div><div className="mt-4 overflow-hidden rounded-lg border border-line bg-[#15171b]"><svg viewBox="0 0 100 100" className="max-h-36 w-full" aria-hidden="true">{template.viewImages?.[template.views[0] ?? "Front"] ? <image href={template.viewImages[template.views[0] ?? "Front"]} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet" /> : <GarmentSilhouette category={template.category} view={template.views[0] ?? "Front"} garmentColor={template.garmentColor ?? "#f7f7f2"} />}{(template.viewLayouts?.[template.views[0] ?? "Front"] ?? template.panels).filter((panel) => panel.visible !== false).map((panel) => <rect key={panel.id} x={panel.x ?? 5} y={panel.y ?? 5} width={panel.layoutWidth && panel.layoutWidth > 0 ? panel.layoutWidth : 25} height={panel.layoutHeight && panel.layoutHeight > 0 ? panel.layoutHeight : 25} rx="1.5" fill={panel.color ?? "#91a9ff"} fillOpacity=".65" />)}</svg></div><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-app p-2"><p className="text-[10px] uppercase tracking-wider text-muted">Canvas</p><p className="mt-1 text-sm font-medium">{template.width} × {template.height} {template.unit}</p></div><div className="rounded-lg bg-app p-2"><p className="text-[10px] uppercase tracking-wider text-muted">Setup</p><p className="mt-1 text-sm font-medium">{template.views.length} views · {(template.viewLayouts?.[template.views[0] ?? "Front"] ?? template.panels).length} areas on first view</p></div></div><div className="mt-4 flex gap-2"><button type="button" disabled={busy} onClick={() => void createProjectFromTemplate(template)} className="min-h-10 flex-1 rounded-full bg-accent px-3 text-xs font-semibold text-[var(--hb-accent-ink)] disabled:opacity-50">Use mockup</button><button type="button" onClick={() => editTemplate(template)} className="min-h-10 rounded-full border border-line px-3 text-xs text-muted hover:bg-raised">Edit</button><button type="button" onClick={() => void removeTemplate(template)} aria-label={"Delete " + template.name} className="min-h-10 rounded-full border border-line px-3 text-xs text-muted hover:border-[var(--hb-danger)]/60 hover:text-[var(--hb-danger)]">Delete</button></div></article>)}</div>}
      </section>
    </div>
  );
}
