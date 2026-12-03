import type { DocumentObject, DocumentObjectPatch } from "@/engine/document/model";

export interface DesignRecipe {
  id: string;
  name: string;
  description: string;
  category: "esports" | "athletic" | "minimal" | "streetwear" | "event" | "custom";
  builtin: boolean;
  palette: { primary: string; secondary: string; accent: string; background: string };
  typography: { headingFont: string; bodyFont: string; headingSize: number; bodySize: number; weight: number };
  shape: { stroke: string | null; strokeWidth: number; cornerRadius: number };
  spacing: { base: number; tight: number; loose: number };
  createdAt: number;
  updatedAt: number;
}

const starterTime = 0;
export const STARTER_DESIGN_RECIPES: DesignRecipe[] = [
  { id: "builtin-esports", name: "Esports Voltage", description: "High-contrast team graphics with electric accents", category: "esports", builtin: true, palette: { primary: "#E8F1FF", secondary: "#7F9CF5", accent: "#F5B942", background: "#111827" }, typography: { headingFont: "Arial", bodyFont: "Arial", headingSize: 88, bodySize: 24, weight: 900 }, shape: { stroke: "#7F9CF5", strokeWidth: 4, cornerRadius: 8 }, spacing: { base: 24, tight: 8, loose: 48 }, createdAt: starterTime, updatedAt: starterTime },
  { id: "builtin-athletic", name: "Track Division", description: "Clean athletic lettering and decisive team colors", category: "athletic", builtin: true, palette: { primary: "#F7F7F2", secondary: "#D83A42", accent: "#183B56", background: "#101820" }, typography: { headingFont: "Arial", bodyFont: "Arial", headingSize: 96, bodySize: 22, weight: 800 }, shape: { stroke: "#183B56", strokeWidth: 3, cornerRadius: 2 }, spacing: { base: 20, tight: 6, loose: 40 }, createdAt: starterTime, updatedAt: starterTime },
  { id: "builtin-minimal", name: "Quiet Form", description: "Restrained palette, crisp geometry, generous breathing room", category: "minimal", builtin: true, palette: { primary: "#E7E5E4", secondary: "#A8A29E", accent: "#C08457", background: "#1C1917" }, typography: { headingFont: "Arial", bodyFont: "Arial", headingSize: 64, bodySize: 18, weight: 600 }, shape: { stroke: "#A8A29E", strokeWidth: 1, cornerRadius: 0 }, spacing: { base: 32, tight: 12, loose: 64 }, createdAt: starterTime, updatedAt: starterTime },
  { id: "builtin-streetwear", name: "Concrete Signal", description: "Urban contrast with warm signal colors", category: "streetwear", builtin: true, palette: { primary: "#F4F1EA", secondary: "#A7A29A", accent: "#E56B45", background: "#242321" }, typography: { headingFont: "Arial", bodyFont: "Arial", headingSize: 82, bodySize: 20, weight: 900 }, shape: { stroke: "#E56B45", strokeWidth: 2, cornerRadius: 0 }, spacing: { base: 28, tight: 8, loose: 56 }, createdAt: starterTime, updatedAt: starterTime },
  { id: "builtin-event", name: "Field Notes", description: "Friendly, flexible colors for events and merchandise", category: "event", builtin: true, palette: { primary: "#FFF7E6", secondary: "#5B8E7D", accent: "#E09F3E", background: "#263238" }, typography: { headingFont: "Arial", bodyFont: "Arial", headingSize: 72, bodySize: 22, weight: 700 }, shape: { stroke: "#5B8E7D", strokeWidth: 2, cornerRadius: 10 }, spacing: { base: 24, tight: 8, loose: 48 }, createdAt: starterTime, updatedAt: starterTime },
];

export function createDesignRecipeFromObject(name: string, object: DocumentObject, now = Date.now()): DesignRecipe {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error("Give this style kit a name.");
  return {
    id: crypto.randomUUID(), name: normalizedName, description: `Saved from ${object.name}`, category: "custom", builtin: false,
    palette: { primary: "fill" in object ? object.fill : "#E8F1FF", secondary: "#7F9CF5", accent: "#F5B942", background: "#17181B" },
    typography: { headingFont: object.type === "text" ? object.fontFamily : "Arial", bodyFont: "Arial", headingSize: object.type === "text" ? object.fontSize : 72, bodySize: 20, weight: object.type === "text" ? object.fontWeight : 700 },
    shape: { stroke: "stroke" in object ? object.stroke : null, strokeWidth: "strokeWidth" in object ? object.strokeWidth : 0, cornerRadius: object.type === "rectangle" ? object.cornerRadius : 0 },
    spacing: { base: 24, tight: 8, loose: 48 }, createdAt: now, updatedAt: now,
  };
}

export function createRecipePatch(recipe: DesignRecipe, object: DocumentObject): DocumentObjectPatch {
  const patch: DocumentObjectPatch = {};
  if ("fill" in object) patch.fill = recipe.palette.primary;
  if ("stroke" in object) { patch.stroke = recipe.shape.stroke; patch.strokeWidth = recipe.shape.strokeWidth; }
  if (object.type === "rectangle") patch.cornerRadius = recipe.shape.cornerRadius;
  if (object.type === "text") {
    patch.fontFamily = recipe.typography.headingFont;
    patch.fontSize = recipe.typography.headingSize;
    patch.fontWeight = recipe.typography.weight;
  }
  return patch;
}
