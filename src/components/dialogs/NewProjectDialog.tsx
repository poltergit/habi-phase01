"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/application/Dialog";
import { validateNewDocument, type NewDocumentInput } from "@/engine/document/new-document";
import { createProject } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { Unit } from "@/types/project";

const field = "mt-1 w-full min-h-11 rounded-lg border border-line bg-raised px-3 py-2 text-sm outline-none transition focus:border-accent";
const PRESETS = [
  { id: "graphic", name: "Graphic design", detail: "General canvas", width: "1920", height: "1080", unit: "px" as Unit, dpi: "150" },
  { id: "logo", name: "Logo & icon", detail: "Square artwork", width: "1600", height: "1600", unit: "px" as Unit, dpi: "300" },
  { id: "poster", name: "Poster · A3", detail: "297 × 420 mm", width: "297", height: "420", unit: "mm" as Unit, dpi: "300" },
  { id: "flyer", name: "Flyer · A5", detail: "148 × 210 mm", width: "148", height: "210", unit: "mm" as Unit, dpi: "300" },
  { id: "social", name: "Social post", detail: "Square · 1080 px", width: "1080", height: "1080", unit: "px" as Unit, dpi: "72" },
  { id: "story", name: "Story / reel", detail: "Vertical · 1080 px", width: "1080", height: "1920", unit: "px" as Unit, dpi: "72" },
  { id: "screen", name: "Screen / presentation", detail: "Widescreen · 16:9", width: "1920", height: "1080", unit: "px" as Unit, dpi: "72" },
  { id: "web", name: "Website visual", detail: "Desktop artboard", width: "1440", height: "900", unit: "px" as Unit, dpi: "72" },
  { id: "apparel", name: "Apparel artwork", detail: "Starter canvas · verify print specs", width: "3000", height: "4000", unit: "px" as Unit, dpi: "300" },
  { id: "large", name: "Large-format print", detail: "Starter canvas · confirm supplier specs", width: "36", height: "24", unit: "in" as Unit, dpi: "100" },
  { id: "custom", name: "Custom size", detail: "Set your own dimensions", width: "1920", height: "1080", unit: "px" as Unit, dpi: "300" },
] as const;

export function NewProjectDialog() {
  const router = useRouter();
  const setOpen = useWorkspace((s) => s.setNewProjectOpen);
  const openDocument = useWorkspace((s) => s.openDocument);
  const requestedPreset = useWorkspace((s) => s.newProjectPreset);
  const [presetId, setPresetId] = useState<string>(requestedPreset ?? "graphic");
  const [form, setForm] = useState({ name: "Untitled design", width: "1920", height: "1080", unit: "px" as Unit, dpi: "150" });
  const [errors, setErrors] = useState<Partial<Record<keyof NewDocumentInput, string>>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0]!;

  const choosePreset = (id: string) => {
    setPresetId(id);
    const next = PRESETS.find((item) => item.id === id);
    if (next) setForm((current) => ({ ...current, width: next.width, height: next.height, unit: next.unit, dpi: next.dpi }));
  };
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (key === "width" || key === "height" || key === "unit" || key === "dpi") setPresetId("custom");
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const result = validateNewDocument({ name: form.name, unit: form.unit, width: Number(form.width), height: Number(form.height), dpi: Number(form.dpi) });
    if (!result.ok) { setErrors(result.errors); return; }
    setErrors({}); setSaveError(null); setBusy(true);
    try {
      const project = await createProject(result.value);
      openDocument({ id: project.id, name: project.name, width: project.width, height: project.height, unit: project.unit });
      setOpen(false);
      router.push(`/editor/${project.id}`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the project.");
      setBusy(false);
    }
  }

  const error = (key: keyof NewDocumentInput) => errors[key] && <p role="alert" className="mt-1 text-xs text-[var(--hb-danger)]">{errors[key]}</p>;

  return <Dialog title="Create a new design" onClose={() => setOpen(false)}>
    <form onSubmit={submit} className="flex max-h-[78vh] flex-col gap-4 overflow-y-auto">
      <div>
        <p className="text-sm font-medium">Choose a starting size</p>
        <p className="mt-1 text-xs leading-5 text-muted">Pick a common format or customize every measurement. The same editor supports all project types.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map((item) => <button key={item.id} type="button" aria-pressed={presetId === item.id} onClick={() => choosePreset(item.id)} className="min-h-[68px] rounded-xl border border-line bg-raised/50 px-3 py-2 text-left transition hover:border-accent/60 aria-pressed:border-accent aria-pressed:bg-accent/10">
            <span className="block text-xs font-semibold">{item.name}</span><span className="mt-1 block text-[10px] leading-4 text-muted">{item.detail}</span>
          </button>)}
        </div>
      </div>
      <div className="h-px bg-line" />
      <div><label className="block text-xs font-medium text-muted" htmlFor="new-project-name">Project name</label><input id="new-project-name" aria-label="Name" className={field} value={form.name} onChange={set("name")} autoFocus maxLength={100} />{error("name")}</div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-medium text-muted" htmlFor="new-project-width">Width<input id="new-project-width" className={field} inputMode="decimal" value={form.width} onChange={set("width")} />{error("width")}</label>
        <label className="block text-xs font-medium text-muted" htmlFor="new-project-height">Height<input id="new-project-height" className={field} inputMode="decimal" value={form.height} onChange={set("height")} />{error("height")}</label>
        <label className="block text-xs font-medium text-muted" htmlFor="new-project-unit">Units<select id="new-project-unit" className={field} value={form.unit} onChange={set("unit")}><option value="px">Pixels</option><option value="mm">Millimeters</option><option value="cm">Centimeters</option><option value="in">Inches</option></select></label>
        <label className="block text-xs font-medium text-muted" htmlFor="new-project-dpi">Resolution (DPI)<input id="new-project-dpi" className={field} inputMode="numeric" value={form.dpi} onChange={set("dpi")} />{error("dpi")}</label>
      </div>
      {(presetId === "large" || presetId === "apparel") && <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-xs leading-5 text-muted">This is a convenient starting canvas, not a verified production template. Confirm final dimensions, resolution, bleed, and safe areas with your print provider or garment supplier.</p>}
      {saveError && <p role="alert" className="text-xs text-[var(--hb-danger)]">{saveError}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3"><span className="text-[11px] text-muted">Saved on this device · {preset.name}</span><div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-lg border border-line px-4 text-sm hover:bg-raised">Cancel</button>
        <button type="submit" disabled={busy} aria-label="Create project" className="min-h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-[var(--hb-accent-ink)] transition hover:brightness-110 disabled:opacity-50">{busy ? "Creating…" : "Create design"}</button>
      </div></div>
    </form>
  </Dialog>;
}
