// 첫 달 영수증을 날짜 순서로 세워, 들고 간 돈이 며칠째에 떨어지는지 센다
import type { Range } from "@/data/costs";
import { costSum, type CostId, type Result } from "./calc";

/** 한 달을 30일로 잡는다. 30일째까지 더하면 영수증의 초기 자금과 같다 */
export const MONTH = 30;
const LIMIT = 365;
type Pay = Pick<Result, "costs" | "types" | "study">;
export type Level = "lo" | "mid" | "hi";
const at = (r: Range, l: Level) => (l === "mid" ? (r.lo + r.hi) / 2 : r[l]);

/** 그날 나가는 돈. 0은 출국 전이다. 원룸의 공과금과 건강보험·연금은 쓴 뒤에 내서 달의 마지막 날로 잡는다 */
export function dueOn(r: Pay, day: number, l: Level = "mid"): number {
  const c = (id: CostId) => at(r.costs[id], l);
  if (day === 0) return c("fee") + c("insure");
  const first = (day - 1) % MONTH === 0, last = day % MONTH === 0, late = r.types.length === 1 && r.types[0] === "oneroom";
  return c("living") / MONTH
    + (first ? c("rent") + c("phone") + (late ? 0 : c("util")) : 0)
    + (day === 1 ? c("movein") + at(r.study.krw, l) : 0)
    + (last ? c("pension") + (late ? c("util") : 0) : 0);
}
/** 출국 전부터 그날까지 나간 돈 */
export function spentBy(r: Pay, day: number, l: Level = "mid"): number {
  let t = 0;
  for (let d = 0; d <= day; d++) t += dueOn(r, d, l);
  return t;
}
/** 돈이 모자라는 첫날. 0이면 출국도 하기 전이고, null이면 1년 넘게 남는다. 일해서 버는 돈은 넣지 않는다 */
export function tearDay(r: Pay, wallet: number, l: Level = "mid"): number | null {
  let left = wallet;
  for (let d = 0; d <= LIMIT; d++) if ((left -= dueOn(r, d, l)) < -1) return d;
  return null;
}
export const STOPS = [0, 1, 7, 14, 21, MONTH] as const;
/** 종이에 찍는 줄. 줄마다 앞줄 다음 날부터 그날까지 나간 돈과 남은 돈 */
export function slipOf(r: Pay, wallet: number) {
  return STOPS.map((day, i) => {
    const total = spentBy(r, day);
    return { day, paid: total - (i ? spentBy(r, STOPS[i - 1]) : 0), left: wallet - total };
  });
}
/** AI 답에서 금액이 나온 항목만 더한 돈. 범위의 가운데 값 */
export const toldKrw = (r: Pick<Result, "each" | "noRent">, ids: readonly CostId[]) => at(costSum(r, r.noRent ? ids.filter((x) => x !== "rent" && x !== "movein") : ids), "mid");
export const tearKo = (d: number | null) => (d === null ? "1년 넘게" : d === 0 ? "출국 전" : `${d}일째`);
