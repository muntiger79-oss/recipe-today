import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const tvKey = process.env.TAVILY_API_KEY;

  if (!tvKey || tvKey.startsWith("여기에")) {
    return NextResponse.json(
      { error: "TAVILY_API_KEY가 .env.local에 설정되지 않았습니다." },
      { status: 500 }
    );
  }

  const { ingredients } = await req.json() as { ingredients: string[] };
  if (!ingredients?.length) {
    return NextResponse.json({ error: "재료를 먼저 추가해주세요." }, { status: 400 });
  }

  const query = `EBS 최고의 요리비결 ${ingredients.slice(0, 4).join(" ")} 레시피 만드는법`;

  const tvRes = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: tvKey,
      query,
      search_depth: "advanced",
      include_answer: true,
      include_raw_content: false,
      max_results: 8,
      // 한국 레시피 관련 도메인 우선
      include_domains: [
        "ebs.co.kr",
        "tistory.com",
        "naver.com",
        "10000recipe.com",
        "haemukja.com",
        "wtable.co.kr",
        "ytn.co.kr",
      ],
    }),
  });

  if (!tvRes.ok) {
    return NextResponse.json(
      { error: `Tavily 오류: ${tvRes.statusText}` },
      { status: 502 }
    );
  }

  const data = await tvRes.json();

  // 관련도 낮은 결과 필터링 (score 0.3 미만 제외)
  const filtered = (data.results ?? []).filter(
    (r: { score: number }) => r.score >= 0.3
  );

  // AI 요약이 영어면 그대로 두되, 한국어 결과가 있으면 우선 표시
  const answer: string | null = data.answer ?? null;

  return NextResponse.json({
    answer,
    results: filtered.slice(0, 5).map((r: {
      title: string;
      url: string;
      content: string;
      score: number;
    }) => ({
      title: r.title,
      url: r.url,
      snippet: r.content?.slice(0, 300),
      score: r.score,
    })),
    query,
  });
}
