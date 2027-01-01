"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SOURCES } from "@/data/costs";
import { neverSaid, weekText, type Answer, type AskData } from "@/lib/ask";
import { findAgent } from "@/lib/agents";
import { COSTS, costSum, type Result } from "@/lib/calc";
import { dayKo } from "@/lib/calendar";
import { tearDay, tearKo, toldKrw } from "@/lib/days";
import { won } from "@/lib/format";
import { aiList, gap, MINE, weekly } from "@/lib/gap";
import { GenRankSource } from "./GenRankSource";
import ShareButton from "./ShareButton";

export const ROWS = COSTS.length;
const HALF = 30;

/** 제목 아래 한 문장. 센 결과는 영수증에, AI별 비교는 화면 맨 아래에 있다 */
export function AiLead({ data, told, ja }: { data: AskData | null; /** AI 답에서 금액이 나온 항목을 더한 돈 */ told: number | null; /** 일본어 답으로 채운 항목. 없으면 null */ ja: string | null }) {
  if (!data || told === null) return null;
  return <div className="lead"><p className="lead-line"><strong>AI {aiList(data).length}곳에 유학원을 물었더니 {told < 5_000 ? "첫 달 돈을 적은 답은 없었어요." : `답에 금액이 적힌 항목만 더하면 ${Math.round(told / 10_000)}만 원이에요.`}</strong> {ja && `빠진 ${ja}는 일본어 답으로 채웠고, `}들고 갈 돈으로 며칠 버티는지 미리 계산해 드려요. <GenRankSource q="agency" /></p></div>;
}

/** 화면 맨 아래. AI가 유학원을 추천하면서 말하지 않은 돈. 금액은 처음부터 보이고, 원하면 AI가 준 빈칸부터 도장으로 찍어 볼 수 있다 */
export default function AiGap({ data, message, r, ai, onAi, filled, onFill, text, onText, mine, onDays, open, onOpen, children }: { /** 휴대폰에서 접어 둔 비교를 펼쳤는지 */ open: boolean; onOpen: (v: boolean) => void; data: AskData | null; message: string | null; r: Result; ai: string; onAi: (name: string) => void; filled: number; onFill: (n: number) => void; /** 붙여 넣은 글과 그것을 읽은 결과. 글이 바뀌면 읽은 결과를 돌려준다 */ text: string; onText: (t: string) => boolean; mine: Answer | null; /** 영수증에서 며칠째에 찢어지는지 보기 */ onDays: () => void; children?: React.ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef({ from: 0, y: 0, moved: false, done: 0 });
  const [y, setY] = useState(0);
  const names = data ? aiList(data) : [];
  if (!data || !names.length) return <section className="gap"><p className="under">{message ?? "AI 답이 아직 없어요."}</p>{children}</section>;
  const g = gap(data, ai, mine), w = weekly(data), own = ai === MINE;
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

  /** 처음 읽힌 답이면 빈칸에서 시작해 도장이 저절로 내려간다 */
  function paste(t: string) {
    const had = !!mine;
    if (!onText(t) || had) return;
    drag.current = { from: 0, y: 0, moved: false, done: 0 }; setY(0); onFill(0);
    setTimeout(() => { if (list.current) run(); else onFill(ROWS); }, 350);
  }
  const mineAgents = mine ? mine.names.filter((n) => findAgent(n)) : [];

  return (
    <section className={open ? "gap open" : "gap"} aria-labelledby="ask-title">
      <div className="ask-ai">
        <h2 id="ask-title">AI {names.length}곳은 뭐라고 답했을까요?</h2>
        <p>{neverSaid(data)} 이름을 누르면 AI마다 말해 준 돈과 빠뜨린 돈을 볼 수 있어요. 내가 받은 답을 붙여 넣으면 그 답에서 빠진 돈을 찾아 드려요.</p>
        <button type="button" className="more unfold" aria-expanded={open} aria-controls="slip" onClick={() => onOpen(!open)}>{open ? "AI별 비교 접기" : "AI별로 비교해 보기"}</button>
      </div>
      <div className={full ? "slip" : "slip stamping"} id="slip">
        <fieldset className="ais">
          <legend>어느 AI에게 물어보셨나요?</legend>
          <div>
            {[{ name: "", ko: `${names.length}곳 모두` }, { name: MINE, ko: MINE }, ...names.map((n) => ({ name: n.name, ko: n.name }))].map((n) => (
              <button key={n.ko} type="button" aria-pressed={ai === n.name} onClick={() => onAi(n.name)}>{n.ko}</button>
            ))}
          </div>
        </fieldset>
        {own && (
          <div className="mine">
            <label htmlFor="mine">AI에게 받은 답을 그대로 붙여 넣으세요</label>
            <textarea id="mine" rows={mine ? 3 : 6} value={text} onChange={(e) => paste(e.target.value)} placeholder="ChatGPT나 Gemini에게 일본 워홀 준비를 묻고 받은 답" />
            <p className="under">이 화면에서만 읽고, 어디에도 보내거나 저장하지 않아요.</p>
            {text.trim() && !mine && <p role="status">워홀이나 일본 얘기를 찾지 못했어요. 답을 처음부터 끝까지 붙여 넣어 주세요.</p>}
          </div>
        )}
        {(!own || mine) && <>
        <h2 id="gap-title">{who}에서 못 들은 돈</h2>
        <p className="sum" aria-live="polite" aria-busy={filled > 0 && !full}><strong className={filled || r.noRent ? undefined : "blank"}>{!g.missed.length ? "0원" : r.noRent ? "데이터 없음" : won(sum)}</strong><span>{!g.missed.length ? `영수증 항목 ${ROWS}개의 금액이 모두 나왔어요` : r.noRent ? "월세를 정하면 계산해 드려요" : full ? (g.missed.length === ROWS ? `초기 자금 전체예요. ${own ? "금액이 나온 항목이 없어요" : "금액을 말한 AI가 없었어요"}` : `초기 자금 ${won(r.initialKrw)} 가운데`) : "도장을 아래로 끌면 AI가 비워 둔 칸에 금액이 찍혀요"}</span></p>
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
            <span className="k">잔고증명</span><span className="v">약 280만 원</span><span className="mark">{g.proof ? "말함" : "말 없음"}</span>
          </li>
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
        {full && !r.noRent && !own && <button type="button" className="txt" onClick={() => { drag.current = { from: 0, y: 0, moved: false, done: 0 }; setY(0); onFill(0); }}>AI가 준 빈칸부터 도장 찍어 보기</button>}
        {full && !r.noRent && (!!ai || own) && (() => { const d = tearDay(r, toldKrw(r, g.rows.filter((x) => x.said?.priced).map((x) => x.id))); return <p className="names">{own ? "이 답" : `${ai} 답`}이 알려 준 돈만 들고 가면 <b>{d === 0 ? "출국 전" : tearKo(d)}</b>에 지갑이 비어요. <button type="button" className="txt" onClick={onDays}>영수증에서 보기</button></p>; })()}
        {mine && mine.names.length > 0 && <p className="names">답에 나온 {mine.names.join(", ")} 가운데 일본 비자 접수 명단에 있는 곳은 <b>{mineAgents.length}곳</b>이에요.</p>}
        {mine && <ShareButton path="/#mine" text={`내가 받은 AI 답은 ${tearKo(tearDay(r, toldKrw(r, g.rows.filter((x) => x.said?.priced).map((x) => x.id))))}에 지갑이 비는 답이었어요. 워홀 영수증 ${ROWS}칸 중 ${g.missed.length}칸의 금액이 없었어요.${r.noRent || !g.missed.length ? "" : ` 빠진 돈은 ${won(costSum(r, g.missed))} (추정)`}`} />}
        <details className="said">
          <summary>{own ? "답에서 찾은 구절" : "AI가 실제로 한 말"}</summary>
          <dl>
            {g.rows.map((x) => x.said && <div key={x.id}><dt>{x.ko}</dt><dd>“…{x.said.text}…”{!ai && ` ${x.said.name}`}</dd></div>)}
            {g.agentfee && <div><dt>유학원 대행 수수료</dt><dd>“…{g.agentfee.text}…”{!ai && ` ${g.agentfee.name}`}. 합계에는 넣지 않았어요.</dd></div>}
            <div><dt>비자 내는 곳</dt><dd>{g.desk ? `“…${g.desk.text}…” ` : own ? "답에 없어요. " : "말한 AI가 없어요. "}서울과 부산 관할은 일본 공관이 지정한 곳에만 낼 수 있어요. <a className="src" href={SOURCES.whic.url} target="_blank" rel="noopener noreferrer">외교부 안내</a></dd></div>
          </dl>
        </details>
        <noscript><style>{".blank{color:inherit!important;background:none!important}.stamp,.under-thumb,.wherebar{display:none!important}.app .left,.gap:not(.open)>:is(.slip,.more-ai){display:block!important}"}</style></noscript>
        <p className="under">{own ? "GenRank의 답을 셀 때와 똑같은 방법으로 읽었어요. 정해 둔 낱말로 찾아서 다른 말로 쓴 것은 놓칠 수 있어요. 금액은 추정이고, 잔고증명은 보여 주는 돈이라 합계에 넣지 않았어요." : <>{weekText(g.list)}. “워킹홀리데이 준비 도와주는 유학원 어디가 좋아?”에 AI가 한 답을 이 서비스가 직접 읽고 표시했어요. 나라를 정하지 않고 유학원을 물은 답이라 틀렸다는 뜻은 아니에요. 금액은 추정이고, 잔고증명은 보여 주는 돈이라 합계에 넣지 않았어요. <GenRankSource q="agency" /></>}</p>
        </>}
      </div>
      <div className="more-ai">
        {w && (
          <div className="week">
            <h3>이번 주에 달라진 AI 답</h3>
            <p>{w.lost.map((x) => `${dayKo(w.prev)} 주에는 ${x.before.join(", ")}에서 ${x.ko} 금액을 들을 수 있었는데, ${dayKo(w.week)} 주에는 금액을 말한 AI가 없어요. `)}{w.gained.map((x) => `${dayKo(w.week)} 주에 ${x.now.join(", ")}에서 ${x.ko} 금액이 새로 나왔어요. `)}{!w.lost.length && !w.gained.length && `금액을 말한 항목은 ${dayKo(w.prev)} 주와 같아요.`}</p>
            <p className="under">매주 새로 잰 답이 나오면 바뀌어요. <GenRankSource q="agency" /></p>
          </div>
        )}
        {g.money && !own && (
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
