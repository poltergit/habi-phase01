"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/application/Dialog";
import { validateNewDocument, type NewDocumentInput } from "@/engine/document/new-document";
import { createProject } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { Unit } from "@/types/project";

const field = "w-full rounded border border-line bg-raised px-2 py-1";

export function NewProjectDialog() {
  const router = useRouter();
  const setOpen = useWorkspace((s) => s.setNewProjectOpen);
  const openDocument = useWorkspace((s) => s.openDocument);
  const [form, setForm] = useState({ name: "Untitled", width: "1920", height: "1080", unit: "px" as Unit, dpi: "300" });
  const [errors, setErrors] = useState<Partial<Record<keyof NewDocumentInput, string>>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = validateNewDocument({
      name: form.name, unit: form.unit,
      width: Number(form.width), height: Number(form.height), dpi: Number(form.dpi),
    });
    if (!result.ok) { setErrors(result.errors); return; }
    setErrors({}); setSaveError(null); setBusy(true);
    try {
      const p = await createProject(result.value);
      openDocument({ id: p.id, name: p.name, width: p.width, height: p.height, unit: p.unit });
      setOpen(false);
      router.push(`/editor/${p.id}`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save the project.");
      setBusy(false);
    }
  }

  const err = (k: keyof NewDocumentInput) => errors[k] && <p role="alert" className="mt-1 text-xs text-[var(--hb-danger)]">{errors[k]}</p>;

  return (
    <Dialog title="New project" onClose={() => setOpen(false)}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="block">Name<input className={field} value={form.name} onChange={set("name")} autoFocus />{err("name")}</label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">Width<input className={field} inputMode="decimal" value={form.width} onChange={set("width")} />{err("width")}</label>
          <label className="block">Height<input className={field} inputMode="decimal" value={form.height} onChange={set("height")} />{err("height")}</label>
          <label className="block">Units
            <select className={field} value={form.unit} onChange={set("unit")}>
              <option value="px">Pixels</option><option value="mm">Millimeters</option>
              <option value="cm">Centimeters</option><option value="in">Inches</option>
            </select>
          </label>
          <label className="block">Resolution (DPI)<input className={field} inputMode="numeric" value={form.dpi} onChange={set("dpi")} />{err("dpi")}</label>
        </div>
        {saveError && <p role="alert" className="text-xs text-[var(--hb-danger)]">{saveError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-line px-3 py-1 hover:bg-raised">Cancel</button>
          <button type="submit" disabled={busy} className="rounded bg-accent px-3 py-1 font-medium text-[var(--hb-accent-ink)] disabled:opacity-50">Create project</button>
        </div>
      </form>
    </Dialog>
  );
}
