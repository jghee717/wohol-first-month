import { SOURCES } from "@/data/costs";

/** 비자 서류. 주한 일본대사관이 적은 필수 자료 12가지 (2027-01-01 확인) */
export const PAPERS = [
  { id: "p-form", t: "사증 신청서", d: "한국어나 영어 양식. 6개월 안에 배경 없이 찍은 3.5×4.5cm 사진을 붙여요." },
  { id: "p-resume", t: "이력서", d: "정해진 양식에 일본어나 영어로 직접 써요. 예전에 워홀 비자를 신청했다면 그것도 적어요." },
  { id: "p-reason", t: "이유서", d: "왜 관광이 아니라 워홀인지, 일본어나 영어로 직접 써요. A4 한 장 이상." },
  { id: "p-plan", t: "계획서", d: "일본에서 무엇을 할지, 일본어나 영어로 직접 써요. A4 한 장 이상." },
  { id: "p-survey", t: "조사표", d: "정해진 양식에 일본어로 쓰고 서명해요." },
  { id: "p-basic", t: "기본증명서 (상세)", d: "" },
  { id: "p-resident", t: "주민등록초본", d: "주민등록증 앞뒤 복사본이나 등본도 돼요." },
  { id: "p-school", t: "재학증명서나 졸업증명서", d: "휴학하거나 그만뒀다면 그 증명서도 내요." },
  { id: "p-balance", t: "은행 잔고증명서", d: "약 280만 원. 최근에 뗀 것이어야 해요." },
  { id: "p-passport", t: "여권 복사본", d: "신분 면과 일본 출입국 도장이 있는 면 전부." },
  { id: "p-entry", t: "출입국사실증명서", d: "태어난 날부터 지금까지로 떼요." },
  { id: "p-check", t: "제출 자료 체크리스트", d: "대사관 양식을 받아 직접 표시해요." },
] as const;
export const PAPERS_SRC = SOURCES.papers;
export const papersDone = (done: readonly string[]) => PAPERS.filter((p) => done.includes(p.id)).length;
