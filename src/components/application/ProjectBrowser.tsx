"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { deleteProject, listProjects } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { ProjectRecord } from "@/types/project";

export function ProjectBrowser() {
  const router = useRouter();
  const openDocument = useWorkspace((s) => s.openDocument);
  const setNew = useWorkspace((s) => s.setNewProjectOpen);
  const newOpen = useWorkspace((s) => s.newProjectOpen);
  const [projects, setProjects] = useState<ProjectRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const refresh = useCallback(() => {
    listProjects().then(setProjects).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load projects."));
  }, []);
  useEffect(() => { refresh(); }, [refresh, newOpen]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{PRODUCT_NAME}</h1>
      <p className="mb-6 text-muted">{PRODUCT_TAGLINE}</p>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-medium">Projects</h2>
        <button onClick={() => setNew(true)} className="rounded bg-accent px-3 py-1 font-medium text-[var(--hb-accent-ink)]">New project</button>
      </div>
      {error && <p role="alert" className="text-[var(--hb-danger)]">{error}</p>}
      {projects?.length === 0 && <p className="text-muted">No projects yet. Create one to start designing. Projects are saved on this device.</p>}
      <ul className="flex flex-col gap-1">
        {projects?.map((p) => (
          <li key={p.id} className="flex items-center justify-between rounded border border-line bg-panel px-3 py-2">
            <button
              className="flex-1 text-left"
              onClick={() => { openDocument({ id: p.id, name: p.name, width: p.width, height: p.height, unit: p.unit }); router.push(`/editor/${p.id}`); }}
            >
              <span className="font-medium">{p.name}</span>
              <span className="ml-3 text-xs text-muted">{p.width} x {p.height} {p.unit} at {p.dpi} DPI, edited {new Date(p.updatedAt).toLocaleDateString()}</span>
            </button>
            {confirming === p.id ? (
              <span className="flex gap-2">
                <button className="text-[var(--hb-danger)]" onClick={async () => { await deleteProject(p.id); useWorkspace.getState().closeDocument(p.id); setConfirming(null); refresh(); }}>Delete {p.name}</button>
                <button className="text-muted" onClick={() => setConfirming(null)}>Keep</button>
              </span>
            ) : (
              <button aria-label={`Delete ${p.name}`} className="text-muted hover:text-ink" onClick={() => setConfirming(p.id)}>Delete</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
