import type { Plan } from "./calendar";

/** 2027년 워홀 비자 접수 기간과 결과 발표일. 주한 일본대사관이 2026-12-28에 발표했다 (2027-01-01 확인). 부산 총영사관은 아직 2027년 날짜를 올리지 않았다 */
export const INTAKES = [
  { q: 1, from: "2027-01-18", to: "2027-01-22", result: "2027-03-02" }, { q: 2, from: "2027-04-12", to: "2027-04-16", result: "2027-05-24" },
  { q: 3, from: "2027-07-12", to: "2027-07-16", result: "2027-08-23" }, { q: 4, from: "2027-10-12", to: "2027-10-15", result: "2027-11-22" },
] as const;
export type Intake = (typeof INTAKES)[number];
/** 아직 끝나지 않은 가장 가까운 접수. 아는 날짜가 다 지나면 없다 */
export const nextIntake = (now: string): Intake | null => INTAKES.find((x) => x.to >= now) ?? null;
export const rangeKo = (x: { from: string; to: string }) => `${Number(x.from.slice(5, 7))}월 ${Number(x.from.slice(8))}~${Number(x.to.slice(8))}일`;
export const intakePlan = (x: Intake): Plan[] => [
  { id: `intake${x.q}`, day: x.from, t: `비자 ${x.q}분기 접수 시작`, note: "일본대사관이 발표한 날짜예요. 부산 관할은 총영사관 공지를 확인하세요." },
  { id: `intake${x.q}end`, day: x.to, t: `비자 ${x.q}분기 접수 마감`, note: "마지막 날은 몰려요. 지정 대행기관은 이보다 일찍 마감할 수 있어요." },
  { id: `intake${x.q}result`, day: x.result, t: `비자 ${x.q}분기 결과 발표`, note: "대사관 홈페이지에 올라오고, 맡긴 대행기관도 알려 줘요." },
];
