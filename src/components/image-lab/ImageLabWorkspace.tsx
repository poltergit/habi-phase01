"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import type { ImageAssetMetadata } from "@/engine/assets/image-asset";
import type { ImageCandidate } from "@/engine/image-lab/analysis";
import { analyzeImageRegions } from "@/engine/image-lab/analysis";
import { extractBorderConnectedBackground, getCandidateBounds, MAX_EXTRACTION_PIXELS } from "@/engine/image-lab/extraction";
import { addImageAsset, getImageAsset, listImageAssets } from "@/storage/indexeddb/image-assets";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
  const [message, setMessage] = useState("Import a flattened design to begin.");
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAssets().then((records) => {
      if (!sourceId && records.length) {
        const original = records.find((item) => !item.provenance) ?? records[0]!;
        setSourceId(original.id);
      }
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Could not load the local image library.");
    });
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
        setError("This source image is no longer available in the local asset library.");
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
      setMessage("Source loaded. Automatic analysis will inspect its visible regions.");
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not open this image asset.");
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
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const scale = Math.min(1, 220 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(2, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(2, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        setError("Your browser could not prepare this image for analysis.");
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
          setMessage(`Analysis complete · ${proposals.length} region proposal${proposals.length === 1 ? "" : "s"} · review before extraction`);
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Automatic analysis failed.");
      } finally {
        if (!cancelled) setAnalyzing(false);
      }
    };
    image.onerror = () => {
      if (!cancelled) {
        setError("The source image could not be previewed.");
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
    setMessage("Importing original source…");
    try {
      const metadata = await addImageAsset(file);
      await refreshAssets();
      setSourceId(metadata.id);
      setMessage("Original source preserved in your local asset library.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not import this image.");
    }
  };

  const saveSelectedCrop = async () => {
    if (!sourceUrl || !source || !selectedCandidate) return;
    if (selectedCandidate.width * selectedCandidate.height > MAX_EXTRACTION_PIXELS) {
      setError(`This crop exceeds the ${MAX_EXTRACTION_PIXELS.toLocaleString()}-pixel extraction limit. Choose a smaller candidate to protect browser memory.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not decode the selected source image."));
        image.src = sourceUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = selectedCandidate.width;
      canvas.height = selectedCandidate.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not create the extraction canvas.");
      context.drawImage(
        image,
        selectedCandidate.x, selectedCandidate.y,
        selectedCandidate.width, selectedCandidate.height,
        0, 0, selectedCandidate.width, selectedCandidate.height,
      );
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not encode the crop.")), "image/png");
      });
      const safeBase = source.name.replace(/\.[^.]+$/, "").slice(0, 72) || "image";
      const file = new File([blob], `${safeBase}-crop.png`, { type: "image/png" });
      const metadata = await addImageAsset(file, {
        sourceAssetId: source.id,
        extractionMethod: "rectangular-crop",
        fidelity: "source-pixels",
      });
      await refreshAssets();
      setMessage(`Saved “${metadata.name}” as a source-pixel crop. Original reference remains unchanged.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this crop.");
    } finally {
      setSaving(false);
    }
  };

  const saveTransparentCutout = async () => {
    if (!sourceUrl || !source || !selectedCandidate) return;
    if (source.sourceWidth * source.sourceHeight > MAX_EXTRACTION_PIXELS) {
      setError(`This source is ${(source.sourceWidth * source.sourceHeight).toLocaleString()} pixels. Transparent extraction is currently limited to ${MAX_EXTRACTION_PIXELS.toLocaleString()} pixels to protect browser memory. You can still save a regular crop.`);
      return;
    }
    setSavingTransparent(true);
    setError(null);
    try {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not decode the selected source image."));
        image.src = sourceUrl;
      });
      const sourceCanvas = document.createElement("canvas");
      sourceCanvas.width = source.sourceWidth;
      sourceCanvas.height = source.sourceHeight;
      const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
      if (!sourceContext) throw new Error("Could not prepare the source image for transparent extraction.");
      sourceContext.drawImage(image, 0, 0);
      const sourcePixels = sourceContext.getImageData(0, 0, source.sourceWidth, source.sourceHeight);
      const extraction = extractBorderConnectedBackground(sourcePixels, getCandidateBounds(selectedCandidate));
      if (!extraction.removedPixels) {
        throw new Error("No border-connected background pixels were identified. The source may have a complex or edge-to-edge background; use a crop or wait for the guided mask refinement tools.");
      }
      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = extraction.width;
      outputCanvas.height = extraction.height;
      const outputContext = outputCanvas.getContext("2d");
      if (!outputContext) throw new Error("Could not create the transparent output canvas.");
      const outputImage = new ImageData(extraction.width, extraction.height);
      outputImage.data.set(extraction.data);
      outputContext.putImageData(outputImage, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) => {
        outputCanvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not encode the transparent PNG.")), "image/png");
      });
      const safeBase = source.name.replace(/\.[^.]+$/, "").slice(0, 72) || "image";
      const file = new File([blob], `${safeBase}-cutout.png`, { type: "image/png" });
      const metadata = await addImageAsset(file, {
        sourceAssetId: source.id,
        extractionMethod: "border-connected-background-removal",
        fidelity: "segmented-source-pixels",
      });
      await refreshAssets();
      setMessage(`Saved “${metadata.name}” with transparent background. ${extraction.removedPixels.toLocaleString()} background pixels cleared; retained RGB pixels come from the source.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the transparent extraction.");
    } finally {
      setSavingTransparent(false);
    }
  };

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col gap-4 p-4 lg:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-accent">HABI / WORKSPACE 02</div>
          <h1 className="text-2xl font-semibold tracking-tight">Image Lab</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Turn a flattened reference into reusable crops and experimental transparent cutouts. Automatic proposals are a starting point, not a promise of perfect layer recovery.</p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImport} />
          <button type="button" onClick={() => inputRef.current?.click()} className="rounded border border-line bg-panel px-3 py-2 hover:bg-raised">Import reference</button>
          <Link href="/" className="rounded border border-line px-3 py-2 text-muted hover:bg-raised">Projects</Link>
        </div>
      </header>

      {error && <div role="alert" className="rounded border border-[var(--hb-danger)]/50 bg-[var(--hb-danger)]/10 px-3 py-2 text-sm text-[var(--hb-danger)]">{error}</div>}

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded border border-line bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div>
              <div className="font-medium">Source reference</div>
              <div className="text-xs text-muted">{source ? `${source.sourceWidth} × ${source.sourceHeight} px · ${formatBytes(source.fileSize)}` : "No image selected"}</div>
            </div>
            <select aria-label="Choose source image" value={sourceId ?? ""} onChange={(event) => setSourceId(event.target.value || null)} className="max-w-[min(55%,360px)] rounded border border-line bg-app px-2 py-1 text-xs">
              <option value="">Choose from local library…</option>
              {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.provenance ? "↳ " : ""}{asset.name}</option>)}
            </select>
          </div>
          <div className="habi-canvas-stage relative min-h-0 flex-1 overflow-auto p-4">
            {sourceUrl && source ? (
              <div className="relative mx-auto w-fit max-w-full">
                <img src={sourceUrl} alt={source.name} className="block h-auto max-h-[68vh] max-w-full select-none" />
                {selectedCandidate && (
                  <div
                    aria-label={`Selected candidate bounds: ${selectedCandidate.name}`}
                    className="pointer-events-none absolute border-2 border-accent shadow-[0_0_0_9999px_rgba(8,10,14,0.18)]"
                    style={{
                      left: `${selectedCandidate.x / source.sourceWidth * 100}%`,
                      top: `${selectedCandidate.y / source.sourceHeight * 100}%`,
                      width: `${selectedCandidate.width / source.sourceWidth * 100}%`,
                      height: `${selectedCandidate.height / source.sourceHeight * 100}%`,
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <div className="mb-3 text-4xl text-muted">＋</div>
                <p className="font-medium">Bring in a design reference</p>
                <p className="mt-1 max-w-sm text-sm text-muted">PNG, JPEG, or WebP · up to 40 MB · original pixels are preserved locally</p>
                <button type="button" onClick={() => inputRef.current?.click()} className="mt-4 rounded bg-accent px-3 py-2 font-medium text-[var(--hb-accent-ink)]">Choose image</button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
            <span>{message}</span>
            {analyzing && <span className="text-accent">Analyzing regions…</span>}
          </div>
        </section>

        <aside className="flex min-h-0 flex-col gap-3">
          <section className="rounded border border-line bg-panel">
            <div className="border-b border-line px-3 py-2">
              <h2 className="font-medium">Automatic candidates</h2>
              <p className="mt-0.5 text-xs text-muted">Contrast-based region proposals · review each crop</p>
            </div>
            <div className="max-h-[42vh] space-y-1 overflow-y-auto p-2">
              {!candidates.length && <p className="px-2 py-5 text-center text-sm text-muted">{source ? "Preparing candidate analysis…" : "Import or select a source image."}</p>}
              {candidates.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => setSelectedCandidateId(candidate.id)}
                  aria-pressed={selectedCandidate?.id === candidate.id}
                  className="w-full rounded border border-transparent px-3 py-2 text-left hover:bg-raised aria-pressed:border-accent aria-pressed:bg-raised"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-medium">{candidate.name}</span>
                    <span className="text-[10px] uppercase tracking-wide text-muted">{candidate.kind}</span>
                  </span>
                  <span className="mt-1 block text-xs text-muted">{candidate.width} × {candidate.height} px · {candidate.coverage}% of analysis area</span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded border border-line bg-panel p-3">
            <h2 className="font-medium">Extraction details</h2>
            {selectedCandidate ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-app p-2"><div className="text-muted">Position</div><div className="mt-1 tabular-nums">{selectedCandidate.x}, {selectedCandidate.y}</div></div>
                  <div className="rounded bg-app p-2"><div className="text-muted">Crop size</div><div className="mt-1 tabular-nums">{selectedCandidate.width} × {selectedCandidate.height}</div></div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{selectedCandidate.note}</p>
                <div className="mt-3 rounded border border-line px-2 py-2 text-xs">
                  <div className="font-medium text-ink">Two extraction paths</div>
                  <div className="mt-1 text-muted">Crop copies the selected rectangle unchanged. Transparent cutout clears border-connected pixels similar to the estimated background and retains the remaining source RGB values. This is color-based masking, not object-aware segmentation; edge-touching artwork may be removed.</div>
                </div>
                <button type="button" disabled={!source || saving || savingTransparent || analyzing} onClick={() => void saveTransparentCutout()} className="mt-3 w-full rounded bg-accent px-3 py-2 font-medium text-[var(--hb-accent-ink)] disabled:cursor-not-allowed disabled:opacity-40">
                  {savingTransparent ? "Creating transparent PNG…" : "Extract with transparent background"}
                </button>
                <button type="button" disabled={!source || saving || savingTransparent || analyzing} onClick={() => void saveSelectedCrop()} className="mt-2 w-full rounded border border-line px-3 py-2 text-sm hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40">
                  {saving ? "Saving crop…" : "Save original-pixel crop instead"}
                </button>
              </>
            ) : <p className="mt-2 text-sm text-muted">Select a candidate to inspect its crop bounds and save a source-pixel derivative.</p>}
          </section>

          <section className="rounded border border-line bg-panel p-3">
            <h2 className="font-medium">Local asset library</h2>
            <p className="mt-1 text-xs text-muted">{assets.length} stored image asset{assets.length === 1 ? "" : "s"} on this device. Crops are marked with ↳ and retain their source reference.</p>
            <div className="mt-2 max-h-32 space-y-1 overflow-y-auto">
              {assets.slice(0, 6).map((asset) => (
                <div key={asset.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">{asset.provenance ? "↳ " : ""}{asset.name}</span>
                  <span className="shrink-0 text-muted">{formatBytes(asset.fileSize)}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
