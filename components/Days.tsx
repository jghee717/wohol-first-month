"use client";

import { Fragment } from "react";
import { genrankUrl } from "@/lib/ask";
import type { Result } from "@/lib/calc";
import { addDays, dayKo } from "@/lib/calendar";
import { MONTH, slipOf, spentBy, tearDay, tearKo } from "@/lib/days";
import { GenRankSource } from "./GenRankSource";
import ShareButton from "./ShareButton";

const MAN = 10_000, STEP = 10 * MAN;
const man = (n: number) => `${Math.round(n / MAN).toLocaleString("ko-KR")}만 원`;
const money = (n: number) => (Math.abs(n) < MAN / 2 ? "0원" : man(n));
/** 날짜마다 무엇을 내는지. 언제 내는지는 이 서비스가 정한 가정이고 화면에도 적는다 */
const what = (day: number, late: boolean, study: boolean) =>
  day === 0 ? "비자 신청비, 보험 1년" : day === 1 ? `첫 달 월세, 입주비${late ? "" : ", 관리비"}${study ? ", 교육비" : ""}`
    : day === MONTH ? `생활비, ${late ? "공과금, " : ""}건강보험·연금` : "일주일 생활비";
/** 지갑이 비는 날을 문장으로 */
export const tearLine = (d: number | null) => (d === null ? "1년이 지나도 남아요" : d === 0 ? "출국 전에 지갑이 비어요" : `${d}일째, 지갑이 비어요`);

export type Told = { krw: number; who: string; week: string };
type City = { pref: number; ko: string; day: number | null };
type Props = {
  r: Result; wallet: number; from: "ai" | "mine" | "me"; ai: Told | null; mine: number | null; leave: string; place: string; pref: number;
  cities: { krw: number; list: City[] }; wage: number; /** 목록의 집 가운데 첫 달을 넘기는 곳. now는 cities.krw, more는 50만 원을 더 들고 갈 때 */ stock: { ko: string; all: number; now: number; more: number } | null; onHomes: () => void; onWallet: (v: number | "ai" | "mine") => void; onMine: () => void; onCity: (pref: number) => void; onWork: () => void;
};

/** 첫 달 영수증을 날짜 순서로 뽑고, 들고 간 돈이 떨어지는 자리에서 종이를 찢는다 */
export default function Days({ r, wallet, from, ai, mine, leave, place, pref, cities, wage, stock, onHomes, onWallet, onMine, onCity, onWork }: Props) {
  if (r.noRent) return <section className="days"><h3>며칠 버틸까요?</h3><p className="under">원룸 월세 자료가 없는 곳이에요. 월세를 정하면 며칠째에 지갑이 비는지 계산해 드려요.</p></section>;
  const rows = slipOf(r, wallet), day = tearDay(r, wallet), late = r.types.length === 1 && r.types[0] === "oneroom";
  const rip = rows.findIndex((x) => x.left < -1), at = rip < 0 ? rows.length : rip;
  const early = tearDay(r, wallet, "hi"), long = tearDay(r, wallet, "lo");
  const longest = Math.max(1, ...cities.list.map((c) => c.day ?? 400));
  const need = spentBy(r, MONTH), short = need - wallet;
  const max = Math.max(400 * MAN, Math.ceil(r.initialKrw.hi / (100 * MAN)) * 100 * MAN);
  const pick = (v: number) => { if (tearDay(r, v) !== day) navigator.vibrate?.(8); onWallet(v); };
  const date = (d: number) => (d === 0 ? "출국 전" : leave ? dayKo(addDays(leave, d - 1)) : `${d}일`);
  const tear = (
    <li className="rip" key={`rip${at}`}>
      <strong>{tearLine(day)}</strong>
      {day === 0 && <span>비자 신청비와 보험을 낼 돈부터 모자라요</span>}
      {!!day && early !== long && <span>빠듯하면 {tearKo(early)}, 아끼면 {tearKo(long)}</span>}
    </li>
  );
  return (
    <section className="days" aria-labelledby="days-title">
      <h3 id="days-title"><label htmlFor="wallet">들고 갈 돈</label> <b>{money(wallet)}</b></h3>
      <input id="wallet" className="wallet" type="range" min={0} max={max} step={STEP} value={Math.min(wallet, max)} aria-valuetext={`${money(wallet)}, ${tearLine(day)}`}
        style={{ "--at": `${(Math.min(wallet, max) / max) * 100}%` } as React.CSSProperties} onChange={(e) => pick(Number(e.target.value))} />
      <div className="purse">
        {ai && <button type="button" aria-pressed={from === "ai"} onClick={() => onWallet("ai")}>AI가 알려 준 {money(ai.krw)}</button>}
        {mine !== null ? <button type="button" aria-pressed={from === "mine"} onClick={() => onWallet("mine")}>내 AI 답 {money(mine)}</button> : null}
        {(mine === null ? [150, 280] : [280]).map((n) => <button key={n} type="button" aria-pressed={from === "me" && wallet === n * MAN} onClick={() => pick(n * MAN)}>{n === 280 ? "잔고증명 " : ""}{n}만 원</button>)}
      </div>
      <p className="sr" aria-live="polite">{money(wallet)}을 들고 가면 {tearLine(day)}</p>
      <ol className="tape">
        {rows.map((x, i) => (
          <Fragment key={x.day}>
            {i === at && tear}
            <li className={i < at ? "day" : "day gone"}>
              <button type="button" onClick={() => pick(Math.ceil(spentBy(r, x.day) / STEP) * STEP)} aria-label={`${date(x.day)}까지 버티려면 얼마 필요한지 보기`}>{date(x.day)}</button>
              <span>{what(x.day, late, r.study.krw.hi > 0)}<small>{man(x.paid)} 나감</small></span>
              <b>{money(Math.abs(x.left))}<small>{x.left >= -1 ? "남음" : "모자람"}</small></b>
            </li>
          </Fragment>
        ))}
        {at === rows.length && tear}
      </ol>
      {short > STEP / 2 ? (
        <p className="fill">첫 달을 버티려면 <b>{man(short)}</b> 더 필요해요. 최저임금으로 {Math.ceil(short / wage)}시간 일해야 버는 돈이에요. <button type="button" className="txt" onClick={onWork}>일자리 보기</button></p>
      ) : <p className="fill">첫 달은 버텨요. 날짜를 누르면 그날까지 필요한 돈으로 바뀌어요.</p>}
      {stock && (
        <div className="stock">
          <p>{stock.ko} {stock.all}곳 가운데 첫 달을 넘기는 집</p>
          <dl><div><dt>{man(cities.krw)}이면</dt><dd>{stock.now}곳</dd></div><div><dt>{man(cities.krw + 500_000)}이면</dt><dd>{stock.more}곳</dd></div></dl>
          <button type="button" className="more" onClick={onHomes}>오래 버티는 집부터 보기</button>
        </div>
      )}
      <p className="under">
        {ai && <>{ai.who}에 유학원을 묻고 받은 답에서 금액이 나온 항목만 더하면 {money(ai.krw)}이에요. {ai.week} 측정. <GenRankSource href={genrankUrl("agency")} /> </>}
        금액 범위의 가운데 값으로 계산한 추정이고, 버는 돈은 넣지 않았어요. 월세와 입주비는 1일째, 건강보험·연금은 30일째에 내는 것으로 잡았어요.
      </p>
      <div className="hang" aria-labelledby="hang-title">
        <h4 id="hang-title">같은 {man(cities.krw)}, 도시마다 찢어지는 날 <small>평균 월세 기준</small></h4>
        <ul>
          {cities.list.map((c) => (
            <li key={c.pref}><button type="button" onClick={() => onCity(c.pref)} aria-label={`${c.ko} ${tearKo(c.day)}. 이 도시로 바꾸기`} aria-current={c.pref === pref || undefined} style={{ height: 78 + ((c.day ?? 400) / longest) * 104 }}><b>{tearKo(c.day)}</b><span>{c.ko}</span></button></li>
          ))}
        </ul>
      </div>
      <div className="two">
        <button type="button" className="more" onClick={onMine}>내 AI 답은 며칠짜리?</button>
        <ShareButton path="/" text={`일본 워홀에 ${money(wallet)} 들고 가면 ${place}에서 ${tearLine(day)} (추정)`} />
      </div>
    </section>
  );
}
