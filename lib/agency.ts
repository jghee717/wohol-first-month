import { answersOf, brandUrl, weeksOf, type AskData } from "./ask";
import { AGENTS, findAgent, type Agent } from "./agents";

/** 유학원으로 세는 이름: 이름에 유학이 들어 있거나, AI 답에서 유학원이라고 확인한 곳. 새 주에 정부 기관이나 모르는 이름이 나와도 세지 않으려고 이렇게 정했다 */
const AGENCY = /유학|^(호주퍼스트|브레이크에듀|레드제이|에듀하우스|캔브리티시|호뉴컨설팅)$/;
/** 이름에 유학이 들어 있어도 유학원이 아닌 것: 카페, 어학원, 협회, 유학원을 견주는 플랫폼 */
const NOT_AGENCY = /카페|커뮤니티|어학원|협회|^유학비서$/;
/** 한 유학원을 두 이름으로 말한 것 */
const SAME: Record<string, string> = { 프레스티지유학: "아일랜드프레스티지유학" };
/** 일본 공관 명단에 있는 이름은 무엇이든 센다 */
export const isAgency = (n: string) => !!findAgent(n) || (AGENCY.test(n) && !NOT_AGENCY.test(n));
/** 주소에 쓰는 짧은 이름. 표에 없으면 이름을 그대로 쓴다 */
const SLUG: Record<string, string> = {
  "edm 유학센터": "edm", 종로유학원: "jongro", 유학네트: "uhaknet", 슈퍼맨유학: "superman", 바른유학원: "barun", 아일랜드프레스티지유학: "island-prestige", 케임브릿지유학원: "cambridge",
  에버그린유학원: "evergreen", 유학파인더: "uhakfinder", iBN유학: "ibn", 레드유학: "red", 브레이크에듀: "breakedu", 호주퍼스트: "hojufirst", 고재팬일본유학: "gojapan", 비바투유학원: "vivatu", 트래블러너유학원: "travelrunner",
};
export type Named = { name: string; slug: string; /** 말한 AI마다 그 주 */ said: { ai: string; weeks: string[] }[]; count: number; agent: Agent | null; /** GenRank.com 브랜드 페이지 */ url: string | null };

/** AI가 추천한 유학원. 많이 말한 순서이고, 이름마다 공관 명단에 같은 이름이 있는지 붙인다 */
export function named(d: AskData): Named[] {
  const map = new Map<string, Map<string, Set<string>>>();
  for (const a of answersOf(d, "agency")) for (const n of new Set(a.names.filter(isAgency).map((x) => SAME[x] ?? x))) {
    const by = map.get(n) ?? map.set(n, new Map()).get(n)!;
    (by.get(a.name) ?? by.set(a.name, new Set()).get(a.name)!).add(a.week);
  }
  // 마지막 순서는 글자 번호로 정한다. localeCompare는 서버와 폰의 언어가 다르면 순서가 달라진다
  return [...map].map(([name, by]) => {
    const said = [...by].map(([ai, w]) => ({ ai, weeks: [...w].sort() }));
    return { name, slug: SLUG[name] ?? name.replace(/\s+/g, "-"), said, count: said.reduce((n, x) => n + x.weeks.length, 0), agent: findAgent(name), url: brandUrl(d, "agency", name) };
  }).sort((a, b) => b.count - a.count || b.said.length - a.said.length || (a.name < b.name ? -1 : 1));
}
/** 따로 주소를 만드는 유학원. 한 번만 나온 이름은 적을 내용이 없어 만들지 않는다 */
export const withPage = (list: Named[]) => list.filter((x) => x.count >= 2);
export const compare = (list: Named[]) => ({ total: list.length, hit: list.filter((x) => x.agent).length, agents: AGENTS.length });
/** 큰 숫자 옆의 한 줄. 새 주에 명단과 맞는 이름이 나오면 숫자와 함께 바뀐다 */
export const verdict = (list: Named[]) => { const c = compare(list); return `AI가 추천한 유학원 ${c.total}곳 가운데 일본 공관의 비자 접수 명단에 이름이 있는 곳은 ${c.hit}곳`; };
export const spanWeeks = (d: AskData) => weeksOf(answersOf(d, "agency")).length;

/** 유학원에 보낼 질문. 없는 사실을 단정하지 않고 묻기만 한다 */
export const askAgency = (name?: string) => [
  `${name ? `${name} 담당자님, ` : ""}일본 워킹홀리데이 비자 신청을 맡기려고 해요.`,
  "1. 서류를 접수하는 일본 공관 지정 대행기관의 이름이 무엇인가요?", "2. 대행 수수료는 얼마이고, 지정 기관에 내는 접수비가 들어 있나요?",
  "3. 어학원이나 어학연수를 등록해야만 대행해 주나요?", "4. 이번 분기 서류는 언제까지 드리면 되나요?",
].join("\n");
