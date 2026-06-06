"use client";

import { useState } from "react";
import type { Ingredient } from "@/types";
import { RECIPES } from "@/data/recipes";
import { scoreRecipe, matchIngredient } from "@/lib/utils";
import EBSRecipeSearch from "@/components/EBSRecipeSearch";

interface Props {
  ingredients: Ingredient[];
  onCook: (recipeId: number, title: string, usedIngs: string[]) => void;
}

const CATEGORIES = ["전체", "찌개", "메인요리", "반찬", "밥요리", "국물요리", "면요리"];

export default function RecipeSearch({ ingredients, onCook }: Props) {
  const [category, setCategory] = useState("전체");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const hasIngs = ingredients.length > 0;

  const scored = RECIPES.map((r) => {
    const sc = scoreRecipe(r, ingredients);
    const missingCount = r.allIngredients.filter(
      (i) => !matchIngredient(i, ingredients)
    ).length;
    return { ...sc, missingCount };
  });

  const filtered =
    category === "전체"
      ? scored
      : scored.filter((s) => s.recipe.category === category);

  // 보유 재료로 만들 수 있는 레시피 (주재료 1개 이상 매칭)
  const canMake = filtered
    .filter((s) => s.matchedMain >= 1)
    .sort((a, b) => b.mainScore - a.mainScore || b.allScore - a.allScore);

  // 일부 재료 있음 (전체 재료 1개 이상 매칭, 주재료 없음)
  const partial = filtered
    .filter((s) => s.matchedMain === 0 && s.matchedAll >= 1)
    .sort((a, b) => b.allScore - a.allScore);

  // 재료 없음
  const none = filtered
    .filter((s) => s.matchedAll === 0)
    .sort((a, b) => a.recipe.id - b.recipe.id);

  const handleCook = (recipeId: number, title: string, allIngs: string[]) => {
    onCook(recipeId, title, allIngs);
    setConfirmId(null);
  };

  const renderCard = (s: (typeof scored)[0]) => {
    const r = s.recipe;
    const isOpen = expandedId === r.id;
    const canMakeNow = s.matchedMain >= 1;
    const hasPartial = s.matchedAll >= 1 && s.matchedMain === 0;

    return (
      <div
        key={r.id}
        className={`bg-white rounded-2xl shadow-sm border overflow-hidden ${
          canMakeNow
            ? "border-green-300"
            : hasPartial
            ? "border-orange-200"
            : "border-gray-100"
        }`}
      >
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
                      s.missingCount === 0
                        ? "bg-green-100 text-green-700"
                        : canMakeNow
                        ? "bg-green-50 text-green-600"
                        : hasPartial
                        ? "bg-orange-100 text-orange-600"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {s.missingCount === 0
                      ? "✓ 재료 완비"
                      : canMakeNow
                      ? `부족 ${s.missingCount}개`
                      : hasPartial
                      ? `재료 ${s.matchedAll}개 보유`
                      : "재료 필요"}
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

          {/* 재료 칩 */}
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

        {/* 버튼 행 */}
        {confirmId === r.id ? (
          <div className="flex border-t border-orange-100 bg-orange-50 divide-x divide-orange-100">
            <div className="flex-1 py-3 px-3 text-xs text-orange-700 font-medium flex items-center justify-center text-center">
              재료가 목록에서 사라져요
            </div>
            <button
              onClick={() => handleCook(r.id, r.title, r.allIngredients)}
              className="flex-1 py-3 text-sm text-white font-bold bg-orange-500 hover:bg-orange-600 transition-colors"
            >
              ✓ 완료
            </button>
            <button
              onClick={() => setConfirmId(null)}
              className="px-4 py-3 text-sm text-gray-500 hover:bg-gray-100 transition-colors"
            >
              취소
            </button>
          </div>
        ) : (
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
              onClick={() => setConfirmId(r.id)}
              className="flex-1 py-3 text-sm text-orange-600 font-semibold hover:bg-orange-50 transition-colors"
            >
              🍳 요리하기
            </button>
          </div>
        )}

        {/* 레시피 단계 */}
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
                  <p className="text-sm text-gray-700 leading-relaxed">{step}</p>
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
  };

  return (
    <div className="pt-4 space-y-4">
      {/* EBS 실시간 검색 */}
      <EBSRecipeSearch ingredients={ingredients} />

      {!hasIngs && (
        <div className="bg-orange-50 rounded-2xl p-4 text-sm text-orange-700 border border-orange-200">
          💡 <strong>재료 관리</strong> 탭에서 보유 재료를 추가하면 만들 수 있는 레시피를 바로 추천해드려요
        </div>
      )}

      {/* 카테고리 필터 */}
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

      {/* ① 지금 만들 수 있는 레시피 */}
      {hasIngs && canMake.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-green-700">✅ 지금 만들 수 있어요</span>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              {canMake.length}개
            </span>
          </div>
          {canMake.map(renderCard)}
        </div>
      )}

      {/* ② 재료 일부 보유 */}
      {hasIngs && partial.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-orange-600">🛒 재료 추가하면 만들 수 있어요</span>
            <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">
              {partial.length}개
            </span>
          </div>
          {partial.map(renderCard)}
        </div>
      )}

      {/* ③ 전체 레시피 */}
      <div className="space-y-3">
        {hasIngs && (canMake.length > 0 || partial.length > 0) && none.length > 0 && (
          <p className="text-xs font-bold text-gray-400 mt-2">📋 다른 레시피</p>
        )}
        {!hasIngs
          ? filtered.map(renderCard)
          : none.map(renderCard)}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400 text-sm">
          <div className="text-4xl mb-2">🥘</div>
          <p>해당 카테고리 레시피가 없어요</p>
        </div>
      )}
    </div>
  );
}
