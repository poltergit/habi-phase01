"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/state/workspace-store";

export function DocumentTabs() {
  const router = useRouter();
  const docs = useWorkspace((s) => s.openDocs);
  const active = useWorkspace((s) => s.activeDocId);
  const close = useWorkspace((s) => s.closeDocument);
  return (
    <div role="tablist" aria-label="Open documents" className="flex h-8 items-end gap-px overflow-x-auto border-b border-line bg-app px-2">
      {docs.map((d) => (
        <div key={d.id} className={`flex items-center rounded-t border border-b-0 border-line ${d.id === active ? "bg-panel" : "bg-app text-muted"}`}>
          <Link role="tab" aria-selected={d.id === active} href={`/editor/${d.id}`} className="max-w-48 truncate px-3 py-1">{d.name}</Link>
          <button
            aria-label={`Close ${d.name}`}
            onClick={() => { const next = close(d.id); router.push(next ? `/editor/${next}` : "/"); }}
            className="px-2 text-muted hover:text-ink"
          >x</button>
        </div>
      ))}
    </div>
  );
}
