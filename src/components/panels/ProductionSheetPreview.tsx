import type { HabiDocument } from "@/engine/document/model";
import type { ProductionWorkspaceSnapshot } from "@/engine/production/production-workspace";

function downloadProductionSheet(document: HabiDocument, snapshot: ProductionWorkspaceSnapshot) {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  const columns = ["Panel", "Panel type", "Panel width", "Panel height", "Unit", "Seam allowance per edge", "Grainline angle", "Panel outline", "Alignment notches", "Estimated cut width", "Estimated cut height", "Artwork name", "Artwork type", "Artwork visibility", "Panel notes"];
  const rows: string[][] = [columns];
  for (const panel of snapshot.panels) {
    const sourcePanel = document.panels.find((item) => item.id === panel.panelId);
    const artwork = document.objects.filter((item) => item.panelId === panel.panelId);
    const entries = artwork.length ? artwork : [null];
    for (const item of entries) {
      rows.push([
        panel.panelName,
        panel.panelType,
        panel.width === null ? "" : String(panel.width),
        panel.height === null ? "" : String(panel.height),
        document.unit,
        String(panel.seamAllowance),
        String(panel.grainAngle),
        panel.outline,
        (sourcePanel?.notches ?? []).map((notch) => `${notch.kind} ${notch.edge} @ ${notch.position}%`).join("; "),
        panel.cutWidth === null ? "" : String(panel.cutWidth),
        panel.cutHeight === null ? "" : String(panel.cutHeight),
        item?.name ?? "",
        item?.type ?? "",
        item ? (item.visible && visibleLayerIds.has(item.layerId) ? "Visible" : "Hidden") : "",
        sourcePanel?.notes ?? "",
      ]);
    }
  }
  const csv = "\uFEFF" + rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = `${document.name.trim().replace(/[^a-z0-9-_]+/gi, "-") || "habi"}-production-sheet.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ProductionSheetPreview({
  document,
  snapshot,
}: {
  document: HabiDocument;
  snapshot: ProductionWorkspaceSnapshot;
}) {
  const visibleLayerIds = new Set(document.layers.filter((layer) => layer.visible).map((layer) => layer.id));
  return (
    <section aria-label="Multi-panel production sheet preview" className="space-y-3 rounded border border-accent/50 bg-canvas p-3 text-xs">
      <header className="flex items-start justify-between gap-2 border-b border-line pb-2">
        <div>
          <p className="font-semibold">PRODUCTION SHEET</p>
          <p className="text-[10px] text-muted">{document.name} · {snapshot.panels.length} garment panels</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="rounded border border-line px-2 py-1 text-[9px] uppercase tracking-wide text-muted">Review copy</span>
          <button type="button" onClick={() => downloadProductionSheet(document, snapshot)} className="rounded border border-accent px-2 py-1 text-[10px] text-accent">Download CSV</button>
        </div>
      </header>
      {snapshot.panels.length === 0 ? (
        <p className="text-muted">No garment panels have been added to this document.</p>
      ) : snapshot.panels.map((panel, index) => {
        const sourcePanel = document.panels.find((item) => item.id === panel.panelId);
        const artwork = document.objects.filter((item) => item.panelId === panel.panelId);
        const visibleArtwork = artwork.filter((item) => item.visible && visibleLayerIds.has(item.layerId));
        return (
          <article key={panel.panelId} className="break-inside-avoid border-b border-line pb-2 last:border-0">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-semibold">{String(index + 1).padStart(2, "0")} · {panel.panelName}</h3>
              <span className="text-[9px] uppercase tracking-wide text-muted">{panel.panelType.replaceAll("-", " ")}</span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
              <span className="text-muted">Panel size</span><span className="text-right">{panel.measured ? `${panel.width} × ${panel.height} ${document.unit}` : "Not measured"}</span>
              <span className="text-muted">Seam allowance / edge</span><span className="text-right">{panel.seamAllowance} {document.unit}</span>
              <span className="text-muted">Grainline</span><span className="text-right">{panel.grainAngle}°</span>
              <span className="text-muted">Panel outline</span><span className="text-right">{panel.outline}</span>
              <span className="text-muted">Alignment notches</span><span className="text-right">{panel.notches.length} · {panel.notches.map((notch) => `${notch.kind} ${notch.edge} ${notch.position}%`).join(", ") || "None"}</span>
              <span className="text-muted">Cut estimate</span><span className="text-right">{panel.measured ? `${panel.cutWidth} × ${panel.cutHeight} ${document.unit}` : "Unavailable"}</span>
              <span className="text-muted">Artwork</span><span className="text-right">{panel.assignedArtworkCount} assigned · {visibleArtwork.length} visible</span>
            </div>
            <div className="mt-2">
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-muted">Assigned artwork</p>
              {artwork.length ? (
                <ul className="space-y-0.5">
                  {artwork.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2 text-[10px]">
                      <span className="truncate">{item.name}</span>
                      <span className="shrink-0 text-muted">{item.type} · {item.visible && visibleLayerIds.has(item.layerId) ? "visible" : "hidden"}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-[10px] text-muted">No artwork assigned.</p>}
            </div>
            {sourcePanel?.notes && <p className="mt-2 whitespace-pre-wrap text-[10px] text-muted">Notes: {sourcePanel.notes}</p>}
          </article>
        );
      })}
      <div className="grid grid-cols-2 gap-2 border-t border-line pt-2 text-[10px]">
        <div><strong className="block text-sm">{snapshot.totalArtworkCount}</strong><span className="text-muted">Total objects in document</span></div>
        <div><strong className="block text-sm">{snapshot.unassignedArtworkCount}</strong><span className="text-muted">Unassigned objects</span></div>
      </div>
      <p className="text-[9px] leading-relaxed text-muted">Review document only. Dimensions and allowances are user-entered. Cut estimates assume the allowance is added to both sides of each dimension; this sheet is not a validated pattern, grading file, marker layout, or production authorization.</p>
    </section>
  );
}
