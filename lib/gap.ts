import { COSTS, type CostId } from "./calc";
import { answersOf, weeksOf, type Answer, type AskData, type HitId } from "./ask";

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
  const a = list.filter((x) => x.hits[id]).sort((x, y) => rank(y).localeCompare(rank(x)) || at(x.name) - at(y.name))[0];
  return a ? { text: a.hits[id]!.replace(/[\s.]+$/, ""), name: a.name, week: a.week, priced: !!a.priced?.includes(id) } : null;
};
/** 영수증 항목마다 AI가 얼마인지 말했는지. ai가 비면 모든 AI를 함께 본다. 말만 꺼내고 금액이 없으면 빠진 돈이다 */
export function gap(d: AskData, ai: string) {
  const all = answersOf(d, "agency");
  const list = ai ? all.filter((a) => a.name === ai) : all;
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
