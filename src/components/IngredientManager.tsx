"use client";

import { useState } from "react";
import type { Ingredient } from "@/types";
import { getExpiryStatus, getDaysUntilExpiry } from "@/lib/utils";

interface Props {
  ingredients: Ingredient[];
  onChange: (updated: Ingredient[]) => void;
}

const UNITS = ["개", "g", "ml", "팩", "봉지", "컵", "큰술", "묶음", "마리", "장", "쪽"];
const QUICK_ITEMS = [
  "계란", "두부", "대파", "마늘", "양파", "당근", "김치",
  "돼지고기", "소고기", "닭고기", "밥", "감자", "시금치", "콩나물",
  "애호박", "삼겹살", "오이", "소면", "카레가루",
];

export default function IngredientManager({ ingredients, onChange }: Props) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("개");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [expiryDate, setExpiryDate] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed || !expiryDate) return;
    const newIng: Ingredient = {
      id: Date.now().toString(),
      name: trimmed,
      quantity: parseFloat(quantity) || 1,
      unit,
      purchaseDate,
      expiryDate,
    };
    onChange([...ingredients, newIng]);
    setName("");
    setQuantity("1");
    setExpiryDate("");
  };

  const quickAdd = (itemName: string) => {
    if (ingredients.some((i) => i.name === itemName)) return;
    const defaultExpiry = new Date();
    defaultExpiry.setDate(defaultExpiry.getDate() + 7);
    const newIng: Ingredient = {
      id: Date.now().toString() + Math.random(),
      name: itemName,
      quantity: 1,
      unit: "개",
      purchaseDate: todayStr,
      expiryDate: defaultExpiry.toISOString().split("T")[0],
    };
    onChange([...ingredients, newIng]);
  };

  const remove = (id: string) => onChange(ingredients.filter((i) => i.id !== id));

  const removeExpired = () =>
    onChange(ingredients.filter((i) => getExpiryStatus(i.expiryDate) !== "expired"));

  const sorted = [...ingredients].sort(
    (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
  );

  const expiredCount = ingredients.filter(
    (i) => getExpiryStatus(i.expiryDate) === "expired"
  ).length;

  return (
    <div className="space-y-4 pt-4">
      {/* Add form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h2 className="font-bold text-gray-800 mb-3 text-base">재료 직접 추가</h2>
        <div className="space-y-2.5">
          <input
            type="text"
            placeholder="재료 이름 (예: 두부, 계란)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-400 transition-colors"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-20 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-400 text-center"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-400"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">구매일</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">
                유통기한 <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={expiryDate}
                min={todayStr}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>
          <button
            onClick={add}
            disabled={!name.trim() || !expiryDate}
            className="w-full bg-orange-500 text-white rounded-xl py-3 font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-orange-600 transition-colors"
          >
            + 재료 추가
          </button>
        </div>
      </div>

      {/* Quick add */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h2 className="font-bold text-gray-800 mb-2 text-base">자주 쓰는 재료 빠른 추가</h2>
        <p className="text-xs text-gray-400 mb-3">탭하면 유통기한 7일로 자동 추가됩니다</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_ITEMS.map((item) => {
            const already = ingredients.some((i) => i.name === item);
            return (
              <button
                key={item}
                onClick={() => quickAdd(item)}
                disabled={already}
                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${
                  already
                    ? "bg-orange-50 text-orange-500 border-orange-200 font-semibold cursor-default"
                    : "bg-white text-gray-500 border-gray-200 hover:border-orange-400 hover:text-orange-500"
                }`}
              >
                {already ? "✓ " : ""}{item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ingredient list */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-gray-800 text-base">
            보유 재료{" "}
            <span className="text-orange-500">{ingredients.length}개</span>
          </h2>
          {expiredCount > 0 && (
            <button
              onClick={removeExpired}
              className="text-xs text-red-500 border border-red-200 rounded-lg px-3 py-1 hover:bg-red-50 transition-colors"
            >
              만료 {expiredCount}개 삭제
            </button>
          )}
        </div>

        {ingredients.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">
            <div className="text-4xl mb-2">🛒</div>
            <p>위에서 재료를 추가해주세요</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sorted.map((ing) => {
              const status = getExpiryStatus(ing.expiryDate);
              const days = getDaysUntilExpiry(ing.expiryDate);
              return (
                <div
                  key={ing.id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    status === "expired"
                      ? "bg-red-50 border-red-200"
                      : status === "warning"
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-gray-50 border-gray-100"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-gray-800">
                        {ing.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {ing.quantity}
                        {ing.unit}
                      </span>
                      {status === "expired" && (
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
                          만료됨
                        </span>
                      )}
                      {status === "warning" && days >= 0 && (
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
                          D-{days}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      유통기한: {ing.expiryDate} · 구매: {ing.purchaseDate}
                    </div>
                  </div>
                  <button
                    onClick={() => remove(ing.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors p-1 ml-2 flex-shrink-0"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
