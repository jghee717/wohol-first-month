import { named, verdict } from "@/lib/agency";
import { getAsk } from "@/lib/genrank";
import { ogAsk } from "@/lib/og";
export const alt = "AI가 추천한 유학원을 일본 공관의 비자 접수 명단과 맞춰 본 결과";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  const { data } = await getAsk();
  return ogAsk("AI가 추천한 유학원, 일본 비자도 받아 줄까요?", data ? verdict(named(data)) : "일본 공관 명단과 맞춰 봐요");
}
