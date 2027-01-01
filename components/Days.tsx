"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { COSTS, type Result } from "@/lib/calc";
import { addDays, dayKo } from "@/lib/calendar";
import { MONTH, slipOf, spentBy, tearDay, tearKo } from "@/lib/days";
import { openMic, type Mic } from "@/lib/mic";
import type { Overlap } from "@/lib/pair";
import { gainKo, moneyTo, type Tape } from "@/lib/tape";
import { AskJa, Phrase } from "./JaSlip";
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

/** 손을 떼지 않아도 되는 가장 짧은 길이, 찢어진 틈이 벌어지기 시작하는 길이 */
const SHORT = 64, SLACK = 26;
const EDGE = 110;
/** 이만큼(ms) 말하고 이만큼 조용하면 다 읽은 것으로 보고 나머지를 저절로 뽑는다 */
const READ = 700, REST = 1_200;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Told = { krw: number; who: string; week: string };
export type Taped = { label: string; from: number; to: number | null };
/** 지난번에 열었을 때의 결과 */
export type Since = { on: string; day: number | null; fx: number };
/** need는 그 도시에서 한 달을 버티는 데 드는 돈 */
type City = { pref: number; ko: string; day: number | null; need: number };
type Props = {
  r: Result; wallet: number; from: "ai" | "ja" | "mine" | "me"; ai: Told | null; mine: number | null; leave: string; place: string; pref: number; fx: number;
  cities: { krw: number; list: City[] }; wage: number;
  /** 한 번이라도 당겨 본 사람. 다시 열면 뽑힌 채로 보인다 */ pulled: boolean; onPulled: () => void; since: Since | null;
  /** 일본어 답. on이면 영수증 맨 위에 붙어 있고, slip이 그 내용이다 */ ja: { krw: number; on: boolean; open: boolean; names: Overlap; weeks: { ko: string; ja: string }; slip: React.ReactNode } | null; onAsk: () => void;
  tapes: Tape[]; taped: Taped[]; onTape: (t: Tape) => void; onPeel: () => void;
  onHomes: () => void; onWallet: (v: number | "ai" | "ja" | "mine") => void; onMine: () => void; onCity: (pref: number) => void; onWork: () => void;
};

/** 첫 달 영수증을 손으로 잡아당겨 하루씩 뽑고, 들고 간 돈이 떨어지는 날에 종이를 찢는다. 찢어진 자리는 집이나 도시, 돈으로 이어 붙인다 */
export default function Days({ r, wallet, from, ai, mine, leave, place, pref, fx, cities, wage, pulled, onPulled, since, ja, onAsk, tapes, taped, onTape, onPeel, onHomes, onWallet, onMine, onCity, onWork }: Props) {
  const [phase, setPhase] = useState<"first" | "rolled" | "out">("first");
  const [at, setAt] = useState<number | null>(null);
  const roll = useRef<HTMLDivElement>(null), len = useRef(0), raf = useRef(0), wait = useRef(0), seen = useRef(-1);
  const hold = useRef<{ y0: number; h: number; y: number; moved: boolean } | null>(null);
  /** 끌고 난 뒤에 오는 클릭은 버린다 */
  const dragged = useRef(false);
  /** 찢긴 아래쪽 종이가 떨어지는 모습은 뽑은 직후에만 보여 준다 */
  const [scrap, setScrap] = useState(false);
  /** 마이크: 허용을 기다리는 중, 듣는 중, 쓸 수 없음 */
  const [voice, setVoice] = useState<"" | "wait" | "on" | "no">("");
  const [hush, setHush] = useState(false);
  /** 일본어 답이 인쇄되는 동안 채워지는 돈 */
  const [known, setKnown] = useState<number | null>(null);
  const mic = useRef<Mic | null>(null), turn = useRef(0), tail = useRef<HTMLDivElement>(null);
  const live = useRef<{ rows: { day: number }[]; day: number | null; wallet: number }>({ rows: [], day: 0, wallet: 0 });
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(wait.current); turn.current++; mic.current?.stop(); }, []);
  const rows = r.noRent ? [] : slipOf(r, wallet), day = r.noRent ? null : tearDay(r, wallet);
  // 뽑는 동안 돈이나 집이 바뀌어도 새 값으로 센다
  useEffect(() => { live.current = { rows, day, wallet }; });
  if (r.noRent) return <section className="days"><h3>며칠 버틸까요?</h3><p className="under">원룸 월세 자료가 없는 곳이에요. 월세를 정하면 며칠째에 지갑이 비는지 계산해 드려요.</p></section>;

  const rolled = phase === "rolled" || (phase === "first" && !pulled);
  const late = r.types.length === 1 && r.types[0] === "oneroom";
  const rip = rows.findIndex((x) => x.left < -1), end = rip < 0 ? rows.length : rip;
  const early = tearDay(r, wallet, "hi"), long = tearDay(r, wallet, "lo");
  // 버티는 날이 모두 같으면 견줄 것이 없으니 한 달을 버티는 데 드는 돈으로 견준다
  const byNeed = new Set(cities.list.map((c) => c.day)).size === 1;
  const size = (c: City) => (byNeed ? c.need : c.day ?? 400), longest = Math.max(1, ...cities.list.map(size));
  const short = spentBy(r, MONTH) - wallet;
  const max = Math.max(400 * MAN, Math.ceil(r.initialKrw.hi / (100 * MAN)) * 100 * MAN);
  // 영수증과 도시 비교는 월세 기준이 달라서, 값이 다르면 까닭을 적는다
  const here = cities.list.find((c) => c.pref === pref), mineNeed = moneyTo(r, MONTH);
  const own = !r.offer || !here ? "" : byNeed ? (man(mineNeed) === man(here.need) ? "" : `${man(mineNeed)}이 들어요`) : day === here.day ? "" : day === null ? "1년 넘게 버텨요" : `${tearKo(day)}에 찢어져요`;
  const date = (d: number) => (d === 0 ? "출국 전" : leave ? dayKo(addDays(leave, d - 1)) : `${d}일`);

  const paper = () => roll.current!;
  const ripTop = () => (paper().querySelector(".rip") as HTMLElement).offsetTop;
  /** 지금 길이에서 며칠째까지 나왔는지. 줄과 줄 사이는 날짜를 나눠 센다 */
  function dayAt(h: number, stop: number) {
    const list = [...paper().querySelectorAll<HTMLElement>(".day:not(.gone)")], now = live.current;
    let top = 0, before = 0;
    for (let i = 0; i <= list.length; i++) {
      const bottom = i < list.length ? list[i].offsetTop + list[i].offsetHeight : stop, to = i < list.length ? now.rows[i].day : now.day ?? MONTH;
      if (h < bottom) return Math.floor(before + (Math.max(0, h - top) / Math.max(1, bottom - top)) * (to - before));
      top = bottom; before = to;
    }
    return before;
  }
  function feed(to: number) {
    const stop = Math.max(ripTop() + SLACK, SHORT), h = Math.min(Math.max(to, 0), stop);
    len.current = h;
    paper().style.height = `${h}px`;
    tail.current?.style.setProperty("--p", String(h / stop));
    const slip = paper().querySelector<HTMLElement>(".ja-slip")?.offsetHeight ?? 0;
    setKnown(h < slip ? Math.round((live.current.wallet * h) / slip / MAN) * MAN : null);
    const d = dayAt(h, stop);
    if (d !== seen.current) { seen.current = d; setAt(d); navigator.vibrate?.(5); }
    // 종이 끝이 아래 메뉴에 가려지지 않게 화면을 따라 올린다
    const low = paper().getBoundingClientRect().bottom + (mic.current ? tail.current!.offsetHeight + 8 : 84) - (innerHeight - (innerWidth < 860 ? 72 : 0));
    if (!hold.current && low > 0) scrollBy({ top: low, behavior: "instant" });
    if (h >= stop) finish();
    return h >= stop;
  }
  function hang() { turn.current++; mic.current?.stop(); mic.current = null; setVoice(""); setHush(false); }
  /** 한국어든 일본어든 말하는 동안 영수증이 이어서 나오고, 다 읽고 나면 나머지가 저절로 나온다 */
  async function speak() {
    onAsk();
    if (still()) { setPhase("out"); return; }
    cancelAnimationFrame(raf.current); clearTimeout(wait.current);
    len.current = 0; paper().style.height = "0px"; setScrap(false); setPhase("rolled"); setAt(null); setHush(false); setVoice("wait");
    requestAnimationFrame(() => { tail.current?.style.setProperty("--p", "0"); tail.current?.scrollIntoView({ block: "center" }); });
    const me = ++turn.current;
    let quiet = 0, spoke = 0;
    try {
      const m = await openMic((dt, level, loud) => {
        tail.current?.style.setProperty("--v", String(level));
        if (loud) { quiet = 0; spoke += dt; setHush(false); feed(len.current + dt * .34); return; }
        quiet += dt;
        if (spoke > READ && quiet > REST) { hang(); run(); } else if (quiet > 6_000) setHush(true);
      });
      if (me !== turn.current) { m.stop(); return; }
      mic.current = m; setVoice("on");
    } catch { if (me === turn.current) setVoice("no"); }
  }
  /** 말하지 않고 보기. 말하던 중이면 멈춘 자리부터 이어서 나온다 */
  const skip = () => { hang(); if (still()) finish(); else run(); };
  function finish() {
    cancelAnimationFrame(raf.current); clearTimeout(wait.current); hang(); setKnown(null);
    const key = document.activeElement?.classList.contains("pull");
    hold.current = null; seen.current = -1; setScrap(true);
    paper().style.height = "";
    setPhase("out"); setAt(null); onPulled();
    navigator.vibrate?.([14, 36, 60]);
    if (key) requestAnimationFrame(() => document.getElementById("wallet")?.focus({ preventScroll: true }));
  }
  /** 손대지 않아도 끝까지 나온다. 중간에 잡으면 멈추고 손을 따라간다 */
  function run() {
    cancelAnimationFrame(raf.current);
    if (still()) { finish(); return; }
    let last = 0;
    const step = (t: number) => {
      if (hold.current || !roll.current) return;
      const dt = last ? Math.min(t - last, 40) : 16; last = t;
      if (!feed(len.current + dt * .36)) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }
  /** 돈이나 조건을 바꾼 뒤 다시 뽑는다. 붙인 자리에서는 거기부터 이어서 나온다 */
  function again(h: number) {
    if (still()) { setPhase("out"); return; }
    cancelAnimationFrame(raf.current); clearTimeout(wait.current);
    len.current = h; paper().style.height = `${h}px`; setScrap(false);
    setPhase("rolled"); setAt(null);
    wait.current = window.setTimeout(run, 650);
  }
  function grab(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button) return;
    cancelAnimationFrame(raf.current); clearTimeout(wait.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragged.current = false;
    hold.current = { y0: e.clientY, h: len.current, y: e.clientY, moved: false };
    // 손이 화면 아래 끝에 닿으면 종이가 계속 풀려 나온다
    const edge = () => {
      const k = hold.current;
      if (!k) return;
      if (k.moved && k.y > innerHeight - EDGE) { scrollBy({ top: 5, behavior: "instant" }); k.h += 5; if (feed(k.h + k.y - k.y0)) return; }
      raf.current = requestAnimationFrame(edge);
    };
    raf.current = requestAnimationFrame(edge);
  }
  function move(e: React.PointerEvent) {
    const k = hold.current;
    if (!k) return;
    k.y = e.clientY;
    if (Math.abs(k.y - k.y0) > 4) k.moved = dragged.current = true;
    if (k.moved) feed(k.h + k.y - k.y0);
  }
  // 손잡이 밖에서 손을 떼면 클릭이 오지 않으니, 버릴 클릭이 지나간 뒤에 스스로 푼다
  const letGo = () => { hold.current = null; cancelAnimationFrame(raf.current); setTimeout(() => { dragged.current = false; }, 0); };
  const slide = (v: number) => { if (tearDay(r, v) !== day) navigator.vibrate?.(8); setScrap(false); onWallet(v); };
  const redo = (v: number | "ai" | "mine") => { onWallet(v); again(0); };
  // 말로 이어 뽑는 동안에는 막대도 0원에서 시작해 채운 돈만큼 움직인다
  const knob = Math.min(known ?? (voice && at === null ? 0 : wallet), max);
  const reply = () => { onAsk(); again(0); };
  const asking = !!ja && !ja.on && day === 0 && from === "ai";

  const tear = (
    <li className={rolled ? "rip wait" : "rip"} key={`rip${end}-${phase}`}>
      <strong>{tearLine(day)}</strong>
      {day === 0 && <span>비자 신청비와 보험을 낼 돈부터 모자라요</span>}
      {!!day && early !== long && <span>빠듯하면 {tearKo(early)}, 아끼면 {tearKo(long)}</span>}
      {asking && <AskJa names={ja.names} weeks={ja.weeks} onSpeak={speak} onSkip={reply} />}
      {!asking && tapes.length > 0 && (
        <div className="fix">
          <p>{day === 0 ? "돈을 넣고 이어 붙이기" : "이렇게 이어 붙이면"}</p>
          {tapes.map((t) => (
            <button key={t.id} type="button" className="strip-tape" onClick={() => { const h = ripTop(); onTape(t); again(h); }}><span>{t.label}<small>{t.note}</small></span><b>{gainKo(day, t.day)}</b></button>
          ))}
        </div>
      )}
      {!rolled && scrap && <i className="scrap" aria-hidden="true" />}
    </li>
  );
  const strip = (i: number) => taped.map((t, k) => ({ t, k })).filter(({ t }) => { const n = rows.findIndex((x) => x.day >= t.from); return (n < 0 ? rows.length : n) === i; }).map(({ t, k }) => (
    <li key={`tape${k}`} className="on-tape"><span>{t.label}</span><b>{gainKo(t.from, t.to)}</b>{k === taped.length - 1 && <button type="button" onClick={onPeel}>떼기</button>}</li>
  ));
  return (
    <section className={rolled ? "days rolled" : "days"} aria-labelledby="days-title">
      <h3 id="days-title"><label htmlFor="wallet">{known !== null ? "일본어 답으로 채운 돈" : at === null ? "들고 갈 돈" : "남은 돈"}</label> <b>{money(known !== null ? known : at === null ? (voice ? 0 : wallet) : Math.max(0, wallet - spentBy(r, at)))}</b></h3>
      {phase === "first" && !pulled ? (
        <p className="why">{ai ? <>{ai.krw < MAN / 2 ? `영수증 항목 ${COSTS.length}개 가운데 AI 답에 금액이 적힌 것이 없어서 0원이에요.` : "AI 답에 금액이 적힌 항목만 더한 돈이에요."} {ai.week} 측정했어요.</> : "아래로 당기면 며칠 버티는지 나와요."}</p>
      ) : <>
        <input id="wallet" className="wallet" type="range" min={0} max={max} step={STEP} value={knob} aria-valuetext={`${money(wallet)}, ${tearLine(day)}`}
          style={{ "--at": `${(knob / max) * 100}%` } as React.CSSProperties} onChange={(e) => { if (rolled) { cancelAnimationFrame(raf.current); clearTimeout(wait.current); paper().style.height = ""; setPhase("out"); setAt(null); } slide(Number(e.target.value)); }} />
        <div className="purse">
          {ai && <button type="button" aria-pressed={from === "ai"} onClick={() => redo("ai")}>유학원 답 {money(ai.krw)}</button>}
          {ja && <button type="button" aria-pressed={from === "ja"} onClick={reply}>일본어 답 {money(ja.krw)}</button>}
          {mine !== null && <button type="button" aria-pressed={from === "mine"} onClick={() => redo("mine")}>내 AI 답 {money(mine)}</button>}
          <button type="button" aria-pressed={from === "me" && wallet === 280 * MAN} onClick={() => redo(280 * MAN)}>잔고증명 280만 원</button>
          <button type="button" className="redo" onClick={() => again(0)}>다시 당기기</button>
        </div>
      </>}
      <p className="sr" aria-live="polite">{rolled ? "" : `${money(wallet)}을 들고 가면 ${tearLine(day)}`}</p>
      <div className="roll" ref={roll}>
        <ol className="tape">
          {ja?.on && <li className="ja-slip"><details open={ja.open || undefined}><summary><span>일본어 답으로 이어 붙인 자리</span><b>{money(known ?? ja.krw)}</b></summary><div>{ja.slip}</div></details></li>}
          {rows.map((x, i) => (
            <Fragment key={x.day}>
              {strip(i)}
              {i === end && tear}
              <li className={i < end ? "day" : "day gone"}>
                <button type="button" onClick={() => slide(Math.ceil(spentBy(r, x.day) / STEP) * STEP)} aria-label={`${date(x.day)}까지 버티려면 얼마 필요한지 보기`}>{date(x.day)}</button>
                <span>{what(x.day, late, r.study.krw.hi > 0)}<small>{man(x.paid)} 나감</small></span>
                <b>{money(Math.abs(x.left))}<small>{x.left >= -1 ? "남음" : "모자람"}</small></b>
              </li>
            </Fragment>
          ))}
          {strip(rows.length)}
          {end === rows.length && tear}
        </ol>
      </div>
      {rolled && (
        <div className="end" ref={tail}>
          {voice ? (
            <div className="say">
              <Phrase />
              <i className="say-level" aria-hidden="true" />
              <p className="say-how" role="status">{voice === "wait" ? "마이크를 허용하면 시작해요." : voice === "no" ? "마이크를 쓸 수 없어요. 말하지 않아도 이어서 볼 수 있어요." : hush ? "소리가 작아요. 조금 더 크게 읽어 보세요." : "한국어나 일본어로 읽으면 영수증이 이어서 나와요."}</p>
              <button type="button" className={voice === "no" ? "main" : "txt"} onClick={skip}>{voice === "no" ? "영수증 이어 뽑기" : "말하지 않고 보기"}</button>
            </div>
          ) : <button type="button" className={at === null && phase === "first" ? "pull hint" : "pull"} onPointerDown={grab} onPointerMove={move}
            onPointerUp={letGo} onPointerCancel={letGo} onClick={() => { if (!dragged.current) run(); }} aria-label="영수증 뽑기">
            <span>{at === null ? "아래로 당겨 보세요" : at === 0 ? "출국 전" : `${at}일째`}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 6 7-6M5 13l7 6 7-6" /></svg></span>
          </button>}
        </div>
      )}
      {!rolled && <>
        {since && <p className="since"><b>{dayKo(since.on)}에는 {tearKo(since.day)}{since.day === day ? "와 같아요" : `, 오늘은 ${tearKo(day)}`}.</b> 100엔이 {Math.round(since.fx * 100)}원에서 {Math.round(fx * 100)}원이 됐어요.</p>}
        {short > STEP / 2 && day !== 0 && <p className="fill">첫 달을 채우려면 <b>{man(short)}</b> 더 필요해요. 최저임금으로 {Math.ceil(short / wage)}시간 일해야 버는 돈이에요. <button type="button" className="txt" onClick={onWork}>일자리 보기</button></p>}
        {short <= STEP / 2 && <p className="fill">첫 달은 버텨요. 날짜를 누르면 그날까지 필요한 돈으로 바뀌어요.</p>}
      </>}
      <div className="after">
      <p className="under">
        금액 범위의 가운데 값으로 계산한 추정이고, 버는 돈은 넣지 않았어요. 월세와 입주비는 1일째, 건강보험·연금은 30일째에 내는 것으로 잡았어요. 환율과 AI 답이 바뀌면 찢어지는 날도 바뀌어서, 다시 열면 지난번과 며칠 달라졌는지 알려 드려요.
      </p>
      <div className="hang" aria-labelledby="hang-title">
        <h4 id="hang-title">{byNeed ? "도시마다 한 달을 버티는 데 드는 돈" : `같은 ${man(cities.krw)}, 도시마다 찢어지는 날`} <small>지역 평균 월세 기준</small></h4>
        <ul>
          {cities.list.map((c) => (
            <li key={c.pref}><button type="button" onClick={() => onCity(c.pref)} aria-label={`${c.ko} ${byNeed ? man(c.need) : tearKo(c.day)}. 이 도시로 바꾸기`} aria-current={c.pref === pref || undefined} style={{ height: 78 + (size(c) / longest) * 104 }}><b>{byNeed ? man(c.need) : tearKo(c.day)}</b><span>{c.ko}</span></button></li>
          ))}
        </ul>
        <p className="under">{own ? `위 영수증은 AI가 추천한 회사의 집으로 계산해서 ${place}에서 ${own}. 도시끼리는 세 곳 모두 지역 평균 월세로 견줬어요.` : "세 도시 모두 지역 평균 월세로 계산해서 견줬어요."}</p>
      </div>
      <button type="button" className="more" onClick={onHomes}>{place}에서 오래 버티는 집부터 보기</button>
      <div className="two">
        <button type="button" className="more" onClick={onMine}>내 AI 답은 며칠짜리?</button>
        <ShareButton path="/" text={`일본 워홀에 ${money(wallet)} 들고 가면 ${place}에서 ${tearLine(day)} (추정)`} />
      </div>
      </div>
      <noscript><style>{".days .after{display:block!important}.roll{height:auto!important}.rip.wait{visibility:visible!important}.end{display:none}"}</style></noscript>
    </section>
  );
}
