"use client";

import Link from "next/link";
import { AGENCY_CATEGORY, answersOf, weekText, type AskData } from "@/lib/ask";
import { compare, type Named } from "@/lib/agency";
import { LISTS } from "@/lib/agents";
import { type Result } from "@/lib/calc";
import { dayKo } from "@/lib/calendar";
import { tearDay, tearKo, toldKrw } from "@/lib/days";
import { aiList, gap, weekly } from "@/lib/gap";
import { cardFinding, cardSaid, cardsIn } from "@/lib/idcard";
import type { PairData } from "@/lib/pair";
import { Brand, GenRankSource, PairSource } from "./GenRankSource";

const TOP = 5;
/** AI가 추천한 유학원이 비자를 접수하는 곳인지와, AI마다 따로 뽑은 영수증. 숫자는 GenRank 답이 바뀔 때마다 다시 센다 */
export default function AiBill({ data, pairs, list, r, onAi, onMine, onAgents, onCard }: { data: AskData | null; pairs: PairData | null; list: Named[]; r: Result; /** 그 AI가 말한 돈과 빠뜨린 돈 보기 */ onAi: (name: string) => void; onMine: () => void; onAgents: () => void; /** 통신사별로 새 재류카드가 되는지 보기 */ onCard: () => void }) {
  const names = data ? aiList(data) : [];
  if (!data || !names.length) return null;
  const g = gap(data, ""), w = weekly(data), c = compare(list);
  const card = pairs && cardFinding(pairs), cards = card ? cardsIn(pairs, "sim") : null, said = card ? cardSaid(pairs) : null;
  const told = g.rows.filter((x) => x.said?.priced);
  const fee = [...new Set(g.list.filter((a) => a.priced?.includes("agentfee")).map((a) => a.name))];
  const stubs = names.map((n) => {
    const krw = toldKrw(r, gap(data, n.name).rows.filter((x) => x.said?.priced).map((x) => x.id));
    return { name: n.name, krw, day: r.noRent ? 0 : tearDay(r, krw), said: list.filter((x) => x.said.some((s) => s.ai === n.name)).length };
  });
  const all = stubs.every((s) => s.day === 0), best = Math.max(1, ...stubs.map((s) => s.day ?? 400));
  return (
    <section className="ai-bill" aria-labelledby="ai-bill-title">
      {c.total > 0 && <>
        <h3 id="lap-title">{c.hit ? `AI가 추천한 유학원 가운데 ${c.hit}곳만 비자를 접수할 수 있어요` : "AI가 추천한 유학원과 비자를 접수하는 곳은 한 곳도 겹치지 않아요"}</h3>
        <dl className="lap">
          <div><dt>AI가 추천한 유학원</dt><dd>{c.total}곳</dd></div>
          <div className="both"><dt>양쪽에 다 있는 이름</dt><dd>{c.hit}곳</dd></div>
          <div><dt>일본 공관이 정한 접수처</dt><dd>{c.agents}곳</dd></div>
        </dl>
        <p className="under">이름만 견준 결과이고, AI에게 한 질문에 일본은 없었어요. 많이 추천한 곳은 {list.slice(0, TOP).map((x, i) => <span key={x.name}>{i > 0 && ", "}<Brand name={x.name} href={x.url} /></span>)} 순이에요. 이름을 누르면 GenRank.com으로 가요. 품질 순위는 아니에요. <a className="src" href={AGENCY_CATEGORY} target="_blank" rel="noopener noreferrer">GenRank.com 유학원 순위</a></p>
      </>}
      {cards && <>
        <h3 id="card-title">{card}</h3>
        <dl className="shut">{(["shop", "no"] as const).map((way) => { const x = cards.shut.filter((s) => s.rule.way === way); return x.length > 0 && <div key={way}><dt>{x.map((s) => s.name).join(", ")}</dt><dd>{x[0].rule.t}</dd></div>; })}</dl>
        <p className="under">공항에서 받는 재류카드가 2026년 6월에 바뀌었어요. {said && (said.said ? `통신사와 알바 앱을 추천한 ${dayKo(said.week)} 주의 일본어 답 ${said.all}개 가운데 ${said.said}개만 재류카드를 말했어요.` : `통신사와 알바 앱을 추천한 ${dayKo(said.week)} 주의 일본어 답 ${said.all}개 가운데 재류카드를 말한 답은 없었어요.`)} 질문에 외국인이라는 말은 없었어요. <PairSource q="sim" /></p>
        <button type="button" className="more" onClick={onCard}>가입되는 통신사 보기</button>
      </>}
      <h3 id="ai-bill-title">{all ? `AI ${names.length}곳의 답으로 뽑으면 모두 출국 전에 찢어져요` : `AI ${names.length}곳의 답으로 뽑으면`}</h3>
      <ul className="stubs">
        {stubs.map((s) => (
          <li key={s.name}><button type="button" onClick={() => onAi(s.name)} style={{ height: 122 + ((s.day ?? 400) / best) * (all ? 0 : 60) }} aria-label={`${s.name}: 유학원 ${s.said}곳을 추천했고 알려 준 돈은 ${s.krw < 5_000 ? "0원" : `${Math.round(s.krw / 10_000)}만 원`}. 한 말 보기`}>
            <span>{s.name}</span><small>유학원 {s.said}곳</small><b>{s.krw < 5_000 ? "0원" : s.day === 0 ? `${Math.round(s.krw / 10_000)}만 원` : tearKo(s.day)}</b>
          </button></li>
        ))}
      </ul>
      <p className="under">AI마다 추천한 유학원 수와, 첫 달 돈 가운데 금액을 알려 준 만큼이에요. {weekText(answersOf(data, "agency"))}. <GenRankSource q="agency" /></p>
      <div className="two">
        <button type="button" className="more" onClick={onMine}>내가 받은 답 넣어 보기</button>
        <button type="button" className="more" onClick={onAgents}>비자 맡길 곳 보기</button>
      </div>
      <details className="how">
        <summary>어떻게 셌나요?</summary>
        <p>“워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”에 AI가 한 답 {g.list.length}개를 영수증 항목 {g.rows.length}개와 맞춰 봤어요. {told.length ? `금액이 나온 항목은 ${told.map((x) => x.ko).join(", ")}이에요.` : `${g.rows.map((x) => x.ko).join(", ")} 모두 금액이 없었어요.`} {fee.length > 0 && `유학원에 대행이나 대필을 맡길 때의 수수료는 ${fee.join(", ")}에서 나왔지만, 맡길 때만 드는 돈이라 이 영수증에 넣지 않았어요. `}{w && (w.gained.length || w.lost.length ? `${dayKo(w.week)} 주에는 지난주와 달라진 항목이 ${w.gained.length + w.lost.length}개 있어요.` : `가장 최근인 ${dayKo(w.week)} 주도 지난주와 같아요.`)} <Link className="src" href="/ask/agency">AI마다 실제로 한 말</Link></p>
        {c.total > 0 && <p>AI가 추천한 이름은 {list.map((x, i) => <span key={x.name}>{i > 0 && ", "}<Brand name={x.name} href={x.url} />{x.agent && "(명단에 있음)"}</span>)}이에요. 일본 공관이 공개한 지정 대행기관 명단({LISTS.seoul.date} 서울, {LISTS.busan.date} 부산, 모두 {c.agents}곳)에 같은 이름이 있는지 봤어요.</p>}
        <p>질문에 일본이 없으니 AI가 틀렸다는 뜻은 아니에요. 이름만 견줘서 회사 이름이 다르게 올라간 곳은 놓칠 수 있고, 명단에 없어도 지정 기관에 대신 맡겨 주는 유학원일 수 있어요.</p>
      </details>
    </section>
  );
}
