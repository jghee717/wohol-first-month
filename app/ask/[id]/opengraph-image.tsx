import { finding, question } from "@/lib/ask";
import { getAsk, getPairs } from "@/lib/genrank";
import { pairFinding, PAIRS } from "@/lib/pair";
import { ogAsk } from "@/lib/og";
export const alt = "AI 답에서 일본 워홀 정보를 센 결과";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, pair = PAIRS.find((p) => p.page === id);
  if (pair) { const { data } = await getPairs(); return ogAsk(pair.ko, (data && pairFinding(data, pair.id)) ?? "일본어로 물으면 답이 달라요"); }
  const q = question(id)!;
  const { data } = await getAsk();
  return ogAsk(q.text, (data && finding(data, q.id)) ?? "일본 워홀이라면 다르게 물어보세요");
}
