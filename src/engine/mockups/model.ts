import type { Unit } from "@/types/project";

export const MOCKUP_CATEGORY_SUGGESTIONS = [
  "T-shirts", "Jerseys & teamwear", "Hoodies & sweatshirts", "Pants & shorts",
  "Jackets & outerwear", "Dresses & skirts", "Uniforms & workwear",
  "Caps & headwear", "Bags & accessories", "Footwear", "Custom category",
] as const;

export type MockupPanelShape = "rectangle" | "rounded" | "ellipse" | "diamond";
export interface MockupPanelLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  shape: MockupPanelShape;
  color: string;
  visible?: boolean;
}

export interface MockupPanelDefinition extends Omit<MockupPanelLayout, "width" | "height"> {
  layoutWidth: number;
  layoutHeight: number;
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
  garmentColor: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  views: string[];
  panels: MockupPanelDefinition[];
  /** Independent design-area layouts keyed by the view name. Missing entries use the legacy panels layout. */
  viewLayouts?: Record<string, MockupPanelDefinition[]>;
  /** User-supplied blank garment photography or render, stored per view as a data URL. */
  viewImages?: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

export interface CreateMockupInput {
  name: string;
  category: string;
  description?: string;
  garmentColor?: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  views: string[];
  panelNames: string[];
  panelLayouts?: MockupPanelLayout[];
  viewLayouts?: Record<string, { panelNames: string[]; panelLayouts: MockupPanelLayout[] }>;
  viewImages?: Record<string, string>;
}

const DEFAULT_PANEL_COLORS = ["#91a9ff", "#80cdb9", "#e5b66d", "#d99ac8", "#8db9df", "#c4b2f0"];
const SHAPES: MockupPanelShape[] = ["rectangle", "rounded", "ellipse", "diamond"];

export function validateMockupInput(input: CreateMockupInput): string[] {
  const errors: string[] = [];
  if (!input.name.trim() || input.name.trim().length > 80) errors.push("Give your mockup a name (1–80 characters).");
  if (!input.category.trim() || input.category.trim().length > 60) errors.push("Enter a category (1–60 characters).");
  if (input.garmentColor !== undefined && !/^#[0-9a-f]{6}$/i.test(input.garmentColor)) errors.push("Choose a valid garment base color.");
  if (!Number.isFinite(input.width) || input.width <= 0 || input.width > 20000) errors.push("Width must be between 0 and 20,000.");
  if (!Number.isFinite(input.height) || input.height <= 0 || input.height > 20000) errors.push("Height must be between 0 and 20,000.");
  if (!Number.isFinite(input.dpi) || input.dpi < 72 || input.dpi > 1200) errors.push("Resolution must be between 72 and 1200 DPI.");
  if (!input.views.length || input.views.length > 12 || input.views.some((view) => !view.trim() || view.length > 40)) errors.push("Add 1–12 valid views (40 characters each or fewer).");
  if (!input.panelNames.length || input.panelNames.length > 40 || input.panelNames.some((panel) => !panel.trim() || panel.length > 60)) errors.push("Add 1–40 valid panels (60 characters each or fewer).");
  if (input.panelLayouts && (input.panelLayouts.length !== input.panelNames.length || input.panelLayouts.some((layout) =>
    ![layout.x, layout.y, layout.width, layout.height].every(Number.isFinite)
    || layout.x < 0 || layout.y < 0 || layout.width < 5 || layout.height < 5
    || layout.x + layout.width > 100 || layout.y + layout.height > 100
    || !SHAPES.includes(layout.shape) || !/^#[0-9a-f]{6}$/i.test(layout.color) || (layout.visible !== undefined && typeof layout.visible !== "boolean")))) {
    errors.push("One or more visual panel layouts are outside the mockup canvas or invalid.");
  }
  if (input.viewImages) {
    for (const [view, image] of Object.entries(input.viewImages)) {
      if (!input.views.includes(view)) errors.push(`Image provided for unknown view "${view}".`);
      if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(image) || image.length > 12_000_000) errors.push(`The ${view} garment image must be PNG, JPEG, or WebP and under 9 MB.`);
    }
  }
  if (input.viewLayouts) {
    for (const [view, layout] of Object.entries(input.viewLayouts)) {
      if (!input.views.includes(view)) errors.push(`Layout provided for unknown view "${view}".`);
      if (!layout.panelNames.length || layout.panelNames.length > 40 || layout.panelNames.some((name) => !name.trim() || name.length > 60)) {
        errors.push(`Add 1–40 valid design areas for the ${view} view.`);
      }
      if (layout.panelLayouts.length !== layout.panelNames.length || layout.panelLayouts.some((item) =>
        ![item.x, item.y, item.width, item.height].every(Number.isFinite)
        || item.x < 0 || item.y < 0 || item.width < 5 || item.height < 5
        || item.x + item.width > 100 || item.y + item.height > 100
        || !SHAPES.includes(item.shape) || !/^#[0-9a-f]{6}$/i.test(item.color) || (item.visible !== undefined && typeof item.visible !== "boolean"))) {
        errors.push(`One or more design areas in the ${view} view are invalid.`);
      }
    }
  }
  return errors;
}

function defaultLayout(index: number): MockupPanelLayout {
  const column = index % 3;
  const row = Math.floor(index / 3) % 3;
  return {
    x: 5 + column * 32,
    y: 5 + row * 32,
    width: 27,
    height: 27,
    shape: "rounded",
    color: DEFAULT_PANEL_COLORS[index % DEFAULT_PANEL_COLORS.length]!,
  };
}

export function createMockupTemplate(input: CreateMockupInput, now = Date.now(), id = crypto.randomUUID()): MockupTemplate {
  const errors = validateMockupInput(input);
  if (errors.length) throw new Error(errors.join(" "));
  if (!Number.isFinite(now) || !id.trim()) throw new Error("Mockup identity and timestamp must be valid.");
  const unique = (values: string[]) => [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  const views = unique(input.views);
  const names = unique(input.panelNames);
  const buildPanels = (panelNames: string[], layouts: MockupPanelLayout[], viewIndex: number) =>
    unique(panelNames).map((name, index) => {
      const layout = layouts[index] ?? defaultLayout(index);
      return {
        id: `${id}-view-${viewIndex + 1}-panel-${index + 1}`, name, role: "custom", width: null, height: null,
        x: layout.x, y: layout.y, layoutWidth: layout.width, layoutHeight: layout.height, shape: layout.shape, color: layout.color, visible: layout.visible ?? true,
      };
    });
  const viewLayouts = Object.fromEntries(views.map((view, viewIndex) => {
    const layout = input.viewLayouts?.[view];
    return [view, buildPanels(layout?.panelNames ?? names, layout?.panelLayouts ?? input.panelLayouts ?? [], viewIndex)];
  }));
  return {
    id, name: input.name.trim(), category: input.category.trim(),
    garmentColor: input.garmentColor ?? "#f7f7f2",
    description: (input.description ?? "").trim().slice(0, 500),
    width: input.width, height: input.height, unit: input.unit, dpi: input.dpi,
    views,
    panels: viewLayouts[views[0]!] ?? buildPanels(names, input.panelLayouts ?? [], 0),
    viewLayouts,
    viewImages: input.viewImages ? { ...input.viewImages } : {},
    createdAt: now, updatedAt: now,
  };
}
