"use client";

import { useState, useEffect } from "react";
import type { Ingredient } from "@/types";
import { getIngredientEmoji } from "@/data/ingredientEmojis";

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  score: number;
}

interface Props {
  ingredients: Ingredient[];
}

export default function EBSRecipeSearch({ ingredients }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  // 재료 목록 바뀌면 선택 초기화
  useEffect(() => {
    setSelected(new Set());
    setSearched(false);
  }, [ingredients.length]);

  const toggle = (name: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(ingredients.map((i) => i.name)));
  const clearAll = () => setSelected(new Set());

  const search = async () => {
    const chosen = selected.size > 0
      ? ingredients.filter((i) => selected.has(i.name)).map((i) => i.name)
      : ingredients.map((i) => i.name);

    if (!chosen.length) {
      setError("재료를 먼저 추가해주세요.");
      return;
    }
    setLoading(true);
    setError(null);
    setSearched(false);

    try {
      const res = await fetch("/api/ai-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients: chosen }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "검색 중 오류가 발생했습니다.");
      } else {
        setAnswer(data.answer ?? null);
        setResults(data.results ?? []);
        setQuery(data.query ?? "");
        setSearched(true);
      }
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const chosenCount = selected.size || ingredients.length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-400 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white text-sm">🔍 EBS 레시피 실시간 검색</h3>
            <p className="text-orange-100 text-xs mt-0.5">Tavily로 실제 방송 레시피를 찾아요</p>
          </div>
          <button
            onClick={search}
            disabled={loading || !ingredients.length}
            className="bg-white text-orange-600 font-bold text-xs px-4 py-2 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-orange-50 transition-colors flex items-center gap-1.5"
          >
            {loading ? (
              <>
                <span className="inline-block w-3 h-3 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                검색 중
              </>
            ) : (
              `검색하기 (${chosenCount}개)`
            )}
          </button>
        </div>
      </div>

      {/* 재료 선택 영역 */}
      {ingredients.length > 0 && (
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-gray-600">재료 선택 (탭하면 선택)</p>
            <div className="flex gap-2">
              <button
                onClick={selectAll}
                className="text-xs text-orange-500 font-medium hover:underline"
              >
                전체
              </button>
              <span className="text-gray-300">|</span>
              <button
                onClick={clearAll}
                className="text-xs text-gray-400 hover:underline"
              >
                초기화
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {ingredients.map((ing) => {
              const isOn = selected.has(ing.name);
              return (
                <button
                  key={ing.id}
                  onClick={() => toggle(ing.name)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    isOn
                      ? "bg-orange-500 text-white border-orange-500 shadow-sm"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:border-orange-300"
                  }`}
                >
                  <span>{getIngredientEmoji(ing.name)}</span>
                  <span>{ing.name}</span>
                </button>
              );
            })}
          </div>
          {selected.size === 0 && (
            <p className="text-xs text-gray-400 mt-2">
              선택 없이 검색하면 전체 재료로 검색합니다
            </p>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="px-4 py-3 bg-red-50 border-b border-red-100">
          <p className="text-red-600 text-sm">⚠️ {error}</p>
          {error.includes("TAVILY_API_KEY") && (
            <p className="text-red-400 text-xs mt-1">
              .env.local 파일에 TAVILY_API_KEY를 설정해주세요
            </p>
          )}
        </div>
      )}

      {/* Results */}
      {searched && (
        <div className="p-4 space-y-3">
          {query && (
            <p className="text-xs text-gray-400">
              검색어: <span className="text-gray-600 font-medium">{query}</span>
            </p>
          )}

          {/* AI 요약 답변 */}
          {answer && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-xs font-bold text-amber-700 mb-2">✨ AI 레시피 요약</p>
              <p className="text-sm text-amber-900 leading-relaxed whitespace-pre-line">
                {answer}
              </p>
              {/[a-zA-Z]{10,}/.test(answer) && (
                <p className="text-xs text-amber-500 mt-2">
                  * 검색 결과에 따라 영어로 표시될 수 있습니다. 아래 링크에서 한국어 레시피를 확인해보세요.
                </p>
              )}
            </div>
          )}

          {/* 검색 결과 링크 */}
          {results.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-500">📋 관련 레시피 페이지</p>
              {results.map((r, i) => (
                <a
                  key={i}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-gray-100 p-3 hover:border-orange-200 hover:bg-orange-50 transition-colors"
                >
                  <p className="font-semibold text-sm text-gray-800 leading-tight line-clamp-2">
                    {r.title}
                  </p>
                  {r.snippet && (
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                      {r.snippet}
                    </p>
                  )}
                  <p className="text-xs text-orange-400 mt-1.5 truncate">{r.url}</p>
                </a>
              ))}
            </div>
          ) : (
            !answer && (
              <p className="text-center text-sm text-gray-400 py-4">
                검색 결과가 없습니다. 다른 재료를 선택해보세요.
              </p>
            )
          )}
        </div>
      )}

      {/* 초기 안내 */}
      {!searched && !loading && !error && ingredients.length === 0 && (
        <div className="px-4 py-4 text-center text-sm text-gray-400">
          재료 관리 탭에서 재료를 추가하면 EBS 레시피를 검색할 수 있어요
        </div>
      )}
    </div>
  );
}
