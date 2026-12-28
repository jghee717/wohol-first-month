import type { Range } from "@/data/costs";
const man = (n: number) => Math.round(n / 10_000).toLocaleString("ko-KR");
/** 만 원 단위 범위. 만 원 미만 차이는 하나로 합친다 */
export function won(r: Range) {
  const a = man(r.lo), b = man(r.hi);
  return a === b ? `약 ${a}만 원` : `${a}만~${b}만 원`;
}
const n100 = (n: number) => (Math.round(n / 100) * 100).toLocaleString("ko-KR");
export function yen(r: Range) {
  return n100(r.lo) === n100(r.hi) ? `${n100(r.lo)}엔` : `${n100(r.lo)}~${n100(r.hi)}엔`;
}
/** 원화 표시. 1만 원 아래는 10원, 위는 100원 단위로 반올림 */
export function sign(krw: number) {
  const unit = krw < 10_000 ? 10 : 100;
  return `₩${(Math.round(krw / unit) * unit).toLocaleString("ko-KR")}`;
}
export function signs(r: Range) {
  return sign(r.lo) === sign(r.hi) ? sign(r.lo) : `${sign(r.lo)}~${sign(r.hi)}`;
}
/** 46,000엔 (₩379,300) */
export const yenWon = (r: Range, fx: number) => `${yen(r)} (${signs({ lo: r.lo * fx, hi: r.hi * fx })})`;
/** 글 속의 "200엔"마다 원화를 붙인다 */
export const withWon = (text: string, fx: number) =>
  text.replace(/(\d[\d,]*)엔/g, (m, n: string) => `${m}(${sign(Number(n.replace(/,/g, "")) * fx)})`);
export function span(r: Range, unit: string, digits = 0) {
  const a = r.lo.toFixed(digits), b = r.hi.toFixed(digits);
  return a === b ? `약 ${a}${unit}` : `${a}~${b}${unit}`;
}
export const km = (n: number) => (n < 1 ? `${Math.round(n * 100) * 10}m` : `${n.toFixed(1)}km`);
/** 고른 곳에서 떨어진 거리. 역이나 시 중심으로 잰 값은 "약"을 붙인다 */
export const away = (n: number, approx?: boolean) => (n < .05 ? "고른 곳 바로 근처" : `고른 곳에서 ${approx ? "약 " : ""}${km(n)}`);
