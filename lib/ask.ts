// GenRank 질문과 "일본 워홀러가 알아야 할 항목"을 잇는 표. 브라우저와 서버가 같이 쓴다.

/** 답에서 찾는 말. 순서가 곧 준비 순서다 */
export const CHECKS = [
  { id: "proof", ko: "잔고증명", re: /잔고|예금\s?(잔액|증명)|은행\s?잔액/ },
  { id: "fee", ko: "신청비·대행비 금액", re: /(대행|수수료|신청비|상담비|상담료)[^.\n]{0,25}\d[\d,]*\s?(만\s?)?원/ },
  { id: "longstay", ko: "석 달 넘게 머물 때의 보험", re: /장기\s?체류|유학생?\s?보험|(워홀|워킹\s?홀리데이)[^.\n]{0,10}보험|보험[^.\n]{0,20}(1년|12개월)|3개월\s?(을\s?)?(초과|넘|이상)|365일/ },
  { id: "movein", ko: "집에 들어갈 때 내는 돈", re: /보증금|입주비|초기\s?입주|시키킨|레이킨|사례금|청소비/ },
  { id: "rent", ko: "월세", re: /월세|집세|방세|렌트비|주거비/ },
  { id: "pension", ko: "국민연금·건강보험", re: /국민\s?연금|건강\s?보험/ },
  { id: "class", ko: "동네 일본어교실", re: /일본어\s?교실|국제\s?교류\s?(협회|센터)|日本語教室/ },
  { id: "jobsite", ko: "일본 알바 사이트", re: /타운\s?워크|town\s?work|タウンワーク|바이토루|바이토르|baitoru|バイトル|욜로\s?재팬|yolo\s?(japan|work)|헬로\s?워크|hello\s?work|ハローワーク|마이나비\s?바이토/i },
  { id: "wage", ko: "일본 최저임금", re: /최저\s?(임금|시급)/ },
  { id: "ban", ko: "일하면 안 되는 업종", re: /유흥|풍속\s?(영업|업)|파친코/ },
] as const;
export type CheckId = (typeof CHECKS)[number]["id"];
const JAPAN = { id: "japan", ko: "일본", re: /일본(?!어)|도쿄|오사카|후쿠오카|삿포로|교토/ } as const;
export type HitId = CheckId | "japan";
const ALL = [JAPAN, ...CHECKS];
export const checkName = (id: HitId) => ALL.find((c) => c.id === id)!.ko;

export type Tab = "home" | "study" | "work" | "todo";
export const QUESTIONS = [
  { id: "agency", slug: "education-study-abroad-best-general-4", text: "워킹홀리데이 준비 도와주는 유학원 어디가 좋아?", short: "워홀 유학원", tab: "todo", main: "proof", look: ["proof", "rent", "movein", "pension", "fee", "japan"],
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
export type Answer = { q: QuestionId; week: string; model: string; name: string; hits: Partial<Record<HitId, string>>; names: string[] };
export type AskData = { answers: Answer[] };

/** 나온 항목마다 앞뒤 구절을 짧게 남긴다 */
export function readAnswer(text: string): Partial<Record<HitId, string>> {
  // 링크 주소와 각주 번호, 꾸밈 기호는 빼고 읽는다
  const flat = text.replace(/\]\([^)\s]*\)/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/\[\d+(,\s*\d+)*\]/g, " ").replace(/[*#|[\]]|-{2,}/g, " ").replace(/[ \t]+/g, " ");
  const out: Partial<Record<HitId, string>> = {};
  for (const c of ALL) {
    const m = c.re.exec(flat);
    // 한국 최저임금 얘기는 세지 않는다
    if (!m || (c.id === "wage" && !JAPAN.re.test(flat))) continue;
    const cut = flat.slice(Math.max(0, m.index - 18), m.index + m[0].length + 22).replace(/\s+/g, " ").trim();
    out[c.id] = cut.slice(0, 80);
  }
  return out;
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
export const genrankUrl = (q: QuestionId) => `https://www.genrank.com/ko-kr/q/${question(q)!.slug}`;

/** 한 줄 발견. 셈한 값만 쓰고, 0이든 전부든 같은 틀로 읽힌다 */
export function finding(d: AskData, id: QuestionId): string | null {
  const q = question(id)!;
  const t = tally(d, id, q.main);
  if (!t.total) return null;
  const what: Record<QuestionId, string> = {
    agency: "잔고증명을 말한 답은", sharehouse: "일본 집을 말한 답은", app: "동네 일본어교실을 말한 답은",
    job: "일본 알바 사이트를 말한 답은", insurance: "석 달 넘게 머물 때를 말한 답은",
  };
  return `${q.short} 답 ${t.total}개 중 ${what[id]} ${t.hit}개`;
}

/** 첫 화면 한 줄. 워홀 유학원을 물은 답 어디에도 나오지 않은 항목만 말하고, 없으면 아무 말도 하지 않는다 */
export function neverSaid(d: AskData): string | null {
  const miss = (["proof", "rent", "pension"] as const).filter((id) => { const t = tally(d, "agency", id); return t.total > 0 && t.hit === 0; }).slice(0, 2);
  if (!miss.length) return null;
  const list = answersOf(d, "agency");
  return `최근 ${weeksOf(list).length}주 동안 AI ${new Set(list.map((a) => a.model)).size}곳에 워홀 유학원을 물었더니, ${miss.map(checkName).join(", ")} 얘기를 한 답이 없었어요.`;
}
