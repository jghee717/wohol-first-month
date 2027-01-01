import { INTAKES, rangeKo } from "./intake";

// 출국일로 할 일의 날짜를 잡고, 달력 파일(.ics)을 만든다
const DAY = 86_400_000;
const at = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(at(d)) && new Date(at(d)).toISOString().startsWith(d);
export const addDays = (d: string, n: number) => new Date(at(d) + n * DAY).toISOString().slice(0, 10);
export const daysTo = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);
export const dayKo = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;
/** 서버가 그릴 때 쓰는 한국의 오늘 */
export const today9 = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
/** 이 기기의 오늘 */
export const today = () => { const n = new Date(); return new Date(n.getTime() - n.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };

/** 결과는 접수한 다음 달 말이나 그다음 달 초에 나온다. 그래서 출국하는 달보다 두 달 넘게 앞선 마지막 접수 달을 고른다 */
export function visaMonth(leave: string) {
  const y = Number(leave.slice(0, 4)), m = Number(leave.slice(5, 7));
  const q = [10, 7, 4, 1].find((x) => x + 1 < m);
  return { year: q ? y : y - 1, month: q ?? 10 };
}
export type Plan = { id: string; day: string; t: string; note: string };
export function planOf(leave: string): Plan[] {
  const v = visaMonth(leave), known = INTAKES.findLast((x) => x.result < leave), first = INTAKES[0];
  return [
    !known ? { id: "visa", day: first.from, t: `비자 ${first.q}분기 접수 시작`, note: `결과가 ${dayKo(first.result)}에 나와서 이 출국일에는 늦어요. 비자가 아직 없다면 출국일을 그 뒤로 잡으세요.` }
    : v.year === Number(known.from.slice(0, 4)) ? { id: "visa", day: known.from, t: `비자 ${known.q}분기 접수 시작`, note: `${rangeKo(known)}에 접수하고 결과는 ${dayKo(known.result)}에 나와요.` }
    : { id: "visa", day: `${v.year}-${String(v.month).padStart(2, "0")}-01`, t: `비자 ${v.month}월 접수 공지 확인`, note: `이때부터 대사관 공지를 확인하세요. 2027년 접수는 ${rangeKo(INTAKES[(v.month - 1) / 3])}이에요.` },
    { id: "house", day: addDays(leave, -30), t: "집 정하기", note: "권장 날짜예요. 빈방과 입주 가능한 날을 업체에 물어보세요." },
    { id: "insure", day: addDays(leave, -7), t: "보험 가입", note: "권장 날짜예요." },
    { id: "card", day: leave, t: "출국, 공항에서 재류카드 받기", note: "" },
    { id: "address", day: addDays(leave, 14), t: "전입신고 마감", note: "도착한 날 집에 들어갔을 때의 날짜예요. 집이 정해진 날부터 14일 안에 신고해요." },
  ].sort((a, b) => a.day.localeCompare(b.day, "en"));
}
/** 달력 파일을 이 기기에 내려받는다 */
export function saveIcs(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** 한글은 3바이트라 24자마다 줄을 나눈다. 이어지는 줄은 빈칸으로 시작한다 */
const fold = (l: string) => (new TextEncoder().encode(l).length <= 75 ? l : l.replace(/(.{24})(?=.)/gu, "$1\r\n "));
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
/** 하루짜리 일정으로 넣고, 하루 전에 알린다 */
export function icsOf(plan: Plan[], stamp: string) {
  const d = (x: string) => x.replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wohol-first-month//KO", ...plan.flatMap((p) => [
    "BEGIN:VEVENT", `UID:${p.id}-${d(p.day)}@wohol-first-month`, `DTSTAMP:${d(stamp)}T000000Z`, `DTSTART;VALUE=DATE:${d(p.day)}`, `DTEND;VALUE=DATE:${d(addDays(p.day, 1))}`,
    `SUMMARY:${esc(`워홀: ${p.t}`)}`, ...(p.note ? [`DESCRIPTION:${esc(p.note)}`] : []), "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(p.t)}`, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT"]), "END:VCALENDAR", ""].map(fold).join("\r\n");
}
