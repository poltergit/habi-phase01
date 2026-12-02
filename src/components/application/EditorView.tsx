"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/application/EditorShell";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { getProject, getProjectDocument } from "@/storage/indexeddb/projects";
import { useWorkspace } from "@/state/workspace-store";
import type { DocumentObject, DocumentObjectPatch, HabiDocument } from "@/engine/document/model";
import type { ProjectRecord } from "@/types/project";

function currentTimestamp() { return Date.now(); }

type EditorState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; project: ProjectRecord; document: HabiDocument };

export function EditorView({ id }: { id: string }) {
  const openDocument = useWorkspace((state) => state.openDocument);
  const [state, setState] = useState<EditorState>({ status: "loading" });
  const [activeLayerId, setActiveLayerId] = useState<string | undefined>();
  const [selectedObject, setSelectedObject] = useState<DocumentObject | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProjectDocument(id)
      .then(async (document) => {
        if (cancelled) return;
        if (!document) {
          setState({ status: "missing" });
          return;
        }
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
        setActiveLayerId(document.layers[0]?.id);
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
  const handleDocumentChange = (next: HabiDocument) => {
    setState((current) => current.status === "ready" ? { ...current, document: next } : current);
    if (!next.layers.some((layer) => layer.id === activeLayerId)) {
      setActiveLayerId(next.layers[0]?.id);
    }
    setSelectedObject((current) => current ? next.objects.find((item) => item.id === current.id) ?? null : null);
  };

  const handleObjectUpdate = (objectId: string, patch: DocumentObjectPatch) => {
    setState((current) => {
      if (current.status !== "ready") return current;
      const nextDocument: HabiDocument = {
        ...current.document,
        objects: current.document.objects.map((item) =>
          item.id === objectId ? { ...item, ...patch } as DocumentObject : item
        ),
        updatedAt: currentTimestamp(),
      };
      return { ...current, document: nextDocument };
    });
    setSelectedObject((current) => current?.id === objectId ? { ...current, ...patch } as DocumentObject : current);
  };

  return (
    <AppShell
      document={document ?? undefined}
      onDocumentChange={handleDocumentChange}
      activeLayerId={activeLayerId}
      onActiveLayerChange={setActiveLayerId}
      selectedObject={selectedObject}
      onObjectUpdate={handleObjectUpdate}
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
            activeLayerId={activeLayerId}
            onDocumentChange={handleDocumentChange}
            onSelectionChange={setSelectedObject}
          />
        )}
      </div>
    </AppShell>
  );
}
