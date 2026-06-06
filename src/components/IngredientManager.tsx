"use client";

import { useState } from "react";
import type { Ingredient } from "@/types";
import { getExpiryStatus, getDaysUntilExpiry } from "@/lib/utils";
import { getIngredientEmoji, getDefaultUnit } from "@/data/ingredientEmojis";

interface Props {
  ingredients: Ingredient[];
  onChange: (updated: Ingredient[]) => void;
  onAdd?: (name: string) => void;
}

const UNITS = ["개", "g", "kg", "ml", "모", "봉지", "캔", "팩", "컵", "큰술", "작은술", "단", "묶음", "포기", "마리", "장", "쪽"];

function defaultExpiry() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().split("T")[0];
}

export default function IngredientManager({ ingredients, onChange, onAdd }: Props) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("개");
  const [unitAutoSet, setUnitAutoSet] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [dupWarning, setDupWarning] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed || !expiryDate) return;

    const existing = ingredients.find(
      (i) => i.name.replace(/\s/g, "") === trimmed.replace(/\s/g, "")
    );
    if (existing) {
      // 같은 이름이면 수량만 합산
      const updated = ingredients.map((i) =>
        i.id === existing.id
          ? { ...i, quantity: i.quantity + (parseFloat(quantity) || 1), expiryDate }
          : i
      );
      onChange(updated);
      onAdd?.(`${trimmed} (수량 추가)`);
    } else {
      const newIng: Ingredient = {
        id: Date.now().toString(),
        name: trimmed,
        quantity: parseFloat(quantity) || 1,
        unit,
        purchaseDate,
        expiryDate,
      };
      onChange([...ingredients, newIng]);
      onAdd?.(trimmed);
    }

    setDupWarning(false);
    setUnitAutoSet(false);
    setName("");
    setQuantity("1");
    setUnit("개");
    setPurchaseDate(new Date().toISOString().split("T")[0]);
    setExpiryDate(defaultExpiry());
  };

  const handleNameChange = (val: string) => {
    setName(val);
    const trimmed = val.trim();
    if (trimmed.length > 0) {
      // 단위 자동 설정
      const autoUnit = getDefaultUnit(trimmed);
      setUnit(autoUnit);
      setUnitAutoSet(true);
      // 중복 체크
      setDupWarning(
        ingredients.some(
          (i) => i.name.replace(/\s/g, "") === trimmed.replace(/\s/g, "")
        )
      );
    } else {
      setDupWarning(false);
      setUnitAutoSet(false);
    }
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
          <div>
            <input
              type="text"
              placeholder="재료 이름 (예: 두부, 계란)"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors ${
                dupWarning
                  ? "border-amber-400 bg-amber-50 focus:border-amber-500"
                  : "border-gray-200 focus:border-orange-400"
              }`}
            />
            {dupWarning && (
              <p className="text-xs text-amber-600 mt-1 ml-1">
                이미 있는 재료예요 — 추가하면 수량이 합산됩니다
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-20 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-orange-400 text-center"
            />
            <div className="flex-1 relative">
              <select
                value={unit}
                onChange={(e) => { setUnit(e.target.value); setUnitAutoSet(false); }}
                className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none transition-colors ${
                  unitAutoSet
                    ? "border-orange-300 bg-orange-50 focus:border-orange-400"
                    : "border-gray-200 focus:border-orange-400"
                }`}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
              {unitAutoSet && (
                <span className="absolute -top-2 right-2 text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded-full leading-none">
                  자동
                </span>
              )}
            </div>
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

      {/* Ingredient grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-gray-800 text-base">
            냉장고 재료{" "}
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
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {sorted.map((ing) => {
              const status = getExpiryStatus(ing.expiryDate);
              const days = getDaysUntilExpiry(ing.expiryDate);
              return (
                <div
                  key={ing.id}
                  className={`relative flex flex-col items-center justify-center p-3 rounded-2xl border text-center ${
                    status === "expired"
                      ? "bg-red-50 border-red-200"
                      : status === "warning"
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-gray-50 border-gray-100"
                  }`}
                >
                  {/* 삭제 버튼 */}
                  <button
                    onClick={() => remove(ing.id)}
                    className="absolute top-1.5 left-1.5 w-5 h-5 flex items-center justify-center text-gray-300 hover:text-red-400 transition-colors text-xs rounded-full hover:bg-red-50"
                  >
                    ✕
                  </button>

                  {/* 수량 배지 */}
                  {ing.quantity > 1 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1 leading-none">
                      {ing.quantity}
                    </span>
                  )}

                  <div className="text-3xl mb-1 mt-2">{getIngredientEmoji(ing.name)}</div>
                  <div className="font-semibold text-xs text-gray-800 leading-tight">
                    {ing.name}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {ing.unit}
                  </div>

                  {status === "expired" && (
                    <span className="mt-1 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-medium">
                      만료
                    </span>
                  )}
                  {status === "warning" && days >= 0 && (
                    <span className="mt-1 text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full font-medium">
                      D-{days}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
