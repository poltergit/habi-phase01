"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import NextImage from "next/image";
import type { ImageAssetMetadata } from "@/engine/assets/image-asset";
import type { ImageCandidate } from "@/engine/image-lab/analysis";
import { analyzeImageRegions } from "@/engine/image-lab/analysis";
import { extractBorderConnectedBackground, getCandidateBounds, MAX_EXTRACTION_PIXELS } from "@/engine/image-lab/extraction";
import { addImageAsset, getImageAsset, listImageAssets } from "@/storage/indexeddb/image-assets";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The image could not be opened. Try importing it again."));
    image.src = url;
  });
}

function candidateLabel(candidate: ImageCandidate, index: number): string {
  return candidate.id === "full-artwork" ? "Whole image" : "Area " + (index + 1);
}

export function ImageLabWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<ImageAssetMetadata[]>([]);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [source, setSource] = useState<ImageAssetMetadata | null>(null);
  const [candidates, setCandidates] = useState<ImageCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingTransparent, setSavingTransparent] = useState(false);
  const [message, setMessage] = useState("Your original image stays safe on this device.");
  const [error, setError] = useState<string | null>(null);

  const selectedCandidate = useMemo(
    () => candidates.find((candidate) => candidate.id === selectedCandidateId) ?? candidates[0] ?? null,
    [candidates, selectedCandidateId],
  );

  const refreshAssets = useCallback(async () => {
    const records = await listImageAssets();
    setAssets(records);
    return records;
  }, []);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect\n    void refreshAssets().then((records) => {
      if (active && !sourceId && records.length) {
        const original = records.find((item) => !item.provenance) ?? records[0]!;
        setSourceId(original.id);
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "We could not open your saved images.");
    });
    return () => { active = false; };
  }, [refreshAssets, sourceId]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (!sourceId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSource(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSourceUrl(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCandidates([]);
      return;
    }
    void getImageAsset(sourceId).then((record) => {
      if (!active) return;
      if (!record) {
        setError("This image is no longer in your saved images. Please import it again.");
        setSource(null);
        setSourceUrl(null);
        return;
      }
      objectUrl = URL.createObjectURL(record.source);
      setSource(record);
      setSourceUrl(objectUrl);
      setCandidates([]);
      setSelectedCandidateId(null);
      setError(null);
      setMessage("Image ready. HABI is finding areas you may want to save.");
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "We could not open this image.");
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [sourceId]);

  useEffect(() => {
    if (!sourceUrl || !source) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnalyzing(true);
    const image = new window.Image();
    image.onload = () => {
      if (cancelled) return;
      const scale = Math.min(1, 220 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(2, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(2, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        setError("Your browser could not prepare this image. Try another browser or a smaller file.");
        setAnalyzing(false);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        const proposals = analyzeImageRegions(
          context.getImageData(0, 0, canvas.width, canvas.height),
          image.naturalWidth,
          image.naturalHeight,
        );
        if (!cancelled) {
          setCandidates(proposals);
          setSelectedCandidateId(proposals[0]?.id ?? null);
          setMessage("Suggestions are ready. Choose an area to preview it before saving.");
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "We could not inspect this image.");
      } finally {
        if (!cancelled) setAnalyzing(false);
      }
    };
    image.onerror = () => {
      if (!cancelled) {
        setError("The image preview could not be loaded.");
        setAnalyzing(false);
      }
    };
    image.src = sourceUrl;
    return () => { cancelled = true; };
  }, [sourceUrl, source]);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setError(null);
    setMessage("Adding your image…");
    try {
      const metadata = await addImageAsset(file);
      await refreshAssets();
      setSourceId(metadata.id);
      setMessage("Image added. Your original is saved on this device.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not add this image.");
    }
  };

  const saveSelectedCrop = async () => {
    if (!sourceUrl || !source || !selectedCandidate) return;
    if (selectedCandidate.width * selectedCandidate.height > MAX_EXTRACTION_PIXELS) {
      setError("This area is too large to process safely in one step. Choose a smaller area.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const image = await loadImage(sourceUrl);
      const canvas = document.createElement("canvas");
      canvas.width = selectedCandidate.width;
      canvas.height = selectedCandidate.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not create the saved image.");
      context.drawImage(
        image,
        selectedCandidate.x, selectedCandidate.y,
        selectedCandidate.width, selectedCandidate.height,
        0, 0, selectedCandidate.width, selectedCandidate.height,
      );
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The crop could not be saved.")), "image/png");
      });
      const safeBase = source.name.replace(/\.[^.]+$/, "").slice(0, 72) || "image";
      const file = new File([blob], safeBase + "-crop.png", { type: "image/png" });
      const metadata = await addImageAsset(file, {
        sourceAssetId: source.id,
        extractionMethod: "rectangular-crop",
        fidelity: "source-pixels",
      });
      await refreshAssets();
      setMessage(metadata.name + " was saved. The original image was not changed.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not save this area.");
    } finally {
      setSaving(false);
    }
  };

  const saveTransparentCutout = async () => {
    if (!sourceUrl || !source || !selectedCandidate) return;
    if (source.sourceWidth * source.sourceHeight > MAX_EXTRACTION_PIXELS) {
      setError("This image is too large for background removal right now. You can still save a selected area instead.");
      return;
    }
    setSavingTransparent(true);
    setError(null);
    try {
      const image = await loadImage(sourceUrl);
      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = source.sourceWidth;
      sourceCanvas.height = source.sourceHeight;
      const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
      if (!sourceContext) throw new Error("Your browser could not prepare this image.");
      sourceContext.drawImage(image, 0, 0);
      const sourcePixels = sourceContext.getImageData(0, 0, source.sourceWidth, source.sourceHeight);
      const extraction = extractBorderConnectedBackground(sourcePixels, getCandidateBounds(selectedCandidate));
      if (!extraction.removedPixels) {
        throw new Error("We could not find a simple background to clear. Try saving the area as a crop instead.");
      }
      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = extraction.width;
      outputCanvas.height = extraction.height;
      const outputContext = outputCanvas.getContext("2d");
      if (!outputContext) throw new Error("Your browser could not create the transparent image.");
      const outputImage = new ImageData(extraction.width, extraction.height);
      outputImage.data.set(extraction.data);
      outputContext.putImageData(outputImage, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) => {
        outputCanvas.toBlob((result) => result ? resolve(result) : reject(new Error("The transparent image could not be saved.")), "image/png");
      });
      const safeBase = source.name.replace(/\.[^.]+$/, "").slice(0, 72) || "image";
      const file = new File([blob], safeBase + "-cutout.png", { type: "image/png" });
      const metadata = await addImageAsset(file, {
        sourceAssetId: source.id,
        extractionMethod: "border-connected-background-removal",
        fidelity: "segmented-source-pixels",
      });
      await refreshAssets();
      setMessage(metadata.name + " was saved with a transparent background. Check the edges before using it.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not remove this background.");
    } finally {
      setSavingTransparent(false);
    }
  };

  const currentStep = !source ? 1 : analyzing || !candidates.length ? 2 : 3;
  const busy = saving || savingTransparent || analyzing;

  return (
    <div className="mx-auto flex min-h-full max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Habi / Image Lab</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Prepare your artwork</h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">Bring in a design, choose the part you need, and save it as a reusable image. Your original stays untouched.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Choose an image from your device" onChange={handleImport} />
          <button type="button" onClick={() => inputRef.current?.click()} className="min-h-11 rounded-full bg-accent px-5 py-2.5 font-semibold text-[var(--hb-accent-ink)] transition-colors duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none">
            {source ? "Add another image" : "Choose an image"}
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 py-2.5 text-sm font-medium text-ink transition-colors duration-200 hover:bg-raised motion-reduce:transition-none">Projects</Link>
        </div>
      </header>

      <ol aria-label="Image preparation steps" className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-panel p-3 sm:grid-cols-3 sm:gap-3 sm:p-4">
        {[
          { number: 1, title: "Add an image", description: "Choose your design file." },
          { number: 2, title: "Choose an area", description: "Review HABI's suggestions." },
          { number: 3, title: "Save what you need", description: "Create a crop or cutout." },
        ].map((step) => (
          <li key={step.number} className="flex items-center gap-3 rounded-xl px-2 py-2 sm:px-3">
            <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold " + (currentStep === step.number ? "border-accent bg-accent text-[var(--hb-accent-ink)]" : currentStep > step.number ? "border-accent/60 text-accent" : "border-line text-muted")}>
              {currentStep > step.number ? "✓" : step.number}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{step.title}</span>
              <span className="block text-xs text-muted">{step.description}</span>
            </span>
          </li>
        ))}
      </ol>

      {error && <div role="alert" className="rounded-xl border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-4 py-3 text-sm text-[var(--hb-danger)]">{error}</div>}

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Image preview" className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-semibold">Your design</h2>
              <p className="mt-0.5 text-xs text-muted">{source ? source.name : "Your image will appear here"}</p>
            </div>
            {assets.length > 0 && (
              <label className="flex max-w-full flex-col gap-1 text-xs text-muted sm:items-end">
                <span>Choose a saved image</span>
                <select aria-label="Choose a saved image" value={sourceId ?? ""} onChange={(event) => setSourceId(event.target.value || null)} className="min-h-10 max-w-[min(70vw,320px)] rounded-lg border border-line bg-app px-3 text-sm text-ink">
                  <option value="">Select an image…</option>
                  {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.provenance ? "Saved result · " : ""}{asset.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="habi-canvas-stage relative flex min-h-[340px] flex-1 items-center justify-center overflow-auto p-4 sm:p-6">
            {sourceUrl && source ? (
              <div className="relative mx-auto w-fit max-w-full">
                <NextImage src={sourceUrl} alt={"Original design: " + source.name} width={source.sourceWidth} height={source.sourceHeight} unoptimized className="block h-auto max-h-[66vh] max-w-full select-none" />
                {selectedCandidate && (
                  <div
                    aria-label={"Suggested area: " + (candidates.findIndex((item) => item.id === selectedCandidate.id) + 1)}
                    className="pointer-events-none absolute border-2 border-accent shadow-[0_0_0_9999px_rgba(8,10,14,0.2)]"
                    style={{
                      left: (selectedCandidate.x / source.sourceWidth * 100) + "%",
                      top: (selectedCandidate.y / source.sourceHeight * 100) + "%",
                      width: (selectedCandidate.width / source.sourceWidth * 100) + "%",
                      height: (selectedCandidate.height / source.sourceHeight * 100) + "%",
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="flex max-w-md flex-col items-center justify-center py-10 text-center">
                <span aria-hidden="true" className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-panel text-3xl text-accent">＋</span>
                <h3 className="text-lg font-semibold">Start with a design image</h3>
                <p className="mt-2 text-sm leading-6 text-muted">Use a flattened jersey design, logo sheet, pattern, or other artwork. PNG, JPG, and WebP files are supported.</p>
                <button type="button" onClick={() => inputRef.current?.click()} className="mt-5 min-h-11 rounded-full bg-accent px-5 py-2.5 font-semibold text-[var(--hb-accent-ink)]">Choose image file</button>
                <p className="mt-3 text-xs text-muted">Up to 40 MB. Saved locally in this browser.</p>
              </div>
            )}
          </div>
          <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-muted">
            <span>{message}</span>
            {analyzing && <span className="font-medium text-accent">Finding suggested areas…</span>}
          </div>
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="areas-heading" className="rounded-2xl border border-line bg-panel p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="areas-heading" className="font-semibold">Choose the part you need</h2>
                <p className="mt-1 text-sm leading-5 text-muted">Select a suggested area to see it highlighted on your image.</p>
              </div>
              {candidates.length > 0 && <span className="shrink-0 rounded-full bg-raised px-2.5 py-1 text-xs text-muted">{candidates.length} found</span>}
            </div>
            <div className="mt-3 space-y-2">
              {!source && <p className="rounded-xl bg-app px-3 py-4 text-sm text-muted">Add an image first. HABI will suggest areas to review.</p>}
              {source && analyzing && <p className="rounded-xl bg-app px-3 py-4 text-sm text-muted">Looking for areas in your image…</p>}
              {source && !analyzing && candidates.length === 0 && <p className="rounded-xl bg-app px-3 py-4 text-sm text-muted">No suggestions are available yet. Try choosing another image.</p>}
              {candidates.map((candidate, index) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => setSelectedCandidateId(candidate.id)}
                  aria-pressed={selectedCandidate?.id === candidate.id}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-app px-3 py-3 text-left transition-colors duration-200 hover:border-accent/60 hover:bg-raised aria-pressed:border-accent aria-pressed:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{candidateLabel(candidate, index)}</span>
                    <span className="mt-0.5 block text-xs text-muted">{candidate.width} × {candidate.height} pixels</span>
                  </span>
                  <span aria-hidden="true" className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs " + (selectedCandidate?.id === candidate.id ? "border-accent bg-accent text-[var(--hb-accent-ink)]" : "border-line text-muted")}>{selectedCandidate?.id === candidate.id ? "✓" : ""}</span>
                </button>
              ))}
            </div>
            <details className="mt-3 rounded-xl border border-line px-3 py-2.5">
              <summary className="cursor-pointer text-xs font-medium text-muted">How are these areas suggested?</summary>
              <p className="mt-2 text-xs leading-5 text-muted">HABI looks for areas that contrast with the image edges. These are simple suggestions, not reliable object recognition. Some designs may be grouped together or missed, so check the highlighted area before saving.</p>
            </details>
          </section>

          <section aria-labelledby="save-heading" className="rounded-2xl border border-line bg-panel p-4">
            <h2 id="save-heading" className="font-semibold">Save your result</h2>
            <p className="mt-1 text-sm leading-5 text-muted">Choose the result that best matches what you need.</p>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-line bg-app p-3">
                <h3 className="text-sm font-semibold">Remove a plain background</h3>
                <p className="mt-1 text-xs leading-5 text-muted">Best for artwork on a mostly solid background. Check the edges; details touching the image border may disappear.</p>
                <button type="button" disabled={!selectedCandidate || busy} onClick={() => void saveTransparentCutout()} className="mt-3 min-h-11 w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-[var(--hb-accent-ink)] transition-colors duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none">
                  {savingTransparent ? "Removing background…" : "Create transparent image"}
                </button>
              </div>
              <div className="rounded-xl border border-line bg-app p-3">
                <h3 className="text-sm font-semibold">Save this area only</h3>
                <p className="mt-1 text-xs leading-5 text-muted">Saves everything inside the highlighted rectangle, including its background.</p>
                <button type="button" disabled={!selectedCandidate || busy} onClick={() => void saveSelectedCrop()} className="mt-3 min-h-11 w-full rounded-full border border-line px-4 py-2.5 text-sm font-semibold transition-colors duration-200 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none">
                  {saving ? "Saving area…" : "Save selected area"}
                </button>
              </div>
            </div>
            {!source && <p className="mt-3 text-xs text-muted">Add an image to enable these actions.</p>}
          </section>

          <section aria-labelledby="saved-heading" className="rounded-2xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="saved-heading" className="font-semibold">Saved images</h2>
              <span className="text-xs text-muted">{assets.length}</span>
            </div>
            {assets.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Your saved crops and cutouts will appear here.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {assets.slice(0, 5).map((asset) => (
                  <li key={asset.id} className="flex min-w-0 items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">{asset.provenance ? "↳ " : ""}{asset.name}</span>
                    <span className="shrink-0 text-xs text-muted">{formatBytes(asset.fileSize)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-5 text-muted">Saved on this device only. Your original image is never overwritten.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
