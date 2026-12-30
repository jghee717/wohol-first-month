"use client";

import Link from "next/link";
import { answersOf, genrankUrl, weekText, type AskData } from "@/lib/ask";
import { compare, type Named } from "@/lib/agency";
import { LISTS } from "@/lib/agents";
import { costSum, type Result } from "@/lib/calc";
import { dayKo } from "@/lib/calendar";
import { won } from "@/lib/format";
import { aiList, gap, weekly } from "@/lib/gap";
import { GenRankSource } from "./GenRankSource";

/** 영수증 합계 바로 밑. 같은 항목을 AI는 얼마로 알려 줬는지, 추천한 유학원이 비자를 접수하는 곳인지. 숫자는 GenRank 답이 바뀔 때마다 다시 센다 */
export default function AiBill({ data, list, r, onMine, onAgents }: { data: AskData | null; list: Named[]; r: Result; onMine: () => void; onAgents: () => void }) {
  const names = data ? aiList(data) : [];
  if (!data || !names.length) return null;
  const g = gap(data, ""), w = weekly(data), c = compare(list);
  const told = g.rows.filter((x) => x.said?.priced), ids = told.map((x) => x.id);
  const fee = [...new Set(g.list.filter((a) => a.priced?.includes("agentfee")).map((a) => a.name))];
  const noSum = r.noRent && ids.some((id) => id === "rent" || id === "movein");
  return (
    <section className="ai-bill" aria-labelledby="ai-bill-title">
      <h3 id="ai-bill-title">AI {names.length}곳에 유학원을 물었을 때</h3>
      <dl>
        <div><dt>이 돈 가운데 AI가 알려 준 금액</dt><dd>{!told.length ? "0원" : noSum ? `${told.length}개 항목` : won(costSum(r, ids))}</dd></div>
        {c.total > 0 && <div><dt>추천한 유학원 {c.total}곳 가운데 일본 비자 접수 명단에 있는 곳</dt><dd>{c.hit}곳</dd></div>}
      </dl>
      <p className="under">{weekText(answersOf(data, "agency"))}. <GenRankSource href={genrankUrl("agency")} /></p>
      <div className="two">
        <button type="button" className="more" onClick={onMine}>내가 받은 답 넣어 보기</button>
        <button type="button" className="more" onClick={onAgents}>비자 맡길 곳 보기</button>
      </div>
      <details className="how">
        <summary>어떻게 셌나요?</summary>
        <p>“워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”에 AI가 한 답 {g.list.length}개를 영수증 항목 {g.rows.length}개와 맞춰 봤어요. {told.length ? `금액이 나온 항목은 ${told.map((x) => x.ko).join(", ")}이에요.` : `${g.rows.map((x) => x.ko).join(", ")} 모두 금액이 없었어요.`} {fee.length > 0 && `유학원에 대행이나 대필을 맡길 때의 수수료는 ${fee.join(", ")}에서 나왔지만, 맡길 때만 드는 돈이라 이 영수증에 넣지 않았어요. `}{w && (w.gained.length || w.lost.length ? `${dayKo(w.week)} 주에는 지난주와 달라진 항목이 ${w.gained.length + w.lost.length}개 있어요.` : `가장 최근인 ${dayKo(w.week)} 주도 지난주와 같아요.`)} <Link className="src" href="/ask/agency">AI마다 실제로 한 말</Link></p>
        {c.total > 0 && <p>AI가 추천한 이름은 {list.map((x) => (x.agent ? `${x.name}(명단에 있음)` : x.name)).join(", ")}이에요. 일본 공관이 공개한 지정 대행기관 명단({LISTS.seoul.date} 서울, {LISTS.busan.date} 부산, 모두 {c.agents}곳)에 같은 이름이 있는지 봤어요.</p>}
        <p>질문에 일본이 없으니 AI가 틀렸다는 뜻은 아니에요. 이름만 견줘서 회사 이름이 다르게 올라간 곳은 놓칠 수 있고, 명단에 없어도 지정 기관에 대신 맡겨 주는 유학원일 수 있어요.</p>
      </details>
    </section>
  );
}
