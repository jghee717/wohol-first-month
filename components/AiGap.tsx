"use client";

import Link from "next/link";
import { genrankUrl, neverSaid, weekText, type AskData } from "@/lib/ask";
import { costSum, type Result } from "@/lib/calc";
import { won } from "@/lib/format";
import { aiList, gap } from "@/lib/gap";
import { GenRankSource } from "./GenRankSource";

/** 첫 화면의 핵심. 고른 AI의 실제 답과 영수증을 맞춰 보고, 얼마인지 말해 주지 않은 돈을 더한다 */
export default function AiGap({ data, message, r, ai, onAi }: { data: AskData | null; message: string | null; r: Result; ai: string; onAi: (name: string) => void }) {
  const names = data ? aiList(data) : [];
  if (!data || !names.length) return <section className="gap"><p className="under">{message ?? "AI 답이 아직 없어요."}</p></section>;
  const g = gap(data, ai);
  const line = neverSaid(data);
  const who = ai || `AI ${names.length}곳`;
  const total = costSum(r, g.missed);
  return (
    <section className="gap" aria-labelledby="gap-title">
      <div className="ask-ai">
        {line && <p className="lead-line"><strong>{line}</strong> 빠진 금액은 여기서 미리 계산해 드려요.</p>}
        <fieldset className="ais">
          <legend>어느 AI에게 물어보셨나요?</legend>
          <div>
            {[{ name: "", ko: `${names.length}곳 모두` }, ...names.map((n) => ({ name: n.name, ko: n.name }))].map((n) => (
              <button key={n.ko} type="button" aria-pressed={ai === n.name} onClick={() => onAi(n.name)}>{n.ko}</button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="slip">
        <h2 id="gap-title">{who}에서 못 들은 돈</h2>
        <p className="sum" aria-live="polite"><strong>{r.noRent ? "데이터 없음" : won(total)}</strong><span>{r.noRent ? "월세를 정하면 계산해 드려요" : `초기 자금 ${won(r.initialKrw)} 가운데`}</span></p>
        <ul>
          {g.rows.map((x) => (
            <li key={x.id} className={x.said?.priced ? "told" : undefined}>
              <span className="k">{x.ko}</span>
              <span className="v">{r.noRent && ["rent", "movein"].includes(x.id) ? "데이터 없음" : won(r.costs[x.id])}</span>
              <span className="mark">{x.said ? (x.said.priced ? "금액을 말함" : "금액은 없음") : "말 없음"}</span>
              {x.said && <q>…{x.said.text}…{!ai && ` (${x.said.name})`}</q>}
            </li>
          ))}
        </ul>
        <p className="under">{weekText(g.list)}. “워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”에 AI가 한 답을 이 서비스가 직접 읽고 표시했어요. 유학원을 물은 답이라 틀렸다는 뜻은 아니에요. 금액은 추정이에요. <GenRankSource href={genrankUrl("agency")} /></p>
      </div>
      {g.money && (
        <figure>
          <figcaption>{g.money.name}의 비용 얘기는 이 정도였어요</figcaption>
          <blockquote>“…{g.money.text}…”</blockquote>
          <p className="under">{g.money.week} 주의 답. <Link className="src" href="/ask/agency">AI별 답 모두 보기</Link></p>
        </figure>
      )}
    </section>
  );
}
