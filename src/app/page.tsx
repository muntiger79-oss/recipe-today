"use client";

import { useState, useEffect, useRef } from "react";
import type { Ingredient, RecipeUsage } from "@/types";
import { storage } from "@/lib/storage";
import { normalizeKorean } from "@/lib/utils";
import IngredientManager from "@/components/IngredientManager";
import RecipeSearch from "@/components/RecipeSearch";
import WeeklyPlanner from "@/components/WeeklyPlanner";

type Tab = "ingredients" | "recipes" | "planner";

const TABS: { id: Tab; label: string }[] = [
  { id: "ingredients", label: "🧅 재료 관리" },
  { id: "recipes", label: "🍽 레시피 찾기" },
  { id: "planner", label: "📅 주간 식단" },
];

// PIN gate — stored in sessionStorage so stays open during the session
function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pins, setPins] = useState<string[]>(["", "", "", ""]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleInput = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...pins];
    next[index] = digit;
    setPins(next);
    setError(false);

    if (digit && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    if (index === 3 && digit) {
      const entered = [...next.slice(0, 3), digit].join("");
      if (entered === "1092") {
        storage.setAuthenticated();
        onUnlock();
      } else {
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setPins(["", "", "", ""]);
          inputRefs.current[0]?.focus();
        }, 600);
        setError(true);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pins[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-400 to-amber-300 flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-xs text-center">
        <div className="text-5xl mb-4">🍳</div>
        <h1 className="text-xl font-bold text-gray-800 mb-1">오늘의 레시피</h1>
        <p className="text-sm text-gray-500 mb-6">4자리 비밀번호를 입력해주세요</p>

        <div
          className="flex justify-center gap-3 mb-4"
          style={shake ? { animation: "shake 0.5s ease" } : {}}
        >
          {pins.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="password"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleInput(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`w-12 h-12 text-center text-xl font-bold border-2 rounded-xl focus:outline-none transition-colors ${
                error
                  ? "border-red-400 bg-red-50"
                  : digit
                  ? "border-orange-400 bg-orange-50"
                  : "border-gray-200 focus:border-orange-400"
              }`}
              autoFocus={i === 0}
            />
          ))}
        </div>

        {error && (
          <p className="text-sm text-red-500 font-medium">
            비밀번호가 틀렸어요 😅
          </p>
        )}

        <p className="text-xs text-gray-400 mt-6">
          우리 가족을 위한 레시피 앱 💕
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [unlocked, setUnlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("ingredients");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [usageHistory, setUsageHistory] = useState<RecipeUsage[]>([]);

  useEffect(() => {
    const ok = storage.isAuthenticated();
    setUnlocked(ok);
    if (ok) {
      setIngredients(storage.getIngredients());
      setUsageHistory(storage.getUsageHistory());
    }
    setReady(true);
  }, []);

  const handleUnlock = () => {
    setUnlocked(true);
    setIngredients(storage.getIngredients());
    setUsageHistory(storage.getUsageHistory());
  };

  const handleIngredientsChange = (updated: Ingredient[]) => {
    setIngredients(updated);
    storage.setIngredients(updated);
  };

  const handleCookRecipe = (
    recipeId: number,
    recipeTitle: string,
    usedIngs: string[]
  ) => {
    const updated = [...ingredients];
    usedIngs.forEach((ingName) => {
      const idx = updated.findIndex(
        (i) =>
          normalizeKorean(i.name).includes(normalizeKorean(ingName)) ||
          normalizeKorean(ingName).includes(normalizeKorean(i.name))
      );
      if (idx !== -1) {
        const newQty = updated[idx].quantity - 1;
        if (newQty <= 0) {
          updated.splice(idx, 1);
        } else {
          updated[idx] = { ...updated[idx], quantity: newQty };
        }
      }
    });
    handleIngredientsChange(updated);

    const usage: RecipeUsage = {
      id: Date.now().toString(),
      recipeId,
      recipeTitle,
      usedDate: new Date().toISOString().split("T")[0],
    };
    const newHistory = [usage, ...usageHistory];
    setUsageHistory(newHistory);
    storage.setUsageHistory(newHistory);
  };

  if (!ready) return null;
  if (!unlocked) return <PinGate onUnlock={handleUnlock} />;

  return (
    <div className="min-h-screen bg-orange-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-500 to-amber-400 text-white px-4 py-5">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold tracking-tight">🍳 오늘의 레시피</h1>
          <p className="text-sm opacity-90 mt-0.5">
            냉장고 재료로 찾는 EBS 요리비결 · 재료{" "}
            <span className="font-bold">{ingredients.length}</span>개 보유
          </p>
        </div>
      </header>

      {/* Tab bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="flex max-w-2xl mx-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-3.5 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "text-orange-600 border-b-2 border-orange-500"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 pb-10">
        {tab === "ingredients" && (
          <IngredientManager
            ingredients={ingredients}
            onChange={handleIngredientsChange}
          />
        )}
        {tab === "recipes" && (
          <RecipeSearch ingredients={ingredients} onCook={handleCookRecipe} />
        )}
        {tab === "planner" && (
          <WeeklyPlanner ingredients={ingredients} onCook={handleCookRecipe} />
        )}
      </main>
    </div>
  );
}
