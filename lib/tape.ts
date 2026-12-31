// 찢어진 자리를 이어 붙이는 방법. 무엇을 바꾸면 며칠을 더 버티는지 센다
import { MONTH, spentBy, tearDay } from "./days";
import type { Result } from "./calc";
import { BALANCE_PROOF_KRW } from "@/data/costs";

const MAN = 10_000, STEP = 10 * MAN;
const far = (d: number | null) => d ?? 999;
/** day는 붙인 뒤에 찢어지는 날. krw, home, pref 가운데 하나를 바꾼다 */
export type Tape = { id: string; label: string; note: string; day: number | null } & ({ krw: number } | { home: string } | { pref: number });
type Stay = { id: string; name: string; note: string; r: Result };
type City = { pref: number; ko: string; r: Result };

/** 그날까지 버티는 데 필요한 돈. 10만 원 단위로 올린다 */
export const moneyTo = (r: Result, day: number) => Math.ceil(spentBy(r, day) / STEP) * STEP;

/** 한 달 안에 찢어질 때만 붙일 것을 고른다. 며칠이라도 늘어나는 것만, 집과 도시는 가장 오래 버티는 한 곳씩 */
export function tapesOf(r: Result, wallet: number, stays: Stay[], cities: City[]): Tape[] {
  const day = tearDay(r, wallet);
  if (r.noRent || day === null || day > MONTH) return [];
  const full = moneyTo(r, MONTH), money = (krw: number, note: string): Tape => ({ id: `krw${krw}`, krw, label: `${Math.round(krw / MAN)}만 원 들고 가기`, note, day: tearDay(r, krw) });
  // 출국도 못 하거나 바로 비는 돈이면 집이나 도시를 바꿔도 그대로라서 돈부터 고르게 한다
  const byMoney = () => [money(moneyTo(r, 14), "두 주를 버티는 돈"), money(full, "한 달을 버티는 돈"), money(BALANCE_PROOF_KRW, "잔고증명으로 보여 주는 돈")].filter((t, i, all) => !all.slice(0, i).some((x) => far(x.day) >= far(t.day)));
  if (day === 0) return byMoney();
  const out: Tape[] = [];
  const longest = <T extends { r: Result }>(list: T[]) => list.map((x) => ({ x, day: tearDay(x.r, wallet), cost: spentBy(x.r, MONTH) })).filter((v) => far(v.day) > day).sort((a, b) => far(b.day) - far(a.day) || a.cost - b.cost)[0];
  const h = longest(stays), c = longest(cities);
  if (!h && !c && day < 7) return byMoney();
  if (h) out.push({ id: `home${h.x.id}`, home: h.x.id, label: h.x.name, note: h.x.note, day: h.day });
  if (c) out.push({ id: `city${c.x.pref}`, pref: c.x.pref, label: `${c.x.ko}로 바꾸기`, note: "그 지역 평균 월세 기준", day: c.day });
  return [...out, money(full, `${Math.round((full - wallet) / MAN)}만 원 더`)];
}
/** "+9일" */
export const gainKo = (from: number | null, to: number | null) => (to === null ? "1년 넘게" : `+${to - (from ?? 0)}일`);
