"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import classData from "@/data/classes.json";
import homeData from "@/data/homes.json";
import prefs from "@/data/prefs.json";
import { BALANCE_PROOF_KRW, SOURCES, type SourceId } from "@/data/costs";
import { COSTS, averageRent, calculate, HOME_KO, homeTypes, moveIn, type HomeType, type Inputs, type Line } from "@/lib/calc";
import type { AskData } from "@/lib/ask";
import { daysTo, today } from "@/lib/calendar";
import { answersOf, weeksOf } from "@/lib/ask";
import { aiList, gap, MINE, readMine } from "@/lib/gap";
import { MONTH, tearDay, tearKo, toldKrw } from "@/lib/days";
import { moneyTo, tapesOf, type Tape } from "@/lib/tape";
import { ENOUGH, lastOf, offerOf, overlap, phoneOf, sizeSaid, type PairData } from "@/lib/pair";
import { named } from "@/lib/agency";
import { first, roomOfHome, roomsOf, withRoom } from "@/lib/rooms";
import { useDone } from "@/lib/done";
import { papersDone } from "@/lib/papers";
import { readSaved, writeSaved } from "@/lib/saved";
import { sign, signs, span, won, yen, yenWon } from "@/lib/format";
import { JOB_SITES } from "@/lib/jobs";
import { placeZoom } from "@/lib/maps";
import { startPlace as centerOf } from "@/lib/plans";
import type { ClassRoom, Home, Place, School } from "@/lib/types";
import LocationPicker from "./LocationPicker";
import Jobs from "./Jobs";
import Classes from "./Classes";
import Homes from "./Homes";
import Schools, { SCHOOLS } from "./Schools";
import DualRange from "./DualRange";
import AiBill from "./AiBill";
import Days, { tearLine, type Since, type Taped } from "./Days";
import AiGap, { AiLead, ROWS } from "./AiGap";
import AiPicks from "./AiPicks";
import Dock, { type View } from "./Dock";
import Fold from "./Fold";
import Leave from "./Leave";
import Menu, { TABS } from "./Menu";
import Sheet from "./Sheet";
import NextSteps, { stepsOf } from "./NextSteps";
import JaSlip from "./JaSlip";
import RoomBlock from "./RoomBlock";
import Floor from "./Floor";
import Today from "./Today";
import type { Left } from "@/lib/today";
import Reload from "./Reload";
import { PairSource } from "./GenRankSource";
import MapView from "./MapView";
import Todo from "./Todo";

const NONE = "데이터 없음";
const find = <T extends { id: string }>(all: T[], ids: string[]) => ids.map((id) => all.find((x) => x.id === id)).filter((x) => x !== undefined);

type Props = { initial: Inputs; fx: { rate: number; date: string; live: boolean }; startPlace: Place; ask: AskData | null; askMessage: string | null; /** 한국어와 일본어로 똑같이 물은 답 */ pairs: PairData | null; /** 유학원 대조 화면. 서버가 그려서 넘긴다 */ agency: React.ReactNode; /** 페이지 제목 */ intro: React.ReactNode; /** 메뉴를 누르기 전에도 목록을 모두 그려 둔다 */ full?: boolean };

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; t: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="opts">
        {options.map((o) => (
          <button key={String(o.v)} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.t}</button>
        ))}
      </div>
    </fieldset>
  );
}

const Src = ({ ids }: { ids: SourceId[] }) => (
  <>{ids.map((id) => <a key={id} className="src" href={SOURCES[id].url} target="_blank" rel="noopener noreferrer">{SOURCES[id].name}</a>)}</>
);

/** 알뜰폰 요금은 답에 나온 그대로 1엔 단위로 적는다 */
const exact = (x: { lo: number; hi: number }) => `${[...new Set([x.lo, x.hi])].map((n) => n.toLocaleString("ko-KR")).join("~")}엔`;
function Row({ l }: { l: Line }) {
  return (
    <li className={l.krw ? "row" : "row off"}>
      <span className="k">{l.label}</span>
      <span className="v">{l.text ?? (l.jpy ? (l.cost === "phone" ? exact(l.jpy) : yen(l.jpy)) : l.krw ? signs(l.krw) : NONE)}{!l.text && l.jpy && l.krw && <small>({signs(l.krw)})</small>}</span>
      {(l.note || l.sources.length > 0) && <span className="note">{l.note ? `${l.note} ` : ""}{l.pair && <PairSource q={l.pair} />}<Src ids={l.sources} /></span>}
    </li>
  );
}

/** 메뉴 하나의 목록. 처음 열 때 그리고, 다른 메뉴로 가면 감춰만 둬서 고르던 것이 남는다 */
const Panel = ({ id, view, shown, children }: { id: View; view: View; shown: readonly View[]; children: React.ReactNode }) => (
  <div className="panel" role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={view !== id}>{shown.includes(id) && children}</div>
);

export default function Calculator({ initial, fx, startPlace, ask, askMessage, pairs, agency, intro, full }: Props) {
  const [inp, setInp] = useState(initial);
  const [place, setPlace] = useState<Place>(startPlace);
  const [homes, setHomes] = useState<Home[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [copied, setCopied] = useState<"" | "ok" | "manual">("");
  const [view, setView] = useState<View>("bill");
  // 목록은 처음 열 때 그린다. 도시별 페이지는 검색엔진이 읽을 수 있게 처음부터 그려 둔다
  const [shown, setShown] = useState<readonly View[]>(full ? TABS.map((t) => t.id) : []);
  if (view !== "bill" && !shown.includes(view)) setShown([...shown, view]);
  const [sheet, setSheet] = useState(false);
  const seen = useRef<Partial<Record<View, number>>>({});
  const [ai, setAi] = useState("");
  const [mineText, setMineText] = useState("");
  const [done] = useDone();
  const list = useMemo(() => (ask ? named(ask) : []), [ask]);
  const mine = useMemo(() => (mineText ? readMine(mineText, list.map((x) => x.name)) : null), [mineText, list]);
  const [leave, setLeave] = useState("");
  /** 일본에 도착한 뒤에 적은 남은 돈 */
  const [left, setLeft] = useState<Left | null>(null);
  const [money, setMoney] = useState<number | "ai" | "ja" | "mine">("ai");
  /** 일본어 답을 붙였는지, 붙인 내용을 펼쳐 둘지 */
  const [asked, setAsked] = useState(false);
  const [slipOpen, setSlipOpen] = useState(false);
  const [gapOpen, setGapOpen] = useState(false);
  const [now, setNow] = useState("");
  const [pulled, setPulled] = useState(false);
  const [since, setSince] = useState<(Since & { key: string }) | null>(null);
  // 붙인 테이프와, 떼면 돌아갈 상태
  const [taped, setTaped] = useState<(Taped & { before: () => void })[]>([]);
  const [filled, setFilled] = useState<number>(ROWS);
  const week = (ask && weeksOf(answersOf(ask, "agency")).at(-1)) || "";
  const manual = useRef<HTMLTextAreaElement>(null);
  // 처음 월세와 통신비는 일본어 답에서 온다
  const hasJa = !!pairs;
  const phone = useMemo(() => phoneOf(pairs), [pairs]);
  const offers = useMemo(() => new Map([...new Set([13, 27, 40, inp.pref])].map((p) => [p, offerOf(pairs, homeData as unknown as Home[], p)])), [pairs, inp.pref]);
  const offer = offers.get(inp.pref) ?? null;
  const r = useMemo(() => calculate({ ...inp, homes, classes, schools, offer, phone }, fx.rate), [inp, homes, classes, schools, offer, phone, fx.rate]);
  // 월세 막대는 체크한 집과 상관없이 직접 정한 범위나 지역 평균을 보여 준다
  const bar = inp.rent ?? { lo: r.average.lo, hi: r.average.hi };
  const noBar = inp.housing === "oneroom" && !inp.rent && !r.average.found;
  const pref = prefs[inp.pref - 1];
  const tot = (x: Line["krw"]) => (x && !r.noRent ? won(x) : NONE);
  const houseKo = r.types.map((t) => HOME_KO[t]).join("·");
  const chosen = homeTypes(inp.housing);
  // 적어도 한 종류는 남긴다
  const toggleHome = (t: HomeType) => {
    const next = (["share", "oneroom"] as const).filter((x) => (x === t ? !chosen.includes(x) : chosen.includes(x)));
    if (!next.length) return;
    setCopied(""); setTaped([]); setHomes(homes.filter((h) => next.includes(h.type)));
    setInp((p) => ({ ...p, housing: next.length > 1 ? "both" : next[0], rent: null }));
  };
  const where = `${pref.ko}${place.city ? ` ${place.ko ?? place.ja}` : ""}`;
  const set = <K extends keyof Inputs>(k: K, v: Inputs[K]) => { setInp((p) => ({ ...p, [k]: v })); setCopied(""); setTaped([]); };
  const pick = (p: Place) => { seen.current = {}; setPlace(p); setCopied(""); setTaped([]); if (p.pref !== inp.pref) { setHomes([]); setClasses([]); setSchools([]); } setInp((v) => ({ ...v, pref: p.pref, rent: v.pref === p.pref ? v.rent : null })); };

  const go = (pref: number) => pick(centerOf(pref));
  // 지난번에 고른 것을 이어서 연다. 도시별 페이지에서는 그 도시를 그대로 두고 AI와 출국일만 가져온다
  useEffect(() => {
    queueMicrotask(() => {
      const s = readSaved();
      setNow(today());
      if (!s) return;
      setAi(s.ai); setLeave(s.leave); setLeft(s.left); if (s.money !== null) setMoney(s.money); setPulled(s.pulled); if (s.asked && hasJa) { setAsked(true); if (s.money === null) setMoney("ja"); }
      if (location.pathname !== "/") { if (s.place.pref === startPlace.pref) setPlace(s.place); return; }
      const h = find(homeData as unknown as Home[], s.homes), c = find(classData as ClassRoom[], s.classes), x = find(SCHOOLS, s.schools);
      setPlace(s.place); setHomes(h); setClasses(c); setSchools(x);
      setInp((v) => ({ ...v, pref: s.place.pref, housing: s.housing, rent: s.rent, agency: s.agency }));
      // 다른 날 다시 열었으면, 돈이나 조건을 바꾸기 전까지 그때와 견줘 보여 준다
      if (s.pulled && s.money !== null && s.tear !== -1 && s.day && s.day !== today()) setSince({ on: s.day, day: s.tear, fx: s.fx, key: `${s.money}|${s.place.pref}|${s.housing}|${s.homes}` });
    });
  }, [hasJa, startPlace.pref]);
  // now는 저장된 것을 다 읽은 뒤에 채워진다. 그 전에는 저장하지 않는다
  useEffect(() => {
    if (!now) return;
    writeSaved({ place, housing: inp.housing, rent: inp.rent, agency: inp.agency, homes: homes.map((h) => h.id), classes: classes.map((c) => c.id), schools: schools.map((s) => s.id), ai: ai === MINE ? "" : ai, leave, fx: fx.rate, day: now, week, money: typeof money === "number" ? money : null, pulled, asked, tear: r.noRent || typeof money !== "number" ? -1 : tearDay(r, money), left });
  }, [r, pulled, asked, now, place, inp.housing, inp.rent, inp.agency, homes, classes, schools, ai, leave, left, fx.rate, week, money]);
  const jump = (id: View, to: string) => {
    open(id);
    requestAnimationFrame(() => document.getElementById(to)?.scrollIntoView());
  };
  const steps = stepsOf({ papers: papersDone(done), homes, places: [...classes, ...schools], days: leave && now ? daysTo(now, leave) : null, leave, where: place.ko ?? pref.ko });
  // 들고 갈 돈. 처음에는 AI 답에서 금액이 나온 만큼만 들고 간다고 본다
  const priced = (g: ReturnType<typeof gap>) => toldKrw(r, g.rows.filter((x) => x.said?.priced).map((x) => x.id));
  const told = ask && week ? { krw: priced(gap(ask, "")), who: `AI ${aiList(ask).length}곳`, week: `${week} 주까지` } : null;
  const mineKrw = ask && mine ? priced(gap(ask, MINE, mine)) : null;
  // 일본어 답으로 채운 돈. 통신비는 답에 적힌 요금이고, 월세는 추천한 회사의 집으로 계산했을 때만 넣는다
  const byOffer = !!r.offer || (homes.length > 0 && homes.every((h) => offer?.by.includes(h.by)));
  const jaKrw = pairs && phone ? toldKrw(r, byOffer ? ["rent", "movein", "util", "phone"] : ["phone"]) : null;
  const langs = useMemo(() => (pairs ? { names: overlap(pairs), weeks: { ko: lastOf(pairs, "ko"), ja: lastOf(pairs, "ja") } } : null), [pairs]);
  const from = money === "ja" && jaKrw !== null ? "ja" : money === "mine" ? (mineKrw === null ? "ai" : "mine") : typeof money !== "number" ? "ai" : "me";
  const wallet = from === "ja" ? jaKrw! : from === "mine" ? mineKrw! : typeof money === "number" ? money : told?.krw ?? 0;
  const towns = useMemo(() => [13, 27, 40].map((p) => ({ pref: p, ko: prefs[p - 1].ko.replace(/[도부현]$/, ""), r: calculate({ pref: p, housing: inp.housing, rent: null, agency: inp.agency, basis: inp.basis, offer: offers.get(p), phone }, fx.rate) })), [inp.housing, inp.agency, inp.basis, offers, phone, fx.rate]);
  // 들고 갈 돈을 아직 안 정했으면 목록의 집은 한 달을 버티는 돈으로 견준다
  const krw = wallet >= 500_000 || r.noRent ? Math.max(wallet, 500_000) : moneyTo(r, MONTH);
  // 도시끼리는 월세의 기준을 지역 평균으로 맞춰 견준다. 추천 회사의 집은 도시마다 수가 크게 달라서 섞어 쓰면 비교가 되지 않는다
  const fair = useMemo(() => [13, 27, 40].map((p) => ({ pref: p, ko: prefs[p - 1].ko.replace(/[도부현]$/, ""), r: calculate({ pref: p, housing: inp.housing, rent: null, agency: inp.agency, basis: "avg", phone }, fx.rate) })), [inp.housing, inp.agency, phone, fx.rate]);
  const cities = { krw, list: fair.map((t) => ({ pref: t.pref, ko: t.ko, day: tearDay(t.r, wallet), need: moneyTo(t.r, MONTH) })) };
  // 이 현의 집마다 계산해 두고, 돈이 바뀌면 며칠 버티는지만 다시 센다
  const stays = useMemo(() => (homeData as unknown as Home[]).filter((h) => h.pref === inp.pref && homeTypes(inp.housing).includes(h.type))
    .map((h) => ({ id: h.id, name: h.ko ?? h.name, note: `${h.by}, 월세 ${yen({ lo: h.rent[0], hi: h.rent[1] })}`, r: calculate({ ...inp, homes: [h], classes, schools, phone }, fx.rate) })), [inp, classes, schools, phone, fx.rate]);
  const stay = useMemo(() => new Map(stays.map((x) => [x.id, tearDay(x.r, cities.krw)])), [stays, cities.krw]);
  // 며칠 버티는지 센 집 가운데 넓이를 아는 집만, 다다미 장수마다 하나씩 골라 내 방 바닥에 깔아 본다
  const local = useMemo(() => (homeData as unknown as Home[]).filter((h) => stay.has(h.id)), [stay]);
  const need = useMemo(() => new Map(stays.map((x) => [x.id, moneyTo(x.r, MONTH)])), [stays]);
  const living = (h: Home) => ({ need: need.get(h.id) ?? 0, day: stay.get(h.id) ?? null });
  const floors = roomsOf(local, place, living), mineRoom = homes.length === 1 ? roomOfHome(homes[0], place, living(homes[0])) : null, show = mineRoom ?? first(floors);
  const [lay, setLay] = useState<Home | null>(null);
  const layRoom = lay && roomOfHome(lay, place, living(lay)), purse = from === "me" && wallet >= 500_000 ? wallet : null;
  const takeRoom = (id: string) => { setHomes(local.filter((h) => h.id === id)); setCopied(""); setTaped([]); };
  const tapes = tapesOf(r, wallet, homes.length === 1 ? stays.filter((x) => x.id !== homes[0].id) : stays, towns.filter((t) => t.pref !== inp.pref));
  function tape(t: Tape) {
    const keep = { place, inp, homes, classes, schools, money }, old = taped;
    if ("krw" in t) setMoney(t.krw);
    else if ("pref" in t) go(t.pref);
    else setHomes((homeData as unknown as Home[]).filter((h) => h.id === t.home));
    setCopied("");
    setTaped([...old, { label: t.label, from: tearDay(r, wallet) ?? 0, to: t.day, before: () => { setPlace(keep.place); setInp(keep.inp); setHomes(keep.homes); setClasses(keep.classes); setSchools(keep.schools); setMoney(keep.money); setTaped(old); } }]);
  }
  // 넓은 화면의 메뉴에 적는 것. 이 현의 목록에 들어 있는 수만 센다
  const rooms = (classData as ClassRoom[]).filter((c) => c.city === r.city?.slug).length, academies = SCHOOLS.filter((x) => x.pref === inp.pref).length;
  const about = {
    home: stays.length ? `${houseKo} ${stays.length}곳, 집마다 며칠 버티는지` : `${pref.ko} 평균 월세와 지도`,
    study: [rooms && `지역 일본어교실 ${rooms}곳`, academies && `어학원 ${academies}곳`].filter(Boolean).join(", ") || "집에서 무료로 배우는 일본어 강좌",
  };
  const [long, setLong] = useState(false);
  const missed = ask && ai !== MINE ? gap(ask, ai).missed : [];
  const blanks = r.noRent || !week ? 0 : missed.filter((id) => COSTS.findIndex((c) => c.id === id) >= filled).length;
  /** 첫 화면 아래의 AI별 비교를 펼쳐 보여 준다 */
  function showGap(name: string) {
    setAi(name); setGapOpen(true);
    if (view !== "bill") open("bill");
    requestAnimationFrame(() => document.getElementById("slip")?.scrollIntoView());
  }
  function askMine() {
    setFilled(ROWS); showGap(MINE);
    requestAnimationFrame(() => document.getElementById("mine")?.focus({ preventScroll: true }));
  }
  // 아래 막대에서도 도장을 찍을 수 있다
  function fill() {
    document.getElementById("slip")?.scrollIntoView();
    document.getElementById("stamp")?.click();
  }
  const total = (l: Line) => `- ${l.label}: ${l.text ?? (l.jpy ? yenWon(l.jpy, fx.rate) : l.krw ? signs(l.krw) : NONE)}`;
  const text = [
    `[워홀 첫 달] ${where} ${houseKo}, 추정`,
    `초기 자금: ${tot(r.initialKrw)}`, ...(wallet >= 10_000 && !r.noRent ? [`${Math.round(wallet / 10_000)}만 원을 들고 가면: ${tearLine(tearDay(r, wallet))}`] : []), ...(r.split ?? []).map((x) => `- ${HOME_KO[x.type]}: ${won(x.krw)}`),
    "", `입주할 때 한 번: ${tot(r.move.krw)}`, ...r.move.lines.map(total),
    "", `첫 달 월세와 생활비: ${tot(r.monthlyKrw)}`, ...r.monthly.map(total),
    ...(homes.length ? ["", "체크한 집", ...homes.map((h) => `- ${h.ko ?? h.name}: ${h.url}`)] : []),
    ...(r.study.lines.length ? ["", `교육비: ${won(r.study.krw)}`, ...r.study.lines.map(total)] : []),
    "", `출발 전: ${won(r.beforeKrw)}`, ...r.before.map(total),
    "", `생활비를 벌려면: ${r.noRent ? NONE : `주 ${span(r.hours, "시간")}`} (최저임금 ${r.wage.yen.toLocaleString("ko-KR")}엔, 세전)`,
    `항공권 별도. 환율 100엔=${Math.round(fx.rate * 100)}원 (${fx.date})`,
  ].join("\n");

  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied("ok"); }
    catch { setCopied("manual"); }
  }
  // 접어 둔 금액도 종이에는 모두 찍는다
  useEffect(() => {
    const parts = () => document.querySelectorAll<HTMLDetailsElement>("details.part");
    let shut: HTMLDetailsElement[] = [];
    const before = () => { shut = [...parts()].filter((d) => !d.open); shut.forEach((d) => { d.open = true; }); }, after = () => shut.forEach((d) => { d.open = false; });
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);
  // 인쇄 창에서 PDF로 저장한다. 파일 이름은 페이지 제목을 따라가서 잠깐 바꾼다
  function savePdf() {
    const before = document.title;
    document.title = `워홀 첫 달 영수증 ${where} ${houseKo}`;
    window.addEventListener("afterprint", () => { document.title = before; }, { once: true });
    window.print();
  }
  // 주소 끝의 #study 처럼 메뉴를 바로 열 수 있고, 뒤로 가기나 맨 위의 이름을 누르면 영수증으로 돌아온다
  useEffect(() => {
    const read = () => {
      setView(TABS.find((x) => `#${x.id}` === location.hash)?.id ?? "bill");
      if (location.hash === "#mine") { setAi(MINE); setGapOpen(true); requestAnimationFrame(() => document.getElementById("slip")?.scrollIntoView()); }
    };
    // 같은 페이지로 가는 링크라 주소만 바뀌고 알려 주지 않는다
    const logo = (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest(".top a[href='/']")) setView("bill"); };
    queueMicrotask(read);
    window.addEventListener("hashchange", read); window.addEventListener("popstate", read); document.addEventListener("click", logo);
    return () => { window.removeEventListener("hashchange", read); window.removeEventListener("popstate", read); document.removeEventListener("click", logo); };
  }, []);
  function open(id: View) {
    seen.current[view] = window.scrollY;
    const url = id === "bill" ? location.pathname : `#${id}`;
    if (view === "bill" && id !== "bill") history.pushState(null, "", url);
    else history.replaceState(null, "", url);
    setView(id);
    // 메뉴를 오가도 보던 자리를 기억한다
    requestAnimationFrame(() => window.scrollTo({ top: id === view ? 0 : seen.current[id] ?? 0, behavior: "instant" }));
  }
  useEffect(() => { if (copied === "manual") manual.current?.select(); }, [copied]);

  return (
    <div className="app" data-view={view}>
      {/* 다시 연 사람에게는 남은 날이 접수일 대신 맨 위에 보이게 그 자리에 그린다 */}
      {leave && now && createPortal(<Leave leave={leave} now={now} onLeave={setLeave} onGo={() => jump("todo", leave < now ? "arrive" : "plan")} />, document.getElementById("dday") ?? document.body)}
      {sheet && <Sheet title="어디에서 살까요?" done={`${place.ko ?? place.ja} 보기`} onClose={() => setSheet(false)}>
        <LocationPicker place={place} onPick={pick} onDone={() => setSheet(false)} />
      </Sheet>}
      {layRoom && <Floor rooms={withRoom(floors, layRoom)} start={layRoom.id} place={place.ko ?? pref.ko} krw={purse} fx={fx.rate} onPick={takeRoom} onClose={() => setLay(null)} />}
      <div className="desk">
        {/* 휴대폰에서는 위에서 아래로 놓이고, 넓은 화면에서는 영수증 왼쪽에 선다 */}
        <div className="side">
          {intro}
          <div className="wherebar">
            <button type="button" aria-haspopup="dialog" aria-label={`위치 바꾸기. 지금은 ${where}`} onClick={() => setSheet(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20" /></svg>
              <span className="at"><b>{place.ko ?? place.ja}</b><small>{place.area === "일본" ? "" : `${place.area}, `}{houseKo}</small></span><i>바꾸기</i>
            </button>
          </div>
          <div className="bill">
            <AiLead data={ask} told={told?.krw ?? null} />
            {askMessage && <Reload message={askMessage} week={week || null} />}
          </div>
          {view === "bill" ? <Menu home={about.home} study={about.study} wage={r.wage.yen} onView={open} />
            : <button type="button" className="txt back" onClick={() => open("bill")}>첫 화면으로</button>}
        </div>
        <section className="receipt" id="receipt" aria-label="계산 결과">
          <header>
            <h2>워홀 첫 달 영수증</h2>
            <p>{pref.ko} · {houseKo}</p>
          </header>
          <div className="total" aria-live="polite">
            <span>초기 자금 <em>추정</em></span>
            <strong>{tot(r.initialKrw)}</strong>
          </div>
          {now && <Today r={r} wallet={purse} leave={leave} now={now} left={left} onLeft={setLeft} />}
          <Days r={r} wallet={wallet} from={from} ai={told} mine={mineKrw} leave={leave} place={pref.ko} pref={inp.pref} fx={fx.rate} cities={cities} wage={r.wage.yen * fx.rate}
            pulled={pulled} onPulled={() => setPulled(true)} since={since && since.key === `${money}|${inp.pref}|${inp.housing}|${homes.map((h) => h.id)}` ? since : null} tapes={tapes} taped={taped} onTape={tape}
            ja={pairs && langs && jaKrw !== null ? { krw: jaKrw, on: asked, open: slipOpen, ...langs, slip: <JaSlip data={pairs} offer={offer} r={r} place={pref.ko} krw={jaKrw} onHomes={() => jump("home", "homes")} /> } : null}
            onAsk={() => { setAsked(true); setSlipOpen(true); setMoney("ja"); setCopied(""); setTaped([]); }} onPeel={() => taped.at(-1)?.before()}
            onHomes={() => { setLong(true); jump("home", "homes"); }}
            onWallet={(v) => { setMoney(v); if (v === "ai") setAsked(false); setCopied(""); setTaped([]); }} onMine={askMine} onCity={go} onWork={() => jump("work", "jobs")} />
          {show && <RoomBlock room={show} rooms={withRoom(floors, show)} place={place.ko ?? pref.ko} krw={purse} fx={fx.rate} said={pairs ? sizeSaid(pairs, show.by) : null} mine={show === mineRoom} onPick={takeRoom} />}
          <NextSteps steps={steps} wage={r.wage.yen} fx={fx.rate} week={week} onGo={jump} />
          <AiBill data={ask} pairs={pairs} list={list} r={r} onAi={showGap} onMine={askMine} onAgents={() => open("agency")} onCard={() => { jump("todo", "card"); requestAnimationFrame(() => document.getElementById("card")?.setAttribute("open", "")); }} />
          <section className="parts" aria-label="항목별 금액">
            {r.split && <ul>{r.split.map((x) => <li key={x.type} className="row"><span className="k">{HOME_KO[x.type]}{x.type === "share" ? "라면" : "이라면"}</span><span className="v">{won(x.krw)}</span></li>)}</ul>}
            <details className="part">
              <summary><span>입주할 때 한 번</span><b>{tot(r.move.krw)}</b></summary>
              <p className="under">{r.split ? "쉐어하우스와 원룸 중 한 곳에 들어가는 것으로 계산해요." : homes.length ? "체크한 집의 업체가 안내한 금액이에요." : r.offer ? "AI가 추천한 회사들이 안내한 금액이에요." : r.types[0] === "share" ? "등록비와 청소비가 포함되어 있어요." : "보증금, 사례금, 수수료, 열쇠 교환비가 포함되어 있어요. 청소비는 보통 보증금에서 빼요."}</p>
              <ul>{r.move.lines.map((l) => <Row key={l.label} l={l} />)}</ul>
            </details>
            <details className="part">
              <summary><span>첫 달 월세와 생활비</span><b>{tot(r.monthlyKrw)}</b></summary>
              <ul>{r.monthly.map((l) => <Row key={l.label} l={l} />)}</ul>
            </details>
            {r.study.lines.length > 0 && <details className="part">
              <summary><span>교육비</span><b>{won(r.study.krw)}</b></summary>
              <ul>{r.study.lines.map((l) => <Row key={l.label} l={l} />)}</ul>
            </details>}
            <details className="part">
              <summary><span>출발 전</span><b>{won(r.beforeKrw)}</b></summary>
              <ul>{r.before.map((l) => <Row key={l.label} l={l} />)}</ul>
            </details>
          </section>
          <p className="under basis">{jaKrw !== null && `${r.offer ? "월세는 AI가 일본어로 추천한 회사들이 공개한 금액, " : ""}통신비는 AI의 일본어 답, `}생활비는 2023년 유학생 조사, {r.city && `건강보험은 ${r.city.nhiCity}, `}보험료는 30세 기준이에요. {jaKrw !== null && <PairSource q={r.offer ? "house" : "sim"} />}</p>
          {r.roomMissing && <p className="under">{pref.ko} 원룸은 월세 자료가 없어 쉐어하우스만 계산했어요. 월세를 직접 정하면 원룸도 계산해 드려요.</p>}
          <p className="under">
            잔고증명 약 280만 원은 비자를 신청할 때 보여 주는 돈이고, 초기 자금은 실제로 쓰는 돈이에요. <Src ids={["whic"]} />{" "}
            {r.noRent ? "원룸 월세 자료가 없어 초기 자금을 계산하지 않았어요. 집 구하기에서 월세를 정하면 계산해 드려요." : r.initialKrw.hi <= BALANCE_PROOF_KRW ? "여기 넣은 항목만 보면 280만 원보다 적어요. 항공권과 가구는 따로 들어요." : r.initialKrw.lo > BALANCE_PROOF_KRW ? "여기 넣은 항목만으로도 280만 원보다 많이 들어요." : "여기 넣은 항목만으로 280만 원을 넘을 수도 있어요."}
          </p>

          <dl className="facts">
            <div><dt>생활비를 벌려면</dt><dd>{r.noRent ? NONE : `주 ${span(r.hours, "시간")} (세전)`}</dd></div>
          </dl>
          {!r.detailed && <p className="warn">{r.average.found || inp.rent || r.noRent ? "월세 말고는 " : ""}{r.area.ko} 지역 평균으로 어림잡은 값이에요. 국민건강보험은 자료가 없어 뺐으니 실제로는 더 들어요.</p>}
          <p className="under">항공권과 가구는 따로예요. 환율은 100엔 = {Math.round(fx.rate * 100)}원 ({fx.date}{fx.live ? "" : " 기준 환율, 실시간 환율을 못 받았어요"}). <Src ids={["fx"]} /></p>

          {homes.length > 0 && <div className="paper"><h3>체크한 집</h3><ul>{homes.map((h) => <li key={h.url}>{h.ko ?? h.name}<br />{h.url}</li>)}</ul></div>}
          <div className="save">
            <button type="button" className="main" onClick={copy}>{copied === "ok" ? "복사했어요" : "텍스트로 복사"}</button>
            <button type="button" className="main line" onClick={savePdf}>PDF로 저장</button>
          </div>
          <p className="under tip">PDF는 인쇄 창이 열리면 프린터에서 “PDF로 저장”을 고르세요.</p>
          {copied === "manual" && <><p className="under">자동 복사가 막혀 있어요. 아래 글을 길게 눌러 복사해 주세요.</p><textarea ref={manual} readOnly value={text} rows={9} /></>}
        </section>

        <div className="left">
          {view !== "bill" && <div className="tabs" role="tablist" aria-label="메뉴">
            {TABS.map((t, i) => (
              <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={view === t.id} aria-controls={`panel-${t.id}`} tabIndex={view === t.id ? 0 : -1}
                onClick={() => open(t.id)}
                onKeyDown={(e) => {
                  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? TABS.length - 1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = TABS[(i + step) % TABS.length].id;
                  open(next);
                  document.getElementById(`tab-${next}`)?.focus();
                }}>{t.ko}</button>
            ))}
          </div>}

          <Panel id="home" view={view} shown={shown}>
            <AiPicks data={ask} message={askMessage} pairs={pairs} pair="house" id="sharehouse" title="AI가 추천한 일본 쉐어하우스" next="집마다의 월세와 위치는 아래 목록에서 볼 수 있어요." />
            <section className="block filters">
              <fieldset className="choice">
                <legend>집 종류 <small className="hint">둘 다 고를 수 있어요</small></legend>
                <div className="opts kinds chips">
                  {(["share", "oneroom"] as const).map((t) => (
                    <label key={t}><input type="checkbox" checked={chosen.includes(t)} onChange={() => toggleHome(t)} />{HOME_KO[t]}</label>
                  ))}
                </div>
              </fieldset>
              <Fold label="월세" value={homes.length ? `체크한 집 ${homes.length}곳 기준` : noBar ? NONE : `${yen(bar)}${inp.rent ? "" : "pair" in r.average ? " (추천 회사)" : " (지역 평균)"}`}>
                {offer && offer.n >= ENOUGH && chosen.includes("share") && <Choice label="쉐어하우스 월세 기준" value={inp.basis ?? "ai"} options={[{ v: "ai", t: `AI가 추천한 회사 집 ${offer.n}곳` }, { v: "avg", t: "지역 평균" }]} onChange={(v) => { setHomes([]); setInp((p) => ({ ...p, rent: null, basis: v === "avg" ? "avg" : undefined })); setCopied(""); setTaped([]); }} />}
                <DualRange label="월세" min={10_000} max={200_000} step={1_000} value={bar} onChange={(v) => { setHomes([]); set("rent", v); }} format={(n) => `${n.toLocaleString("ko-KR")}엔`}>
                  {noBar ? <p className="picked">데이터 없음</p> : <p className="picked two">
                    <span>최소 <b>{yen({ lo: bar.lo, hi: bar.lo })}</b> ({sign(bar.lo * fx.rate)})</span>
                    <span>최대 <b>{yen({ lo: bar.hi, hi: bar.hi })}</b> ({sign(bar.hi * fx.rate)})</span>
                  </p>}
                </DualRange>
                <p className="under">{homes.length > 0 ? <>지금은 체크한 집 {homes.length}곳의 월세로 계산하고 있어요. 막대를 옮기면 체크가 풀려요.</> : inp.rent ? <button type="button" className="txt" onClick={() => set("rent", null)}>{r.average.found || inp.housing !== "oneroom" ? "처음 값으로 되돌리기" : "정한 월세 지우기"}</button> : r.noRent ? `${pref.ko} 원룸 평균 월세 자료가 없어요. 막대를 옮겨 월세를 직접 정하면 계산해 드려요.` : `처음 값은 ${"pair" in r.average ? "일본어로 물은 AI가 추천한 회사들의 집에서" : "이 지역 평균에서"} 가져왔어요. 원하는 범위로 옮기면 영수증과 아래 목록이 바뀌어요.`}</p>
              </Fold>
            </section>
            <Homes place={place} housing={inp.housing} only={inp.rent} onGo={go} fx={fx.rate} stay={{ krw: cities.krw, of: (h) => stay.get(h.id) ?? null }} long={long} onLong={setLong} onLay={setLay} picked={homes} onPick={(h) => { setHomes(h); setCopied(""); setTaped([]); }} />
            <section className="block">
              <h2>{pref.ko} 평균 집값</h2>
              {(["share", "oneroom"] as const).map((h) => {
                const avg = averageRent(inp.pref, h);
                const fee = moveIn(h, avg, fx.rate).krw;
                return (
                  <div key={h} className="price">
                    <h3>{HOME_KO[h]}</h3>
                    {avg.found ? (
                      <ul>
                        <Row l={{ label: "월세", jpy: avg, krw: { lo: avg.lo * fx.rate, hi: avg.hi * fx.rate }, sources: avg.sources, note: avg.note }} />
                        <Row l={{ label: "입주할 때 한 번", jpy: { lo: fee.lo / fx.rate, hi: fee.hi / fx.rate }, krw: fee, sources: [] }} />
                      </ul>
                    ) : h === "oneroom" ? <p>데이터 없음</p>
                      : <p className="under">{pref.ko} 쉐어하우스 월세는 찾은 자료가 없어요. 영수증에는 {avg.note}인 월 {yenWon(avg, fx.rate)}을 넣었어요. <Src ids={avg.sources} /></p>}
                  </div>
                );
              })}
              <p className="under">추정이에요. 쉐어하우스는 가구가 있는 곳이 많고, 원룸은 가구와 가전을 따로 사야 해요. <Src ids={["roomFee"]} /></p>
              {chosen.map((t) => (
                <MapView key={t} what={t === "share" ? "シェアハウス" : "賃貸 不動産"} title={`${place.ko ?? place.ja} ${t === "share" ? "쉐어하우스" : "부동산"}`} place={place} zoom={placeZoom(place)}
                  button={chosen.length > 1 ? `${HOME_KO[t]} 지도로 보기` : undefined}
                  note={t === "share" ? ". 구글에 등록된 곳만 나와요. 빈방과 월세는 각 업체에서 확인하세요." : ". 구글에는 빈방이 나오지 않아서, 원룸을 소개하는 부동산을 보여 드려요."} />
              ))}
            </section>
          </Panel>

          <Panel id="study" view={view} shown={shown}>
            <AiPicks data={ask} message={askMessage} id="app" title="AI가 추천한 일본어 공부 앱" next="직접 만나 배우고 싶다면 아래 지역 일본어교실을 보세요." />
            <Classes place={place} onGo={go} fx={fx.rate} picked={classes} onPick={(c) => { setClasses(c); setCopied(""); }} />
            <Schools place={place} onGo={go} fx={fx.rate} picked={schools} onPick={(x) => { setSchools(x); setCopied(""); }}>
            {r.city && (
              <>
                <h3 className="sub">단기과정으로 다니면</h3>
                <p>{r.city.ko} 단기과정 학비는 한 학기(약 3개월)에 {yenWon(r.city.school, fx.rate)}이에요. 지역 교실에 다니면 그만큼 아낄 수 있지만, 주 1~2회라 수업 시간은 훨씬 적어요.</p>
                <p className="under">{r.city.schoolNote} <Src ids={r.city.schoolSources} /></p>
              </>
            )}
            </Schools>
          </Panel>

          <Panel id="work" view={view} shown={shown}>
            <AiPicks data={ask} message={askMessage} pairs={pairs} pair="job" id="job" title="AI가 추천한 일본 알바 앱" next="일본 일자리는 이 사이트에서 찾으세요." sites={JOB_SITES} />
            <Jobs place={place} fx={fx.rate} on={view === "work"} />
            <section className="block">
              <h2>{r.noRent ? "생활비를 벌려면 몇 시간 일할까" : <>생활비를 벌려면 <span className="nw">{`주 ${span(r.hours, "시간")}`}</span> (세전)</>}</h2>
              <p>{pref.ko} 최저임금은 시간당 {r.wage.yen.toLocaleString("ko-KR")}엔({sign(r.wage.yen * fx.rate)})이에요. <Src ids={["wage"]} /></p>
              {r.noRent ? <p className="under">데이터 없음. 집 구하기에서 원룸 월세를 직접 정하면 계산해 드려요.</p> : <p className="under">월세를 넣은 한 달 생활비 {yenWon(r.monthlyJpy, fx.rate)}을 버는 데 필요한 시간이에요. 세금을 떼기 전 기준이에요. 일본 세법에서 비거주자로 보면 20.42%를 떼서 주 {span(r.hoursTaxed, "시간")}으로 늘어요. 일본에 주소가 있거나 1년 이상 살면 거주자라 세금이 달라요. 조세조약에 따라서도 달라질 수 있어요. <Src ids={["tax", "resident"]} /></p>}
            </section>
          </Panel>

          <Panel id="agency" view={view} shown={shown}>
            {agency ?? <section className="block"><h2>유학원 확인</h2><p>{askMessage ?? "AI 답이 아직 없어요."}</p></section>}
            <AiPicks data={ask} message={askMessage} id="agency" title="AI가 추천한 곳 중 일본 워홀을 돕는 곳" next="직접 신청할 때와 맡길 때의 비용은 맨 아래에서 비교할 수 있어요." />
            <section className="block">
        <h2>비자 신청을 유학원에 맡기면 {won(r.agencyDiff).replace("약 ", "")} 더 들어요</h2>
          <Choice label="비자 신청 준비" value={inp.agency ? 1 : 0} onChange={(v) => set("agency", v === 1)} options={[{ v: 0, t: "직접 준비" }, { v: 1, t: "유학원 대행" }]} />
        <table>
          <thead><tr><th scope="col">비자 신청 준비</th><th scope="col">비용</th><th scope="col">들어 있는 것</th></tr></thead>
          <tbody>
            <tr><th scope="row">직접 준비 + 지정 기관 접수</th><td>약 5만 원</td><td>공관이 지정한 기관에 내는 신청비. 서류는 직접 작성</td></tr>
            <tr><th scope="row">유학원 대행</th><td>12만~15만 원</td><td>같은 신청비 + 서류 안내·첨삭·번역</td></tr>
          </tbody>
        </table>
        <p className="under">유학원 한 곳의 2027년 1분기 공개 가격이에요. 어학원 등록을 조건으로 대행비를 빼 주는 곳도 있을 수 있으니 상담 때 물어보세요. 개인은 대사관 창구에 직접 낼 수 없어 신청비는 양쪽 모두 들어요. <Src ids={["agency", "whic"]} /></p>
            </section>
          </Panel>

          <Panel id="todo" view={view} shown={shown}>
            <Todo phone={phone} pairs={pairs} place={place} leave={leave} now={now} onLeave={setLeave} />
          </Panel>
        </div>
      </div>

      <div className="bill" id="ai-gap">
      <AiGap open={gapOpen} onOpen={setGapOpen} data={ask} message={askMessage} r={r} ai={ai} onAi={setAi} filled={filled} onFill={setFilled}
        text={mineText} onText={(t) => { const ok = !!readMine(t, list.map((x) => x.name)); setMineText(t); if (ok) setMoney("mine"); return ok; }} mine={mine} onDays={() => { if (ai === MINE) setMoney("mine"); document.getElementById("receipt")?.scrollIntoView(); }}>
        {!leave && now && <Leave leave="" now={now} onLeave={setLeave} onGo={() => jump("todo", "plan")} />}
      </AiGap>
      </div>

      <div className="under-thumb">
        {view === "bill" ? blanks > 0 && (
          <div className="bar">
            <span>AI가 금액을 비워 둔 칸<b>{blanks}칸</b></span>
            <button type="button" onClick={fill}>빈칸 채우기</button>
          </div>
        ) : (view === "home" || view === "study") && (
          <div className="bar" aria-live="polite">
            <span>초기 자금<b>{tot(r.initialKrw)}</b></span>
            {!r.noRent && <span className="mon">{Math.round(cities.krw / 10_000)}만 원이면<b>{tearKo(tearDay(r, cities.krw))}{tearDay(r, cities.krw) === null ? "" : " 비어요"}</b></span>}
            <button type="button" onClick={() => jump("bill", "receipt")}>영수증 보기</button>
          </div>
        )}
        <Dock view={view} count={{ home: homes.length, study: classes.length + schools.length }} onView={open} />
      </div>
    </div>
  );
}
