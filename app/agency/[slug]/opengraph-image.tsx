import { named, withPage } from "@/lib/agency";
import { getAsk } from "@/lib/genrank";
import { ogAsk } from "@/lib/og";
export const alt = "AI가 추천한 유학원을 일본 공관 명단과 맞춰 본 결과";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug), { data } = await getAsk();
  const x = data && withPage(named(data)).find((v) => v.slug === slug);
  return ogAsk("이 유학원, 일본 워홀 비자를 접수할 수 있을까요?", x ? `${x.name}: 일본 공관 명단에 ${x.agent ? "있어요" : "없어요"}` : "일본 공관 명단과 맞춰 봤어요");
}
