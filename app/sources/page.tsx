import type { Metadata } from "next";
import { FX_BASE, SOURCES } from "@/data/costs";
import { AGENTS, LISTS, LISTS_CHECKED } from "@/lib/agents";
import { answersOf, weeksOf } from "@/lib/ask";
import { getAsk, getPairs } from "@/lib/genrank";
import { CARDS, CARD_CHECKED } from "@/lib/idcard";
import { KNOWN, known, lastOf } from "@/lib/pair";
import Reload from "@/components/Reload";
import { getFx } from "@/lib/fx";

export const revalidate = 3600;
export const metadata: Metadata = { title: "자료 출처와 확인 날짜", description: "워홀 첫 달이 계산에 쓰는 비용, 최저임금, 일본어교실 자료의 출처와 확인 날짜.", alternates: { canonical: "/sources" } };

export default async function Page() {
  const [ask, fx, pairs] = await Promise.all([getAsk(), getFx(), getPairs()]);
  const last = ask.data && weeksOf(answersOf(ask.data, "agency")).at(-1);
  const list = Object.values(SOURCES);
  const group = (official: boolean) => (
    <ul className="srcs">{list.filter((s) => s.official === official).map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a><p>{s.what}</p><small>{s.checked} 확인</small></li>)}</ul>
  );
  return (
    <main>
      <div className="intro"><h1>자료 출처와 확인 날짜</h1><p>확인하지 못한 금액은 넣지 않고 합계에서 뺐어요. 그런 항목은 계산 결과에 “데이터 없음”으로 나와요.</p></div>
      <section className="block" id="status">
        <h2>자료 상태</h2>
        <dl className="status">
          <div><dt>AI 답 (한국어)</dt><dd>{last ? `${last} 주 측정. ${ask.message ?? (ask.fresh ? "GenRank에서 새로 받은 답이에요." : "GenRank의 가장 최근 주와 같아서 저장해 둔 답을 보여 줘요.")}` : ask.message}</dd></div>
          <div><dt>AI 답 (일본어)</dt><dd>{pairs.data ? `${lastOf(pairs.data, "ja")} 주 측정. ${pairs.message ?? "일본어 답은 GenRank가 매달 재요. 영수증의 처음 월세와 통신비에 써요."}` : "일본어 답을 받지 못해 지역 평균 월세로 계산하고 있어요."}</dd></div>
          <div><dt>환율</dt><dd>{fx.live ? `${fx.date} 환율을 받아 쓰고 있어요.` : `환율을 새로 받지 못해 ${FX_BASE.date}에 저장한 값을 쓰고 있어요.`}</dd></div>
          <div><dt>비자 대행기관 명단</dt><dd>{Object.entries(LISTS).map(([k, l]) => <span key={k}><a className="src" href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a> {l.date} 기준 {AGENTS.filter((a) => a.area === k).length}곳<br /></span>)}{LISTS_CHECKED} 확인</dd></div>
        </dl>
        <Reload message={ask.message ?? pairs.message} week={last || null} label="새 답이 있는지 지금 확인" />
      </section>
      <section className="block"><h2>공공기관</h2>{group(true)}</section>
      <section className="block"><h2>민간 자료</h2><p>공식 통계가 없는 항목은 공개된 판매가와 조사값을 썼어요. 실제 금액은 업체에 확인하세요.</p>{group(false)}</section>
      <section className="block" id="card"><h2>통신사와 알바 앱의 가입 안내</h2><p>공항에서 받는 새 재류카드로 가입되는지 회사마다 공식 안내에서 확인했어요. 안내는 바뀔 수 있으니 가입하기 전에 다시 보세요.</p>
        <ul className="srcs">{CARDS.map((c) => <li key={c.ja}><a href={c.url} target="_blank" rel="noopener noreferrer">{known(c.ja)?.ko ?? c.ja} 공식 안내</a><p>{c.t}. {c.d}</p><small>{CARD_CHECKED} 확인</small></li>)}</ul></section>
      <section className="block"><h2>AI 답변</h2><p>GenRank.com이 한국어는 매주, 일본어는 매달 측정한 자료예요. 일본어 답에 나온 회사 {KNOWN.length}곳의 한국어 이름과 공식 사이트는 2027-01-01에 확인했어요. 추천 목록은 AI가 많이 언급한 순서이고 품질 순위가 아니에요.</p><p><a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">출처: GenRank.com</a></p></section>
      <section className="block"><h2>환율</h2><p><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></p></section>
    </main>
  );
}
