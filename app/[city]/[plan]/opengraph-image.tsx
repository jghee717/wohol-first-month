import { ogImage } from "@/lib/og";
import { findPage } from "@/lib/plans";
export const alt = "조건별 워홀 초기 자금 계산 결과";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ city: string; plan: string }> }) {
  const { city, plan } = await params;
  const p = findPage(city, plan);
  return ogImage(`${p?.city.ko ?? "일본"} ${p?.plan?.ko ?? ""}`, p?.inputs);
}
