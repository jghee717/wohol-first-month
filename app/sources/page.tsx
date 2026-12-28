import type { Metadata } from "next";
import { SOURCES } from "@/data/costs";
export const metadata: Metadata = { title: "자료 출처와 확인 날짜", description: "워홀 첫 달이 계산에 쓰는 비용, 최저임금, 일본어교실 자료의 출처와 확인 날짜.", alternates: { canonical: "/sources" } };

export default function Page() {
  const list = Object.values(SOURCES);
  const group = (official: boolean) => (
    <ul className="srcs">{list.filter((s) => s.official === official).map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a><p>{s.what}</p><small>{s.checked} 확인</small></li>)}</ul>
  );
  return (
    <main>
      <div className="intro"><h1>자료 출처와 확인 날짜</h1><p>확인하지 못한 금액은 넣지 않고 합계에서 뺐어요. 그런 항목은 계산 결과에 “데이터 없음”으로 나와요.</p></div>
      <section className="block"><h2>공공기관</h2>{group(true)}</section>
      <section className="block"><h2>민간 자료</h2><p>공식 통계가 없는 항목은 공개된 판매가와 조사값을 썼어요. 실제 금액은 업체에 확인하세요.</p>{group(false)}</section>
      <section className="block"><h2>AI 답변</h2><p>GenRank.com이 매주 측정한 자료예요. 추천 목록은 AI가 많이 언급한 순서이고 품질 순위가 아니에요.</p><p><a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">출처: GenRank.com</a></p></section>
      <section className="block"><h2>환율</h2><p><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></p></section>
    </main>
  );
}
