import { describe, expect, it } from "vitest";
import { formatShortcut, matchesShortcut } from "@/editor/shortcuts/keys";

const ev = (o: Partial<Record<"key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey", string | boolean>>) =>
  ({ key: "a", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...o }) as never;

describe("shortcuts", () => {
  it("matches alt+n and rejects extra modifiers", () => {
    expect(matchesShortcut(ev({ key: "n", altKey: true }), "alt+n")).toBe(true);
    expect(matchesShortcut(ev({ key: "N", altKey: true }), "alt+n")).toBe(true);
    expect(matchesShortcut(ev({ key: "n", altKey: true, shiftKey: true }), "alt+n")).toBe(false);
    expect(matchesShortcut(ev({ key: "n" }), "alt+n")).toBe(false);
  });
  it("maps mod to ctrl on PC and meta on Mac", () => {
    expect(matchesShortcut(ev({ key: "/", ctrlKey: true }), "mod+/")).toBe(true);
    expect(matchesShortcut(ev({ key: "/", metaKey: true }), "mod+/")).toBe(false);
    expect(matchesShortcut(ev({ key: "/", metaKey: true }), "mod+/", true)).toBe(true);
    expect(matchesShortcut(ev({ key: "/", ctrlKey: true }), "mod+/", true)).toBe(false);
  });
  it("formats for display", () => {
    expect(formatShortcut("mod+shift+s")).toBe("Ctrl+Shift+S");
    expect(formatShortcut("alt+n", true)).toBe("Option+N");
  });
});
