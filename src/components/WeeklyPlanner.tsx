"use client";

import { useState, useEffect } from "react";
import type { Ingredient, WeeklyPlan, RecipeUsage } from "@/types";
import { RECIPES } from "@/data/recipes";
import { scoreRecipe, getWeekDates } from "@/lib/utils";
import { storage } from "@/lib/storage";

interface Props {
  ingredients: Ingredient[];
  onCook: (recipeId: number, title: string, usedIngs: string[]) => void;
}

const DAYS_KO = ["월", "화", "수", "목", "금", "토", "일"];

export default function WeeklyPlanner({ ingredients, onCook }: Props) {
  const [plan, setPlan] = useState<WeeklyPlan>({});
  const [history, setHistory] = useState<RecipeUsage[]>([]);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const weekDates = getWeekDates();
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    setPlan(storage.getWeeklyPlan());
    setHistory(storage.getUsageHistory());
  }, []);

  const updatePlan = (newPlan: WeeklyPlan) => {
    setPlan(newPlan);
    storage.setWeeklyPlan(newPlan);
  };

  const autoGenerate = () => {
    const scored = RECIPES.map((r) => ({
      ...scoreRecipe(r, ingredients),
      recipe: r,
    })).sort((a, b) => b.mainScore - a.mainScore || b.allScore - a.allScore);

    const usedIds = new Set<number>();
    const usedCategories = new Set<string>();
    const picked: number[] = [];

    // First pass: variety across categories
    for (const s of scored) {
      if (picked.length >= 7) break;
      if (!usedCategories.has(s.recipe.category)) {
        picked.push(s.recipe.id);
        usedIds.add(s.recipe.id);
        usedCategories.add(s.recipe.category);
      }
    }
    // Second pass: fill remaining slots
    for (const s of scored) {
      if (picked.length >= 7) break;
      if (!usedIds.has(s.recipe.id)) {
        picked.push(s.recipe.id);
        usedIds.add(s.recipe.id);
      }
    }

    const newPlan: WeeklyPlan = {};
    weekDates.forEach((date, i) => {
      newPlan[date] = picked[i] ?? null;
    });
    updatePlan(newPlan);
  };

  const clearDay = (date: string) => {
    const newPlan = { ...plan, [date]: null };
    updatePlan(newPlan);
    if (expandedDay === date) setExpandedDay(null);
  };

  const handleCook = (date: string) => {
    const recipeId = plan[date];
    if (!recipeId) return;
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    if (!confirm(`"${recipe.title}"을 요리하면 재료가 차감됩니다.\n요리하시겠어요?`)) return;
    onCook(recipe.id, recipe.title, recipe.allIngredients);
    // Refresh history
    setHistory(storage.getUsageHistory());
  };

  return (
    <div className="pt-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-800 text-base">이번 주 식단</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date().toLocaleDateString("ko-KR", { month: "long" })} 기준
          </p>
        </div>
        <button
          onClick={autoGenerate}
          className="bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors"
        >
          🎲 자동 추천
        </button>
      </div>

      {ingredients.length === 0 && (
        <div className="bg-orange-50 rounded-2xl p-4 text-sm text-orange-700 border border-orange-200">
          💡 재료를 먼저 추가하면 보유 재료 기반으로 최적 식단을 추천해드려요
        </div>
      )}

      {/* Week grid */}
      <div className="space-y-2">
        {weekDates.map((date, i) => {
          const recipeId = plan[date];
          const recipe = recipeId ? RECIPES.find((r) => r.id === recipeId) : null;
          const isToday = date === today;
          const isExpanded = expandedDay === date;

          return (
            <div
              key={date}
              className={`bg-white rounded-2xl border overflow-hidden transition-shadow ${
                isToday
                  ? "border-orange-400 shadow-md"
                  : "border-gray-100 shadow-sm"
              }`}
            >
              <div className="flex items-center gap-3 p-3">
                {/* Day badge */}
                <div
                  className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-bold text-xs flex-shrink-0 ${
                    isToday ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <span>{DAYS_KO[i]}</span>
                  <span className="text-sm leading-none mt-0.5">
                    {date.split("-")[2]}
                  </span>
                </div>

                {recipe ? (
                  <button
                    onClick={() => setExpandedDay(isExpanded ? null : date)}
                    className="flex-1 flex items-center gap-2 text-left"
                  >
                    <span className="text-2xl">{recipe.emoji}</span>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm leading-tight">
                        {recipe.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {recipe.time} · {recipe.category}
                      </p>
                    </div>
                  </button>
                ) : (
                  <div className="flex-1 text-sm text-gray-400">
                    {isToday ? "오늘 뭐 먹지? — 자동 추천을 눌러보세요" : "식단 미정"}
                  </div>
                )}

                {recipe && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleCook(date)}
                      title="요리하기"
                      className="w-8 h-8 flex items-center justify-center text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                    >
                      🍳
                    </button>
                    <button
                      onClick={() => clearDay(date)}
                      title="삭제"
                      className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors text-sm"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Expanded recipe detail */}
              {isExpanded && recipe && (
                <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                  {recipe.tip && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 text-xs text-amber-800">
                      💡 {recipe.tip}
                    </div>
                  )}
                  <div className="space-y-2.5">
                    {recipe.steps.map((step, si) => (
                      <div key={si} className="flex gap-2.5">
                        <div className="w-5 h-5 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                          {si + 1}
                        </div>
                        <p className="text-xs text-gray-700 leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-xs text-gray-400">{recipe.source}</span>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(recipe.youtubeQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-red-500 font-medium hover:underline"
                    >
                      ▶ YouTube 보기
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Usage history */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-bold text-gray-800 text-base mb-3">요리 기록</h3>
          <div className="space-y-2">
            {history.slice(0, 7).map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between text-sm py-1"
              >
                <span className="text-gray-700">
                  🍽 {u.recipeTitle}
                </span>
                <span className="text-gray-400 text-xs">{u.usedDate}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
