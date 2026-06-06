import type { Ingredient, Recipe } from "@/types";

export function normalizeKorean(str: string): string {
  return str.replace(/\s/g, "").toLowerCase();
}

// 사용자 재료 → 레시피 재료명으로 확장되는 별칭
// 예: 삼겹살을 가지고 있으면 레시피의 '돼지고기'도 매칭
const INGREDIENT_ALIASES: Record<string, string[]> = {
  삼겹살:    ["돼지고기"],
  목살:      ["돼지고기"],
  앞다리살:  ["돼지고기"],
  뒷다리살:  ["돼지고기"],
  돼지:      ["돼지고기"],
  등심:      ["소고기"],
  안심:      ["소고기"],
  국거리:    ["소고기"],
  닭:        ["닭고기"],
  닭다리:    ["닭고기"],
  닭가슴살:  ["닭고기"],
  닭볶음:    ["닭고기"],
  순두부:    ["두부"],
  연두부:    ["두부"],
};

export function matchIngredient(
  recipeIng: string,
  userIngs: Ingredient[]
): boolean {
  const rn = normalizeKorean(recipeIng);
  return userIngs.some((u) => {
    const un = normalizeKorean(u.name);
    // 직접 매칭
    if (rn.includes(un) || un.includes(rn)) return true;
    // 별칭 매칭: 사용자 재료의 별칭이 레시피 재료를 포함하는지
    const aliases = INGREDIENT_ALIASES[un] ?? [];
    if (aliases.some((a) => rn.includes(normalizeKorean(a)))) return true;
    // 역방향: 레시피 재료의 별칭이 사용자 재료를 포함하는지
    const reverseAliases = INGREDIENT_ALIASES[rn] ?? [];
    if (reverseAliases.some((a) => un.includes(normalizeKorean(a)))) return true;
    return false;
  });
}

// 요리 완료 시 사용자 재료 제거 여부 판단 (별칭 포함)
export function isUserIngUsedByRecipe(
  userIngName: string,
  recipeIngredients: string[]
): boolean {
  const un = normalizeKorean(userIngName);
  return recipeIngredients.some((ri) => {
    const rn = normalizeKorean(ri);
    if (rn.includes(un) || un.includes(rn)) return true;
    const aliases = INGREDIENT_ALIASES[un] ?? [];
    if (aliases.some((a) => rn.includes(normalizeKorean(a)))) return true;
    const reverseAliases = INGREDIENT_ALIASES[rn] ?? [];
    if (reverseAliases.some((a) => un.includes(normalizeKorean(a)))) return true;
    return false;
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
