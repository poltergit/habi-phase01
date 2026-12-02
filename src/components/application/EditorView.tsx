"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/application/EditorShell";
import { getProject } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { ProjectRecord } from "@/types/project";

export function EditorView({ id }: { id: string }) {
  const openDocument = useWorkspace((s) => s.openDocument);
  const [state, setState] = useState<{ status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ready"; project: ProjectRecord }>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getProject(id)
      .then((p) => {
        if (cancelled) return;
        if (!p) { setState({ status: "missing" }); return; }
        openDocument({ id: p.id, name: p.name, width: p.width, height: p.height, unit: p.unit });
        setState({ status: "ready", project: p });
      })
      .catch((e: unknown) => !cancelled && setState({ status: "error", message: e instanceof Error ? e.message : "Could not open the project." }));
    return () => { cancelled = true; };
  }, [id, openDocument]);

  const p = state.status === "ready" ? state.project : null;
  return (
    <AppShell editor status={p ? `${p.name}  |  ${p.width} x ${p.height} ${p.unit}  |  ${p.dpi} DPI` : "Opening project"}>
      <div className="flex h-full items-center justify-center p-8 text-center">
        {state.status === "loading" && <p className="text-muted">Opening project...</p>}
        {state.status === "missing" && <p>This project no longer exists on this device. <Link className="text-accent underline" href="/">Back to projects</Link></p>}
        {state.status === "error" && <p role="alert" className="text-[var(--hb-danger)]">{state.message}</p>}
        {p && (
          <div>
            <h1 className="text-lg font-medium">{p.name}</h1>
            <p className="mt-1 text-muted">{p.width} x {p.height} {p.unit} at {p.dpi} DPI</p>
            <p className="mt-4 max-w-sm text-muted">The canvas is added in Phase 02. Your project is already saved on this device.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
