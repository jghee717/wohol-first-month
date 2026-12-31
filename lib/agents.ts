import list from "@/data/agents.json";

export type Area = "seoul" | "busan";
export type Agent = { area: Area; name: string; en: string; addr: string; tel: string; lang: string; /** 워홀 접수를 받는다고 그 기관이 직접 적어 둔 곳만. 금액과 적힌 페이지 */ wh?: { fee: string; url: string } };
export const AGENTS = list.agents as Agent[];
export const LISTS = list.lists;
export const LISTS_CHECKED = list.checked;

/** 회사 형태, 띄어쓰기, 기호를 뺀 이름 */
const bare = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\((주|사)\)|주식회사|유한회사|co\.?,?\s?ltd\.?|corporation|\binc\b\.?/g, "").replace(/[^\p{L}\p{N}]/gu, "");
/** "종로유학원"과 "종로유학센터"처럼 업종을 뜻하는 끝말만 다른 이름은 같게 본다 */
export const core = (s: string) => { const b = bare(s), c = b.replace(/(유학원|유학센터|유학|국제여행사|관광여행사|여행사|여행|투어클럽|투어|트래블|트레블|travelservice|travelagency|travel|tour)$/, ""); return [...c].length >= 2 ? c : b; };
const parts = (s: string) => [s, ...s.replace(/([가-힣])-/g, "$1/").split(/[/()]/)].map(core).filter((x) => x.length >= 2);
const INDEX = new Map(AGENTS.flatMap((a) => [...parts(a.name), ...parts(a.en)].map((k) => [k, a] as const)));
/** 명단에 같은 이름이 있으면 그 기관. 일부만 겹치는 이름은 같은 곳으로 보지 않는다 */
export const findAgent = (name: string): Agent | null => INDEX.get(core(name)) ?? null;
/** 관할의 지정 기관. 워홀 접수를 확인한 곳이 먼저고, 나머지는 명단에 적힌 순서다 */
export const agentsIn = (area: string) => { const l = AGENTS.filter((a) => a.area === area); return [...l.filter((a) => a.wh), ...l.filter((a) => !a.wh)]; };
/** 검색 칸에 친 글자가 이름에 들어 있는 기관 */
export const searchAgents = (q: string) => { const k = bare(q); return k ? AGENTS.filter((a) => bare(a.name).includes(k) || bare(a.en).includes(k)) : []; };
/** 긴 글에 이름이 나온 지정 기관. 두 글자 이름은 다른 말에 섞여 나와서 빼고 찾는다 */
export const agentsInText = (text: string) => { const t = bare(text); return AGENTS.filter((a) => [a.name, a.en].flatMap((s) => [s, ...s.split(/[/()]/)]).map(bare).some((k) => [...k].length >= 3 && t.includes(k))); };
export const nameHas = (name: string, q: string) => bare(name).includes(bare(q));
