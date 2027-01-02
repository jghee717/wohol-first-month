/** 다다미 한 장의 넓이(㎡). 일본 부동산 광고에서 방 크기를 적을 때 쓰는 기준 */
export const TATAMI = 1.62;
/** 한국에서 쓰는 평. 소수 첫째 자리까지 */
export const pyeong = (size: number) => (size / 3.3058).toFixed(1);
export const mats = (size: number) => Math.max(1, Math.floor(size / TATAMI));

const DAYS = "월화수목금토일";
/** "화·목·금 10:00~12:00" 같은 안내에서 수업이 있는 요일을 찾는다. 괄호 안의 휴무 안내와 "5~7월"은 보지 않는다 */
export function weekdays(when: string) {
  const text = when.replace(/\([^)]*\)/g, "").replace(/([월화수목금토일])요일/g, "$1");
  return [...DAYS].map((d) => ({ d, on: new RegExp(`(^|[\\s·,])${d}(?=[\\s·,]|$)`).test(text) }));
}
