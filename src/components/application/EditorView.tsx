"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/application/EditorShell";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { getProjectDocument } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { HabiDocument } from "@/engine/document/model";
import type { ProjectRecord } from "@/types/project";

type EditorState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; project: ProjectRecord; document: HabiDocument };

export function EditorView({ id }: { id: string }) {
  const openDocument = useWorkspace((state) => state.openDocument);
  const [state, setState] = useState<EditorState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getProjectDocument(id)
      .then(async (document) => {
        if (cancelled) return;
        if (!document) {
          setState({ status: "missing" });
          return;
        }
        const { getProject } = await import("@/storage/indexeddb/projects");
        const project = await getProject(id);
        if (cancelled) return;
        if (!project) {
          setState({ status: "missing" });
          return;
        }
        openDocument({
          id: project.id,
          name: project.name,
          width: project.width,
          height: project.height,
          unit: project.unit,
        });
        setState({ status: "ready", project, document });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Could not open the project.",
          });
        }
      });
    return () => { cancelled = true; };
  }, [id, openDocument]);

  const project = state.status === "ready" ? state.project : null;
  const document = state.status === "ready" ? state.document : null;

  return (
    <AppShell
      editor
      status={project ? `${project.name}  |  ${project.width} x ${project.height} ${project.unit}  |  ${project.dpi} DPI` : "Opening project"}
    >
      <div className="h-full min-h-0">
        {state.status === "loading" && (
          <div className="flex h-full items-center justify-center text-muted">Opening project…</div>
        )}
        {state.status === "missing" && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p>This project no longer exists on this device.</p>
            <Link className="text-accent underline" href="/">Back to projects</Link>
          </div>
        )}
        {state.status === "error" && (
          <div role="alert" className="flex h-full items-center justify-center text-[var(--hb-danger)]">
            {state.message}
          </div>
        )}
        {document && (
          <EditorCanvas
            document={document}
            onDocumentChange={(next) => {
              setState((current) => current.status === "ready" ? { ...current, document: next } : current);
            }}
          />
        )}
      </div>
    </AppShell>
  );
}
