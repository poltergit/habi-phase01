export interface KeyLike {
  key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean;
}

interface Parsed { key: string; mod: boolean; alt: boolean; shift: boolean }

export function parseShortcut(s: string): Parsed {
  const parts = s.toLowerCase().split("+");
  const key = parts[parts.length - 1] ?? "";
  return { key, mod: parts.includes("mod"), alt: parts.includes("alt"), shift: parts.includes("shift") };
}

export function matchesShortcut(e: KeyLike, shortcut: string, isMac = false): boolean {
  const p = parseShortcut(shortcut);
  const mod = isMac ? e.metaKey : e.ctrlKey;
  const otherMod = isMac ? e.ctrlKey : e.metaKey;
  return e.key.toLowerCase() === p.key && mod === p.mod && !otherMod && e.altKey === p.alt && e.shiftKey === p.shift;
}

export function formatShortcut(s: string, isMac = false): string {
  return s.split("+").map((part) => {
    switch (part.toLowerCase()) {
      case "mod": return isMac ? "Cmd" : "Ctrl";
      case "alt": return isMac ? "Option" : "Alt";
      case "shift": return "Shift";
      default: return part.length === 1 ? part.toUpperCase() : part;
    }
  }).join("+");
}
