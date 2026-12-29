import type { Plan } from "./calendar";

/** 2027년 워홀 비자 접수. 대사관 발표 전이고, 지정 기관 JEC가 "발표 전"이라고 적어 안내한 날짜다 (2026-12-29 확인) */
export const INTAKES = [
  { q: 1, from: "2027-01-18", to: "2027-01-22" }, { q: 2, from: "2027-04-12", to: "2027-04-16" },
  { q: 3, from: "2027-07-12", to: "2027-07-16" }, { q: 4, from: "2027-10-12", to: "2027-10-15" },
] as const;
export type Intake = (typeof INTAKES)[number];
/** 아직 끝나지 않은 가장 가까운 접수. 아는 날짜가 다 지나면 없다 */
export const nextIntake = (now: string): Intake | null => INTAKES.find((x) => x.to >= now) ?? null;
export const rangeKo = (x: { from: string; to: string }) => `${Number(x.from.slice(5, 7))}월 ${Number(x.from.slice(8))}~${Number(x.to.slice(8))}일`;
export const intakePlan = (x: Intake): Plan[] => [
  { id: `intake${x.q}`, day: x.from, t: `비자 ${x.q}분기 접수 시작 (예정)`, note: "대사관 발표 전 날짜예요. 대사관 공지에서 확정된 날짜를 확인하세요." },
  { id: `intake${x.q}end`, day: x.to, t: `비자 ${x.q}분기 접수 마감 (예정)`, note: "지정 대행기관은 이보다 일찍 마감할 수 있어요." },
];
