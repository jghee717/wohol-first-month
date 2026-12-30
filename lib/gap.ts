import { COSTS, type CostId } from "./calc";
import { agentsInText, nameHas } from "./agents";
import { answersOf, readAnswer, weeksOf, type Answer, type AskData, type HitId } from "./ask";

/** AI 이름 대신 고르는 값. 내가 받은 답을 붙여 넣었을 때 */
export const MINE = "내가 받은 답";
/** 붙여 넣은 답을 GenRank 답과 똑같은 방법으로 읽는다. 브라우저 안에서만 돌고 보내거나 저장하지 않는다. 워홀 얘기로 보이지 않으면 null */
export function readMine(text: string, known: readonly string[]): Answer | null {
  if (text.trim().length < 20 || !/워킹|워홀|유학|일본|비자|도쿄|오사카|후쿠오카/.test(text)) return null;
  const names = [...new Set([...known.filter((n) => nameHas(text, n)), ...agentsInText(text).map((a) => a.name)])];
  return { q: "agency", week: "", model: MINE, name: MINE, ...readAnswer(text), names };
}

/** 화면에 두는 순서. 많이 쓰는 AI부터 */
const ORDER = ["ChatGPT", "Gemini", "Claude"];
const at = (n: string) => (ORDER.includes(n) ? ORDER.indexOf(n) : ORDER.length);
/** 워홀 유학원을 물은 답이 있는 AI */
export function aiList(d: AskData): { model: string; name: string }[] {
  return [...new Map(answersOf(d, "agency").map((a) => [a.name, { model: a.name, name: a.name }])).values()].sort((a, b) => at(a.name) - at(b.name));
}
type Quote = { text: string; name: string; week: string; priced: boolean };
const quote = (list: Answer[], id: HitId): Quote | null => {
  // 금액까지 말한 답, 그다음 가장 최근 답의 구절을 쓴다
  const rank = (a: Answer) => (id !== "money" && a.priced?.includes(id) ? "1" : "0") + a.week;
  const a = list.filter((x) => x.hits[id]).sort((x, y) => rank(y).localeCompare(rank(x), "en") || at(x.name) - at(y.name))[0];
  return a ? { text: a.hits[id]!.replace(/[\s.]+$/, ""), name: a.name, week: a.week, priced: !!a.priced?.includes(id) } : null;
};
/** 영수증 항목마다 AI가 얼마인지 말했는지. ai가 비면 모든 AI를 함께 본다. 말만 꺼내고 금액이 없으면 빠진 돈이다 */
export function gap(d: AskData, ai: string, mine: Answer | null = null) {
  const all = answersOf(d, "agency");
  const list = ai === MINE ? (mine ? [mine] : []) : ai ? all.filter((a) => a.name === ai) : all;
  const rows = COSTS.map((c) => ({ ...c, said: quote(list, c.id) }));
  return { list, rows, missed: rows.filter((x) => !x.said?.priced).map((x) => x.id as CostId), money: quote(list, "money"), proof: quote(list, "proof"), desk: quote(list, "desk"), agentfee: quote(list, "agentfee") };
}
/** 가장 최근 주와 그 전 주를 견줘, 금액을 말한 항목이 어떻게 달라졌는지 */
export function weekly(d: AskData) {
  const all = answersOf(d, "agency"), weeks = weeksOf(all), week = weeks.at(-1), prev = weeks.at(-2);
  if (!week || !prev) return null;
  const who = (w: string, id: CostId) => [...new Set(all.filter((a) => a.week === w && a.priced?.includes(id)).map((a) => a.name))];
  const rows = COSTS.map((c) => ({ ko: c.ko, now: who(week, c.id), before: who(prev, c.id) }));
  return { week, prev, blank: rows.filter((x) => !x.now.length).length, gained: rows.filter((x) => x.now.length && !x.before.length), lost: rows.filter((x) => !x.now.length && x.before.length) };
}
