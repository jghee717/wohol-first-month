import "server-only";
import { calculate } from "./calc";
import { span, won } from "./format";
import { getFx } from "./fx";
import type { findPage } from "./plans";

export async function describe(page: NonNullable<ReturnType<typeof findPage>>) {
  const r = calculate(page.inputs, (await getFx()).rate);
  const cond = page.plan ? `${page.city.ko} ${page.plan.ko}` : page.city.ko;
  return {
    r, cond,
    h1: `${cond} 워홀, 초기 자금은 ${won(r.initialKrw)}`,
    title: `${cond} 워홀 초기비용 ${won(r.initialKrw)}`,
    lead: `입주비, 첫 달 월세와 생활비, 비자와 보험을 더한 금액이에요. 월세를 넣은 한 달 생활비는 ${won(r.monthlyKrw)}, 이걸 벌려면 세전으로 주 ${span(r.hours, "시간")} 일해야 해요.`,
    description: `${cond} 조건의 일본 워킹홀리데이 비용 추정. 초기 자금 ${won(r.initialKrw)}, 한 달 생활비 ${won(r.monthlyKrw)}, 최저임금 ${r.wage.yen.toLocaleString("ko-KR")}엔 기준 세전으로 주 ${span(r.hours, "시간")} 근무.`,
  };
}
