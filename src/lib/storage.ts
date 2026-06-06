import type { Ingredient, RecipeUsage, WeeklyPlan } from "@/types";

const KEYS = {
  ingredients: "otr-ingredients",
  usageHistory: "otr-usage-history",
  weeklyPlan: "otr-weekly-plan",
  session: "otr-session",
};

function get<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem(key);
    return data ? (JSON.parse(data) as T) : null;
  } catch {
    return null;
  }
}

function set(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

export const storage = {
  getIngredients: (): Ingredient[] => get<Ingredient[]>(KEYS.ingredients) ?? [],
  setIngredients: (v: Ingredient[]) => set(KEYS.ingredients, v),

  getUsageHistory: (): RecipeUsage[] =>
    get<RecipeUsage[]>(KEYS.usageHistory) ?? [],
  setUsageHistory: (v: RecipeUsage[]) => set(KEYS.usageHistory, v),

  getWeeklyPlan: (): WeeklyPlan => get<WeeklyPlan>(KEYS.weeklyPlan) ?? {},
  setWeeklyPlan: (v: WeeklyPlan) => set(KEYS.weeklyPlan, v),

  isAuthenticated: (): boolean => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem(KEYS.session) === "ok";
  },
  setAuthenticated: () => {
    if (typeof window !== "undefined")
      sessionStorage.setItem(KEYS.session, "ok");
  },

};
