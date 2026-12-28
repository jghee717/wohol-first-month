import type { Range } from "@/data/costs";
import type { ClassRoom, Home, School } from "./types";

/** 어학원 학비는 한 학기인 3개월분으로 센다 */
export const SCHOOL_MONTHS = 3;
const WEEKS = 52 / 12;
const same = (n: number): Range => ({ lo: n, hi: n });
const yen = (s: string) => Number(s.replace(/,/g, ""));

/** 여러 집을 고르면 가장 싼 값부터 가장 비싼 값까지 */
export function cover(list: Home[], of: (h: Home) => [number, number]): Range {
  return { lo: Math.min(...list.map((h) => of(h)[0])), hi: Math.max(...list.map((h) => of(h)[1])) };
}

/** 교실에 적힌 요금을 첫 달에 내는 돈으로 바꾼다. 요금 표기가 없으면 null */
export function classFee(c: Pick<ClassRoom, "fee" | "free" | "when">): { jpy: Range | null; note: string } {
  if (c.free) return { jpy: same(0), note: c.fee === "무료" ? "" : c.fee };
  if (c.free === null) return { jpy: null, note: "공식 목록에 요금이 없어 합계에서 뺐어요" };
  const per = c.fee.match(/회당 ([\d,]+)엔/);
  if (per) {
    const some = c.when.match(/월 (\d)~(\d)회/);
    const times = some ? { lo: Number(some[1]), hi: Number(some[2]) } : same(WEEKS);
    return { jpy: { lo: yen(per[1]) * times.lo, hi: yen(per[1]) * times.hi }, note: `${c.fee}, ${some ? some[0] : "주 1회"} 기준` };
  }
  // "월 500엔", "6개월 5,000엔", "연 1,000엔", "10회 500엔", "입회비 500엔"은 처음 낼 때의 금액을 쓴다
  const first = c.fee.match(/([\d,]+)엔/);
  return { jpy: first ? same(yen(first[1])) : null, note: c.fee };
}

export const schoolFee = (s: School): Range | null => s.fee && { lo: s.fee[0] * SCHOOL_MONTHS, hi: s.fee[1] * SCHOOL_MONTHS };
