export const INGREDIENT_EMOJI: Record<string, string> = {
  // 달걀/유제품
  계란: "🥚", 달걀: "🥚",
  우유: "🥛", 버터: "🧈", 치즈: "🧀",

  // 두부류 (대두→두부)
  두부: "🫘", 순두부: "🫘", 연두부: "🫘",

  // 채소
  대파: "🥬", 파: "🥬", 쪽파: "🥬",
  마늘: "🧄",
  양파: "🧅",
  당근: "🥕",
  감자: "🥔",
  고구마: "🍠",
  시금치: "🥬",
  배추: "🥬",
  양배추: "🥬",
  콩나물: "🌱",
  숙주: "🌱",
  애호박: "🫛",
  호박: "🫛",
  오이: "🥒",
  브로콜리: "🥦",
  고추: "🌶️",
  무: "🌿",
  생강: "🌿",
  깻잎: "🌿",
  부추: "🌿",
  다시마: "🍃",
  버섯: "🍄",
  표고버섯: "🍄",

  // 육류
  돼지고기: "🥩", 목살: "🥩", 앞다리살: "🥩",
  소고기: "🥩", 국거리: "🥩",
  삼겹살: "🥓",
  닭고기: "🍗", 닭: "🍗",
  햄: "🍖",
  소시지: "🌭",

  // 해산물
  바지락: "🐚",
  새우: "🦐",
  멸치: "🐟",
  참치캔: "🐠", 참치: "🐠",
  새우젓: "🦐",
  오징어: "🦑",
  꽃게: "🦀",

  // 곡물/면
  밥: "🍚",
  소면: "🍝",
  라면사리: "🍜", 라면: "🍜",
  쌀: "🌾",

  // 김치/발효식품
  김치: "🫙",

  // 양념/소스
  된장: "🟫",
  간장: "🫗", 국간장: "🫗",
  고추장: "🌶️",
  고춧가루: "🌶️",
  참기름: "💧",
  들기름: "💧",
  식용유: "🫗",
  소금: "🧂",
  설탕: "🍬",
  물엿: "🍯",
  마요네즈: "🫙",
  식초: "🫗",
  후추: "🫙",
  깨: "🌰",
  카레가루: "🍛",
};

export const INGREDIENT_DEFAULT_UNIT: Record<string, string> = {
  // 개수 (개)
  계란: "개", 달걀: "개",
  감자: "개", 양파: "개", 당근: "개", 오이: "개", 애호박: "개",
  브로콜리: "개", 고추: "개", 고구마: "개",
  닭: "마리", 닭고기: "g",

  // 모 (두부)
  두부: "모", 순두부: "봉", 연두부: "봉",

  // g (육류·생선)
  돼지고기: "g", 목살: "g", 앞다리살: "g", 삼겹살: "g",
  소고기: "g", 국거리: "g",
  새우: "g", 오징어: "g", 바지락: "g", 꽃게: "g",
  소시지: "g", 햄: "g",
  버섯: "g", 표고버섯: "g",
  양배추: "g", 시금치: "g", 배추: "g", 콩나물: "g", 숙주: "g",
  김치: "g",

  // 쪽 (마늘)
  마늘: "쪽",

  // 단/묶음 (채소)
  대파: "단", 파: "단", 쪽파: "단",
  부추: "단", 깻잎: "묶음",

  // ml (액체 조미료)
  간장: "ml", 국간장: "ml",
  참기름: "ml", 들기름: "ml", 식용유: "ml", 식초: "ml",
  우유: "ml",

  // 큰술 (소스·장류)
  된장: "큰술", 고추장: "큰술",
  마요네즈: "큰술", 물엿: "큰술",

  // g (가루·조미료)
  소금: "g", 설탕: "g", 고춧가루: "g", 후추: "g",
  카레가루: "g", 깨: "g",

  // 팩·봉지
  참치캔: "캔",
  소면: "봉지", 라면사리: "봉지", 라면: "봉지",

  // 기타
  버터: "g", 치즈: "장",
  밥: "공기", 쌀: "g",
};

export function getDefaultUnit(name: string): string {
  const normalized = name.replace(/\s/g, "");
  if (INGREDIENT_DEFAULT_UNIT[normalized]) return INGREDIENT_DEFAULT_UNIT[normalized];
  for (const [key, unit] of Object.entries(INGREDIENT_DEFAULT_UNIT)) {
    if (normalized.includes(key) || key.includes(normalized)) return unit;
  }
  return "개";
}

export function getIngredientEmoji(name: string): string {
  const normalized = name.replace(/\s/g, "");
  // Exact match first
  if (INGREDIENT_EMOJI[normalized]) return INGREDIENT_EMOJI[normalized];
  // Substring match
  for (const [key, emoji] of Object.entries(INGREDIENT_EMOJI)) {
    if (normalized.includes(key) || key.includes(normalized)) return emoji;
  }
  return "🥬";
}
