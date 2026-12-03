import type { Unit } from "@/types/project";

export const MOCKUP_CATEGORY_SUGGESTIONS = [
  "T-shirts", "Jerseys & teamwear", "Hoodies & sweatshirts", "Pants & shorts",
  "Jackets & outerwear", "Dresses & skirts", "Uniforms & workwear",
  "Caps & headwear", "Bags & accessories", "Footwear", "Custom category",
] as const;

export interface MockupPanelDefinition {
  id: string;
  name: string;
  role: string;
  width: number | null;
  height: number | null;
}

export interface MockupTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  views: string[];
  panels: MockupPanelDefinition[];
  createdAt: number;
  updatedAt: number;
}

export interface CreateMockupInput {
  name: string;
  category: string;
  description?: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  views: string[];
  panelNames: string[];
}

export function validateMockupInput(input: CreateMockupInput): string[] {
  const errors: string[] = [];
  if (!input.name.trim() || input.name.trim().length > 80) errors.push("Give your mockup a name (1–80 characters).");
  if (!input.category.trim() || input.category.trim().length > 60) errors.push("Enter a category (1–60 characters).");
  if (!Number.isFinite(input.width) || input.width <= 0 || input.width > 20000) errors.push("Width must be between 0 and 20,000.");
  if (!Number.isFinite(input.height) || input.height <= 0 || input.height > 20000) errors.push("Height must be between 0 and 20,000.");
  if (!Number.isFinite(input.dpi) || input.dpi < 72 || input.dpi > 1200) errors.push("Resolution must be between 72 and 1200 DPI.");
  if (!input.views.length || input.views.length > 12 || input.views.some((view) => !view.trim() || view.length > 40)) errors.push("Add 1–12 valid views (40 characters each or fewer).");
  if (!input.panelNames.length || input.panelNames.length > 40 || input.panelNames.some((panel) => !panel.trim() || panel.length > 60)) errors.push("Add 1–40 valid panels (60 characters each or fewer).");
  return errors;
}

export function createMockupTemplate(input: CreateMockupInput, now = Date.now(), id = crypto.randomUUID()): MockupTemplate {
  const errors = validateMockupInput(input);
  if (errors.length) throw new Error(errors.join(" "));
  if (!Number.isFinite(now) || !id.trim()) throw new Error("Mockup identity and timestamp must be valid.");
  const unique = (values: string[]) => [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  return {
    id, name: input.name.trim(), category: input.category.trim(),
    description: (input.description ?? "").trim().slice(0, 500),
    width: input.width, height: input.height, unit: input.unit, dpi: input.dpi,
    views: unique(input.views),
    panels: unique(input.panelNames).map((name, index) => ({
      id: `${id}-panel-${index + 1}`, name, role: "custom", width: null, height: null,
    })),
    createdAt: now, updatedAt: now,
  };
}
