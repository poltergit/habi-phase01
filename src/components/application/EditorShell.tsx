"use client";
import { useEffect } from "react";
import { useAppCommands } from "@/editor/shortcuts/useAppCommands";
import { useWorkspace } from "@/state/workspace-store";
import { MenuBar } from "@/components/navigation/MenuBar";
import { DocumentTabs } from "@/components/navigation/DocumentTabs";
import { ToolBar } from "@/components/panels/ToolBar";
import { SideDock } from "@/components/panels/SideDock";
import { NewProjectDialog } from "@/components/dialogs/NewProjectDialog";
import { ShortcutsDialog } from "@/components/dialogs/ShortcutsDialog";
import type { DocumentObject, DocumentObjectPatch, HabiDocument } from "@/engine/document/model";

/** Application frame shared by the project browser and the editor. */
export function AppShell({
  children, editor = false, status, document, onDocumentChange, activeLayerId, onActiveLayerChange, selectedObject, onObjectUpdate,
}: {
  children: React.ReactNode;
  editor?: boolean;
  status?: string;
  document?: HabiDocument;
  onDocumentChange?: (document: HabiDocument) => void;
  activeLayerId?: string;
  onActiveLayerChange?: (id: string) => void;
  selectedObject?: DocumentObject | null;
  onObjectUpdate?: (id: string, patch: DocumentObjectPatch) => void;
}) {
  useAppCommands();
  useEffect(() => { void useWorkspace.persist.rehydrate(); }, []);
  const newOpen = useWorkspace((s) => s.newProjectOpen);
  const shortcutsOpen = useWorkspace((s) => s.shortcutsOpen);
  return (
    <div className="flex h-screen flex-col">
      <MenuBar />
      {editor && <DocumentTabs />}
      <div className="flex min-h-0 flex-1">
        {editor && <ToolBar />}
        <main className="min-w-0 flex-1 overflow-auto bg-canvas">{children}</main>
        {editor && <SideDock document={document} onDocumentChange={onDocumentChange} activeLayerId={activeLayerId} onActiveLayerChange={onActiveLayerChange} selectedObject={selectedObject} onObjectUpdate={onObjectUpdate} />}
      </div>
      <footer className="flex h-[var(--hb-statusbar-h)] items-center border-t border-line bg-panel px-3 text-xs text-muted">
        {status ?? "Ready"}
      </footer>
      {newOpen && <NewProjectDialog />}
      {shortcutsOpen && <ShortcutsDialog />}
    </div>
  );
}
