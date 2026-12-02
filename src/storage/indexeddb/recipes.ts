import type { DesignRecipe } from "@/engine/styles/design-recipes";
import { DESIGN_RECIPE_STORE, withStore } from "./database";
import { STARTER_DESIGN_RECIPES } from "@/engine/styles/design-recipes";

export async function listDesignRecipes(): Promise<DesignRecipe[]> {
  const current = await withStore<DesignRecipe[]>(DESIGN_RECIPE_STORE, "readonly", (store) => store.getAll());
  if (current.length === 0) {
    for (const recipe of STARTER_DESIGN_RECIPES) {
      await withStore(DESIGN_RECIPE_STORE, "readwrite", (store) => store.put(recipe));
    }
    return [...STARTER_DESIGN_RECIPES];
  }
  return current.sort((a, b) => {
    if (a.builtin && b.builtin) return STARTER_DESIGN_RECIPES.findIndex((item) => item.id === a.id) - STARTER_DESIGN_RECIPES.findIndex((item) => item.id === b.id);
    if (a.builtin !== b.builtin) return a.builtin ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export async function saveDesignRecipe(recipe: DesignRecipe): Promise<void> {
  if (recipe.builtin) throw new Error("Starter style kits cannot be overwritten.");
  await withStore(DESIGN_RECIPE_STORE, "readwrite", (store) => store.put(recipe));
}

export async function deleteDesignRecipe(id: string): Promise<void> {
  const existing = await withStore<DesignRecipe | undefined>(DESIGN_RECIPE_STORE, "readonly", (store) => store.get(id));
  if (!existing) return;
  if (existing.builtin) throw new Error("Starter style kits cannot be deleted.");
  await withStore(DESIGN_RECIPE_STORE, "readwrite", (store) => store.delete(id));
}
