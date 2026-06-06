export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  purchaseDate: string;
  expiryDate: string;
}

export interface RecipeUsage {
  id: string;
  recipeId: number;
  recipeTitle: string;
  usedDate: string;
}

export interface Recipe {
  id: number;
  emoji: string;
  title: string;
  category: string;
  time: string;
  difficulty: string;
  servings: string;
  source: string;
  mainIngredients: string[];
  allIngredients: string[];
  steps: string[];
  youtubeQuery: string;
  tip?: string;
  tags?: string[];
}

export interface WeeklyPlan {
  [dateStr: string]: number | null;
}
