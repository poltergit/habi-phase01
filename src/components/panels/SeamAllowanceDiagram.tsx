import type { GarmentPanel } from "@/engine/document/model";

/** A schematic edge map for reviewing entered seam allowance, not a cutting template. */
export function SeamAllowanceDiagram({ panel, unit }: { panel: GarmentPanel; unit: string }) {
  if (panel.width === null || panel.height === null) return null;
  const hasAllowance = panel.seamAllowance > 0;
  const inset = hasAllowance ? 16 : 0;
  return (
    <section aria-label={`${panel.name} seam allowance diagram`} className="rounded border border-line bg-canvas/60 p-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <strong className="text-[11px]">Seam allowance map</strong>
        <span className="text-[10px] text-muted">{panel.seamAllowance} {unit} each edge</span>
      </div>
      <svg viewBox="0 0 300 164" role="img" aria-label={`Schematic showing a ${panel.width} by ${panel.height} ${unit} panel, ${panel.seamAllowance} ${unit} seam allowance, and ${panel.grainAngle ?? 0} degree grainline angle`} className="h-auto w-full">
        <rect x="18" y="12" width="264" height="140" rx="3" fill="none" stroke="#e5a84b" strokeWidth="1.5" strokeDasharray="5 4" />
        <rect x={18 + inset} y={12 + inset} width={264 - inset * 2} height={140 - inset * 2} rx="2" fill="#7f9cf5" fillOpacity=".10" stroke="#7f9cf5" strokeWidth="1.5" />
        {(panel.notches ?? []).map((notch) => {
          const x = 18 + inset + (264 - inset * 2) * (notch.edge === "bottom" ? 1 - notch.position / 100 : notch.position / 100);
          const y = 12 + inset + (140 - inset * 2) * (notch.edge === "left" ? notch.position / 100 : notch.position / 100);
          const point = notch.edge === "top" || notch.edge === "bottom"
            ? { x, y: notch.edge === "top" ? 12 + inset : 152 - inset }
            : { x: notch.edge === "left" ? 18 + inset : 282 - inset, y };
          const mark = notch.edge === "top" ? `M ${point.x} ${point.y - 7} L ${point.x} ${point.y}`
            : notch.edge === "bottom" ? `M ${point.x} ${point.y} L ${point.x} ${point.y + 7}`
            : notch.edge === "left" ? `M ${point.x - 7} ${point.y} L ${point.x} ${point.y}`
            : `M ${point.x} ${point.y} L ${point.x + 7} ${point.y}`;
          const second = notch.kind === "double"
            ? notch.edge === "top" || notch.edge === "bottom" ? `M ${point.x + 4} ${point.y + (notch.edge === "top" ? -7 : 0)} L ${point.x + 4} ${point.y + (notch.edge === "top" ? 0 : 7)}`
              : `M ${point.x + (notch.edge === "left" ? -7 : 0)} ${point.y + 4} L ${point.x + (notch.edge === "left" ? 0 : 7)} ${point.y + 4}`
            : "";
          return <g key={notch.id} stroke="#e36b5d" strokeWidth="2.5" strokeLinecap="round" fill="none"><path d={mark} /><path d={second} /></g>;
        })}
        <path d="M18 7 V17 M282 7 V17 M18 9 H282" stroke="#e5a84b" strokeWidth="1" />
        <text x="150" y="7" textAnchor="middle" fontSize="8" fill="#e5a84b">CUT EDGE</text>
        <text x="150" y="26" textAnchor="middle" fontSize="7" fill="#7f9cf5">GRAINLINE · {panel.grainAngle ?? 0}°</text>
        <g transform={`rotate(${panel.grainAngle ?? 0} 150 82)`} stroke="#7f9cf5" strokeWidth="2" strokeLinecap="round" fill="none"><path d="M150 65 V39 M145 45 L150 39 L155 45" /></g>
        <text x="150" y="85" textAnchor="middle" fontSize="10" fill="currentColor">PANEL / STITCH AREA</text>
        <text x="150" y="98" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".65">{panel.width} × {panel.height} {unit}</text>
        <text x="150" y="160" textAnchor="middle" fontSize="8" fill="#e5a84b">{hasAllowance ? `+${panel.seamAllowance} ${unit} allowance on all four edges` : "No seam allowance entered"}</text>
      </svg>
      <div className="flex flex-wrap items-center gap-3 text-[9px] text-muted">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm border border-[#7f9cf5]" /> Entered panel</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 border border-dashed border-[#e5a84b]" /> Cut boundary estimate</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 bg-[#e36b5d]" /> Alignment notch</span>
      </div>
      <p className="mt-1 text-[9px] leading-relaxed text-muted">Schematic only, not to scale. Confirm allowance direction, corners, notches and construction details against the actual pattern.</p>
    </section>
  );
}
