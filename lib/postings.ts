import data from "@/data/jobs.json";
import type { Posting } from "./types";

const all = data.list as unknown as Posting[];
const SITEMAP = "https://work.yolo-japan.com/sitemap.xml?file=jobs-ko";

/** 지금 공개된 공고 번호. 하루 한 번만 받고, 못 받으면 null */
async function openIds(): Promise<Set<string> | null> {
  try {
    const res = await fetch(SITEMAP, { headers: { "User-Agent": "job-list-reader/1.0" }, next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const ids = new Set(Array.from((await res.text()).matchAll(/\/ko\/jobs\/([0-9a-f-]{36})/g), (m) => m[1]));
    return ids.size > 100 ? ids : null;
  } catch {
    return null;
  }
}

/** 마감일이 지났거나 사이트에서 내려간 공고는 뺀다 */
export const stillOpen = (list: Posting[], ids: Set<string> | null, today: string) =>
  list.filter((j) => (!j.until || j.until >= today) && (!ids || ids.has(j.id)));

export async function jobsIn(pref: number) {
  const ids = await openIds();
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  return { checked: data.checked, live: ids !== null, jobs: stillOpen(all.filter((j) => j.pref === pref), ids, today) };
}
