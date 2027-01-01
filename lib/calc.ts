import wages from "@/data/wages.json";
import {
  AGENCY_FEE_KRW, DIRECT_FEE_KRW, INSURANCE_180D_KRW, INSURANCE_YEAR_KRW, LIVING, NONRESIDENT_TAX, PENSION_JPY,
  ROOM_FEE, SHARE_COMMON, SHARE_DEPOSIT, SHARE_FEE, FEW, cityByPref, regionOf, rentByPref, type Range, type SourceId,
} from "@/data/costs";
import type { CheckId } from "./ask";
import { ENOUGH, type Offer, type PairId } from "./pair";
import { yen as yenText } from "./format";
import { classFee, cover, schoolFee, SCHOOL_MONTHS } from "./picked";
import type { ClassRoom, Home, School } from "./types";

export type HomeType = Home["type"];
/** 영수증의 돈을 AI 답과 맞춰 보는 묶음. id는 lib/ask.ts의 항목과 같다 */
export const COSTS = [
  { id: "rent", ko: "첫 달 월세" }, { id: "movein", ko: "입주할 때 내는 돈" }, { id: "util", ko: "관리비·공과금" }, { id: "living", ko: "식비 등 생활비" }, { id: "phone", ko: "통신비" },
  { id: "pension", ko: "국민연금·건강보험" }, { id: "insure", ko: "보험 1년" }, { id: "fee", ko: "비자 신청비" },
] as const satisfies readonly { id: CheckId; ko: string }[];
export type CostId = (typeof COSTS)[number]["id"];
/** both는 두 종류를 함께 볼 때. 둘 중 한 곳에 산다고 보고 계산한다 */
export type Housing = HomeType | "both";
export const HOME_KO: Record<HomeType, string> = { share: "쉐어하우스", oneroom: "원룸" };
const BOTH: HomeType[] = ["share", "oneroom"];
export const homeTypes = (h: Housing): HomeType[] => (h === "both" ? BOTH : [h]);
/** rent가 null이면 그 지역의 평균 범위를 쓴다. homes, classes, schools는 목록에서 체크한 곳 */
export type Inputs = { pref: number; housing: Housing; rent: Range | null; agency: boolean; homes?: Home[]; classes?: ClassRoom[]; schools?: School[];
  /** GenRank의 일본어 답이 추천한 회사의 집으로 낸 월세와, 답에 적힌 통신비 */ offer?: Offer | null; phone?: Range | null; /** 추천 회사 대신 지역 평균 월세로 계산한다 */ basis?: "avg" };
export const DEFAULTS: Inputs = { pref: 13, housing: "share", rent: null, agency: false };

export type Line = { label: string; krw: Range | null; jpy?: Range; sources: SourceId[]; note?: string; text?: string; /** 집 종류에 따라 달라지는 줄 */ home?: boolean; /** AI 답과 맞춰 볼 항목 */ cost?: CostId; /** 금액이 나온 GenRank 일본어 질문 */ pair?: PairId };

const add = (a: Range, b: Range): Range => ({ lo: a.lo + b.lo, hi: a.hi + b.hi });
const mul = (a: Range, k: number): Range => ({ lo: a.lo * k, hi: a.hi * k });
const same = (n: number): Range => ({ lo: n, hi: n });
const sum = (lines: Line[]) => lines.reduce((t, l) => (l.krw ? add(t, l.krw) : t), same(0));

export const wageOf = (pref: number) => wages[pref - 1];
/** 확인한 월세. 자료가 없는 지역이나 집은 found가 false이고 유학생 주거비 평균을 쓴다 */
export function averageRent(pref: number, housing: HomeType) {
  const area = LIVING[regionOf(pref)];
  const known = rentByPref(pref);
  const value = known && (housing === "share" ? known.share : known.oneroom);
  if (!known || !value) return { ...same(area.housing), found: false, note: `${area.ko} 유학생 주거비 평균`, sources: ["jasso"] as SourceId[] };
  const few = housing === "share" && known.shareCount < FEW;
  return {
    ...value, found: true, sources: housing === "share" ? known.shareSources : (["athome"] as SourceId[]),
    note: `${known.place} 평균${few ? ` (수집 데이터 적음, ${known.shareCount}곳)` : ""}`,
  };
}

/** 추천 회사의 집이 넉넉하면 그 월세를, 아니면 지역 평균을 처음 값으로 쓴다 */
function usualRent(inp: Inputs, housing: HomeType): ReturnType<typeof averageRent> & { pair?: PairId } {
  const o = inp.offer;
  if (housing !== "share" || inp.basis === "avg" || !o || o.n < ENOUGH) return averageRent(inp.pref, housing);
  return { ...o.rent, found: true, sources: [], pair: "house", note: `AI가 일본어 답에서 추천한 ${o.by.join(", ")}의 집 ${o.n}곳. 집마다 가장 싼 방 기준` };
}

const yenLine = (fx: number) => (label: string, jpy: Range | null, sources: SourceId[], note?: string): Line => ({
  label, jpy: jpy ?? undefined, krw: jpy && mul(jpy, fx), sources, note,
});

/** 들어갈 때 한 번 내는 돈. 첫 달 월세는 생활비 쪽에서 센다 */
export function moveIn(housing: HomeType, rent: Range | null, fx: number) {
  const yen = yenLine(fx);
  const lines: Line[] = housing === "share"
    ? [
        yen("등록비 (계약 수수료)", SHARE_FEE, ["shareFee"]),
        yen("보증금 (퇴실 청소비 포함)", SHARE_DEPOSIT, ["shareFee", "shareDeposit"], "안 받는 곳이 많아요. 받는 곳은 나갈 때 청소비를 빼고 돌려줘요"),
      ]
    : [
        yen("보증금 (시키킨)", rent && mul(rent, ROOM_FEE.deposit), ["roomFee"], "월세 1개월분. 나갈 때 청소비와 수리비를 빼고 돌려줘요"),
        yen("사례금 (레이킨)", rent && mul(rent, ROOM_FEE.key), ["roomFee"], "월세 1개월분. 돌려받지 못해요"),
        yen("중개수수료", rent && mul(rent, ROOM_FEE.agent), ["roomFee"], "월세 1개월분 + 소비세"),
        yen("보증회사 이용료", rent && { lo: rent.lo * ROOM_FEE.guarantee.lo, hi: rent.hi * ROOM_FEE.guarantee.hi }, ["roomFee"], "월세 0.5~1개월분"),
        yen("화재보험", same(ROOM_FEE.fire), ["roomFee"]),
        yen("열쇠 교환비", same(ROOM_FEE.lock), ["roomFee"]),
      ];
  return { lines, krw: sum(lines) };
}

/** 체크한 집에 들어갈 때 내는 돈. 업체가 안내한 금액을 그대로 쓴다 */
function moveInPicked(homes: Home[], rent: Range, fx: number) {
  const yen = yenLine(fx);
  const long = homes.filter((h) => h.long);
  const lines = [yen("입주비", cover(homes, (h) => h.once), [], long.length ? "업체 견적에서 첫 달 월세와 관리비를 뺀 값" : "계약료처럼 들어갈 때 업체에 내는 돈")];
  if (long.length) lines.push(yen("보증회사 이용료", { lo: long.length < homes.length ? 0 : rent.lo * ROOM_FEE.guarantee.lo, hi: Math.max(...long.map((h) => h.rent[1])) * ROOM_FEE.guarantee.hi }, ["roomFee"], long.length < homes.length ? "월세 0.5~1개월분. 체크한 집 가운데 안 받는 곳이 있어 0원부터예요" : "월세 0.5~1개월분"));
  return { lines, krw: sum(lines) };
}

/** 체크한 교실과 어학원에 첫 달 내는 돈. 교실은 모두 더하고, 어학원은 한 곳만 다닌다고 본다 */
function studyCost(classes: ClassRoom[], schools: School[], fx: number) {
  const yen = yenLine(fx);
  const lines: Line[] = classes.map((c) => {
    const { jpy, note } = classFee(c);
    const line = yen(c.name, jpy, [], note);
    return jpy ? (jpy.hi === 0 ? { ...line, text: "무료" } : line) : { ...line, text: "요금 확인 필요" };
  });
  if (schools.length) {
    const fees = schools.map(schoolFee).filter((x) => x !== null);
    const line = yen(schools.length > 1 ? `어학원 ${SCHOOL_MONTHS}개월 (${schools.length}곳 중 한 곳)` : `${schools[0].name} ${SCHOOL_MONTHS}개월`,
      fees.length ? { lo: Math.min(...fees.map((x) => x.lo)), hi: Math.max(...fees.map((x) => x.hi)) } : null, ["mextSchools"], "정규 과정 학비를 개월로 나눈 추정");
    lines.push(fees.length ? line : { ...line, text: "학비 확인 필요" });
  }
  return { lines, krw: sum(lines) };
}

/** 통신비를 뺀 생활비. 요금은 새 답이 오면 바뀌므로 0원 아래로 내려가거나 낮은 값이 높은 값을 넘지 않게 막는다 */
export const lessPhone = (lo: number, hi: number, phone: Range | null): Range => { const low = Math.max(0, lo - (phone?.lo ?? 0)); return { lo: low, hi: Math.max(low, hi - (phone?.hi ?? 0)) }; };

/** 한 종류의 집으로 계산한다 */
function calcOne(inp: Inputs, housing: HomeType, fx: number) {
  const city = cityByPref(inp.pref);
  const area = LIVING[regionOf(inp.pref)];
  const yen = yenLine(fx);
  const average = usualRent(inp, housing);
  const offer = average.pair && !inp.homes?.length && !inp.rent ? inp.offer! : null;
  const homes = inp.homes?.length ? inp.homes : null, phone = inp.phone ?? null;
  const rent: Range = homes ? cover(homes, (h) => h.rent) : inp.rent ?? { lo: average.lo, hi: average.hi };
  const share = housing === "share";
  // 원룸은 유학생 주거비 평균보다 훨씬 비싸서, 자료가 없는 현은 대신 넣지 않고 합계도 내지 않는다
  const noRent = !share && !homes && !inp.rent && !average.found;

  const move = homes ? moveInPicked(homes, rent, fx) : offer ? { lines: [{ ...yen("입주비", offer.once, [], "계약료처럼 들어갈 때 회사에 내는 돈"), pair: "house" as PairId }], krw: mul(offer.once, fx) } : moveIn(housing, noRent ? null : rent, fx);
  const study = studyCost(inp.classes ?? [], inp.schools ?? [], fx);
  const picked = homes && (homes.length > 1 ? `체크한 집 ${homes.length}곳` : `체크한 집: ${homes[0].ko ?? homes[0].name}`);
  const monthly: Line[] = [
    ...[{ ...yen("첫 달 월세", noRent ? null : rent, homes || inp.rent || noRent ? [] : average.sources, picked ? picked : inp.rent ? "직접 정한 범위" : noRent ? "이 현의 원룸 월세 자료를 찾지 못했어요" : average.note), cost: "rent" as CostId, ...(offer ? { pair: "house" as PairId } : {}) },
    ...(homes ? [yen("관리비", cover(homes, (h) => h.common), [], "업체가 안내한 금액. 공과금이 들어 있는지는 업체에 확인하세요")]
      : offer ? [{ ...yen("관리비", offer.common, [], "공과금이 들어 있는지는 회사에 확인하세요"), pair: "house" as PairId }]
      : share ? [yen("관리비", SHARE_COMMON, ["shareCommon"], "전기·가스·수도·인터넷 포함")] : []),
    ...(share ? [] : [yen("전기·가스·수도", same(area.utility), ["jasso"])])].map((l) => ({ cost: "util" as CostId, ...l, home: true })),
    ...[yen("식비", same(area.food), ["jasso"]),
    yen("교통비", same(area.transport), ["jasso"]),
    // 유학생 조사의 이 항목에는 전화 요금이 들어 있다. 통신비를 따로 적을 때는 그만큼 빼서 두 번 세지 않는다
    yen("그 밖의 생활비", lessPhone(area.daily, area.daily + area.hobby, phone), ["jasso"], `높은 값은 취미·여가 포함${phone ? ". 통신비는 뺐어요" : ", 전화 요금 포함"}`)].map((l) => ({ ...l, cost: "living" as CostId })),
    ...(phone ? [{ ...yen("통신비", phone, [], "AI가 일본어 답에서 말한 알뜰폰 요금"), cost: "phone" as CostId, pair: "sim" as PairId }] : []),
    ...[yen("국민건강보험", city ? mul(city.nhiYear, 1 / 12) : null, city ? [city.nhiSource] : [],
      city ? `${city.nhiCity} 40세 미만 기준. 낮은 값은 소득을 신고해 줄어든 경우의 추정` : "시구정촌마다 달라 합계에서 뺐어요"),
    yen("국민연금", { lo: 0, hi: PENSION_JPY }, ["pension", "pensionExempt"], "낮은 값은 면제가 승인된 경우")].map((l) => ({ ...l, cost: "pension" as CostId })),
  ];
  const before: Line[] = [
    { label: inp.agency ? "유학원 비자 대행" : "비자 신청비 (지정 기관)", krw: inp.agency ? AGENCY_FEE_KRW : DIRECT_FEE_KRW, sources: inp.agency ? ["agency"] : ["jec", "oneq"], note: inp.agency ? "신청비가 들어 있어요" : "지정 기관 두 곳의 접수비예요. 곳마다 다를 수 있어요", cost: "fee" },
    { label: "보험 1년", krw: { lo: INSURANCE_YEAR_KRW, hi: INSURANCE_180D_KRW * 2 }, sources: ["insurance"], note: "30세 예시. 낮은 값은 1년 상품, 높은 값은 180일 상품을 두 배로 한 금액이에요", cost: "insure" },
  ];
  const monthlyKrw = sum(monthly);
  const monthlyJpy = mul(monthlyKrw, 1 / fx);
  const beforeKrw = sum(before);
  const onceKrw = add(move.krw, beforeKrw);
  const initialKrw = add(add(onceKrw, monthlyKrw), study.krw);
  const costs = { movein: move.krw, phone: same(0) } as Record<CostId, Range>;
  for (const l of [...monthly, ...before]) if (l.cost) costs[l.cost] = add(costs[l.cost] ?? same(0), l.krw ?? same(0));

  // 주당 근무시간은 세전. 세금은 거주자인지에 따라 달라 비거주자일 때만 따로 보여 준다
  const wage = wageOf(inp.pref);
  const weeks = 52 / 12;
  const hours: Range = {
    lo: monthlyJpy.lo / wage.yen / weeks,
    hi: monthlyJpy.hi / wage.yen / weeks,
  };

  const hoursTaxed = mul(hours, 1 / (1 - NONRESIDENT_TAX));

  return {
    city, area, detailed: !!city, noRent, homes, rent, average, offer, move, study, monthly, monthlyKrw, monthlyJpy, before, beforeKrw, onceKrw, initialKrw, costs, hours, hoursTaxed, wage,
    missing: monthly.filter((l) => !l.krw).map((l) => l.label),
    agencyDiff: { lo: AGENCY_FEE_KRW.lo - DIRECT_FEE_KRW.hi, hi: AGENCY_FEE_KRW.hi - DIRECT_FEE_KRW.lo },
  };
}

const span2 = (a: Range, b: Range): Range => ({ lo: Math.min(a.lo, b.lo), hi: Math.max(a.hi, b.hi) });
const plain = (l: Line) => l.label.replace(/ \(.*\)|첫 달 /g, "");

export function calculate(inp: Inputs, fx: number) {
  const homes = inp.homes?.length ? inp.homes : null;
  // 체크한 집이 있으면 체크한 종류만 계산한다
  const want = homes ? BOTH.filter((t) => homes.some((h) => h.type === t)) : homeTypes(inp.housing);
  const each = want.map((type) => ({ type, r: calcOne({ ...inp, homes: homes?.filter((h) => h.type === type) }, type, fx) }));
  // 함께 볼 때 원룸 월세 자료가 없는 현이면 쉐어하우스만 계산하고 그렇게 알린다
  const ok = each.length > 1 ? each.filter((x) => !x.r.noRent) : each;
  const averages = homeTypes(inp.housing).map((t) => usualRent(inp, t)).filter((a, i) => i === 0 || a.found);
  const average = averages.length > 1 ? { ...averages[0], ...span2(averages[0], averages[1]), found: averages[0].found } : averages[0];
  const [a, b] = ok;
  const shared = { homes, average, types: ok.map((x) => x.type), roomMissing: ok.length < each.length, offer: ok.find((x) => x.r.offer)?.r.offer ?? null };
  if (!b) return { ...a.r, ...shared, each: ok, split: null };

  // 줄마다 더한 값이 합계와 맞도록, 집에 따라 달라지는 줄은 종류별로 한 줄로 묶는다
  const asLine = (type: HomeType, what: string, lines: Line[], krw: Range, note: string): Line => ({
    label: `${HOME_KO[type]} ${what}`, krw, jpy: mul(krw, 1 / fx), sources: [...new Set(lines.flatMap((l) => l.sources))], note, home: true, pair: lines.find((l) => l.pair)?.pair,
  });
  const moveLines = ok.map(({ type, r }) => asLine(type, "입주비", r.move.lines, r.move.krw, r.move.lines.length > 1 ? `${r.move.lines.map(plain).join(", ")} 포함` : r.move.lines[0].note!));
  const rentLines = ok.map(({ type, r }) => {
    const lines = r.monthly.filter((l) => l.home);
    return asLine(type, type === "share" ? "월세·관리비" : "월세·공과금", lines, sum(lines), `${lines[0].note}. ${lines.map((l) => `${plain(l)} ${yenText(l.jpy!)}`).join(" + ")}`);
  });
  const both = (of: (r: typeof a.r) => Range) => span2(of(a.r), of(b.r));
  return {
    ...a.r, ...shared, each: ok,
    costs: Object.fromEntries(COSTS.map(({ id }) => [id, span2(a.r.costs[id], b.r.costs[id])])) as Record<CostId, Range>,
    rent: both((r) => r.rent), move: { lines: moveLines, krw: both((r) => r.move.krw) },
    monthly: [...rentLines, ...a.r.monthly.filter((l) => !l.home)],
    monthlyKrw: both((r) => r.monthlyKrw), monthlyJpy: both((r) => r.monthlyJpy), onceKrw: both((r) => r.onceKrw), initialKrw: both((r) => r.initialKrw),
    hours: both((r) => r.hours), hoursTaxed: both((r) => r.hoursTaxed),
    split: ok.map(({ type, r }) => ({ type, krw: r.initialKrw })),
  };
}
export type Result = ReturnType<typeof calculate>;

/** 고른 항목만 더한 돈. 집 종류를 함께 볼 때는 종류마다 더한 뒤 범위로 묶는다 */
export function costSum(r: Pick<Result, "each">, ids: readonly CostId[]): Range {
  return r.each.map((x) => ids.reduce((t, id) => add(t, x.r.costs[id]), same(0))).reduce(span2);
}
