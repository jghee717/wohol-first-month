// GenRank가 한국어와 일본어로 짝지어 묻는, 뜻이 비슷한 질문 세 쌍. 일본어 답에 나온 회사와 요금으로 월세와 통신비를 계산한다.
import type { Range } from "@/data/costs";
import type { Tab } from "./ask";
import type { Home } from "./types";

export const PAIRS = [
  { id: "house", slug: "realestate-coliving-best-general", ko: "코리빙 하우스 브랜드 어디가 좋아?", ja: "おすすめのシェアハウス運営会社は？", say: "오스스메노 셰아하우스 운에이가이샤와?", mean: "추천하는 쉐어하우스 회사는?", short: "쉐어하우스 회사", page: "japan-sharehouse", tab: "home" },
  { id: "sim", slug: "telecom-best-general-4", ko: "알뜰폰 요금제 괜찮은 곳 추천해 줘", ja: "おすすめの格安SIMは？", say: "오스스메노 카쿠야스 시무와?", mean: "추천하는 알뜰폰은?", short: "알뜰폰", page: "japan-sim", tab: "todo" },
  { id: "job", slug: "hr-jobs-best-general-3", ko: "알바 구하기 좋은 앱 뭐 있어?", ja: "バイト探しにおすすめのアプリは？", say: "바이토 사가시니 오스스메노 아푸리와?", mean: "알바 찾을 때 추천하는 앱은?", short: "알바 앱", page: "japan-job-app", tab: "work" },
] as const satisfies readonly { id: string; slug: string; ko: string; ja: string; say: string; mean: string; short: string; page: string; tab: Tab }[];
export type PairId = (typeof PAIRS)[number]["id"];
export type Lang = "ko" | "ja";
export const pairOf = (id: string) => PAIRS.find((p) => p.id === id || p.page === id);
/** 일본어 질문은 GenRank에서 한국어 주소 뒤에 -ja가 붙는다 */
export const slugOf = (p: { slug: string }, lang: Lang) => (lang === "ja" ? `${p.slug}-ja` : p.slug);
const SITE = { ko: "https://www.genrank.com/ko-kr", ja: "https://www.genrank.com/ja-jp" };
export const pairUrl = (id: PairId, lang: Lang) => `${SITE[lang]}/q/${slugOf(pairOf(id)!, lang)}`;

/** 답에 적힌 한 달 요금. gb가 0이면 무제한, null이면 용량을 적지 않은 것 */
export type Fee = { brand: string; gb: number | null; yen: number };
export type PairAnswer = { q: PairId; lang: Lang; week: string; model: string; name: string; names: string[]; slugs: Record<string, string>; fees?: Fee[]; /** 쉐어하우스 답이 방 넓이를 숫자로 말했는지 */ size?: boolean; /** 통신사와 알바 앱 답이 재류카드를 말했는지 */ card?: boolean };
export type PairData = { answers: PairAnswer[] };

/** 화면에 쓸 한국어 이름과 공식 사이트. 표기가 달라도 같은 곳으로 센다. by는 집 목록에 있는 회사 이름 */
type Known = { ko: string; ja: string; re: RegExp; url: string; by?: string };
export const KNOWN: Known[] = [
  { ko: "오크하우스", ja: "オークハウス", re: /^(オークハウス|oak\s?house|오크\s?하우스)/i, url: "https://www.oakhouse.jp/", by: "오크하우스" },
  { ko: "보더리스 하우스", ja: "ボーダレスハウス", re: /^(ボーダレス\s?(?:ハウス|ジャパン)|borderless\s?house|보더리스\s?하우스)/i, url: "https://www.borderless-house.jp/", by: "보더리스 하우스" },
  { ko: "크로스하우스", ja: "XROSS HOUSE", re: /^(xross\s?house|クロスハウス|크로스\s?하우스)/i, url: "https://x-house.co.jp/" },
  { ko: "히쓰지 부동산", ja: "ひつじ不動産", re: /^(ひつじ不動産|히[쓰츠]지\s?부동산)/, url: "https://www.hituji.jp/" },
  { ko: "라이네모", ja: "LINEMO", re: /^(linemo|ラインモ|라이[네느]모)/i, url: "https://www.linemo.jp/" },
  { ko: "일본통신", ja: "日本通信SIM", re: /^(日本通信|일본통신)/, url: "https://www.nihontsushin.com/" },
  { ko: "라쿠텐 모바일", ja: "楽天モバイル", re: /^(楽天モバイル|rakuten|라쿠텐)/i, url: "https://network.mobile.rakuten.co.jp/" },
  { ko: "아하모", ja: "ahamo", re: /^(ahamo|アハモ|아하모)/i, url: "https://ahamo.com/" },
  { ko: "포보", ja: "povo", re: /^(povo|ポヴォ|포보)/i, url: "https://povo.jp/" },
  { ko: "유큐 모바일", ja: "UQモバイル", re: /^(uq\s?(モバイル|mobile)|유큐)/i, url: "https://www.uqwimax.jp/mobile/" },
  { ko: "와이모바일", ja: "ワイモバイル", re: /^(ワイモバイル|y!?\s?mobile|와이모바일)/i, url: "https://www.ymobile.jp/" },
  { ko: "IIJmio", ja: "IIJmio", re: /^iijmio/i, url: "https://www.iijmio.jp/" },
  { ko: "마이네오", ja: "mineo", re: /^(mineo|マイネオ)/i, url: "https://mineo.jp/" },
  { ko: "바이토루", ja: "バイトル", re: /^(バイトル|baitoru|바이토[루르])/i, url: "https://www.baitoru.com/" },
  { ko: "타운워크", ja: "タウンワーク", re: /^(タウンワーク|town\s?work|타운\s?워크)/i, url: "https://townwork.net/" },
  { ko: "타이미", ja: "タイミー", re: /^(タイミー|timee|타이미)/i, url: "https://timee.co.jp/" },
  { ko: "셰어풀", ja: "シェアフル", re: /^(シェアフル|sharefull|셰어풀)/i, url: "https://sharefull.com/" },
  { ko: "마이나비 바이트", ja: "マイナビバイト", re: /^(マイナビバイト|마이나비\s?바이트)/, url: "https://baito.mynavi.jp/" },
  { ko: "인디드", ja: "Indeed", re: /^(indeed|인디드)/i, url: "https://jp.indeed.com/" },
];
export const known = (name: string) => KNOWN.find((k) => k.re.test(name));
/** 한국어 답에서 한 서비스가 두 이름으로 나온 것. 앞 이름으로 합친다. "당근 (동네 생활 앱)"처럼 뒤에 붙은 설명은 떼고 견준다 */
const SAME: [string, RegExp][] = [["에이모바일", /^(A모바일|에이모바일)$/i], ["KB 리브모바일", /^(KB\s?국민은행|(KB\s?)?리브\s?모바일|리브엠)$/i], ["LG헬로모바일", /^(LG\s?)?헬로\s?모바일$|^LG\s?헬로비전$/i], ["당근알바", /^당근(마켓|\s?알바)?$/], ["홈즈스튜디오", /^홈즈(\s?스튜디오)?$/]];
const sameName = (raw: string) => { const n = raw.replace(/[\u200b-\u200f\u2060\ufeff]/g, "").trim(); return known(n)?.ja ?? SAME.find(([, re]) => re.test(n.replace(/\s*\([^)]*\)$/, "")))?.[0] ?? n; };

/** 요금을 알아 둔 회사가 아닌 알뜰폰. 이 이름 뒤의 금액을 앞 회사의 요금으로 읽지 않으려고 찾는다 */
const OTHER = /[A-Za-zァ-ヶー一-龠]+\s?(?:モバイル|mobile)|LIBMO|J:?COM|BIGLOBE|LinksMate|b-mobile/gi;
/** 월 요금이 아닌 금액: 금액 앞의 말과 뒤의 말 */
const NOT_FEE = /(?:手数料|初期費用|節約|割引|キャッシュバック|平均|大手|違約金|端末)[^、。,/／]*$/, NOT_FEE_AFTER = /^\s?(?:以上|ほど|程度|分)?\s?(?:の|も)?\s?(?:節約|割引|安|お得|引き|還元|キャッシュバック|相当|の?手数料)/;
/** 요금표에서 회사 이름, 용량, 금액을 짝짓는다. 금액 앞에서 가장 가까운 회사와 용량을 쓰고, 회사가 없는 줄은 바로 위 제목의 회사로 본다 */
export function readFees(text: string): Fee[] {
  // 답 끝에 붙은 검색 결과 목록과 링크는 AI가 한 말이 아니라서 뺀다
  const flat = text.split(/\n\s*#*\s*(?:References|参考(?:文献|サイト)?|出典)\s*\n/i)[0].replace(/\]\([^)\s]*\)?/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/[*#|[\]`\\]/g, " ");
  const names = KNOWN.slice(4, 13).map((k) => ({ ja: k.ja, re: new RegExp(k.re.source.replace("^", ""), "gi") }));
  const out = new Map<string, Fee>();
  let above: string | null = null;
  for (const line of flat.split("\n")) {
    const ours = names.flatMap((n) => [...line.matchAll(n.re)].map((m) => ({ ja: n.ja as string | null, i: m.index, end: m.index + m[0].length })));
    const rest = [...line.matchAll(OTHER)].map((m) => ({ ja: null, i: m.index, end: m.index + m[0].length })).filter((x) => !ours.some((o) => o.i < x.end && x.i < o.end));
    const at = [...ours, ...rest].sort((a, b) => a.i - b.i);
    let from = 0;
    for (const m of line.matchAll(/(\d{1,2},\d{3}|\d{3,4})\s?円/g)) {
      const yen = Number(m[1].replace(",", "")), last = at.filter((x) => x.i < m.index).at(-1), brand = last ? last.ja : above;
      const size = (s: string) => [...s.matchAll(/(\d+)\s?GB|無制限|使い放題/gi)];
      const near = size(line.slice(from, m.index)).at(-1) ?? size(line.slice(m.index, m.index + 24))[0];
      const not = NOT_FEE.test(line.slice(from, m.index)) || NOT_FEE_AFTER.test(line.slice(m.index + m[0].length));
      from = m.index + m[0].length;
      if (!brand || yen < 200 || not) continue;
      const gb = near ? (near[1] ? Number(near[1]) : 0) : null, id = `${brand}|${yen}`;
      if (!out.has(id) || out.get(id)!.gb === null) out.set(id, { brand, gb, yen });
    }
    if (at.length) above = at.at(-1)!.ja;
  }
  return [...out.values()];
}

/** 방 넓이를 숫자로 적은 말. "20㎡", "6畳", "4.5帖", "3평" */
const SIZE = /\d(?:\.\d+)?\s?(?:㎡|m²|m2|平米|平方メートル|畳|帖|평(?!균|일|소|생|점|가)|제곱미터)/i;
export const tellsSize = (text: string) => SIZE.test(text);
export const tellsCard = (text: string) => /在留カード|재류\s?카드|residence\s?card/i.test(text);
export const answersIn = (d: PairData, q: PairId, lang: Lang) => d.answers.filter((a) => a.q === q && a.lang === lang);
export type Named = { name: string; ko: string | null; count: number; url: string | null; official: string | null };
/** 답에 나온 이름을 많이 나온 순서로. 한 답에서는 한 번만 센다. 주소는 API가 준 것만 쓴다 */
export function namesIn(d: PairData, q: PairId, lang: Lang): Named[] {
  const seen = new Map<string, Named & { at: number }>();
  let at = 0;
  for (const a of answersIn(d, q, lang)) {
    const once = new Set<string>();
    for (const raw of a.names) {
      const name = sameName(raw), k = known(raw);
      const x = seen.get(name) ?? { name, ko: k?.ko ?? null, count: 0, url: null, official: k?.url ?? null, at: at++ };
      x.url ??= a.slugs[raw] ? `${SITE[lang]}/e/${encodeURIComponent(a.slugs[raw])}` : null;
      if (!once.has(name)) x.count++;
      once.add(name); seen.set(name, x);
    }
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || a.at - b.at);
}
/** 세 질문을 두 언어로 모두 답한 AI. 네이버나 야후 재팬처럼 한 언어에만 있는 AI를 빼야 같은 조건으로 견줄 수 있다 */
export function sharedAis(d: PairData): string[] {
  const sides = PAIRS.flatMap((p) => (["ko", "ja"] as const).map((l) => new Set(answersIn(d, p.id, l).map((a) => a.name))));
  return [...sides[0]].filter((n) => sides.every((s) => s.has(n)));
}
export type Overlap = { ko: number; ja: number; both: string[]; ais: string[]; rows: { id: PairId; ko: number; ja: number; both: string[] }[] };
/** 두 언어에 모두 답한 AI끼리, 나온 이름 수와 겹친 이름을 센다. 질문별로 센 것은 rows에 있다 */
export function overlap(d: PairData): Overlap {
  const ais = sharedAis(d), same: PairData = { answers: d.answers.filter((a) => ais.includes(a.name)) };
  const count = (ids: readonly PairId[]) => {
    const of = (l: Lang) => new Set(ids.flatMap((q) => namesIn(same, q, l).map((x) => x.name))), ko = of("ko"), ja = of("ja");
    return { ko: ko.size, ja: ja.size, both: [...ja].filter((n) => ko.has(n)).map((n) => known(n)?.ko ?? n) };
  };
  return { ...count(PAIRS.map((p) => p.id)), ais, rows: PAIRS.map((p) => ({ id: p.id, ...count([p.id]) })) };
}

/** 답의 절반 넘게 나온 회사마다 가장 많이 말한 요금 하나. 싼 순서 */
export type Plan = Fee & { ko: string; count: number };
export function plansIn(d: PairData): { total: number; list: Plan[] } {
  const all = answersIn(d, "sim", "ja"), seen = new Map<string, Plan & { sizes: (number | null)[] }>();
  for (const a of all) for (const f of a.fees ?? []) {
    const id = `${f.brand}|${f.yen}`, x = seen.get(id) ?? { ...f, ko: known(f.brand)?.ko ?? f.brand, count: 0, sizes: [] };
    x.count++; x.sizes.push(f.gb); seen.set(id, x);
  }
  const best = new Map<string, Plan>();
  for (const { sizes, ...x } of [...seen.values()].sort((a, b) => b.count - a.count || a.yen - b.yen)) {
    const said = sizes.filter((s) => s !== null), often = said.sort((a, b) => said.filter((v) => v === b).length - said.filter((v) => v === a).length)[0];
    if (x.count > all.length / 2 && !best.has(x.brand)) best.set(x.brand, { ...x, gb: often ?? null });
  }
  return { total: all.length, list: [...best.values()].sort((a, b) => a.yen - b.yen) };
}
export const gbKo = (gb: number | null) => (gb === null ? "" : gb === 0 ? "무제한" : `${gb}GB`);
export function phoneOf(d: PairData | null): Range | null {
  const list = d ? plansIn(d).list : [];
  return list.length ? { lo: list[0].yen, hi: list.at(-1)!.yen } : null;
}

/** 이보다 적으면 그 현의 월세를 대표하지 못해서 지역 평균을 쓴다 */
export const ENOUGH = 10;
export type Offer = { /** 추천한 회사 이름 */ by: string[]; /** 그 회사들의 이 현 쉐어하우스 수 */ n: number; rent: Range; common: Range; once: Range };
const quarter = (list: number[], p: number) => { const s = [...list].sort((a, b) => a - b); return s[Math.round((s.length - 1) * p)]; };
/** 일본어 답이 추천한 회사의 집으로 낸 월세. 집마다 가장 싼 방을 놓고, 싼 쪽과 비싼 쪽 4분의 1씩을 뺀 범위 */
export function offerOf(d: PairData | null, homes: Home[], pref: number): Offer | null {
  if (!d) return null;
  const by = namesIn(d, "house", "ja").map((x) => known(x.name)?.by).filter((x) => x !== undefined);
  const list = homes.filter((h) => h.pref === pref && h.type === "share" && by.includes(h.by));
  if (!list.length) return null;
  const mid = (of: (h: Home) => number): Range => ({ lo: quarter(list.map(of), .25), hi: quarter(list.map(of), .75) });
  return { by: by.filter((b) => list.some((h) => h.by === b)), n: list.length, rent: mid((h) => h.rent[0]), common: mid((h) => h.common[0]), once: mid((h) => h.once[0]) };
}
export const lastOf = (d: PairData, lang: Lang) => d.answers.reduce((w, a) => (a.lang === lang && a.week > w ? a.week : w), "");
/** 일본어 답에 나온 알뜰폰 요금을 회사와 용량별로 모아, 말한 AI가 많은 순서로 */
export function feesIn(d: PairData): { brand: string; ko: string; gb: number | null; yen: number; count: number }[] {
  const all = new Map<string, { brand: string; ko: string; gb: number | null; yen: number; count: number }>();
  for (const a of answersIn(d, "sim", "ja")) for (const f of a.fees ?? []) {
    const id = `${f.brand}|${f.yen}`, x = all.get(id);
    if (x) { x.count++; x.gb ??= f.gb; } else all.set(id, { ...f, ko: known(f.brand)?.ko ?? f.brand, count: 1 });
  }
  return [...all.values()].sort((a, b) => b.count - a.count || a.yen - b.yen);
}
/** 그 질문의 일본어 답에서 센 결과 한 문장. 답이 없으면 null */
export function pairFinding(d: PairData, q: PairId): string | null {
  const all = answersIn(d, q, "ja");
  if (!all.length) return null;
  if (q === "sim") {
    const r = phoneOf(d);
    return r && `AI ${all.length}곳이 많이 말한 일본 알뜰폰 요금은 월 ${r.lo.toLocaleString("ko-KR")}~${r.hi.toLocaleString("ko-KR")}엔`;
  }
  const every = namesIn(d, q, "ja").filter((x) => x.count === all.length).slice(0, 4).map((x) => x.ko ?? x.name);
  const what = q === "house" ? "일본 쉐어하우스 회사" : "일본 알바 앱";
  return every.length ? `AI ${all.length}곳이 모두 추천한 ${what}는 ${every.join(", ")}`.replace("앱는", "앱은") : `AI ${all.length}곳이 추천한 ${what}`;
}
/** 일본어 답 가운데 그 회사를 추천한 답과, 방 넓이를 숫자로 말한 답의 수 */
export function sizeSaid(d: PairData, by: string) {
  const all = answersIn(d, "house", "ja");
  if (!all.length || all.some((a) => a.size === undefined)) return null;
  return { week: lastOf(d, "ja"), all: all.length, named: all.filter((a) => a.names.some((n) => known(n)?.by === by)).length, size: all.filter((a) => a.size).length };
}
