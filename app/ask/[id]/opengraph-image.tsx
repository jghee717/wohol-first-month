import { finding, question } from "@/lib/ask";
import { getAsk } from "@/lib/genrank";
import { ogAsk } from "@/lib/og";
export const alt = "AI 답에서 일본 워홀 정보를 센 결과";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const q = question((await params).id)!;
  const { data } = await getAsk();
  return ogAsk(q.text, (data && finding(data, q.id)) ?? "일본 워홀이라면 다르게 물어보세요");
}
