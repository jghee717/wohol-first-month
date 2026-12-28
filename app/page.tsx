import type { Metadata } from "next";
import HomeView from "@/components/HomeView";
import { DEFAULTS } from "@/lib/calc";

export const revalidate = 3600;
export const metadata: Metadata = { title: { absolute: "일본 워홀에 대한 모든 것: 초기비용, 집, 일본어, 일자리 | 워홀 첫 달" }, alternates: { canonical: "/" } };

export default function Page() {
  return <HomeView inputs={DEFAULTS} title="일본 워홀에 대한 모든 것" lead={"집값, 일본어교실, 일자리, 도착 후 할 일을 살 곳에 맞춰 보여 드려요.\n처음 금액은 도쿄 쉐어하우스 예시예요."} />;
}
