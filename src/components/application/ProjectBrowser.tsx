"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { deleteProject, listProjects } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { ProjectRecord } from "@/types/project";

export function ProjectBrowser() {
  const router = useRouter();
  const openDocument = useWorkspace((state) => state.openDocument);
  const setNew = useWorkspace((state) => state.setNewProjectOpen);
  const newOpen = useWorkspace((state) => state.newProjectOpen);
  const [projects, setProjects] = useState<ProjectRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setError(null);
    listProjects().then(setProjects).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "We could not load your projects.");
      setProjects([]);
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh, newOpen]);

  const openProject = (project: ProjectRecord) => {
    openDocument({ id: project.id, name: project.name, width: project.width, height: project.height, unit: project.unit });
    router.push("/editor/" + project.id);
  };

  const removeProject = async (project: ProjectRecord) => {
    try {
      await deleteProject(project.id);
      useWorkspace.getState().closeDocument(project.id);
      setConfirming(null);
      refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not delete this project.");
      setConfirming(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Your workspace</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{PRODUCT_NAME}</h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">{PRODUCT_TAGLINE} Start with a project or prepare artwork in Image Lab.</p>
        </div>
        <button onClick={() => setNew(true)} className="min-h-11 rounded-full bg-accent px-5 py-2.5 font-semibold text-[var(--hb-accent-ink)] transition-colors duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none">New project</button>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-labelledby="quick-start-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h2 id="quick-start-heading" className="font-semibold">What would you like to do?</h2>
            <p className="mt-1 text-sm leading-5 text-muted">Choose a starting point. You can move between these tools whenever you need.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setNew(true)} className="min-h-10 rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-raised">Design a garment</button>
            <Link href="/image-lab" className="inline-flex min-h-10 items-center rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-raised">Prepare an image <span aria-hidden="true" className="ml-2">→</span></Link>
            <Link href="/mockups" className="inline-flex min-h-10 items-center rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-raised">Build a mockup <span aria-hidden="true" className="ml-2">→</span></Link>
          </div>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="projects-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="projects-heading" className="text-lg font-semibold">Your projects</h2>
            <p className="mt-1 text-sm text-muted">Projects are saved in this browser on this device.</p>
          </div>
          {projects && <span className="rounded-full bg-raised px-3 py-1 text-xs text-muted">{projects.length} {projects.length === 1 ? "project" : "projects"}</span>}
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-4 py-3 text-sm text-[var(--hb-danger)]">{error}</p>}

        {projects === null ? (
          <p role="status" aria-live="polite" className="rounded-2xl border border-line bg-panel px-4 py-8 text-center text-sm text-muted">Loading your projects…</p>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-panel px-5 py-10 text-center">
            <span aria-hidden="true" className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-raised text-2xl text-accent">＋</span>
            <h3 className="text-lg font-semibold">No projects yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Create a garment layout to start designing. You can also prepare logos, graphics, and patterns in Image Lab first.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button onClick={() => setNew(true)} className="min-h-11 rounded-full bg-accent px-5 py-2.5 font-semibold text-[var(--hb-accent-ink)]">Create your first project</button>
              <Link href="/image-lab" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 py-2.5 font-medium hover:bg-raised">Open Image Lab</Link>
            </div>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projects.map((project) => (
              <li key={project.id} className="min-w-0 rounded-2xl border border-line bg-panel p-4 transition-colors duration-200 hover:border-accent/50 motion-reduce:transition-none">
                <div className="flex items-start justify-between gap-3">
                  <button className="min-w-0 flex-1 text-left" onClick={() => openProject(project)}>
                    <span className="block truncate font-semibold">{project.name}</span>
                    <span className="mt-1 block text-xs text-muted">{project.width} × {project.height} {project.unit} · {project.dpi} DPI</span>
                    <span className="mt-2 block text-xs text-muted">Last edited {new Date(project.updatedAt).toLocaleDateString()}</span>
                  </button>
                  {confirming === project.id ? (
                    <span role="group" aria-label={"Confirm deletion of " + project.name} className="flex shrink-0 flex-col gap-2">
                      <button className="rounded-full border border-[var(--hb-danger)]/50 px-3 py-1.5 text-xs text-[var(--hb-danger)] hover:bg-[var(--hb-danger)]/10" onClick={() => void removeProject(project)}>Delete</button>
                      <button className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:bg-raised" onClick={() => setConfirming(null)}>Cancel</button>
                    </span>
                  ) : (
                    <button aria-label={"Delete " + project.name} className="min-h-9 shrink-0 rounded-full border border-line px-3 text-xs text-muted hover:border-[var(--hb-danger)]/60 hover:text-[var(--hb-danger)]" onClick={() => setConfirming(project.id)}>Delete</button>
                  )}
                </div>
                <button onClick={() => openProject(project)} className="mt-4 min-h-10 w-full rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-raised">Open project <span aria-hidden="true">→</span></button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
