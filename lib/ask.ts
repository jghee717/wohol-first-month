// GenRank 질문과 "일본 워홀러가 알아야 할 항목"을 잇는 표. 브라우저와 서버가 같이 쓴다.

/** 답에서 찾는 말. 순서가 곧 준비 순서다 */
export const CHECKS = [
  { id: "proof", ko: "잔고증명", re: /잔고|예금\s?(잔액|증명)|은행\s?잔액|재정\s?(증명|능력)|자금\s?증명/ },
  // 일본 공관은 서울·부산 관할의 개인 신청을 지정 대행기관으로만 받는다. 여행사라는 말만 나와도 센다
  { id: "desk", ko: "비자 내는 곳", re: /지정[^.\n]{0,15}(대리|대행|기관)|대리\s?신청|여행사/ },
  // 지정 기관에 내는 신청비와 유학원이 받는 수수료는 다른 돈이다
  { id: "fee", ko: "비자 신청비 금액", re: /(신청비|접수비|비자\s?(비용|발급비))[^.\n]{0,25}\d[\d,]*\s?(만\s?)?원/ },
  { id: "agentfee", ko: "유학원 수수료 금액", re: /(대행|대필|수수료|상담비|상담료)[^.\n]{0,25}\d[\d,]*\s?(만\s?)?원/ },
  { id: "longstay", ko: "석 달 넘게 머물 때의 보험", re: /장기\s?체류|유학생?\s?보험|(워홀|워킹\s?홀리데이)[^.\n]{0,10}보험|보험[^.\n]{0,20}(1년|12개월)|3개월\s?(을\s?)?(초과|넘|이상)|365일/ },
  { id: "movein", ko: "집에 들어갈 때 내는 돈", re: /보증금|입주비|초기\s?입주|시키킨|레이킨|사례금|청소비/ },
  { id: "rent", ko: "월세·숙소비", re: /월세|집세|방세|렌트비|주거비|임대료|숙소\s?비|숙박비|[쉐셰]어\s?하우스[^.\n]{0,12}월\s?[¥₩약]?\s?\d/ },
  { id: "util", ko: "관리비·공과금", re: /관리비|공과금|전기세|가스비/ },
  { id: "living", ko: "생활비", re: /생활비|식비|교통비|물가/ },
  { id: "phone", ko: "통신비", re: /통신비|통신\s?요금|유심|알뜰폰|(휴대폰|핸드폰)\s?(요금|비용)|e-?sim/i },
  // 건강·고용·산재보험은 다른 항목이라 세지 않는다
  { id: "insure", ko: "여행·체류 보험", re: /(?:^|[^강용재\s]\s?)보험/ },
  { id: "pension", ko: "국민연금·건강보험", re: /국민\s?연금|건강\s?보험/ },
  { id: "class", ko: "동네 일본어교실", re: /일본어\s?교실|국제\s?교류\s?(협회|센터)|日本語教室/ },
  { id: "jobsite", ko: "일본 알바 사이트", re: /타운\s?워크|town\s?work|タウンワーク|바이토루|바이토르|baitoru|バイトル|욜로\s?재팬|yolo\s?(japan|work)|헬로\s?워크|hello\s?work|ハローワーク|마이나비\s?바이토/i },
  { id: "wage", ko: "일본 최저임금", re: /최저\s?(임금|시급)/ },
  { id: "ban", ko: "일하면 안 되는 업종", re: /유흥|풍속\s?(영업|업)|파친코/ },
] as const;
export type CheckId = (typeof CHECKS)[number]["id"];
const JAPAN = { id: "japan", ko: "일본", re: /일본(?!어)|도쿄|오사카|후쿠오카|삿포로|교토/ } as const;
/** 금액 없이 비용 얘기만 한 구절. AI가 실제로 한 말을 보여 줄 때 쓴다 */
const MONEY = { id: "money", ko: "비용 얘기", re: /비용|견적|수수료|예산|환불/ } as const;
export type HitId = CheckId | "japan" | "money";
const ALL = [JAPAN, MONEY, ...CHECKS];
export const checkName = (id: HitId) => ALL.find((c) => c.id === id)!.ko;

export type Tab = "home" | "study" | "work" | "agency" | "todo";
export const QUESTIONS = [
  { id: "agency", slug: "education-study-abroad-best-general-4", text: "워킹홀리데이 준비 도와주는 유학원 어디가 좋아?", short: "워홀 유학원", tab: "agency", main: "desk", look: ["proof", "desk", "rent", "util", "movein", "living", "phone", "pension", "insure", "fee", "agentfee", "japan"],
    again: "일본 워킹홀리데이 비자 신청을 도와주는 유학원을 알려 줘. 대행비가 얼마인지, 대사관 신청비가 들어 있는지, 어학원 등록이 조건인지도 출처와 함께 적어 줘." },
  { id: "sharehouse", slug: "realestate-coliving-transactional-general", text: "보증금 적게 드는 셰어하우스 브랜드 추천해 줘", short: "쉐어하우스", tab: "home", main: "japan", look: ["japan", "movein", "rent"],
    again: "일본 {도시}에서 외국인이 계약할 수 있는 쉐어하우스를 알려 줘. 월세, 관리비, 등록비, 보증금, 퇴실 청소비를 엔으로 나눠서 출처와 함께 적어 줘." },
  { id: "app", slug: "education-languages-best-general-3", text: "일본어 독학하기 좋은 앱 추천해 줘", short: "일본어 앱", tab: "study", main: "class", look: ["class"],
    again: "일본 {도시}에 살면서 다닐 수 있는 무료 지역 일본어교실을 알려 줘. 국제교류협회나 구청이 안내하는 곳만, 요일과 참가 조건, 공식 링크를 같이 적어 줘." },
  { id: "job", slug: "hr-jobs-best-general-3", text: "알바 구하기 좋은 앱 뭐 있어?", short: "알바 앱", tab: "work", main: "jobsite", look: ["jobsite", "wage", "ban"],
    again: "워킹홀리데이로 일본 {도시}에서 알바를 구할 때 쓰는 일본 구인 사이트를 알려 줘. 일본어 초급도 지원할 수 있는지, 워홀 비자로 일하면 안 되는 업종이 무엇인지도 적어 줘." },
  { id: "insurance", slug: "financial-insurance-best-general-5", text: "해외여행자보험 잘 되어 있는 보험사 추천해 줘", short: "여행자보험", tab: "todo", main: "longstay", look: ["longstay"],
    again: "일본 워킹홀리데이로 1년 머물 때 들 수 있는 장기체류보험을 알려 줘. 1년 보험료와 현지에서 일하다 다쳤을 때 보장되는지도 출처와 함께 적어 줘." },
] as const satisfies readonly { id: string; slug: string; text: string; short: string; tab: Tab; main: HitId; look: readonly HitId[]; again: string }[];
export type QuestionId = (typeof QUESTIONS)[number]["id"];
export const question = (id: string) => QUESTIONS.find((q) => q.id === id);
export type Answer = { q: QuestionId; week: string; model: string; name: string; hits: Partial<Record<HitId, string>>; /** 말에 그치지 않고 금액까지 적은 항목 */ priced?: HitId[]; names: string[]; /** 이름마다 GenRank.com 브랜드 주소. API가 준 것만 쓴다 */ slugs?: Record<string, string> };
export type AskData = { answers: Answer[] };

// "6만 정도"처럼 단위를 뺀 금액도 읽되, 1만 명이나 3만 보 같은 수는 뺀다
const AMOUNT = /\d[\d,.]*\s?(만|천|백만)?\s?(원|엔|円|달러|JPY|KRW)|[¥₩$]\s?\d|\d\s?만(?!\s?(\d|명|곳|건|개|번|보|시간|km|킬로))/;
/** 항목 이름과 금액 사이에 이런 말이 있으면 그 항목의 금액이 아니다 */
const OTHER = /잔고|예금|항공|비행기|학비|수업료/;
/** 항목 이름에 붙은 금액의 끝 자리. "월세 5만 엔", 제목만 있고 다음 줄에 적은 "월세 / - 5만 엔", "6만 엔 정도의 월세"를 찾는다. 없으면 -1 */
function amountEnd(flat: string, at: number, end: number, same: RegExp): number {
  const near = flat.slice(at, end + 40).split(/[.!?\n](?!\d)/)[0], a = AMOUNT.exec(near);
  if (a && !OTHER.test(near.slice(end - at, a.index))) return at + a.index + a[0].length;
  if (new RegExp(`(${AMOUNT.source})\\s?(정도|가량|안팎|내외|수준|이상|이하)?의\\s?$`).test(flat.slice(Math.max(0, at - 30), at))) return end;
  const from = flat.lastIndexOf("\n", at) + 1, to = flat.indexOf("\n", end);
  if (to < 0 || flat.slice(from, to).replace(/[^\p{L}\p{N}]/gu, "").length > 15) return -1;
  const next = /^\s*(.+)/.exec(flat.slice(to)), line = next?.[1].slice(0, 50) ?? "", b = AMOUNT.exec(line);
  // 다음 줄이 다른 항목 얘기면 이 항목의 금액으로 보지 않는다
  if (!b || OTHER.test(line) || CHECKS.some((c) => c.re.source !== same.source && c.re.test(line))) return -1;
  return to + next![0].length - next![1].length + b.index + b[0].length;
}
/** 나온 항목마다 앞뒤 구절을 짧게 남기고, 같은 문장에 금액이 있으면 따로 적는다 */
export function readAnswer(text: string): { hits: Partial<Record<HitId, string>>; priced: HitId[] } {
  // 링크 주소와 각주 번호, 꾸밈 기호는 빼고 읽는다
  const flat = text.replace(/\]\([^)\s]*\)/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/\[\d+(,\s*\d+)*\]/g, " ").replace(/[*#|[\]]|-{2,}/g, " ").replace(/[ \t]+/g, " ");
  const out: Partial<Record<HitId, string>> = {}, priced: HitId[] = [];
  for (const c of ALL) {
    const found = [...flat.matchAll(new RegExp(c.re.source, c.re.flags.replace("g", "") + "g"))];
    // 한국 최저임금 얘기는 세지 않는다
    if (!found.length || (c.id === "wage" && !JAPAN.re.test(flat))) continue;
    // 금액이 붙어 있는 구절을 먼저 쓴다
    const rich = found.find((x) => amountEnd(flat, x.index, x.index + x[0].length, c.re) >= 0);
    if (rich) priced.push(c.id);
    const m = rich ?? found[0];
    // 낱말 중간에서 자르지 않는다
    let from = Math.max(0, m.index - 18), to = Math.max(m.index + m[0].length + 22, rich ? Math.min(amountEnd(flat, m.index, m.index + m[0].length, c.re), m.index + 60) : 0);
    if (from > 0 && /\S/.test(flat[from - 1])) { const gap = flat.slice(from, m.index).search(/\s/); if (gap >= 0) from += gap; }
    if (to < flat.length && /\S/.test(flat[to])) { const gap = flat.slice(m.index + m[0].length, to).search(/\s\S*$/); if (gap > 0) to = m.index + m[0].length + gap; }
    const cut = flat.slice(from, to).replace(/\s+/g, " ").trim();
    out[c.id] = cut.slice(0, 80);
  }
  return { hits: out, priced };
}
export const answersOf = (d: AskData, q: QuestionId) => d.answers.filter((a) => a.q === q);
/** AI마다 측정한 주를 통틀어 말한 항목과 한 번도 말하지 않은 항목 */
export function byModel(d: AskData, q: QuestionId) {
  const list = answersOf(d, q), look: readonly HitId[] = question(q)!.look;
  return [...new Set(list.map((a) => a.model))].map((model) => {
    const mine = list.filter((a) => a.model === model);
    const said = look.filter((id) => mine.some((a) => a.hits[id]));
    return { model, name: mine[0].name, said, never: look.filter((id) => !said.includes(id)) };
  });
}
export function tally(d: AskData, q: QuestionId, id: HitId) {
  const list = answersOf(d, q);
  return { total: list.length, hit: list.filter((a) => a.hits[id]).length };
}
export const weeksOf = (list: Answer[]) => [...new Set(list.map((a) => a.week))].sort();
export function weekText(list: Answer[]) {
  const w = weeksOf(list);
  return w.length > 1 ? `${w[0]} 주부터 ${w.at(-1)} 주까지 ${w.length}주 측정` : `${w[0]} 주 측정`;
}
const SITE = "https://www.genrank.com/ko-kr";
/** 유학원 카테고리의 순위 */
export const AGENCY_CATEGORY = `${SITE}/c/services-education-study-abroad`;
export const genrankUrl = (q: QuestionId) => `${SITE}/q/${question(q)!.slug}`;
/** 그 이름의 GenRank.com 브랜드 페이지. 답에 주소가 없으면 null이고, 짐작해서 만들지 않는다 */
export function brandUrl(d: AskData, q: QuestionId, name: string): string | null {
  const slug = answersOf(d, q).findLast((a) => a.slugs?.[name])?.slugs?.[name];
  return slug ? `${SITE}/e/${encodeURIComponent(slug)}` : null;
}

/** 한 줄 발견. 셈한 값만 쓰고, 0이든 전부든 같은 틀로 읽힌다 */
export function finding(d: AskData, id: QuestionId): string | null {
  const q = question(id)!;
  const t = tally(d, id, q.main);
  if (!t.total) return null;
  const what: Record<QuestionId, string> = {
    agency: "비자를 어디에 내는지 말한 답은", sharehouse: "일본 집을 말한 답은", app: "동네 일본어교실을 말한 답은",
    job: "일본 알바 사이트를 말한 답은", insurance: "석 달 넘게 머물 때를 말한 답은",
  };
  return `${q.short} 답 ${t.total}개 중 ${what[id]} ${t.hit}개`;
}

/** 첫 화면 한 줄. 정말 답에 없을 때만 말하고, 없으면 아무 말도 하지 않는다 */
export function neverSaid(d: AskData): string | null {
  const list = answersOf(d, "agency");
  if (!list.length) return null;
  const none = [
    !list.some((a) => a.hits.proof) && ["잔고증명", "을"], !list.some((a) => a.priced?.includes("rent")) && ["월세가 얼마인지", ""],
    !list.some((a) => a.hits.desk) && ["비자를 어디에 내는지", ""],
  ].filter((x) => !!x);
  if (!none.length) return null;
  return `AI ${new Set(list.map((a) => a.model)).size}곳에 워홀 유학원을 물었더니, ${none.length > 1 ? `${none.map((x) => `${x[0]}도`).join(", ")} 말해 주지 않았어요` : `${none[0].join("")} 말한 답이 없었어요`}.`;
}
