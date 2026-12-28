// GenRank API 호출과 집계. 서버와 scripts/genrank.ts가 같이 쓴다. 답변 원문은 저장하지 않는다.
import { QUESTIONS, readAnswer, type Answer, type AskData } from "./ask";

const API = "https://www.genrank.com/api/v2";
const KEEP_WEEKS = 4;
/** 화면에 쓸 이름. 모르는 AI는 API가 준 이름을 그대로 쓴다 */
const AI: [string, string][] = [["openai/", "ChatGPT"], ["anthropic/", "Claude"], ["google/", "Gemini"], ["serpapi/google-ai-overview", "구글 AI 개요"], ["serpapi/naver-ai-mode", "네이버 AI탭"], ["serpapi/naver-ai-overview", "네이버 AI 브리핑"]];
/** 이 키의 분당 한도. 응답 머리글에서 읽는다 */
export let perMinute = 10;

export class ApiError extends Error { constructor(public status: number, public wait = 0) { super(`GenRank ${status}`); } }

export async function call<T>(path: string, key: string, init: RequestInit = { cache: "no-store" }): Promise<T> {
  const res = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}language=ko`, {
    ...init, headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(12_000),
  });
  perMinute = Number(res.headers.get("x-ratelimit-limit")) || perMinute;
  if (!res.ok) throw new ApiError(res.status, Number(res.headers.get("retry-after")) || 0);
  return res.json() as Promise<T>;
}

export type Results = {
  week_start: string; question: { slug: string; text: string };
  models: { model_id: string; name: string }[];
  responses: { model_id: string; week_start?: string; response_text: string | null; status: string; entities: { name: string; rank: number }[] }[];
};
type Runs = { runs: { week_start: string; scope: string; status: string }[] };

export const completedWeeks = async (key: string, weeks: number, init?: RequestInit) =>
  (await call<Runs>(`/runs?weeks=${weeks}`, key, init)).runs
    .filter((r) => r.status === "completed" && r.scope === "national").map((r) => r.week_start).sort();

export function toAnswers(res: Results): Answer[] {
  const q = QUESTIONS.find((x) => x.slug === res.question.slug);
  if (!q) return [];
  return res.responses.filter((r) => r.status === "ok" && r.response_text).map((r) => ({
    q: q.id, week: r.week_start ?? res.week_start, model: r.model_id,
    name: AI.find(([id]) => r.model_id.startsWith(id))?.[1] ?? res.models.find((m) => m.model_id === r.model_id)?.name ?? r.model_id,
    hits: readAnswer(r.response_text!),
    names: [...r.entities].sort((a, b) => a.rank - b.rank).map((e) => e.name).slice(0, 12),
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
