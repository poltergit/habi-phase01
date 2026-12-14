import type { GarmentPanel, GarmentPanelEdge } from "@/engine/document/model";

const OUTLINES: Record<NonNullable<GarmentPanel["outline"]>, Array<[number, number]>> = {
  rectangle: [[0.12, 0.08], [0.88, 0.08], [0.88, 0.92], [0.12, 0.92]],
  trapezoid: [[0.25, 0.08], [0.75, 0.08], [0.94, 0.92], [0.06, 0.92]],
  tapered: [[0.18, 0.08], [0.82, 0.08], [0.68, 0.92], [0.32, 0.92]],
  angled: [[0.12, 0.08], [0.88, 0.08], [0.76, 0.78], [0.24, 0.92]],
};
const EDGES: GarmentPanelEdge[] = ["top", "right", "bottom", "left"];

/** Schematic construction reference only; not a cutting pattern or graded outline. */
export function SeamAllowanceDiagram({ panel, unit }: { panel: GarmentPanel; unit: string }) {
  if (panel.width === null || panel.height === null) return null;
  const hasAllowance = panel.seamAllowance > 0;
  const inset = hasAllowance ? 10 : 0;
  const points = OUTLINES[panel.outline ?? "rectangle"].map(([x, y]) => ({
    x: 18 + inset + x * (264 - inset * 2),
    y: 12 + inset + y * (140 - inset * 2),
  }));
  const path = (vertices: typeof points) => vertices.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ") + " Z";
  const cutPoints = points.map((point) => ({
    x: 150 + (point.x - 150) * (hasAllowance ? 1.08 : 1),
    y: 82 + (point.y - 82) * (hasAllowance ? 1.08 : 1),
  }));
  const notches = (panel.notches ?? []).map((notch) => {
    const edgeIndex = EDGES.indexOf(notch.edge);
    const start = points[edgeIndex]!;
    const end = points[(edgeIndex + 1) % points.length]!;
    const t = notch.position / 100;
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    return { id: notch.id, x, y, nx: -dy / length, ny: dx / length, kind: notch.kind };
  });
  return (
    <section aria-label={`${panel.name} seam allowance diagram`} className="rounded border border-line bg-canvas/60 p-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <strong className="text-[11px]">Panel outline & seam map</strong>
        <span className="text-[10px] text-muted">{panel.seamAllowance} {unit} each edge</span>
      </div>
      <svg viewBox="0 0 300 164" role="img" aria-label={`Schematic ${panel.outline ?? "rectangle"} outline for ${panel.name}, ${panel.width} by ${panel.height} ${unit}, with ${panel.grainAngle ?? 0} degree grainline`} className="h-auto w-full">
        {hasAllowance && <path d={path(cutPoints)} fill="none" stroke="#e5a84b" strokeWidth="1.5" strokeDasharray="5 4" />}
        <path d={path(points)} fill="#7f9cf5" fillOpacity=".10" stroke="#7f9cf5" strokeWidth="1.7" />
        {notches.map((notch) => <g key={notch.id} stroke="#e36b5d" strokeWidth="2.5" strokeLinecap="round">
          <path d={`M ${notch.x} ${notch.y} l ${notch.nx * 8} ${notch.ny * 8}`} />
          {notch.kind === "double" && <path d={`M ${notch.x + notch.nx * 4} ${notch.y + notch.ny * 4} l ${notch.nx * 8} ${notch.ny * 8}`} />}
        </g>)}
        <g transform={`rotate(${panel.grainAngle ?? 0} 150 82)`} stroke="#7f9cf5" strokeWidth="2" strokeLinecap="round" fill="none"><path d="M150 65 V39 M145 45 L150 39 L155 45" /></g>
        <text x="150" y="82" textAnchor="middle" fontSize="9" fill="currentColor">{(panel.outline ?? "rectangle").toUpperCase()}</text>
        <text x="150" y="95" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".65">{panel.width} × {panel.height} {unit}</text>
        <text x="150" y="160" textAnchor="middle" fontSize="8" fill="#e5a84b">{hasAllowance ? `Estimated +${panel.seamAllowance} ${unit} allowance` : "No seam allowance entered"}</text>
      </svg>
      <div className="flex flex-wrap items-center gap-3 text-[9px] text-muted">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm border border-[#7f9cf5]" /> Panel edge</span>
        {hasAllowance && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 border border-dashed border-[#e5a84b]" /> Allowance estimate</span>}
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 bg-[#e36b5d]" /> Alignment notch</span>
      </div>
      <p className="mt-1 text-[9px] leading-relaxed text-muted">Schematic outline preset only. The dashed allowance is illustrative, not a true offset curve or validated cutting boundary.</p>
    </section>
  );
}
