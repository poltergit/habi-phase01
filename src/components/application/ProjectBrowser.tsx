"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/brand";
import { deleteProject, listProjects } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { ProjectRecord } from "@/types/project";

const starts = [
  { title: "Graphic design", preset: "graphic", detail: "Create graphics, compositions, and visual assets.", mark: "Aa", tone: "from-indigo-500/20 to-sky-500/5" },
  { title: "Logo & identity", preset: "logo", detail: "Build wordmarks, symbols, and brand elements.", mark: "◈", tone: "from-amber-500/20 to-orange-500/5" },
  { title: "Poster & print", preset: "poster", detail: "Prepare posters, flyers, banners, and print layouts.", mark: "▤", tone: "from-emerald-500/20 to-teal-500/5" },
  { title: "Apparel design", preset: "apparel", detail: "Create garment artwork and production layouts.", mark: "✳", tone: "from-fuchsia-500/20 to-violet-500/5" },
];

export function ProjectBrowser() {
  const router = useRouter();
  const openDocument = useWorkspace((state) => state.openDocument);
  const setNew = useWorkspace((state) => state.setNewProjectOpen);
  const newOpen = useWorkspace((state) => state.newProjectOpen);
  const [projects, setProjects] = useState<ProjectRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const refresh = useCallback(() => {
    listProjects().then((items) => {
      setError(null);
      setProjects(items);
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "We could not load your projects.");
      setProjects([]);
    });
  }, []);

  useEffect(() => { refresh(); }, [refresh, newOpen]);

  const visibleProjects = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return (projects ?? []).filter((project) => !normalized || project.name.toLocaleLowerCase().includes(normalized));
  }, [projects, query]);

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
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 py-7 sm:px-7 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Your creative workspace</p>
          <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">Make something<br className="hidden sm:block" /> worth seeing.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base">One place to create graphics, logos, posters, print layouts, apparel artwork, and more. Start with a blank canvas and shape it into your next idea.</p>
        </div>
        <button onClick={() => setNew(true)} aria-label="New project" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-[var(--hb-accent-ink)] shadow-lg shadow-accent/10 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><span aria-hidden="true" className="text-lg leading-none">＋</span> Create a design</button>
      </header>
      <section className="mt-9" aria-labelledby="start-heading">
        <div className="mb-4"><h2 id="start-heading" className="text-lg font-semibold tracking-tight">What are you making today?</h2><p className="mt-1 text-sm text-muted">Choose a starting point. You can use the same editor for every project.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {starts.map((item) => (
            <button key={item.title} type="button" onClick={() => setNew(true, item.preset)} className={`group min-h-36 rounded-2xl border border-line bg-gradient-to-br ${item.tone} p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-xl hover:shadow-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none motion-reduce:transition-none`}>
              <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line/80 bg-panel/80 text-lg font-semibold text-accent">{item.mark}</span>
              <span className="mt-4 flex items-center justify-between gap-2 font-semibold">{item.title}<span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1">→</span></span>
              <span className="mt-1 block text-xs leading-5 text-muted">{item.detail}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="mt-7 grid gap-3 md:grid-cols-2" aria-label="Creative tools">
        <Link href="/image-lab" className="group flex min-h-24 items-center gap-4 rounded-2xl border border-line bg-panel p-4 transition hover:border-accent/50 hover:bg-raised">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-raised text-lg text-accent">▧</span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">Image Lab</span><span className="mt-1 block text-xs leading-5 text-muted">Prepare, inspect, and extract elements from reference images.</span></span><span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1">→</span>
        </Link>
        <Link href="/mockups" className="group flex min-h-24 items-center gap-4 rounded-2xl border border-line bg-panel p-4 transition hover:border-accent/50 hover:bg-raised">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-raised text-lg text-accent">◇</span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">Mockup Studio</span><span className="mt-1 block text-xs leading-5 text-muted">Build and manage reusable garment mockup templates.</span></span><span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </section>
      <section className="mt-10" aria-labelledby="projects-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="projects-heading" className="text-lg font-semibold tracking-tight">Your projects</h2><p className="mt-1 text-sm text-muted">Your work is saved locally in this browser on this device.</p></div>
          <div className="flex items-center gap-2">
            {projects && <span className="rounded-full border border-line px-3 py-1.5 text-xs text-muted">{projects.length} {projects.length === 1 ? "project" : "projects"}</span>}
            {projects && projects.length > 0 && <><label className="sr-only" htmlFor="project-search">Search projects</label><input id="project-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a project…" className="min-h-9 w-40 rounded-full border border-line bg-panel px-3 text-xs outline-none placeholder:text-muted focus:border-accent sm:w-52" /></>}
          </div>
        </div>
        {error && <p role="alert" className="mb-4 rounded-xl border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-4 py-3 text-sm text-[var(--hb-danger)]">{error}</p>}
        {projects === null ? <p role="status" aria-live="polite" className="rounded-2xl border border-line bg-panel px-4 py-10 text-center text-sm text-muted">Loading your projects…</p> :
          projects.length === 0 ? <div className="rounded-2xl border border-dashed border-line bg-panel px-5 py-12 text-center">
            <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-raised text-2xl text-accent">＋</span>
            <h3 className="mt-4 text-lg font-semibold">Your next idea starts here.</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Create a blank canvas for a logo, poster, social graphic, website visual, apparel layout, or any custom-sized design.</p>
            <button onClick={() => setNew(true)} className="mt-5 min-h-11 rounded-xl bg-accent px-5 py-2.5 font-semibold text-[var(--hb-accent-ink)]">Create your first design</button>
          </div> :
          visibleProjects.length === 0 ? <p className="rounded-2xl border border-line bg-panel px-4 py-8 text-center text-sm text-muted">No projects match “{query}”. Try another name.</p> :
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => <li key={project.id} className="group min-w-0 rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-accent/50">
              <div className="flex items-start justify-between gap-3">
                <button className="min-w-0 flex-1 text-left" onClick={() => openProject(project)}>
                  <span className="block truncate font-semibold">{project.name}</span><span className="mt-1 block text-xs text-muted">{project.width} × {project.height} {project.unit} · {project.dpi} DPI</span><span className="mt-2 block text-[11px] text-muted">Edited {new Date(project.updatedAt).toLocaleDateString()}</span>
                </button>
                {confirming === project.id ? <span role="group" aria-label={"Confirm deletion of " + project.name} className="flex shrink-0 flex-col gap-2">
                  <button className="rounded-lg border border-[var(--hb-danger)]/50 px-3 py-1.5 text-xs text-[var(--hb-danger)] hover:bg-[var(--hb-danger)]/10" onClick={() => void removeProject(project)}>Delete</button>
                  <button className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted hover:bg-raised" onClick={() => setConfirming(null)}>Cancel</button>
                </span> : <button aria-label={"Delete " + project.name} className="min-h-9 shrink-0 rounded-lg border border-line px-3 text-xs text-muted transition hover:border-[var(--hb-danger)]/60 hover:text-[var(--hb-danger)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" onClick={() => setConfirming(project.id)}>Delete</button>}
              </div>
              <button onClick={() => openProject(project)} className="mt-4 min-h-10 w-full rounded-lg border border-line px-4 py-2 text-sm font-medium transition hover:bg-raised">Open project <span aria-hidden="true">→</span></button>
            </li>)}
          </ul>}
      </section>
      <p className="mt-10 border-t border-line pt-4 text-xs leading-5 text-muted">{PRODUCT_NAME} is evolving into a general creative editor. Some advanced tools and export formats are still in development; only available tools are presented as ready to use.</p>
    </div>
  );
}
