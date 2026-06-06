"use client";

import { useState } from "react";
import type { Ingredient } from "@/types";
import { RECIPES } from "@/data/recipes";
import { scoreRecipe, matchIngredient } from "@/lib/utils";

interface Props {
  ingredients: Ingredient[];
  onCook: (recipeId: number, title: string, usedIngs: string[]) => void;
}

const CATEGORIES = ["전체", "찌개", "메인요리", "반찬", "밥요리", "국물요리", "면요리"];

export default function RecipeSearch({ ingredients, onCook }: Props) {
  const [category, setCategory] = useState("전체");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const hasIngs = ingredients.length > 0;

  const baseList = hasIngs
    ? RECIPES.map((r) => ({ ...scoreRecipe(r, ingredients), recipe: r }))
        .filter((s) => s.matchedAll > 0)
        .sort((a, b) => b.mainScore - a.mainScore || b.allScore - a.allScore)
    : RECIPES.map((r) => ({
        recipe: r,
        mainScore: 0,
        allScore: 0,
        matchedMain: 0,
        matchedAll: 0,
      }));

  const displayList =
    category === "전체"
      ? baseList
      : baseList.filter((s) => s.recipe.category === category);

  const handleCook = (recipeId: number, title: string, allIngs: string[]) => {
    if (!confirm(`"${title}"을 만들면 사용한 재료가 차감됩니다.\n요리하시겠어요?`))
      return;
    onCook(recipeId, title, allIngs);
  };

  return (
    <div className="pt-4 space-y-4">
      {!hasIngs && (
        <div className="bg-orange-50 rounded-2xl p-4 text-sm text-orange-700 border border-orange-200">
          💡 <strong>재료 관리</strong> 탭에서 보유 재료를 먼저 추가하면 맞춤 레시피를 추천해드려요
        </div>
      )}

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              category === cat
                ? "bg-orange-500 text-white"
                : "bg-white text-gray-500 border border-gray-200 hover:border-orange-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {displayList.length === 0 && hasIngs && (
        <div className="text-center py-16 text-gray-400 text-sm">
          <div className="text-4xl mb-2">😢</div>
          <p>
            현재 재료로 만들 수 있는 <strong>{category}</strong> 레시피가 없어요
          </p>
          <p className="mt-1">재료를 더 추가해보세요!</p>
        </div>
      )}

      {/* Recipe cards */}
      <div className="space-y-3">
        {displayList.map((s) => {
          const r = s.recipe;
          const isOpen = expandedId === r.id;

          return (
            <div
              key={r.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
            >
              {/* Header */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className="text-4xl leading-none mt-0.5">{r.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-gray-800 text-base">{r.title}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{r.source}</p>
                      </div>
                      {hasIngs && (
                        <span
                          className={`flex-shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${
                            s.mainScore === 1
                              ? "bg-green-100 text-green-700"
                              : s.mainScore >= 0.5
                              ? "bg-orange-100 text-orange-600"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {s.mainScore === 1
                            ? "✓ 재료 완비"
                            : `재료 ${Math.round(s.allScore * 100)}%`}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                      <span>⏱ {r.time}</span>
                      <span>👨‍🍳 {r.difficulty}</span>
                      <span>🍽 {r.servings}</span>
                      <span>📂 {r.category}</span>
                    </div>
                  </div>
                </div>

                {/* Ingredient chips */}
                {hasIngs && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {r.allIngredients.map((ing) => {
                      const have = matchIngredient(ing, ingredients);
                      return (
                        <span
                          key={ing}
                          className={`text-xs px-2.5 py-1 rounded-full border ${
                            have
                              ? "bg-green-50 text-green-700 border-green-200 font-semibold"
                              : "bg-gray-50 text-gray-400 border-gray-100"
                          }`}
                        >
                          {have ? "✓ " : ""}
                          {ing}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action row */}
              <div className="flex border-t border-gray-100 divide-x divide-gray-100">
                <button
                  onClick={() => setExpandedId(isOpen ? null : r.id)}
                  className="flex-1 py-3 text-sm text-gray-600 font-medium hover:bg-gray-50 transition-colors"
                >
                  📋 {isOpen ? "닫기" : "요리 순서"}
                </button>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(r.youtubeQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 text-sm text-red-500 font-medium hover:bg-red-50 transition-colors text-center"
                >
                  ▶ YouTube
                </a>
                <button
                  onClick={() => handleCook(r.id, r.title, r.allIngredients)}
                  className="flex-1 py-3 text-sm text-orange-600 font-semibold hover:bg-orange-50 transition-colors"
                >
                  🍳 요리하기
                </button>
              </div>

              {/* Expanded steps */}
              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-gray-100">
                  {r.tip && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-sm text-amber-800">
                      💡 <strong>요리 팁:</strong> {r.tip}
                    </div>
                  )}
                  <div className="space-y-3">
                    {r.steps.map((step, i) => (
                      <div key={i} className="flex gap-3">
                        <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                          {i + 1}
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <p className="text-xs text-gray-400">출처: {r.source}</p>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(r.youtubeQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-red-500 font-medium hover:underline"
                    >
                      YouTube에서 영상 보기 →
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
