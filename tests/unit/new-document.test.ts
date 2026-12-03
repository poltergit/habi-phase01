import { describe, expect, it } from "vitest";
import { toPixels, validateNewDocument } from "@/engine/document/new-document";

const base = { name: "Jersey", width: 1920, height: 1080, unit: "px" as const, dpi: 300 };

describe("new document validation", () => {
  it("converts units to pixels", () => {
    expect(toPixels(1, "in", 300)).toBe(300);
    expect(toPixels(25.4, "mm", 300)).toBeCloseTo(300);
    expect(toPixels(2.54, "cm", 300)).toBeCloseTo(300);
  });
  it("accepts valid input and trims the name", () => {
    const r = validateNewDocument({ ...base, name: "  Jersey  " });
    expect(r.ok && r.value.name).toBe("Jersey");
  });
  it("rejects empty names, bad sizes, and oversized documents", () => {
    const r = validateNewDocument({ ...base, name: " ", width: 0, height: 100, unit: "px", dpi: 300 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["name", "width"]);
    const big = validateNewDocument({ ...base, height: 100, width: 100, unit: "in", dpi: 300 });
    expect(big.ok).toBe(false);
  });
});
