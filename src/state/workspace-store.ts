import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface OpenDocument { id: string; name: string; width: number; height: number; unit: string }

export const DOCK_MIN = 220;
export const DOCK_MAX = 480;
export const DOCK_DEFAULT = 280;

interface WorkspaceState {
  dockVisible: boolean;
  dockWidth: number;
  newProjectOpen: boolean;
  newProjectPreset: string | null;
  shortcutsOpen: boolean;
  openDocs: OpenDocument[];
  activeDocId: string | null;
  toggleDock: () => void;
  setDockWidth: (w: number) => void;
  resetLayout: () => void;
  setNewProjectOpen: (v: boolean, preset?: string) => void;
  setShortcutsOpen: (v: boolean) => void;
  openDocument: (d: OpenDocument) => void;
  closeDocument: (id: string) => string | null;
  setActiveDoc: (id: string | null) => void;
}

const clamp = (w: number) => Math.min(DOCK_MAX, Math.max(DOCK_MIN, Math.round(w)));

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      dockVisible: true,
      dockWidth: DOCK_DEFAULT,
      newProjectOpen: false,
      newProjectPreset: null,
      shortcutsOpen: false,
      openDocs: [],
      activeDocId: null,
      toggleDock: () => set((s) => ({ dockVisible: !s.dockVisible })),
      setDockWidth: (w) => set({ dockWidth: clamp(w) }),
      resetLayout: () => set({ dockVisible: true, dockWidth: DOCK_DEFAULT }),
      setNewProjectOpen: (v, preset) => set({ newProjectOpen: v, newProjectPreset: v ? preset ?? null : null }),
      setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
      openDocument: (d) =>
        set((s) => ({
          openDocs: s.openDocs.some((x) => x.id === d.id) ? s.openDocs : [...s.openDocs, d],
          activeDocId: d.id,
        })),
      /** Closes a tab and returns the id of the tab to show next (or null). */
      closeDocument: (id) => {
        const { openDocs, activeDocId } = get();
        const idx = openDocs.findIndex((d) => d.id === id);
        if (idx === -1) return activeDocId;
        const next = openDocs.filter((d) => d.id !== id);
        const nextActive = activeDocId === id ? (next[idx] ?? next[idx - 1])?.id ?? null : activeDocId;
        set({ openDocs: next, activeDocId: nextActive });
        return nextActive;
      },
      setActiveDoc: (id) => set({ activeDocId: id }),
    }),
    {
      name: "habi-workspace-layout",
      skipHydration: true,
      partialize: (s) => ({ dockVisible: s.dockVisible, dockWidth: s.dockWidth }),
    },
  ),
);
