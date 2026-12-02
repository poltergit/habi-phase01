const TOOLS: { name: string; phase: string }[] = [
  { name: "Move", phase: "Phase 02" }, { name: "Hand", phase: "Phase 02" }, { name: "Zoom", phase: "Phase 02" },
  { name: "Text", phase: "Phase 03" }, { name: "Shapes", phase: "Phase 03" }, { name: "Pen", phase: "Phase 03" },
  { name: "Brush", phase: "Phase 03" }, { name: "Eraser", phase: "Phase 03" },
];

/** Tools are listed so the layout is final, but stay disabled until their engines exist. */
export function ToolBar() {
  return (
    <aside aria-label="Tools" className="flex w-[var(--hb-toolbar-w)] flex-col items-center gap-1 border-r border-line bg-panel py-2">
      {TOOLS.map((t) => (
        <button key={t.name} disabled title={`${t.name}: arrives in ${t.phase}`} aria-label={t.name}
          className="h-8 w-8 rounded text-[10px] text-muted opacity-50">{t.name.slice(0, 2)}</button>
      ))}
    </aside>
  );
}
