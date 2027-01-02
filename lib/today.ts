// 일본에 도착한 뒤에는 계획 대신 실제로 남은 돈으로 센다
import type { Result } from "./calc";
import { daysTo, isDay } from "./calendar";
import { spentBy, tearDay } from "./days";

/** 도착한 날이 1일째. 아직 떠나지 않았거나 1년이 지났으면 null */
export function dayNo(leave: string, now: string): number | null {
  if (!isDay(leave) || !isDay(now)) return null;
  const n = daysTo(leave, now) + 1;
  return n >= 1 && n <= 365 ? n : null;
}
/** 계획대로 썼을 때 그날 밤 남아 있을 돈 */
export const planned = (r: Result, wallet: number, n: number) => Math.max(0, wallet - spentBy(r, n));
/** n일째에 실제로 남은 돈이 떨어지는 날 */
export const tearFrom = (r: Result, n: number, left: number) => tearDay(r, left + spentBy(r, n));
/** 남은 돈을 적은 날과 금액 */
export type Left = { on: string; krw: number };
export const readLeft = (x: unknown): Left | null => {
  const l = x as Partial<Left> | null;
  return l && isDay(l.on) && Number.isFinite(l.krw) && l.krw! >= 0 ? { on: l.on, krw: l.krw! } : null;
};
