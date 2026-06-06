import type { Ingredient, Recipe } from "@/types";

export function normalizeKorean(str: string): string {
  return str.replace(/\s/g, "").toLowerCase();
}

export function matchIngredient(
  recipeIng: string,
  userIngs: Ingredient[]
): boolean {
  const rn = normalizeKorean(recipeIng);
  return userIngs.some((u) => {
    const un = normalizeKorean(u.name);
    return rn.includes(un) || un.includes(rn);
  });
}

export interface RecipeScore {
  recipe: Recipe;
  matchedMain: number;
  matchedAll: number;
  mainScore: number;
  allScore: number;
}

export function scoreRecipe(
  recipe: Recipe,
  ingredients: Ingredient[]
): RecipeScore {
  const matchedMain = recipe.mainIngredients.filter((i) =>
    matchIngredient(i, ingredients)
  ).length;
  const matchedAll = recipe.allIngredients.filter((i) =>
    matchIngredient(i, ingredients)
  ).length;
  return {
    recipe,
    matchedMain,
    matchedAll,
    mainScore: matchedMain / recipe.mainIngredients.length,
    allScore: matchedAll / recipe.allIngredients.length,
  };
}

export type ExpiryStatus = "expired" | "warning" | "ok";

export function getExpiryStatus(expiryDate: string): ExpiryStatus {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  const diffDays = Math.ceil(
    (expiry.getTime() - today.getTime()) / 86400000
  );
  if (diffDays < 0) return "expired";
  if (diffDays <= 3) return "warning";
  return "ok";
}

export function getDaysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil(
    (new Date(expiryDate).getTime() - today.getTime()) / 86400000
  );
}

export function getWeekDates(): string[] {
  const today = new Date();
  const dow = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dow + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}
