"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type GuideMode = "beginner" | "advanced";
const STORAGE_KEY = "habi-guide-mode";

export function GuideAssistant({ editor }: { editor: boolean }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<GuideMode>("beginner");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "beginner" || saved === "advanced") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMode(saved);
      }
    } catch {
      // Guidance remains usable when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const changeMode = (next: GuideMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The current session still uses the selected mode.
    }
  };

  const step = (number: number, title: string, description: string) => (
    <li className="flex gap-3" key={number}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-semibold text-accent">{number}</span>
      <div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-0.5 text-xs leading-5 text-muted">{description}</p></div>
    </li>
  );

  return (
    <div className="fixed bottom-10 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-12 sm:right-6">
      {open && (
        <section id="habi-guide-panel" role="region" aria-label="HABI workspace guide" className="w-[calc(100vw-2rem)] max-w-[22rem] rounded-2xl border border-line bg-panel p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">HABI guide</p>
              <h2 className="mt-1 text-lg font-semibold">{editor ? "Your design workspace" : "Getting started"}</h2>
              <p className="mt-1 text-sm leading-5 text-muted">{editor ? "A quick explanation of the tools in your design workspace." : "Create graphics, logos, posters, print layouts, apparel artwork, and more. You can switch tasks at any time."}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close guide" className="min-h-9 min-w-9 rounded-full border border-line text-muted hover:bg-raised hover:text-ink">×</button>
          </div>

          <div className="mt-4 flex rounded-full border border-line bg-app p-1" aria-label="Guide detail">
            <button type="button" aria-pressed={mode === "beginner"} onClick={() => changeMode("beginner")} className="min-h-9 flex-1 rounded-full px-3 text-xs font-medium text-muted aria-pressed:bg-raised aria-pressed:text-ink">Beginner</button>
            <button type="button" aria-pressed={mode === "advanced"} onClick={() => changeMode("advanced")} className="min-h-9 flex-1 rounded-full px-3 text-xs font-medium text-muted aria-pressed:bg-raised aria-pressed:text-ink">Advanced</button>
          </div>

          {editor ? (
            mode === "beginner" ? (
              <ol className="mt-4 space-y-3">
                {step(1, "Choose a tool", "Use the left toolbar to add shapes, text, or images to your layout.")}
                {step(2, "Arrange your artwork", "Select an object on the canvas and move or resize it. Use the right panel to adjust its properties and organize layers.")}
                {step(3, "Save and check your work", "Save your project on this device. Review panel measurements and print preflight before production.")}
              </ol>
            ) : (
              <div className="mt-4 space-y-3">
                <div><h3 className="text-sm font-semibold">Canvas and object workflow</h3><p className="mt-0.5 text-xs leading-5 text-muted">Use selection, snapping, guides, alignment, distribution, and duplication to refine placement. Keep related artwork on separate layers.</p></div>
                <div><h3 className="text-sm font-semibold">Apparel production tools</h3><p className="mt-0.5 text-xs leading-5 text-muted">Use garment roles and colorways for coordinated variants, repeat patterns for editable motifs, and the panel navigator for user-entered measurements.</p></div>
                <div><h3 className="text-sm font-semibold">Output checks</h3><p className="mt-0.5 text-xs leading-5 text-muted">Run print preflight and review the production sheet. Estimated cut dimensions are advisory; verify all specifications against the approved pattern and shop requirements.</p></div>
              </div>
            )
          ) : (
            mode === "beginner" ? (
              <ol className="mt-4 space-y-3">
                {step(1, "Create a design", "Start a canvas for a logo, poster, social graphic, website visual, or apparel artwork.")}
                {step(2, "Prepare an image", "Use Image Lab to crop artwork or try removing a plain background. Always review the result.")}
                {step(3, "Continue your work", "Your projects and image assets stay in this browser on this device. Export and backup options are still being expanded.")}
              </ol>
            ) : (
              <div className="mt-4 space-y-3">
                <div><h3 className="text-sm font-semibold">Project browser</h3><p className="mt-0.5 text-xs leading-5 text-muted">Create and reopen general design canvases or apparel layouts. Project records and image assets are stored locally in this browser.</p></div>
                <div><h3 className="text-sm font-semibold">Image Lab</h3><p className="mt-0.5 text-xs leading-5 text-muted">Automatic region suggestions are contrast-based, not semantic object recognition. Crops preserve source pixels; background removal is experimental.</p></div>
                <div><h3 className="text-sm font-semibold">Production readiness</h3><p className="mt-0.5 text-xs leading-5 text-muted">HABI does not infer missing garment measurements. Enter approved measurements and verify output before cutting or printing.</p></div>
              </div>
            )
          )}

          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
            {editor ? (
              <Link href="/" onClick={() => setOpen(false)} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-xs font-medium hover:bg-raised">Back to projects</Link>
            ) : (
              <Link href="/image-lab" onClick={() => setOpen(false)} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-xs font-medium hover:bg-raised">Open Image Lab</Link>
            )}
            <p className="self-center text-[11px] text-muted">Press Esc to close</p>
          </div>
        </section>
      )}
      <button type="button" aria-expanded={open} aria-controls="habi-guide-panel" onClick={() => setOpen((current) => !current)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink shadow-lg transition-colors hover:border-accent/60 hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none">
        <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-[var(--hb-accent-ink)]">?</span>
        Guide
      </button>
    </div>
  );
}
