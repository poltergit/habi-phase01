import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createDesignRecipeFromObject, STARTER_DESIGN_RECIPES } from "@/engine/styles/design-recipes";
import { deleteDesignRecipe, listDesignRecipes, saveDesignRecipe } from "@/storage/indexeddb/recipes";

const object = {
  id: "shape", layerId: "layer", name: "Badge", type: "rectangle" as const,
  x: 0, y: 0, width: 100, height: 60, rotation: 0, opacity: 1, visible: true, locked: false,
  fill: "#123456", stroke: "#ffffff", strokeWidth: 2, cornerRadius: 6,
};

describe("design recipe storage", () => {
  beforeEach(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase("habi");
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => resolve();
    });
  });

  it("seeds starter kits once and persists custom kits", async () => {
    const initial = await listDesignRecipes();
    expect(initial.map((item) => item.id)).toEqual(STARTER_DESIGN_RECIPES.map((item) => item.id));
    const custom = createDesignRecipeFromObject("My Team", object, 900);
    await saveDesignRecipe(custom);
    expect((await listDesignRecipes()).some((item) => item.id === custom.id)).toBe(true);
    await deleteDesignRecipe(custom.id);
    expect((await listDesignRecipes()).some((item) => item.id === custom.id)).toBe(false);
  });

  it("protects built-in recipes from deletion and overwriting", async () => {
    await listDesignRecipes();
    await expect(deleteDesignRecipe("builtin-esports")).rejects.toThrow("cannot be deleted");
    await expect(saveDesignRecipe(STARTER_DESIGN_RECIPES[0]!)).rejects.toThrow("cannot be overwritten");
  });
});
