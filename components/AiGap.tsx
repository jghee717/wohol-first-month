"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SOURCES } from "@/data/costs";
import { genrankUrl, neverSaid, weekText, type AskData } from "@/lib/ask";
import { COSTS, costSum, type Result } from "@/lib/calc";
import { dayKo } from "@/lib/calendar";
import { won } from "@/lib/format";
import { aiList, gap, weekly } from "@/lib/gap";
import { GenRankSource } from "./GenRankSource";

export const ROWS = COSTS.length;
const HALF = 30;

/** 제목 아래 한 문장. 자세한 비교는 화면 맨 아래에 있다 */
export function AiLead({ data, onMore }: { data: AskData | null; onMore: () => void }) {
  const line = data && neverSaid(data);
  if (!line) return null;
  return <div className="lead"><p className="lead-line"><strong>{line}</strong> 빠진 금액은 여기서 미리 계산해 드려요.</p><button type="button" className="txt" onClick={onMore}>AI별 답 골라 보기</button></div>;
}

/** 화면 맨 아래. AI가 유학원을 추천하면서 말하지 않은 돈. 금액은 처음부터 보이고, 원하면 AI가 준 빈칸부터 도장으로 찍어 볼 수 있다 */
export default function AiGap({ data, message, r, ai, onAi, filled, onFill, note, children }: { data: AskData | null; message: string | null; r: Result; ai: string; onAi: (name: string) => void; filled: number; onFill: (n: number) => void; note?: React.ReactNode; children?: React.ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef({ from: 0, y: 0, moved: false, done: 0 });
  const [y, setY] = useState(0);
  const names = data ? aiList(data) : [];
  if (!data || !names.length) return <section className="gap"><p className="under">{message ?? "AI 답이 아직 없어요."}</p>{children}</section>;
  const g = gap(data, ai), w = weekly(data);
  const who = ai || `AI ${names.length}곳`, full = filled >= ROWS;
  // 월세를 모르면 찍을 금액이 없다
  const blank = (i: number) => !g.rows[i].said?.priced && i >= filled;
  const sum = costSum(r, g.missed.filter((id) => full || filled === 0 || COSTS.findIndex((c) => c.id === id) < filled));

  /** 도장이 지나간 줄까지 찍는다. 폰에서는 한 칸마다 짧게 떨린다 */
  function press(to: number) {
    const rows = [...(list.current?.children ?? [])].slice(0, ROWS) as HTMLElement[];
    const end = rows.at(-1)!.offsetTop + 1;
    const at = Math.min(Math.max(to, 0), end);
    const n = at >= end - 4 ? ROWS : rows.filter((x) => x.offsetTop + 8 < at).length;
    setY(at);
    drag.current.y = at;
    if (n > drag.current.done) { drag.current.done = n; onFill(n); navigator.vibrate?.(12); }
    return at >= end;
  }
  function run() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { press(1e6); return; }
    let last = 0;
    const step = (t: number) => { const dt = last ? Math.min(t - last, 40) : 16; last = t; if (!press(drag.current.y + dt * .3)) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  return (
    <section className="gap" aria-labelledby="gap-title">
      <div className="ask-ai">
        <h2>AI {names.length}곳은 뭐라고 답했을까요?</h2>
        <p>이름을 누르면 AI마다 말해 준 돈과 빠뜨린 돈을 볼 수 있어요.</p>
      </div>
      <div className={full ? "slip" : "slip stamping"} id="slip">
        <fieldset className="ais">
          <legend>어느 AI에게 물어보셨나요?</legend>
          <div>
            {[{ name: "", ko: `${names.length}곳 모두` }, ...names.map((n) => ({ name: n.name, ko: n.name }))].map((n) => (
              <button key={n.ko} type="button" aria-pressed={ai === n.name} onClick={() => onAi(n.name)}>{n.ko}</button>
            ))}
          </div>
        </fieldset>
        <h2 id="gap-title">{who}에서 못 들은 돈</h2>
        <p className="sum" aria-live="polite" aria-busy={filled > 0 && !full}><strong className={filled || r.noRent ? undefined : "blank"}>{r.noRent ? "데이터 없음" : won(sum)}</strong><span>{r.noRent ? "월세를 정하면 계산해 드려요" : full ? (g.missed.length === ROWS ? "초기 자금 전체예요. 금액을 말한 AI가 없었어요" : `초기 자금 ${won(r.initialKrw)} 가운데`) : "도장을 아래로 끌면 AI가 비워 둔 칸에 금액이 찍혀요"}</span></p>
        <div className="lines"><ul ref={list}>
          {g.rows.map((x, i) => (
            <li key={x.id} className={x.said?.priced ? "told" : undefined}>
              <span className="k">{x.ko}</span>
              <span className={blank(i) ? "v blank" : "v"}>{r.noRent && ["rent", "movein"].includes(x.id) ? "데이터 없음" : won(r.costs[x.id])}</span>
              <span className="mark">{x.said ? (x.said.priced ? "금액을 말함" : "금액은 없음") : "말 없음"}</span>
            </li>
          ))}
          {g.agentfee && (
            <li className="told">
              <span className="k">유학원 대행 수수료</span><span className="v word">맡길 때만</span><span className="mark">금액을 말함</span>
            </li>
          )}
          <li className="desk-row">
            <span className="k">비자 내는 곳</span><span className="v">지정 대행기관</span><span className="mark">{g.desk ? "말함" : "말 없음"}</span>
          </li>
          </ul>
          {!full && !r.noRent && (
            <button type="button" id="stamp" className="stamp" style={{ transform: `translateY(${y - HALF + 18}px)` }} aria-label="AI가 비워 둔 금액 채우기"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { ...drag.current, from: e.clientY - drag.current.y, moved: false }; }}
              onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const to = e.clientY - drag.current.from; if (Math.abs(to - drag.current.y) > 4) drag.current.moved = true; if (drag.current.moved) press(to); }}
              // 끌고 난 뒤의 클릭은 버린다. 손가락으로 끌면 클릭이 아예 오지 않아서 시간으로 푼다
              onPointerUp={() => { setTimeout(() => { drag.current.moved = false; }, 0); }} onPointerCancel={() => { drag.current.moved = false; }}
              onClick={() => { if (!drag.current.moved) run(); }}>찍기</button>
          )}
        </div>
        {full && !r.noRent && <button type="button" className="txt" onClick={() => { drag.current = { from: 0, y: 0, moved: false, done: 0 }; setY(0); onFill(0); }}>AI가 준 빈칸부터 도장 찍어 보기</button>}
        {note}
        <details className="said">
          <summary>AI가 실제로 한 말</summary>
          <dl>
            {g.rows.map((x) => x.said && <div key={x.id}><dt>{x.ko}</dt><dd>“…{x.said.text}…”{!ai && ` ${x.said.name}`}</dd></div>)}
            {g.agentfee && <div><dt>유학원 대행 수수료</dt><dd>“…{g.agentfee.text}…”{!ai && ` ${g.agentfee.name}`}. 합계에는 넣지 않았어요.</dd></div>}
            <div><dt>비자 내는 곳</dt><dd>{g.desk ? `“…${g.desk.text}…” ` : "말한 AI가 없어요. "}서울과 부산 관할은 일본 공관이 지정한 곳에만 낼 수 있어요. <a className="src" href={SOURCES.whic.url} target="_blank" rel="noopener noreferrer">외교부 안내</a></dd></div>
          </dl>
        </details>
        <noscript><style>{".blank{color:inherit!important;background:none!important}.stamp,.under-thumb,.wherebar{display:none!important}.app .left{display:block!important}"}</style></noscript>
        <p className="under">{weekText(g.list)}. “워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”에 AI가 한 답을 이 서비스가 직접 읽고 표시했어요. 나라를 정하지 않고 유학원을 물은 답이라 틀렸다는 뜻은 아니에요. 금액은 추정이에요. <GenRankSource href={genrankUrl("agency")} /></p>
      </div>
      <div className="more-ai">
        {w && (
          <div className="week">
            <h3>이번 주에 달라진 AI 답</h3>
            <p>{w.lost.map((x) => `${dayKo(w.prev)} 주에는 ${x.before.join(", ")}에서 ${x.ko} 금액을 들을 수 있었는데, ${dayKo(w.week)} 주에는 금액을 말한 AI가 없어요. `)}{w.gained.map((x) => `${dayKo(w.week)} 주에 ${x.now.join(", ")}에서 ${x.ko} 금액이 새로 나왔어요. `)}{!w.lost.length && !w.gained.length && `금액을 말한 항목은 ${dayKo(w.prev)} 주와 같아요.`}</p>
            <p className="under">매주 새로 잰 답이 나오면 바뀌어요. <GenRankSource href={genrankUrl("agency")} /></p>
          </div>
        )}
        {g.money && (
          <figure>
            <figcaption>{g.money.name}의 비용 얘기는 이 정도였어요</figcaption>
            <blockquote>“…{g.money.text}…”</blockquote>
            <p className="under">{g.money.week} 주의 답. <Link className="src" href="/ask/agency">AI별 답 모두 보기</Link></p>
          </figure>
        )}
        {children}
      </div>
    </section>
  );
}
