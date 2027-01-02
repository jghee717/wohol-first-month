// GenRank API 호출과 집계. 서버와 scripts/genrank.ts가 같이 쓴다. 답변 원문은 저장하지 않는다.
import { QUESTIONS, readAnswer, type Answer, type AskData } from "./ask";
import { lastOf, PAIRS, readFees, slugOf, type Lang, type PairAnswer, type PairData, tellsCard, tellsSize } from "./pair";

const API = "https://www.genrank.com/api/v2";
const KEEP_WEEKS = 4;
/** 화면에 쓸 이름. 모르는 AI는 API가 준 이름을 그대로 쓴다 */
const AI: [string, string][] = [["openai/", "ChatGPT"], ["anthropic/", "Claude"], ["google/", "Gemini"], ["serpapi/google-ai-overview", "구글 AI 개요"], ["serpapi/google-ai-mode", "구글 AI 모드"], ["yahoo-japan/", "야후 재팬"], ["serpapi/naver-ai-mode", "네이버 AI탭"], ["serpapi/naver-ai-overview", "네이버 AI 브리핑"]];
/** 이 키의 분당 한도. 응답 머리글에서 읽는다 */
export let perMinute = 10;

export class ApiError extends Error { constructor(public status: number, public wait = 0) { super(`GenRank ${status}`); } }

export async function call<T>(path: string, key: string, init: RequestInit = { cache: "no-store" }, lang: Lang = "ko"): Promise<T> {
  const res = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}language=${lang}`, {
    ...init, headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(12_000),
  });
  perMinute = Number(res.headers.get("x-ratelimit-limit")) || perMinute;
  if (!res.ok) throw new ApiError(res.status, Number(res.headers.get("retry-after")) || 0);
  return res.json() as Promise<T>;
}

export type Results = {
  week_start: string; question: { slug: string; text: string };
  models: { model_id: string; name: string }[];
  responses: { model_id: string; week_start?: string; response_text: string | null; status: string; entities: { name: string; slug: string; rank: number }[] }[];
};
type Runs = { runs: { week_start: string; scope: string; status: string }[] };

/** 한국어는 매주, 일본어는 매달 잰다 */
export const completedWeeks = async (key: string, weeks: number, init?: RequestInit, lang: Lang = "ko") =>
  (await call<Runs>(`/runs?weeks=${weeks}`, key, init, lang)).runs
    .filter((r) => r.status === "completed" && r.scope === "national").map((r) => r.week_start).sort();

/** AI가 말한 순서의 이름과, 이름마다 GenRank.com 브랜드 페이지의 주소 */
function brands(list: Results["responses"][number]["entities"]) {
  const top = [...list].sort((a, b) => a.rank - b.rank).slice(0, 12);
  return { names: top.map((e) => e.name), slugs: Object.fromEntries(top.filter((e) => e.slug).map((e) => [e.name, e.slug])) };
}

const aiName = (id: string, res: Results) => AI.find(([a]) => id.startsWith(a))?.[1] ?? res.models.find((m) => m.model_id === id)?.name ?? id;
export function toAnswers(res: Results): Answer[] {
  const q = QUESTIONS.find((x) => x.slug === res.question.slug);
  if (!q) return [];
  return res.responses.filter((r) => r.status === "ok" && r.response_text).map((r) => ({
    q: q.id, week: r.week_start ?? res.week_start, model: r.model_id,
    name: aiName(r.model_id, res),
    ...readAnswer(r.response_text!),
    ...brands(r.entities),
  }));
}

/** 질문 5개의 최신 답을 한 번에 받는다 (호출 1번) */
export async function fetchLatest(key: string): Promise<AskData> {
  const bulk = await call<{ results: Results[] }>(`/questions/results?slugs=${QUESTIONS.map((q) => q.slug).join(",")}`, key);
  return { answers: bulk.results.flatMap(toAnswers) };
}
export const fetchWeek = async (slug: string, week: string, key: string) =>
  toAnswers(await call<Results>(`/questions/${slug}/results?week=${week}`, key));

/** 같은 질문·주·AI는 새 값으로 바꾸고 최근 4주만 남긴다 */
export function merge(old: AskData, fresh: AskData): AskData {
  const map = new Map([...old.answers, ...fresh.answers].map((a) => [`${a.q}|${a.week}|${a.model}`, a]));
  const all = [...map.values()];
  const keep = new Set([...new Set(all.map((a) => a.week))].sort().slice(-KEEP_WEEKS));
  return { answers: all.filter((a) => keep.has(a.week)) };
}
export const lastWeek = (d: AskData) => d.answers.reduce((w, a) => (a.week > w ? a.week : w), "");

/** 한국어와 일본어로 짝지어 묻는 질문 세 쌍의 답. 답에 나온 이름과 요금만 남긴다 */
export function toPairAnswers(res: Results, lang: Lang): PairAnswer[] {
  const p = PAIRS.find((x) => slugOf(x, lang) === res.question.slug);
  if (!p) return [];
  return res.responses.filter((r) => r.status === "ok" && r.response_text).map((r) => ({
    q: p.id, lang, week: r.week_start ?? res.week_start, model: r.model_id, name: aiName(r.model_id, res), ...brands(r.entities),
    ...(p.id === "sim" && lang === "ja" ? { fees: readFees(r.response_text!) } : {}),
    ...(lang === "ko" ? {} : p.id === "house" ? { size: tellsSize(r.response_text!) } : { card: tellsCard(r.response_text!) }),
  }));
}
/** 언어마다 호출 한 번으로 질문 3개의 최신 답을 받는다 */
export async function fetchPairs(key: string, langs: Lang[] = ["ko", "ja"]): Promise<PairData> {
  const got = await Promise.all(langs.map(async (lang) =>
    (await call<{ results: Results[] }>(`/questions/results?slugs=${PAIRS.map((p) => slugOf(p, lang)).join(",")}`, key, undefined, lang)).results.flatMap((r) => toPairAnswers(r, lang))));
  return { answers: got.flat() };
}
/** 질문과 언어마다 새로 받은 답이 있으면 통째로 바꾼다. 답이 비어 온 질문은 전에 받은 것을 남긴다 */
export function mergePairs(old: PairData, fresh: PairData): PairData {
  const got = new Set(fresh.answers.map((a) => `${a.q}|${a.lang}`));
  return { answers: [...old.answers.filter((a) => !got.has(`${a.q}|${a.lang}`)), ...fresh.answers] };
}
/** 저장해 둔 것보다 새로 잰 언어 */
export const staleLangs = (d: PairData, weeks: Record<Lang, string>) => (["ko", "ja"] as const).filter((l) => weeks[l] > lastOf(d, l));
