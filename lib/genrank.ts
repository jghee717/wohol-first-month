import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import saved from "@/data/genrank.json";
import type { AskData } from "./ask";
import { ApiError, completedWeeks, fetchLatest, lastWeek, merge } from "./genrank-core";

/** message는 새 답을 못 받았을 때의 이유. fresh는 저장해 둔 주보다 새로운 주를 받았는지 */
export type Ask = { data: AskData | null; message: string | null; fresh: boolean };

export function reason(e: unknown) {
  const s = e instanceof ApiError ? e.status : 0;
  if (s === 401 || s === 403) return "GenRank 키가 맞지 않아 새 답을 받지 못했어요.";
  if (s === 429) return "GenRank 호출 한도를 넘었어요. 한 시간 안에 다시 받아요.";
  if (s === 404) return "GenRank에서 해당 질문을 찾지 못했어요.";
  return "GenRank가 응답하지 않아요. 한 시간 안에 다시 받아요.";
}

export const getAsk = cache(async (): Promise<Ask> => {
  const base = saved as unknown as AskData;
  const has = base.answers.length > 0;
  const key = process.env.GENRANK_API_KEY;
  if (!key) return { data: has ? base : null, fresh: false, message: has ? null : "GenRank 답을 아직 연결하지 않았어요. 숫자를 지어내지 않으려고 비워 두었어요." };
  try {
    // 측정이 끝난 주만 6시간마다 확인하고, 새 주일 때만 답을 다시 받는다
    const week = (await completedWeeks(key, 2, { next: { revalidate: 21_600 } })).at(-1) ?? "";
    if (has && week <= lastWeek(base)) return { data: base, message: null, fresh: false };
    const fresh = await unstable_cache(() => fetchLatest(key), ["genrank-latest-4", week], { revalidate: 30 * 86_400 })();
    const data = merge(base, fresh);
    return data.answers.length ? { data, message: null, fresh: true } : { data: null, message: "이번 주 답이 아직 없어요.", fresh: false };
  } catch (e) {
    return { data: has ? base : null, message: reason(e), fresh: false };
  }
});
