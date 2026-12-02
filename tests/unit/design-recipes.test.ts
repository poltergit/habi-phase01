import { describe, expect, it } from "vitest";
import { createDesignRecipeFromObject, createRecipePatch, STARTER_DESIGN_RECIPES } from "@/engine/styles/design-recipes";

const rectangle = {
  id: "shape", layerId: "layer", name: "Badge", type: "rectangle" as const,
  x: 0, y: 0, width: 100, height: 60, rotation: 0, opacity: 1, visible: true, locked: false,
  fill: "#123456", stroke: "#ffffff", strokeWidth: 2, cornerRadius: 6,
};

describe("design recipes", () => {
  it("provides five starter kits with complete reusable style data", () => {
    expect(STARTER_DESIGN_RECIPES).toHaveLength(5);
    for (const recipe of STARTER_DESIGN_RECIPES) {
      expect(Object.keys(recipe.palette)).toHaveLength(4);
      expect(recipe.spacing.base).toBeGreaterThan(0);
      expect(recipe.typography.headingSize).toBeGreaterThan(0);
    }
  });

  it("captures a custom kit from the selected object's styling", () => {
    const recipe = createDesignRecipeFromObject("My badge", rectangle, 500);
    expect(recipe.name).toBe("My badge");
    expect(recipe.palette.primary).toBe("#123456");
    expect(recipe.shape.stroke).toBe("#ffffff");
    expect(recipe.createdAt).toBe(500);
  });

  it("rejects blank names", () => {
    expect(() => createDesignRecipeFromObject(" ", rectangle)).toThrow("name");
  });

  it("applies style data as an editable property patch", () => {
    const recipe = STARTER_DESIGN_RECIPES[0]!;
    const patch = createRecipePatch(recipe, rectangle);
    expect(patch.fill).toBe(recipe.palette.primary);
    expect(patch.stroke).toBe(recipe.shape.stroke);
    expect(patch.cornerRadius).toBe(recipe.shape.cornerRadius);
    expect(rectangle.id).toBe("shape");
  });
});
