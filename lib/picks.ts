import { PICKS, type Pick } from "@/data/picks";
import { answersOf, type AskData, type QuestionId } from "./ask";

/** AI 답에 많이 나온 순서. 같은 곳의 다른 표기는 합치고, 한 답에서는 한 번만 센다. 확인하지 않은 이름은 뺀다 */
export function recommended(d: AskData, q: QuestionId): Pick[] {
  const seen = new Map<Pick, number>();
  for (const a of answersOf(d, q)) {
    const once = new Set(a.names.map((raw) => PICKS.find((p) => p.match.test(raw))).filter((p) => !!p));
    for (const p of once) seen.set(p, (seen.get(p) ?? 0) + 1);
  }
  return [...seen].sort((a, b) => b[1] - a[1]).map(([p]) => p);
}
/** 화면에 보일 곳: 일본에서 쓸 수 있는 곳만 */
export const forJapan = (list: Pick[], top = 5) => list.filter((p) => p.fit !== "none").slice(0, top);
/** 확인하지 않은 이름까지 모두 세어 단독으로 가장 많이 나온 곳인데 일본 안내가 없으면 그곳 */
export function topWithoutJapan(d: AskData, q: QuestionId): Pick | null {
  const seen = new Map<Pick | string, number>();
  for (const a of answersOf(d, q)) for (const n of new Set(a.names.map((raw) => PICKS.find((p) => p.match.test(raw)) ?? raw))) seen.set(n, (seen.get(n) ?? 0) + 1);
  const [first, second] = [...seen].sort((a, b) => b[1] - a[1]);
  return first && typeof first[0] !== "string" && first[0].fit === "none" && first[1] > (second?.[1] ?? 0) ? first[0] : null;
}
