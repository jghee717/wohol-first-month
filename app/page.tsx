import type { Metadata } from "next";
import HomeView from "@/components/HomeView";
import { DEFAULTS } from "@/lib/calc";

export const revalidate = 3600;
export const metadata: Metadata = { title: { absolute: "AI가 추천한 유학원, 일본 워홀 비자도 받아 줄까? 초기비용 계산 | 워홀 첫 달" }, description: "AI가 추천한 유학원을 일본 공관의 비자 대행기관 명단과 맞춰 보고, 살 도시에 맞춰 일본 워홀 초기 자금과 월세, 생활비를 계산해요.", alternates: { canonical: "/" } };

export default function Page() {
  return <HomeView inputs={DEFAULTS} check title="AI가 추천한 유학원, 일본 비자도 받아 줄까요?" lead="AI가 말한 이름을 일본 공관 명단과 맞춰 보고, 못 들은 돈까지 미리 계산해 드려요." />;
}
