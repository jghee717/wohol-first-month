import { SOURCES } from "@/data/costs";

/** 비자 서류. 외교부 워킹홀리데이 인포센터의 구비서류 ①~⑫에서 체크리스트(⑫)를 뺀 11가지. 분기 공지에서 늘어날 수 있다 */
export const PAPERS = [
  { id: "p-form", t: "사증 신청서", d: "한국어나 영어 양식. 6개월 안에 찍은 3.5×4.5cm 사진을 붙여요." },
  { id: "p-resume", t: "이력서", d: "정해진 양식에 일본어나 영어로 직접 써요." },
  { id: "p-reason", t: "이유서", d: "왜 워홀을 쓰고 싶은지, 일본어나 영어로 직접 써요." },
  { id: "p-plan", t: "계획서", d: "일본에서 무엇을 할지, 일본어나 영어로 직접 써요." },
  { id: "p-survey", t: "조사표", d: "정해진 양식에 일본어로 쓰고 서명해요." },
  { id: "p-basic", t: "기본증명서 (상세)", d: "" },
  { id: "p-resident", t: "주민등록초본", d: "주민등록증 앞뒤 복사본이나 등본도 돼요." },
  { id: "p-school", t: "재학증명서나 졸업증명서", d: "휴학하거나 그만뒀다면 그 증명서도 내요." },
  { id: "p-balance", t: "은행 잔고증명서", d: "약 280만 원. 최근에 뗀 것이어야 해요." },
  { id: "p-passport", t: "여권 복사본", d: "신분 면과 일본 출입국 도장이 있는 면 전부." },
  { id: "p-entry", t: "출입국사실증명서", d: "태어난 날부터 지금까지로 떼요." },
] as const;
export const PAPERS_SRC = SOURCES.whic;
export const papersDone = (done: readonly string[]) => PAPERS.filter((p) => done.includes(p.id)).length;
