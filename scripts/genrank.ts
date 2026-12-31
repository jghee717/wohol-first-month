// 최근 4주의 답과, 한국어·일본어로 똑같이 묻는 질문 세 쌍의 최신 답을 받아 집계만 저장한다. 실행: npm run genrank
// 키는 .env.local에서 읽고, 키의 분당 한도를 지키려고 호출 사이를 띄운다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { QUESTIONS, type AskData } from "../lib/ask";
import { ApiError, completedWeeks, fetchLatest, fetchPairs, fetchWeek, merge, mergePairs, perMinute } from "../lib/genrank-core";
import type { PairData } from "../lib/pair";

const FILE = "data/genrank.json", PAIR_FILE = "data/genrank-pairs.json";
const pause = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

async function main() {
  const key = process.env.GENRANK_API_KEY;
  if (!key) { console.error(".env.local에 GENRANK_API_KEY를 넣고 다시 실행하세요."); process.exitCode = 1; return; }
  const pairs = mergePairs(existsSync(PAIR_FILE) ? JSON.parse(readFileSync(PAIR_FILE, "utf8")) as PairData : { answers: [] }, await fetchPairs(key));
  writeFileSync(PAIR_FILE, JSON.stringify(pairs, null, 1) + "\n");
  console.log(`한국어·일본어 질문 세 쌍의 답 ${pairs.answers.length}개를 ${PAIR_FILE}에 집계했습니다.`);
  if (process.argv.includes("--pairs")) return;
  const weeks = await completedWeeks(key, 4);
  let data = merge(JSON.parse(readFileSync(FILE, "utf8")) as AskData, await fetchLatest(key));
  for (const week of weeks.slice(0, -1)) {
    for (const q of QUESTIONS) {
      await pause(66 / perMinute);
      try { data = merge(data, { answers: await fetchWeek(q.slug, week, key) }); }
      catch (e) {
        // 그 주에 재지 않은 질문은 건너뛴다. 한도나 키 문제면 멈춘다
        if (!(e instanceof ApiError) || e.status !== 404) throw e;
      }
      process.stdout.write(".");
    }
  }
  writeFileSync(FILE, JSON.stringify(data, null, 1) + "\n");
  console.log(`\n${data.answers.length}개 답을 ${FILE}에 집계했습니다.`);
}
main().catch((e) => { console.error(e instanceof ApiError ? `GenRank가 ${e.status}로 답했습니다. ${e.wait ? `${e.wait}초 뒤 ` : ""}다시 실행하세요.` : e); process.exitCode = 1; });
