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
import { GuideAssistant } from "@/components/application/GuideAssistant";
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
  const newOpen = useWorkspace((state) => state.newProjectOpen);
  const shortcutsOpen = useWorkspace((state) => state.shortcutsOpen);
  return (
    <div className="flex h-screen flex-col">
      <a href="#main-content" className="sr-only z-50 rounded-full bg-accent px-4 py-2 font-semibold text-[var(--hb-accent-ink)] focus:not-sr-only focus:absolute focus:left-3 focus:top-3">Skip to main content</a>
      <MenuBar />
      {editor && <DocumentTabs />}
      <div className="flex min-h-0 flex-1">
        {editor && <ToolBar />}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 overflow-auto bg-canvas">{children}</main>
        {editor && <SideDock document={document} onDocumentChange={onDocumentChange} activeLayerId={activeLayerId} onActiveLayerChange={onActiveLayerChange} selectedObject={selectedObject} onObjectUpdate={onObjectUpdate} />}
      </div>
      <footer role="status" aria-live="polite" aria-atomic="true" className="flex min-h-[var(--hb-statusbar-h)] items-center border-t border-line bg-panel px-3 py-1 text-xs text-muted">
        {status ?? "Ready"}
      </footer>
      <GuideAssistant editor={editor} />
      {newOpen && <NewProjectDialog />}
      {shortcutsOpen && <ShortcutsDialog />}
    </div>
  );
}
