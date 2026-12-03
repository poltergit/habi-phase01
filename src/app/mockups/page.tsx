"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MOCKUP_CATEGORY_SUGGESTIONS, validateMockupInput, type MockupTemplate } from "@/engine/mockups/model";
import { createMockup, deleteMockup, listMockups } from "@/storage/indexeddb/mockups";
import { createProject, getProjectDocument, saveProjectDocument } from "@/storage/indexeddb/projects";
import { getProjectDocument, saveProjectDocument } from "@/storage/indexeddb/projects";
import { createGarmentPanel } from "@/engine/apparel/garment-panels";
import { useWorkspace } from "@/state/workspace-store";
import type { Unit } from "@/types/project";

const inputClass = "mt-1 min-h-10 w-full rounded-lg border border-line bg-raised px-3 py-2 text-sm text-ink";
const starter = { name: "My apparel mockup", category: "T-shirts", description: "", width: "1920", height: "1920", unit: "px" as Unit, dpi: "300", views: "Front\nBack", panels: "Front Body\nBack Body\nLeft Sleeve\nRight Sleeve\nCollar" };

export default function MockupsPage() {
  const router = useRouter();
  const [items, setItems] = useState<MockupTemplate[] | null>(null);
  const [form, setForm] = useState(starter);
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const refresh = useCallback(() => {
    listMockups().then(setItems).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load your mockups."));
  }, []);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const categories = useMemo(() => ["All categories", ...Array.from(new Set((items ?? []).map((item) => item.category))).sort()], [items]);
  const visibleItems = (items ?? []).filter((item) => categoryFilter === "All categories" || item.category === categoryFilter);
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function saveTemplate(event: React.FormEvent) {
    event.preventDefault(); setError(null);
    const input = {
      name: form.name, category: form.category, description: form.description,
      width: Number(form.width), height: Number(form.height), unit: form.unit, dpi: Number(form.dpi),
      views: form.views.split("\n").map((value) => value.trim()).filter(Boolean),
      panelNames: form.panels.split("\n").map((value) => value.trim()).filter(Boolean),
    };
    const errors = validateMockupInput(input);
    if (errors.length) { setError(errors.join(" ")); return; }
    setBusy(true);
    try {
      await createMockup(input);
      setForm(starter); setExpanded(false); refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this mockup.");
    } finally { setBusy(false); }
  }

  async function createProjectFromTemplate(template: MockupTemplate) {
    setBusy(true); setError(null);
    try {
      const project = await createProject({
        name: template.name, width: template.width, height: template.height, unit: template.unit, dpi: template.dpi,
      });
      const document = createDocument({
        name: project.name, width: project.width, height: project.height, unit: project.unit, dpi: project.dpi,
      }, { id: project.id, now: project.createdAt });
      const panels = template.panels.map((panel, index) => createGarmentPanel(panel.name, "custom", Date.now() + index));
      const nextDocument = { ...document, panels, activePanelId: panels[0]?.id ?? null };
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

  return (
    <div className="mx-auto min-h-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Your reusable foundations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Mockup Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Build your own mockups for any apparel category. Define the canvas, views, and panels once, then reuse that setup whenever you start a design.</p></div>
        <Link href="/" className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm hover:bg-raised">Back to projects</Link>
      </header>

      <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-panel">
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left sm:px-5">
          <span><span className="block font-semibold">Create your own mockup</span><span className="mt-0.5 block text-xs text-muted">Choose any category—even one not listed here.</span></span>
          <span aria-hidden="true" className="text-xl text-accent">{expanded ? "−" : "+"}</span>
        </button>
        {expanded && <form onSubmit={saveTemplate} className="grid gap-4 border-t border-line p-4 sm:grid-cols-2 sm:p-5">
          <label className="text-sm font-medium">Mockup name<input required maxLength={80} className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Performance jersey layout" /></label>
          <label className="text-sm font-medium">Category<input required list="mockup-categories" maxLength={60} className={inputClass} value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Choose or type your own" /><datalist id="mockup-categories">{MOCKUP_CATEGORY_SUGGESTIONS.map((category) => <option key={category} value={category} />)}</datalist></label>
          <label className="text-sm font-medium sm:col-span-2">Description <span className="font-normal text-muted">(optional)</span><input maxLength={500} className={inputClass} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What is this mockup intended for?" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">Canvas width<input required type="number" min="1" max="20000" className={inputClass} value={form.width} onChange={(e) => set("width", e.target.value)} /></label>
            <label className="text-sm font-medium">Canvas height<input required type="number" min="1" max="20000" className={inputClass} value={form.height} onChange={(e) => set("height", e.target.value)} /></label>
            <label className="text-sm font-medium">Unit<select className={inputClass} value={form.unit} onChange={(e) => set("unit", e.target.value)}><option value="px">Pixels</option><option value="mm">Millimeters</option><option value="cm">Centimeters</option><option value="in">Inches</option></select></label>
            <label className="text-sm font-medium">Resolution (DPI)<input required type="number" min="72" max="1200" className={inputClass} value={form.dpi} onChange={(e) => set("dpi", e.target.value)} /></label>
          </div>
          <div className="space-y-3">
            <label className="block text-sm font-medium">Views <span className="font-normal text-muted">— one per line</span><textarea required rows={3} className={inputClass} value={form.views} onChange={(e) => set("views", e.target.value)} placeholder={"Front\nBack\nSide"} /></label>
            <label className="block text-sm font-medium">Panels / design areas <span className="font-normal text-muted">— one per line</span><textarea required rows={5} className={inputClass} value={form.panels} onChange={(e) => set("panels", e.target.value)} placeholder={"Front Body\nBack Body\nSleeves\nCollar"} /></label>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="max-w-xl text-xs leading-5 text-muted">Mockups are saved locally in this browser. Dimensions are your canvas setup—not inferred garment measurements or a production pattern.</p>
            <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-accent px-5 font-semibold text-[var(--hb-accent-ink)] disabled:opacity-50">{busy ? "Saving…" : "Save reusable mockup"}</button>
          </div>
        </form>}
      </section>

      {error && <p role="alert" className="mt-4 rounded-xl border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-4 py-3 text-sm text-[var(--hb-danger)]">{error}</p>}

      <section className="mt-9" aria-labelledby="saved-mockups-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="saved-mockups-heading" className="text-xl font-semibold">Your mockup library</h2><p className="mt-1 text-sm text-muted">Reusable layouts you have created.</p></div><label className="text-xs text-muted">Filter category<select aria-label="Filter mockups by category" className="ml-2 min-h-9 rounded-lg border border-line bg-raised px-2 text-sm text-ink" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label></div>
        {items === null ? <p role="status" className="mt-4 rounded-xl border border-line bg-panel p-6 text-sm text-muted">Loading your mockups…</p> : visibleItems.length === 0 ? <div className="mt-4 rounded-2xl border border-dashed border-line bg-panel px-5 py-10 text-center"><h3 className="font-semibold">No mockups in this view yet</h3><p className="mt-1 text-sm text-muted">Create one above. You can define any category, views, and panel names.</p></div> : <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleItems.map((template) => <article key={template.id} className="rounded-2xl border border-line bg-panel p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-accent">{template.category}</p><h3 className="mt-1 truncate font-semibold">{template.name}</h3><p className="mt-1 text-xs leading-5 text-muted">{template.description || "Custom reusable apparel layout"}</p></div><span aria-hidden="true" className="rounded-lg bg-raised px-2 py-1 text-lg">✳</span></div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg bg-app p-2"><p className="text-[10px] uppercase tracking-wider text-muted">Canvas</p><p className="mt-1 text-sm font-medium">{template.width} × {template.height} {template.unit}</p></div><div className="rounded-lg bg-app p-2"><p className="text-[10px] uppercase tracking-wider text-muted">Setup</p><p className="mt-1 text-sm font-medium">{template.views.length} views · {template.panels.length} panels</p></div></div><div className="mt-3 flex flex-wrap gap-1">{template.views.map((view) => <span key={view} className="rounded-full border border-line px-2 py-1 text-[10px] text-muted">{view}</span>)}</div><div className="mt-4 flex gap-2"><button type="button" disabled={busy} onClick={() => void createProjectFromTemplate(template)} className="min-h-10 flex-1 rounded-full bg-accent px-3 text-xs font-semibold text-[var(--hb-accent-ink)] disabled:opacity-50">Use mockup</button><button type="button" onClick={() => void removeTemplate(template)} aria-label={"Delete " + template.name} className="min-h-10 rounded-full border border-line px-3 text-xs text-muted hover:border-[var(--hb-danger)]/60 hover:text-[var(--hb-danger)]">Delete</button></div></article>)}</div>}
      </section>
    </div>
  );
}
