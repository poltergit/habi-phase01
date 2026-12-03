import type { Unit } from "@/types/project";

export interface NewDocumentInput {
  name: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
}

export const MAX_PIXELS_PER_SIDE = 20000;

export function toPixels(value: number, unit: Unit, dpi: number): number {
  switch (unit) {
    case "px": return value;
    case "in": return value * dpi;
    case "cm": return (value / 2.54) * dpi;
    case "mm": return (value / 25.4) * dpi;
  }
}

export type ValidationResult =
  | { ok: true; value: NewDocumentInput }
  | { ok: false; errors: Partial<Record<keyof NewDocumentInput, string>> };

export function validateNewDocument(input: NewDocumentInput): ValidationResult {
  const errors: Partial<Record<keyof NewDocumentInput, string>> = {};
  const name = input.name.trim();
  if (name.length < 1 || name.length > 100) errors.name = "Enter a name of 1 to 100 characters.";
  if (!Number.isFinite(input.dpi) || input.dpi < 72 || input.dpi > 1200) {
    errors.dpi = "Resolution must be between 72 and 1200 DPI.";
  }
  for (const key of ["width", "height"] as const) {
    const v = input[key];
    if (!Number.isFinite(v) || v <= 0) {
      errors[key] = "Enter a size greater than 0.";
    } else if (!errors.dpi && toPixels(v, input.unit, input.dpi) > MAX_PIXELS_PER_SIDE) {
      errors[key] = `That is over ${MAX_PIXELS_PER_SIDE} pixels. Use a smaller size or lower DPI.`;
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { ...input, name } };
}
