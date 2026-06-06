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

// 영양 태그 표시 설정
const TAG_STYLE: Record<string, { label: string; cls: string }> = {
  단백질:     { label: "단백질", cls: "bg-blue-100 text-blue-700" },
  철분:       { label: "철분",   cls: "bg-red-100 text-red-600" },
  칼슘:       { label: "칼슘",   cls: "bg-green-100 text-green-700" },
  채소:       { label: "채소",   cls: "bg-emerald-100 text-emerald-700" },
  성장기추천: { label: "성장기 ★", cls: "bg-orange-100 text-orange-600" },
};

// 성인+중학생 영양 우선순위 가중치
const NUTRITION_WEIGHT: Record<string, number> = {
  성장기추천: 4,
  단백질: 3,
  철분: 2,
  칼슘: 2,
  채소: 1,
};

function nutritionScore(tags?: string[]): number {
  if (!tags) return 0;
  return tags.reduce((sum, t) => sum + (NUTRITION_WEIGHT[t] ?? 0), 0);
}

// 주간 영양 균형 요약
function weekNutritionSummary(recipeIds: (number | null)[]): {
  protein: number; iron: number; calcium: number; veg: number;
} {
  let protein = 0, iron = 0, calcium = 0, veg = 0;
  for (const id of recipeIds) {
    if (!id) continue;
    const r = RECIPES.find((x) => x.id === id);
    if (!r?.tags) continue;
    if (r.tags.includes("단백질") || r.tags.includes("성장기추천")) protein++;
    if (r.tags.includes("철분")) iron++;
    if (r.tags.includes("칼슘")) calcium++;
    if (r.tags.includes("채소")) veg++;
  }
  return { protein, iron, calcium, veg };
}

export default function WeeklyPlanner({ ingredients, onCook }: Props) {
  const [plan, setPlan] = useState<WeeklyPlan>({});
  const [history, setHistory] = useState<RecipeUsage[]>([]);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [confirmDay, setConfirmDay] = useState<string | null>(null);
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
    const hasIngs = ingredients.length > 0;

    // 재료가 있을 때: 매칭 레시피를 반드시 포함하고 나머지는 랜덤
    // 재료가 없을 때: 완전 랜덤 (카테고리 다양성 보장)
    const withScores = RECIPES.map((r) => ({
      recipe: r,
      matchedMain: hasIngs ? scoreRecipe(r, ingredients).matchedMain : 0,
    }));

    // 랜덤 셔플
    const shuffled = [...withScores].sort(() => Math.random() - 0.5);

    const picked: number[] = [];
    const usedIds = new Set<number>();
    const usedCategories = new Set<string>();

    if (hasIngs) {
      // 1단계: 주재료 매칭 레시피 우선 (카테고리 겹치지 않게)
      const matched = shuffled.filter((s) => s.matchedMain >= 1);
      for (const s of matched) {
        if (picked.length >= 4) break;
        if (!usedIds.has(s.recipe.id) && !usedCategories.has(s.recipe.category)) {
          picked.push(s.recipe.id);
          usedIds.add(s.recipe.id);
          usedCategories.add(s.recipe.category);
        }
      }
      // 매칭 레시피가 카테고리 겹쳐서 4개 못 채우면 카테고리 무시하고 추가
      for (const s of matched) {
        if (picked.length >= 4) break;
        if (!usedIds.has(s.recipe.id)) {
          picked.push(s.recipe.id);
          usedIds.add(s.recipe.id);
        }
      }
    }

    // 2단계: 나머지 카테고리 다양하게 랜덤 채우기
    for (const s of shuffled) {
      if (picked.length >= 7) break;
      if (!usedIds.has(s.recipe.id) && !usedCategories.has(s.recipe.category)) {
        picked.push(s.recipe.id);
        usedIds.add(s.recipe.id);
        usedCategories.add(s.recipe.category);
      }
    }
    // 3단계: 카테고리 상관없이 채우기
    for (const s of shuffled) {
      if (picked.length >= 7) break;
      if (!usedIds.has(s.recipe.id)) {
        picked.push(s.recipe.id);
        usedIds.add(s.recipe.id);
      }
    }

    // 요일 배치도 랜덤
    const finalOrder = [...picked].sort(() => Math.random() - 0.5);

    const newPlan: WeeklyPlan = {};
    weekDates.forEach((date, i) => {
      newPlan[date] = finalOrder[i] ?? null;
    });
    updatePlan(newPlan);
  };

  const clearDay = (date: string) => {
    updatePlan({ ...plan, [date]: null });
    if (expandedDay === date) setExpandedDay(null);
  };

  const handleCook = (date: string) => {
    const recipeId = plan[date];
    if (!recipeId) return;
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    onCook(recipe.id, recipe.title, recipe.allIngredients);
    updatePlan({ ...plan, [date]: null });
    setConfirmDay(null);
    setHistory(storage.getUsageHistory());
  };

  // 영양 균형 계산
  const planRecipeIds = weekDates.map((d) => plan[d] ?? null);
  const nutri = weekNutritionSummary(planRecipeIds);
  const filledDays = planRecipeIds.filter(Boolean).length;

  return (
    <div className="pt-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-800 text-base flex items-center gap-2">
            이번 주 식단
            <span className="text-xs font-normal bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
              👨‍👦 성인·중학생
            </span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date().toLocaleDateString("ko-KR", { month: "long", year: "numeric" })}
          </p>
        </div>
        <button
          onClick={autoGenerate}
          className="bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors"
        >
          🎲 자동 추천
        </button>
      </div>

      {/* 영양 균형 게이지 */}
      {filledDays > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-3">
          <p className="text-xs font-bold text-gray-600 mb-2">이번 주 영양 균형</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "단백질", count: nutri.protein, max: 5, color: "bg-blue-400" },
              { label: "철분", count: nutri.iron, max: 3, color: "bg-red-400" },
              { label: "칼슘", count: nutri.calcium, max: 3, color: "bg-green-400" },
              { label: "채소", count: nutri.veg, max: 3, color: "bg-emerald-400" },
            ].map(({ label, count, max, color }) => (
              <div key={label} className="text-center">
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
                  <div
                    className={`h-full ${color} rounded-full transition-all`}
                    style={{ width: `${Math.min(100, (count / max) * 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-xs font-bold text-gray-700">{count}/{max}</p>
              </div>
            ))}
          </div>
        </div>
      )}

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
                isToday ? "border-orange-400 shadow-md" : "border-gray-100 shadow-sm"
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
                  <span className="text-sm leading-none mt-0.5">{date.split("-")[2]}</span>
                </div>

                {recipe ? (
                  <button
                    onClick={() => setExpandedDay(isExpanded ? null : date)}
                    className="flex-1 flex items-center gap-2 text-left min-w-0"
                  >
                    <span className="text-2xl flex-shrink-0">{recipe.emoji}</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 text-sm leading-tight truncate">
                        {recipe.title}
                      </p>
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <span className="text-xs text-gray-400">{recipe.time}</span>
                        {recipe.tags?.slice(0, 2).map((tag) => {
                          const s = TAG_STYLE[tag];
                          return s ? (
                            <span
                              key={tag}
                              className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${s.cls}`}
                            >
                              {s.label}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="flex-1 text-sm text-gray-400">
                    {isToday ? "오늘 뭐 먹지? — 자동 추천을 눌러보세요" : "식단 미정"}
                  </div>
                )}

                {recipe && (
                  <div className="flex gap-1 flex-shrink-0">
                    {confirmDay === date ? (
                      <>
                        <button
                          onClick={() => handleCook(date)}
                          className="px-3 py-1.5 bg-orange-500 text-white text-xs font-bold rounded-lg"
                        >
                          ✓ 완료
                        </button>
                        <button
                          onClick={() => setConfirmDay(null)}
                          className="px-2 py-1.5 text-gray-400 text-xs rounded-lg hover:bg-gray-100"
                        >
                          취소
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setConfirmDay(date)}
                          className="px-2.5 py-1.5 text-xs font-medium text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                        >
                          🍳 요리
                        </button>
                        <button
                          onClick={() => clearDay(date)}
                          className="w-7 h-7 flex items-center justify-center text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors text-sm"
                        >
                          ✕
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Expanded recipe detail */}
              {isExpanded && recipe && (
                <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                  {/* 영양 태그 전체 */}
                  {recipe.tags && recipe.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {recipe.tags.map((tag) => {
                        const s = TAG_STYLE[tag];
                        return s ? (
                          <span
                            key={tag}
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}
                          >
                            {s.label}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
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
              <div key={u.id} className="flex items-center justify-between text-sm py-1">
                <span className="text-gray-700">🍽 {u.recipeTitle}</span>
                <span className="text-gray-400 text-xs">{u.usedDate}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
