import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import saved from "@/data/genrank.json";
import savedPairs from "@/data/genrank-pairs.json";
import homes from "@/data/homes.json";
import type { AskData } from "./ask";
import { completedWeeks, fetchLatest, fetchPairs, lastWeek, merge, mergePairs, staleLangs } from "./genrank-core";
import { offerOf, phoneOf, type PairData } from "./pair";
import { reason } from "./reason";
import type { Home } from "./types";

/** message는 새 답을 못 받았을 때의 이유. fresh는 저장해 둔 주보다 새로운 주를 받았는지 */
export type Ask = { data: AskData | null; message: string | null; fresh: boolean };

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

/** 한국어와 일본어로 짝지어 묻는 질문 세 쌍. 한국어는 매주, 일본어는 매달 재서 새로 잰 언어만 다시 받는다 */
export const getPairs = cache(async (): Promise<{ data: PairData | null; message: string | null }> => {
  const base = savedPairs as unknown as PairData;
  const key = process.env.GENRANK_API_KEY;
  if (!key) return { data: base.answers.length ? base : null, message: null };
  try {
    const check = async (lang: "ko" | "ja", weeks: number) => (await completedWeeks(key, weeks, { next: { revalidate: 21_600 } }, lang)).at(-1) ?? "";
    const [ko, ja] = await Promise.all([check("ko", 2), check("ja", 8)]);
    const langs = staleLangs(base, { ko, ja });
    if (!langs.length) return { data: base, message: null };
    const fresh = await unstable_cache(() => fetchPairs(key, langs), ["genrank-pairs-1", ko, ja], { revalidate: 30 * 86_400 })();
    return { data: mergePairs(base, fresh), message: null };
  } catch (e) {
    return { data: base.answers.length ? base : null, message: reason(e) };
  }
});
/** 일본어 답으로 정한 처음 월세와 통신비. 화면과 페이지 제목이 같은 금액을 쓴다 */
export async function aiCosts(pref: number) {
  const { data } = await getPairs();
  return { offer: offerOf(data, homes as unknown as Home[], pref), phone: phoneOf(data) };
}
