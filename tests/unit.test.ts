import { MONTH, slipOf, spentBy, tearDay, toldKrw } from "@/lib/days";
import { compare, named, verdict, withPage, askAgency } from "../lib/agency";
import { AGENTS, agentsIn, agentsInText, findAgent, searchAgents } from "../lib/agents";
import { INTAKES, intakePlan, nextIntake } from "../lib/intake";
import { mats, weekdays } from "../lib/tatami";
import assert from "node:assert/strict";
import { test } from "node:test";
import wages from "@/data/wages.json";
import classes from "@/data/classes.json";
import homes from "@/data/homes.json";
import schools from "@/data/schools.json";
import { classFee } from "@/lib/picked";
import type { Posting, ClassRoom, Home, School } from "@/lib/types";
import { averageRent, calculate, COSTS, costSum, DEFAULTS, lessPhone } from "@/lib/calc";
import { addDays, daysTo, icsOf, isDay, planOf, visaMonth } from "@/lib/calendar";
import { aiList, gap, MINE, readMine, weekly } from "@/lib/gap";
import { parseDone } from "@/lib/done";
import { PAPERS, papersDone } from "@/lib/papers";
import { parseSaved } from "@/lib/saved";
import { stepsOf } from "@/components/NextSteps";
import { gainKo, moneyTo, tapesOf } from "@/lib/tape";
import { withWon, yenWon } from "@/lib/format";
import { foldHangul, kanaToHangul } from "@/lib/hangul";
import saved from "@/data/genrank.json";
import pairs from "@/data/genrank-pairs.json";
import { answersIn, ENOUGH, lastOf, namesIn, offerOf, overlap, PAIRS, pairUrl, phoneOf, plansIn, readFees, sizeSaid, tellsCard, tellsSize, KNOWN, type PairData } from "@/lib/pair";
import { aheadOf, axesOf, box, focal, ladder, lookAt, roomFrom, roomOf, sketch, tiles, trace, type Axes, type Point } from "@/lib/floor";
import { first, roomsOf, withRoom } from "@/lib/rooms";
import { cardFinding, cardOf, CARDS, cardSaid, cardsIn } from "@/lib/idcard";
import { inquiryOf } from "@/lib/inquiry";
import { dayNo, planned, readLeft, tearFrom } from "@/lib/today";
import { reason } from "@/lib/reason";
import { failKo } from "@/lib/fail";
import { brandUrl, byModel, CHECKS, finding, genrankUrl, question, QUESTIONS, neverSaid, readAnswer, tally, type AskData } from "@/lib/ask";
import { ApiError, completedWeeks, fetchLatest, fetchPairs, lastWeek, merge, mergePairs, staleLangs } from "@/lib/genrank-core";
import { JOB_TYPES, jobLinks, matchTypes, postingUrl } from "@/lib/jobs";
import { stillOpen } from "@/lib/postings";
import jobs from "@/data/jobs.json";
import { learnText } from "@/components/Schools";
import { mapLinks } from "@/lib/maps";
import { forJapan, recommended, topWithoutJapan } from "@/lib/picks";
import { nearStations } from "@/lib/places";
import { findPage } from "@/lib/plans";

const near = (a: number, b: number, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

// 이 파일은 인터넷 없이 돈다. 실수로 접속하면 실패한다
globalThis.fetch = (async () => { throw new Error("no network in unit tests"); }) as typeof fetch;

test("도쿄 쉐어하우스를 손계산과 맞춘다", () => {
  const r = calculate(DEFAULTS, 8);
  near(r.move.krw.lo, 10_000 * 8); near(r.move.krw.hi, 50_000 * 8);
  near(r.monthlyJpy.lo, 46041 + 10000 + 37000 + 6000 + 10000 + (13328 + 5841.9) / 12);
  near(r.monthlyJpy.hi, 57000 + 15000 + 37000 + 6000 + 20000 + 67073 / 12 + 17920);
  near(r.beforeKrw.lo, 340100 + 50000); near(r.beforeKrw.hi, 480600 + 50000);
  near(r.initialKrw.hi, r.move.krw.hi + r.monthlyKrw.hi + r.beforeKrw.hi);
  near(r.hours.lo, r.monthlyJpy.lo / 1280 / (52 / 12), 0.01);
  near(r.hours.hi, r.monthlyJpy.hi / 1280 / (52 / 12), 0.01);
  near(r.hoursTaxed.hi, r.hours.hi / 0.7958, 0.01);
  assert.ok(![...r.move.lines, ...r.monthly, ...r.before].some((l) => /항공|비행/.test(l.label)));
});
test("월세 범위를 정하면 월세와 원룸 입주비가 따라 바뀐다", () => {
  const r = calculate({ ...DEFAULTS, housing: "oneroom", rent: { lo: 50_000, hi: 80_000 } }, 1);
  assert.deepEqual(r.monthly[0].jpy, { lo: 50_000, hi: 80_000 });
  near(r.move.krw.lo, 50_000 * 3.6 + 30_067); near(r.move.krw.hi, 80_000 * 4.1 + 30_067);
});
test("월세를 확인한 지역은 그 값을, 적게 모였으면 표시를 붙인다", () => {
  const share = averageRent(4, "share"), room = averageRent(4, "oneroom");
  assert.deepEqual([share.lo, share.hi, share.note], [43_000, 43_000, "센다이 평균 (수집 데이터 적음, 1곳)"]);
  assert.deepEqual([room.lo, room.hi, room.note], [43_645, 51_645, "센다이 평균"]);
  assert.equal(averageRent(13, "share").note, "도쿄 평균");
  assert.equal(averageRent(34, "share").found, false); assert.equal(averageRent(34, "oneroom").found, true);
  const none = calculate({ ...DEFAULTS, pref: 2, housing: "oneroom" }, 8);
  assert.equal(none.noRent, true); assert.equal(none.monthly[0].krw, null); assert.equal(none.move.lines[0].krw, null);
  const own = calculate({ ...DEFAULTS, pref: 2, housing: "oneroom", rent: { lo: 40_000, hi: 50_000 } }, 8);
  assert.equal(own.noRent, false); assert.equal(own.monthly[0].krw!.lo, 320_000);
  assert.equal(calculate({ ...DEFAULTS, pref: 2 }, 8).noRent, false);
  near(calculate({ ...DEFAULTS, pref: 4 }, 8).monthly[0].krw!.lo, 43_000 * 8);
});
test("모든 현과 조건에서 범위가 뒤집히거나 NaN이 되지 않는다", () => {
  for (let pref = 1; pref <= 47; pref++) for (const housing of ["share", "oneroom"] as const)
    for (const agency of [true, false]) {
      const r = calculate({ pref, housing, rent: null, agency }, 8.2);
      for (const x of [r.rent, r.move.krw, r.monthlyKrw, r.initialKrw, r.hours]) assert.ok(Number.isFinite(x.lo) && x.lo <= x.hi && x.lo >= 0, `${pref} ${housing}`);
    }
});
test("현이 바뀌면 최저임금이 바뀌고, 자료 없는 항목은 빠진다", () => {
  assert.equal(wages.length, 47);
  const r = calculate({ ...DEFAULTS, pref: 1 }, 8);
  assert.equal(r.wage.yen, 1131);
  assert.deepEqual(r.missing, ["국민건강보험"]);
});
test("엔 옆에 원화를 붙인다", () => {
  assert.equal(yenWon({ lo: 46_000, hi: 46_000 }, 8.2447), "46,000엔 (₩379,300)");
  assert.equal(withWon("회당 200엔, 교재비 1,000엔", 8), "회당 200엔(₩1,600), 교재비 1,000엔(₩8,000)");
  assert.equal(withWon("무료", 8), "무료");
});
test("가나를 한글로 옮기고 표기 차이를 접는다", () => {
  assert.equal(kanaToHangul("シンジュク"), "신주쿠");
  assert.equal(kanaToHangul("ニッポンバシ"), "닛폰바시");
  assert.equal(kanaToHangul("トウキョウ"), "토쿄");
  assert.equal(foldHangul("토쿄"), foldHangul("도쿄"));
  assert.equal(foldHangul("칸다"), foldHangul("간다"));
});
test("같은 역은 운영사와 상관없이 한 번만 나온다", () => {
  const list = nearStations({ lat: 35.6896, lng: 139.7006 }, 1).map((s) => s.ja);
  assert.equal(list.filter((n) => n === "新宿駅").length, 1, list.join());
  assert.ok(!list.some((n) => /メトロ|都営|電鉄/.test(n)));
  assert.ok(nearStations({ lat: 34.6655, lng: 135.4957 }, 1).some((s) => s.ja === "JR難波駅"));
});
test("알바 링크에 조건 검색어가 들어간다", () => {
  const { links, words } = jobLinks({ ja: "新宿駅", pref: 13 }, ["conv"]);
  assert.equal(words, "外国人歓迎 未経験OK コンビニ 新宿駅");
  for (const l of links) assert.ok(new URL(l.href).protocol === "https:");
  assert.ok(decodeURIComponent(links[0].href).includes("外国人歓迎+未経験OK"));
  for (const types of [[], ["conv", "food"]] as const) assert.equal(jobLinks({ ja: "新宿駅", pref: 13 }, [...types]).words, "外国人歓迎 未経験OK 新宿駅");
});
test("공고는 업종을 여러 개 골라 거르고, 상관없음이면 모두 나온다", () => {
  const list = [{ id: "a", kinds: ["food"] }, { id: "b", kinds: ["hotel", "clean"] }, { id: "c", kinds: [] }];
  assert.deepEqual(matchTypes(list, []).map((j) => j.id), ["a", "b", "c"]);
  assert.deepEqual(matchTypes(list, ["food", "clean"]).map((j) => j.id), ["a", "b"]);
});
test("마감됐거나 사이트에서 내려간 공고는 빠진다", () => {
  const list = [{ id: "a", until: "2026-12-27" }, { id: "b", until: "2026-12-28" }, { id: "c" }] as Posting[];
  assert.deepEqual(stillOpen(list, null, "2026-12-28").map((j) => j.id), ["b", "c"]);
  assert.deepEqual(stillOpen(list, new Set(["a", "c"]), "2026-12-28").map((j) => j.id), ["c"]);
});
test("공고마다 모집 링크, 급여, 위치가 있고 유흥업소로 보이는 공고는 없다", () => {
  const list = jobs.list as unknown as Posting[], ids = new Set<string>(JOB_TYPES.map((t) => t.id));
  assert.ok(list.length > 100 && jobs.checked);
  assert.equal(new Set(list.map((j) => j.id)).size, list.length);
  for (const j of list) {
    assert.match(postingUrl(j.id), /^https:\/\/work\.yolo-japan\.com\/ko\/jobs\/[0-9a-f-]{36}$/);
    assert.ok(j.title && j.org && j.pref >= 1 && j.pref <= 47 && j.lat > 24 && j.pay[0] > 0 && j.pay[1] >= j.pay[0], j.id);
    assert.ok(j.kinds.every((k) => ids.has(k)), j.id);
    assert.doesNotMatch(j.title, /파칭코|캬바|호스티스|スナック/);
    assert.ok(j.wh || !/영주.정주|인문지식/.test(j.title), j.title);
  }
});
test("집마다 사진과 도면은 업체 페이지로 열리고, 교육에는 내용이 있다", () => {
  const list = homes as unknown as Home[];
  assert.ok(list.filter((h) => h.plan).length > 350);
  for (const h of list) assert.ok(!h.plan || ["drawing", "house-floor-plan"].includes(h.plan), h.id);
  for (const c of classes) assert.ok(c.learn, c.id);
  for (const s of schools.list as unknown as School[]) assert.doesNotMatch(learnText(s.learn), /undefined|0년|NaN/, s.name);
  assert.equal(learnText({ tags: ["진학 준비"], months: [18, 24], goal: ["B1", "B2"] }), "진학 준비. 1년 6개월~2년 과정, 목표는 중상급(B2)");
});
test("교실 자료는 출처와 확인 날짜, 좌표를 갖고 오사카시 직영 교실은 없다", () => {
  for (const c of classes) assert.ok(c.url.startsWith("https://") && c.checked && c.lat > 30 && c.fee && c.when && c.station, c.id);
  assert.ok(!classes.some((c) => c.name.includes("中津識字")));
});
test("없는 페이지는 null", () => { assert.equal(findPage("kyoto"), null); assert.equal(findPage("tokyo", "x"), null); });

test("답에서 워홀 항목을 찾고 비슷한 말은 거른다", () => {
  const ids = (t: string) => Object.keys(readAnswer(t).hits).filter((x) => x !== "money").sort();
  assert.deepEqual(ids("이 학원은 100원칙을 지킵니다. 비용을 비교해 보세요."), []);
  assert.deepEqual(ids("비자 대행 수수료는 12만 원입니다"), ["agentfee"]);
  assert.deepEqual(ids("수수료를 확인하세요"), []);
  assert.deepEqual(ids("1일~365일 범위에서 단기·장기 체류 모두 대응"), ["longstay"]);
  assert.deepEqual(ids("일본에서는 타운워크로 찾고 최저임금을 확인"), ["japan", "jobsite", "wage"]);
  assert.deepEqual(ids("근로계약서를 쓰고 최저임금과 주휴수당을 확인하세요"), []);
  assert.deepEqual(ids("학비와 등록비, 교재비를 합한 총액"), []);
  assert.deepEqual(ids("후기 [글](https://example.com/일본) [3]"), []);
  assert.deepEqual(ids("알바몬과 알바천국의 시급을 비교"), []);
  assert.ok(Object.values(readAnswer("가".repeat(500) + " 잔고증명 " + "나".repeat(500)).hits).every((x) => x!.length <= 80));
});
test("항목마다 셀 질문이 있고 다시 묻는 글에 도시가 들어간다", () => {
  for (const c of CHECKS) assert.ok(QUESTIONS.some((q) => (q.look as readonly string[]).includes(c.id)), c.id);
  assert.equal(new Set(QUESTIONS.map((q) => q.slug)).size, QUESTIONS.length);
});
test("GenRank: 한 번에 받기, 측정 주, 합치기, 오류", async () => {
  const real = globalThis.fetch;
  const seen: string[] = [];
  const res = (slug: string, texts: (string | null)[]) => ({
    week_start: "2026-12-27", question: { slug, text: "" }, models: [{ model_id: "m0", name: "가 AI" }, { model_id: "m1", name: "나 AI" }],
    responses: texts.map((t, i) => ({ model_id: `m${i}`, week_start: "2026-12-27", status: t ? "ok" : "failed", response_text: t, entities: [{ name: "둘째", rank: 2 }, { name: "첫째", rank: 1 }] })),
  });
  const body = (u: string) => u.includes("/runs") ? { runs: [{ week_start: "2027-01-03", scope: "national", status: "running" }, { week_start: "2026-12-27", scope: "national", status: "completed" }] }
    : u.includes("/questions/results") ? { results: [res(QUESTIONS[0].slug, ["일본 워홀은 잔고증명이 필요", "호주를 추천", null]), res("모르는-질문", ["일본"])] }
    : {};
  try {
    globalThis.fetch = (async (u: string, o: RequestInit) => {
      seen.push(u); assert.equal((o.headers as Record<string, string>).Authorization, "Bearer test-only");
      return Response.json(body(u));
    }) as typeof fetch;
    assert.deepEqual(await completedWeeks("test-only", 2), ["2026-12-27"]);
    const d = await fetchLatest("test-only");
    assert.equal(seen.length, 2); assert.ok(seen.every((u) => u.includes("language=ko") && !u.includes("test-only")));
    assert.equal(d.answers.length, 2); assert.deepEqual(d.answers[0].names, ["첫째", "둘째"]);
    assert.deepEqual(tally(d, "agency", "japan"), { total: 2, hit: 1 });
    assert.equal(finding(d, "agency"), "워홀 유학원 답 2개 중 비자를 어디에 내는지 말한 답은 0개"); assert.equal(finding(d, "job"), null);
    const old: AskData = { answers: ["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"].map((week) => ({ ...d.answers[0], week, hits: {} })) };
    const m = merge(old, d);
    assert.equal(lastWeek(m), "2026-12-27"); assert.equal(m.answers.length, 5); // 오래된 주는 빠지고, 같은 주는 새 값으로 바뀐다
    assert.ok(m.answers.find((x) => x.week === "2026-12-27" && x.model === "m0")!.hits.japan);
    globalThis.fetch = (async () => new Response("{}", { status: 429, headers: { "retry-after": "23" } })) as typeof fetch;
    await assert.rejects(fetchLatest("test-only"), (e: ApiError) => e.status === 429 && e.wait === 23);
  } finally { globalThis.fetch = real; }
});
test("지도 주소에 현 이름과 지역 이름이 한 번씩 들어간다", () => {
  assert.equal(mapLinks("シェアハウス", { ja: "港区", pref: 13, lat: 35.6, lng: 139.7 }, 13).q, "シェアハウス 東京都港区");
  const tokyo = mapLinks("コンビニ", { ja: "東京都", pref: 13, lat: 35.6, lng: 139.7 }, 11);
  assert.equal(tokyo.q, "コンビニ 東京都");
  assert.match(tokyo.embed, /output=embed/);
});
test("AI가 추천한 곳은 표기를 합쳐 많이 나온 순서로 두고, 일본에서 쓸 수 있는 곳만 보여준다", () => {
  const a = (names: string[]) => ({ q: "sharehouse" as const, week: "2026-12-27", model: names.join(), name: "", hits: {}, names });
  const all = recommended({ answers: [a(["새 집 (브랜드)", "XROSS HOUSE"]), a(["셰어하우스 우주 (WOOZOO)", "우주 (WOOZOO 셰어하우스 브랜드)", "보더리스 하우스"]), a(["우주", "보더리스 하우스"]), a(["우주"])] }, "sharehouse");
  assert.deepEqual(all.map((x) => x.name), ["우주 (WOOZOO)", "보더리스 하우스", "크로스하우스 (XROSS HOUSE)"]);
  assert.deepEqual(forJapan(all).map((x) => x.name), ["보더리스 하우스", "크로스하우스 (XROSS HOUSE)"]);
});
test("첫 화면 한 줄은 정말 안 나온 항목만 말한다", () => {
  const a = (hits: object, priced: "rent"[] = []) => ({ q: "agency" as const, week: "2026-12-27", model: JSON.stringify(hits), name: "", hits, priced, names: [] });
  assert.match(neverSaid({ answers: [a({ proof: "x", desk: "x" })] })!, /^AI 1곳에 .*월세가 얼마인지 말한 답이 없었어요/);
  assert.match(neverSaid({ answers: [a({ rent: "x" })] })!, /잔고증명도, 월세가 얼마인지도, 비자를 어디에 내는지도 말해 주지/);
  assert.match(neverSaid({ answers: [a({ desk: "x", rent: "x" }, ["rent"])] })!, /잔고증명을 말한 답이 없었어요/);
  assert.equal(neverSaid({ answers: [a({ proof: "x", rent: "x", desk: "x" }, ["rent"])] }), null);
  assert.equal(neverSaid({ answers: [] }), null);
});
test("일본 안내가 없는 1위는 단독으로 가장 많을 때만 말한다", () => {
  const a = (names: string[], model: string) => ({ q: "sharehouse" as const, week: "2026-12-27", model, name: "", hits: {}, names });
  assert.equal(topWithoutJapan({ answers: [a(["우주", "보더리스 하우스"], "1"), a(["WOOZOO"], "2")] }, "sharehouse")?.name, "우주 (WOOZOO)");
  assert.equal(topWithoutJapan({ answers: [a(["우주", "보더리스 하우스"], "1")] }, "sharehouse"), null);
  assert.equal(topWithoutJapan({ answers: [a(["우주", "모르는 곳"], "1"), a(["모르는 곳"], "2")] }, "sharehouse"), null);
});

test("집을 체크하면 그 집의 월세, 관리비, 입주비로 계산한다", () => {
  const list = homes as unknown as Home[];
  const [a, b] = list.filter((h) => h.type === "share" && h.pref === 13);
  const one = calculate({ ...DEFAULTS, homes: [a] }, 8);
  near(one.monthly[0].krw!.lo, a.rent[0] * 8); near(one.monthly[1].krw!.hi, a.common[1] * 8); near(one.move.krw.lo, a.once[0] * 8);
  const two = calculate({ ...DEFAULTS, homes: [a, b] }, 8);
  near(two.rent.lo, Math.min(a.rent[0], b.rent[0])); near(two.rent.hi, Math.max(a.rent[1], b.rent[1]));
  const long = list.find((h) => h.long)!;
  const room = calculate({ ...DEFAULTS, pref: long.pref, housing: "oneroom", homes: [long] }, 8);
  near(room.move.krw.lo, (long.once[0] + long.rent[0] * 0.5) * 8);
  assert.equal(calculate({ ...DEFAULTS, pref: 2, housing: "oneroom", homes: [long] }, 8).noRent, false);
});

test("교실과 어학원을 체크하면 교육비가 초기 자금에 더해진다", () => {
  const fee = (id: string) => classFee((classes as ClassRoom[]).find((c) => c.id === id)!).jpy;
  assert.deepEqual(fee("tk-sakura"), { lo: 0, hi: 0 });
  near(fee("tk-mejiro")!.lo, 100 * 52 / 12);
  assert.deepEqual(fee("tk-yiv"), { lo: 200, hi: 400 });
  assert.deepEqual(fee("fk-friends"), { lo: 500, hi: 500 });
  assert.deepEqual(fee("fk-chiisana"), { lo: 5000, hi: 5000 });
  assert.equal(fee("os-34"), null);
  const school = (schools.list as unknown as School[]).find((s) => s.pref === 13 && s.fee)!;
  const base = calculate(DEFAULTS, 8), more = calculate({ ...DEFAULTS, schools: [school] }, 8);
  near(more.initialKrw.lo - base.initialKrw.lo, school.fee![0] * 3 * 8);
});

test("집과 어학원 자료에 빈 값이나 엉뚱한 금액이 없다", () => {
  assert.ok((homes as unknown as Home[]).some((h) => h.pref === 14), "가나가와현이 빠졌다");
  const list = homes as unknown as Home[];
  assert.equal(new Set(list.map((h) => h.id)).size, list.length);
  for (const h of list) {
    assert.ok(h.name && h.st && h.checked && h.url.startsWith("https://www."), h.id);
    assert.ok(h.lat > 30 && h.lat < 46 && h.lng > 128 && h.lng < 146, h.id);
    assert.ok(h.rent[0] >= 15_000 && h.rent[0] <= h.rent[1] && h.once[0] >= 0 && h.common[0] >= 0, h.id);
  }
  for (const s of schools.list as unknown as School[]) assert.ok(s.name && s.lat > 24 && (!s.fee || (s.fee[0] > 30_000 && s.fee[1] < 150_000)), s.name);
});

test("일본어라는 말만으로는 일본을 말했다고 세지 않는다", () => {
  assert.equal(readAnswer("일본어 공부는 Anki로 하세요").hits.japan, undefined);
  assert.ok(readAnswer("일본어를 배우러 일본에 가려면").hits.japan);
});

test("AI별 비교표는 말한 항목과 말하지 않은 항목을 겹치지 않게 나눈다", () => {
  const rows = byModel(saved as unknown as AskData, "sharehouse");
  assert.equal(rows.length, 6);
  for (const m of rows) assert.equal(new Set([...m.said, ...m.never]).size, question("sharehouse")!.look.length);
});

test("쉐어하우스와 원룸을 함께 고르면 둘 중 한 곳에 사는 것으로 계산한다", () => {
  const list = homes as unknown as Home[];
  for (let pref = 1; pref <= 47; pref++) {
    const a = calculate({ ...DEFAULTS, pref }, 8), b = calculate({ ...DEFAULTS, pref, housing: "oneroom" }, 8), both = calculate({ ...DEFAULTS, pref, housing: "both" }, 8);
    assert.equal(both.roomMissing, b.noRent); assert.equal(both.noRent, false);
    if (b.noRent) { assert.deepEqual(both.types, ["share"]); near(both.initialKrw.hi, a.initialKrw.hi); continue; }
    near(both.initialKrw.lo, Math.min(a.initialKrw.lo, b.initialKrw.lo)); near(both.initialKrw.hi, Math.max(a.initialKrw.hi, b.initialKrw.hi));
    // 종류별 줄 하나와 나머지 줄을 더하면 그 종류의 한 달 합계가 된다
    const rest = both.monthly.filter((l) => !l.home).reduce((t, l) => t + (l.krw?.hi ?? 0), 0);
    const kinds = both.monthly.filter((l) => l.home);
    near(kinds[0].krw!.hi + rest, a.monthlyKrw.hi); near(kinds[1].krw!.hi + rest, b.monthlyKrw.hi);
  }
  const share = list.find((h) => h.type === "share" && h.pref === 13)!, room = list.find((h) => h.type === "oneroom" && h.pref === 13)!;
  assert.deepEqual(calculate({ ...DEFAULTS, housing: "both", homes: [room] }, 8).types, ["oneroom"]);
  const two = calculate({ ...DEFAULTS, housing: "both", homes: [share, room] }, 8);
  assert.equal(two.split!.length, 2); near(two.rent.hi, Math.max(share.rent[1], room.rent[1]));
});

test("항목을 말만 꺼낸 답과 금액까지 말한 답을 나눈다", () => {
  const p = (t: string) => readAnswer(t).priced.filter((x) => x !== "money");
  assert.deepEqual(p("도쿄의 생활비와 숙소비를 비교해 보세요."), []);
  assert.deepEqual(p("월세는 확인하세요. 상담은 5만 원입니다."), []);
  assert.deepEqual(p("월세는 보통 6만 엔입니다"), ["rent"]);
  assert.ok(readAnswer("항공권 할인, 보험 등").hits.insure);
  for (const t of ["국민건강보험 가입", "건강 보험", "고용보험"]) assert.equal(readAnswer(t).hits.insure, undefined, t);
});

test("AI가 말하지 않은 돈은 영수증 합계와 맞는다", () => {
  const d = saved as unknown as AskData, all = COSTS.map((c) => c.id);
  for (let pref = 1; pref <= 47; pref++) for (const housing of ["share", "oneroom", "both"] as const) {
    const r = calculate({ ...DEFAULTS, pref, housing }, 8);
    // 교육비를 빼고 모든 항목을 더하면 초기 자금과 같다
    near(costSum(r, all).lo, r.initialKrw.lo); near(costSum(r, all).hi, r.initialKrw.hi);
    for (const x of ["", ...aiList(d).map((a) => a.name)]) {
      const g = gap(d, x), sum = costSum(r, g.missed);
      assert.ok(sum.lo <= sum.hi && sum.hi <= r.initialKrw.hi + 1);
      assert.equal(g.rows.length, all.length);
      if (x) assert.ok(g.list.every((a) => a.name === x));
    }
  }
  assert.equal(aiList(d).length, 6);
  const said = { answers: [{ q: "agency" as const, week: "2026-12-27", model: "m", name: "M", hits: { rent: "월세 6만 엔", living: "생활비" }, priced: ["rent" as const], names: [] }] };
  assert.ok(!gap(said, "").missed.includes("rent") && gap(said, "").missed.includes("living"));
});

test("출국일로 할 일 날짜와 달력 파일을 만든다", () => {
  assert.deepEqual(visaMonth("2027-06-10"), { year: 2027, month: 4 });
  assert.deepEqual(visaMonth("2027-01-10"), { year: 2026, month: 10 }); assert.deepEqual(visaMonth("2028-05-20"), { year: 2028, month: 1 });
  // 결과가 나온 뒤에 떠날 수 있는 접수를 고른다. 2월에 떠나면 1분기 결과(3월 2일)에 맞지 않는다
  const visa = (d: string) => planOf(d).find((p) => p.id === "visa")!;
  assert.match(visa("2027-02-15").note, /3월 2일.*늦어요/); assert.match(visa("2027-03-02").note, /늦어요/); assert.equal(visa("2027-03-03").day, "2027-01-18");
  assert.equal(visa("2027-05-20").day, "2027-01-18"); assert.equal(visa("2027-12-20").day, "2027-10-12"); assert.equal(visa("2028-01-15").day, "2027-10-12"); assert.match(visa("2028-04-10").t, /1월 접수 공지/);
  assert.equal(addDays("2027-02-20", 14), "2027-03-06");
  assert.equal(daysTo("2026-12-29", "2027-01-29"), 31);
  for (const x of ["", "2027-02-30", "2027-1-1", null]) assert.equal(isDay(x), false);
  const plan = planOf("2027-06-10");
  assert.deepEqual(plan.map((p) => p.day), ["2027-04-12", "2027-05-11", "2027-06-03", "2027-06-10", "2027-06-24"]);
  const ics = icsOf(plan, "2026-12-29");
  assert.equal(ics.match(/BEGIN:VEVENT/g)!.length, 5);
  assert.match(ics, /DTSTART;VALUE=DATE:20270610\r\nDTEND;VALUE=DATE:20270611/);
  // 달력 규격에 맞게 한 줄은 75바이트를 넘지 않는다
  assert.ok(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75));
});

test("저장한 조건은 망가져 있으면 버린다", () => {
  const place = { ja: "新宿", pref: 13, lat: 35.6, lng: 139.7 };
  for (const t of [null, "", "{", "[]", "{}", JSON.stringify({ place: { ...place, pref: 99 } })]) assert.equal(parseSaved(t), null);
  const s = parseSaved(JSON.stringify({ place, housing: "castle", rent: { lo: 9, hi: 1 }, homes: ["a", 3], leave: "2027-99-01" }))!;
  assert.equal(s.housing, "share"); assert.equal(s.rent, null); assert.deepEqual(s.homes, ["a"]); assert.equal(s.leave, "");
  // 예전에 저장한 것에는 당긴 적과 지난 결과가 없다. 1년 넘게 버틴 것(null)과 섞이면 안 된다
  assert.equal(s.pulled, false); assert.equal(s.tear, -1);
  const again = (x: object) => parseSaved(JSON.stringify({ place, pulled: true, ...x }))!;
  assert.equal(again({ tear: 18 }).tear, 18); assert.equal(again({ tear: null }).tear, null); assert.equal(again({ tear: -3 }).tear, -1); assert.equal(again({ tear: 18 }).pulled, true);
});

test("다음에 할 일은 고른 것에 따라 이어지는 행동이 바뀐다", () => {
  const none = stepsOf({ papers: 0, homes: [], places: [], days: null, where: "신주쿠" });
  assert.ok(none.every((s) => !s.done && !s.link));
  const some = stepsOf({ papers: PAPERS.length, homes: [{ name: "A", url: "https://a.jp", by: "업체" }], places: [{ name: "B", url: "https://b.jp" }], days: 30, where: "신주쿠" });
  assert.ok(some.every((s) => s.done)); assert.equal(some[1].link?.href, "https://a.jp"); assert.match(some[3].t, /30일/);
  assert.ok(none.every((s) => !s.copy)); assert.match(some[1].copy!.text, /「A」/);
  // 도착한 뒤에는 비자 서류와 출국일이 빠지고 전입신고가 먼저 나온다
  const there = stepsOf({ papers: 0, homes: [{ name: "A", url: "https://a.jp", by: "업체" }], places: [], days: -9, leave: "2026-12-25", where: "신주쿠" });
  assert.deepEqual(there.map((s) => s.id), ["arrive", "home", "class"]); assert.match(there[0].d, /1월 8일/); assert.match(there[1].copy!.text, /来日した/); assert.match(there[1].copy!.d, /미리 볼/);
  assert.deepEqual(none[0].to, ["todo", "papers"]); assert.deepEqual(some[0].to, ["agency", "agents"]);
});

test("비자 내는 곳을 말한 답만 센다", () => {
  for (const x of ["대사관이 지정한 대행기관에서 접수해요", "지정 대리신청기관에 맡기세요", "여행사를 통해 신청합니다"]) assert.ok(readAnswer(x).hits.desk, x);
  for (const x of ["비자 대행이 무료인 유학원", "대사관 안내를 확인하세요", "비자 신청 지원"]) assert.equal(readAnswer(x).hits.desk, undefined, x);
});

test("인용한 구절은 낱말 중간에서 자르지 않는다", () => {
  const text = "이 유학원은 프로모션과 추가 서비스(항공권 할인, 보험 등)가 조금씩 다릅니다. 추천하는 곳은 많아요.";
  const q = readAnswer(text).hits.insure!;
  assert.ok(text.includes(q)); assert.ok(` ${text} `.includes(` ${q} `), q);
});

test("지난주와 달라진 AI 답은 금액을 말한 항목만 견준다", () => {
  const a = (week: string, name: string, priced: "fee"[]) => ({ q: "agency" as const, week, model: name, name, hits: {}, priced, names: [] });
  const w = weekly({ answers: [a("2026-12-20", "A", ["fee"]), a("2026-12-27", "A", [])] })!;
  assert.deepEqual(w.lost.map((x) => [x.ko, x.before]), [["비자 신청비", ["A"]]]); assert.equal(w.gained.length, 0); assert.equal(w.blank, COSTS.length);
  assert.equal(weekly({ answers: [a("2026-12-27", "A", [])] }), null);
});

test("수업 요일은 안내의 휴무나 기간 표기에 속지 않는다", () => {
  const on = (x: string) => weekdays(x).filter((d) => d.on).map((d) => d.d).join("");
  assert.equal(on("화·목·금 10:00~12:00, 14:00~18:00"), "화목금"); assert.equal(on("토 10:00~12:00 (다섯째 토 휴무)"), "토");
  assert.equal(on("지정된 목요일 19:00~20:30 (월 1~2회)"), "목"); assert.equal(on("월 15:10~16:30 (5~7월, 10~12월 각 10회)"), "월");
  assert.equal(on("수 18:45~20:45, 목 10:00~12:00, 금 14:00~16:00"), "수목금"); assert.equal(on("둘째·넷째 월 19:00~20:30"), "월");
  for (const c of classes as { when: string }[]) assert.ok(on(c.when).length > 0, c.when);
});

test("다다미 장수는 넓이를 넘겨 세지 않는다", () => {
  assert.equal(mats(1.62 * 8), 8); assert.equal(mats(22.56), 13); assert.equal(mats(1), 1);
});

test("유학원 이름을 공관 명단과 맞춘다", () => {
  assert.equal(AGENTS.filter((a) => a.area === "seoul").length, 31); assert.equal(AGENTS.filter((a) => a.area === "busan").length, 9);
  for (const a of AGENTS) { assert.equal(findAgent(a.name)?.tel, a.tel, a.name); assert.match(a.tel, /^[\d-]{9,13}$/); assert.ok(a.addr); }
  for (const [q, name] of [["다모아투어", "㈜다모아투어"], ["jec", "JEC"], ["와우비자", "(주)윙메이트-와우비자"], ["원큐비자", "(주)JLH/원큐비자"], ["주식회사 예스온투어", "예스온투어 주식회사"]]) assert.equal(findAgent(q)?.name, name);
  // 일부만 겹치거나 흔한 말뿐인 이름은 같은 곳으로 보지 않는다
  for (const q of ["비자", "투어", "중국유학네트", "한마음유학원 부산", "여행사", ""]) assert.equal(findAgent(q), null, q);
  assert.ok(searchAgents("비자").length > 3); assert.equal(searchAgents(" ").length, 0);
});

test("대조 숫자는 답이 바뀌면 다시 세어진다", () => {
  const a = (name: string, week: string, names: string[]) => ({ q: "agency" as const, week, model: name, name, hits: {}, names });
  const d = { answers: [a("A", "2026-12-20", ["가나유학원", "네이버 카페", "ILSC"]), a("A", "2026-12-27", ["가나유학원"]), a("B", "2026-12-27", ["가나유학원", "조아여행사", "워홀프렌즈"])] };
  const l = named(d);
  assert.deepEqual(l.map((x) => [x.name, x.count, x.said.length]), [["가나유학원", 3, 2], ["조아여행사", 1, 1]]);
  assert.deepEqual(compare(l), { total: 2, hit: 1, agents: AGENTS.length }); assert.match(verdict(l), /2곳 가운데 .* 1곳$/);
  assert.deepEqual(withPage(l).map((x) => x.name), ["가나유학원"]);
});

test("새 주에 정부 기관이나 플랫폼이 나와도 유학원으로 세지 않는다", () => {
  const d = { answers: [{ q: "agency" as const, week: "2027-01-03", model: "A", name: "A", hits: {}, names: ["재외동포청", "유학비서", "한국유학협회", "외교부 워킹홀리데이 인포센터", "처음 보는 이름", "프레스티지유학", "아일랜드프레스티지유학", "호주퍼스트", "부산한일문화교류협회"] }] };
  assert.deepEqual(named(d).map((x) => [x.name, x.count, !!x.agent]), [["부산한일문화교류협회", 1, true], ["아일랜드프레스티지유학", 1, false], ["호주퍼스트", 1, false]]);
});

test("횟수가 같은 유학원의 순서는 기기 언어와 상관없이 같다", () => {
  const d = { answers: [{ q: "agency" as const, week: "2026-12-27", model: "A", name: "A", hits: {}, names: ["종로유학원", "edm 유학센터", "에버그린유학원", "iBN유학"] }] };
  assert.deepEqual(named(d).map((x) => x.name), ["edm 유학센터", "iBN유학", "에버그린유학원", "종로유학원"]);
});

test("저장된 답의 유학원마다 주소가 겹치지 않고 유학원이 아닌 이름은 빠진다", () => {
  const l = named(saved as unknown as AskData);
  assert.equal(new Set(l.map((x) => x.slug)).size, l.length);
  assert.ok(!l.some((x) => /인포센터|카페|어학원|워홀프렌즈/.test(x.name))); assert.ok(l.length > 0);
  assert.match(askAgency("가나유학원"), /가나유학원.*[\s\S]*지정 대행기관/);
});

test("가장 가까운 비자 접수를 찾고 지나면 다음으로 넘어간다", () => {
  assert.equal(nextIntake("2026-12-29")?.q, 1); assert.equal(nextIntake("2027-01-22")?.q, 1); assert.equal(nextIntake("2027-01-23")?.q, 2); assert.equal(nextIntake("2027-10-16"), null);
  for (const x of INTAKES) assert.ok(isDay(x.from) && isDay(x.to) && isDay(x.result) && x.from < x.to && x.to < x.result);
  const ics = icsOf(intakePlan(INTAKES[0]), "2026-12-29");
  assert.match(ics, /DTSTART;VALUE=DATE:20270118/); assert.match(ics, /DTSTART;VALUE=DATE:20270122/); assert.match(ics, /DTSTART;VALUE=DATE:20270302/);
});

test("비자 신청비와 유학원 수수료를 나눠 센다", () => {
  const x = readAnswer("별도의 대행 수수료(약 10~30만 원 선)가 발생합니다."); assert.ok(x.hits.agentfee); assert.equal(x.hits.fee, undefined);
  const y = readAnswer("대사관 신청비 5만 원을 냅니다."); assert.ok(y.hits.fee); assert.equal(y.hits.agentfee, undefined);
});

test("워홀 접수를 확인한 지정 기관이 먼저 나온다", () => {
  assert.deepEqual(agentsIn("seoul").slice(0, 3).map((a) => !!a.wh), [true, true, false]); assert.equal(agentsIn("busan")[0].name, "(사)부산한일문화교류협회");
  assert.equal(agentsIn("seoul").length + agentsIn("busan").length, AGENTS.length); assert.equal(agentsIn("jeju").length, 0);
  for (const a of AGENTS) if (a.wh) { assert.match(a.wh.fee, /50,000원$/); assert.match(a.wh.url, /^https:/); }
});

test("붙여 넣은 답을 GenRank 답과 같은 방법으로 읽는다", () => {
  const none = { answers: [] };
  const text = "일본 워홀은 종로유학원과 (주)제이이씨투어 같은 곳이 도와줘요.\n- 월세: 5만~8만엔\n- 생활비는 넉넉히 준비하세요.\n| 보증금 | 30,000円 |\n은행 잔고증명도 필요합니다.";
  const m = readMine(text, ["종로유학원", "유학네트"])!;
  assert.ok(m.names.includes("종로유학원")); assert.ok(!m.names.includes("유학네트"));
  const g = gap(none, MINE, m);
  assert.deepEqual(g.rows.filter((x) => x.said?.priced).map((x) => x.id), ["rent", "movein"]);
  assert.ok(g.missed.includes("living")); assert.ok(g.proof); assert.equal(g.desk, null);
  // 워홀 얘기가 아니거나 너무 짧으면 읽지 않는다
  assert.equal(readMine("오늘 점심으로 먹을 만한 김치찌개 맛집을 알려 드릴게요. 가격은 9,000원이에요.", []), null);
  assert.equal(readMine("일본", []), null);
  // 아직 붙여 넣지 않았으면 다른 AI의 답을 섞지 않는다
  assert.equal(gap(saved as unknown as AskData, MINE).list.length, 0);
});

test("긴 글에서 지정 기관 이름을 찾는다", () => {
  const a = AGENTS.find((x) => x.wh)!;
  assert.ok(agentsInText(`비자는 ${a.name}에 맡기면 돼요`).includes(a));
  assert.equal(agentsInText("비자는 가까운 여행사에 맡기면 돼요. 서울과 부산에 여러 곳이 있어요.").length, 0);
});

test("비자 서류 12가지와 챙긴 수", () => {
  assert.equal(PAPERS.length, 12); assert.equal(new Set(PAPERS.map((p) => p.id)).size, 12);
  assert.equal(papersDone(["p-form", "visa", "없는 것"]), 1);
  assert.deepEqual(parseDone('["visa",3]'), ["visa"]); assert.deepEqual(parseDone("망가짐"), []); assert.deepEqual(parseDone('{"a":1}'), []);
});

test("AI 답에 흔한 모양에서 금액이 나온 항목을 찾는다", () => {
  const list: [string, string[]][] = [
    ["| 월세 | 50,000~80,000엔 |\n| 공과금 | 10,000엔 |\n| 국민건강보험 | 2,000엔 |\n| 워홀 보험 | 30만 원 |", ["rent", "util", "pension", "insure"]],
    ["셰어하우스 월 ¥60,000, 식비 ¥30,000, 교통비 ¥10,000. 비자 신청비는 무료입니다.", ["rent", "living"]],
    ["**월세**\n- 쉐어하우스: 5만 엔\n- 원룸: 8만 엔\n\n**식비**\n- 3만 엔 정도", ["rent", "living"]],
    ["월세:\n6만 엔\n보증금:\n10만 엔\n보험:\n가입 필수", ["rent", "movein"]],
    ["한 달에 6만 엔 정도의 월세를 예상하세요. 3만 엔의 식비도 필요합니다.", ["rent", "living"]],
    ["월세 6만~8만 정도 나오고 식비는 3만이면 돼요. 공과금 8,000 JPY.", ["rent", "util", "living"]],
    // 다른 돈이나 사람 수를 항목의 금액으로 읽지 않는다
    ["왕복 항공권 40만 원, 잔고증명 280만 원이 필요해요. 월세는 지역마다 달라요.", []],
    ["생활비로 쓸 돈이 있다는 잔고증명 280만 원이 필요합니다.", []],
    ["매년 1만 명이 가요. 월세와 보험을 알아보세요. 만 18세부터 가능해요.", []],
    ["월세\n보증금 10만 엔", ["movein"]],
  ];
  const ids = COSTS.map((c) => c.id as string);
  for (const [text, want] of list) assert.deepEqual(readAnswer(text).priced.filter((x) => ids.includes(x)).sort(), [...want].sort(), text);
});

test("30일째까지 나간 돈은 영수증의 초기 자금과 같다", () => {
  for (const pref of [1, 13, 27, 40, 47]) for (const housing of ["share", "oneroom", "both"] as const) {
    const r = calculate({ ...DEFAULTS, pref, housing }, 9);
    if (r.noRent || r.split) continue; // 둘을 함께 볼 때는 항목마다 범위를 묶어서 합계와 조금 다르다
    for (const l of ["lo", "hi"] as const) assert.ok(Math.abs(spentBy(r, MONTH, l) - r.initialKrw[l]) < 1, `${pref} ${housing} ${l}`);
  }
});
test("지갑이 비는 날은 돈이 많을수록 늦고, 아낄수록 늦다", () => {
  const r = calculate(DEFAULTS, 9);
  assert.equal(tearDay(r, 0), 0);
  assert.equal(tearDay(r, spentBy(r, 12)), 13);
  assert.equal(tearDay(r, 1e9), null);
  let last = 0;
  for (let w = 0; w <= 4_000_000; w += 100_000) {
    const [hi, mid, lo] = (["hi", "mid", "lo"] as const).map((l) => tearDay(r, w, l) ?? 999);
    assert.ok(hi <= mid && mid <= lo && mid >= last, `${w}`);
    last = mid;
  }
});
test("영수증 줄은 돈이 모자란 날부터 모자람으로 바뀐다", () => {
  const r = calculate({ ...DEFAULTS, pref: 40 }, 9), rows = slipOf(r, 1_500_000), day = tearDay(r, 1_500_000)!;
  for (const x of rows) assert.equal(x.left < -1, x.day >= day, `${x.day}일`);
  assert.ok(Math.abs(rows.reduce((t, x) => t + x.paid, 0) - spentBy(r, MONTH)) < 1);
});
test("AI 답이 금액을 말하면 버티는 날이 늘어난다", () => {
  const r = calculate(DEFAULTS, 9);
  assert.equal(tearDay(r, toldKrw(r, [])), 0);
  const some = toldKrw(r, ["fee", "insure", "rent", "movein", "util"]);
  assert.ok(tearDay(r, some)! >= 1);
  assert.equal(tearDay(r, toldKrw(r, COSTS.map((c) => c.id))), MONTH + 1);
});

const cityOf = (pref: number, ko: string) => ({ pref, ko, r: calculate({ ...DEFAULTS, pref }, 8.2) });
test("찢어진 자리에 붙이는 것은 모두 버티는 날을 늘린다", () => {
  const r = calculate(DEFAULTS, 8.2), cities = [cityOf(27, "오사카"), cityOf(40, "후쿠오카")];
  const stays = (homes as unknown as Home[]).filter((h) => h.pref === 13 && h.type === "share").map((h) => ({ id: h.id, name: h.name, note: "", r: calculate({ ...DEFAULTS, pref: 13, homes: [h] }, 8.2) }));
  for (let w = 0; w <= 3_000_000; w += 100_000) {
    const day = tearDay(r, w), tapes = tapesOf(r, w, stays, cities);
    if (day === null || day > MONTH) { assert.deepEqual(tapes, []); continue; }
    assert.ok(tapes.length > 0, `${w}`);
    for (const t of tapes) {
      assert.ok((t.day ?? 999) > day, `${w} ${t.label}`);
      // 적은 날은 정말 그렇게 바꿨을 때 찢어지는 날이다
      const next = "krw" in t ? tearDay(r, t.krw) : "pref" in t ? tearDay(cities.find((c) => c.pref === t.pref)!.r, w) : tearDay(stays.find((s) => s.id === t.home)!.r, w);
      assert.equal(t.day, next, `${w} ${t.label}`);
    }
    // 출국도 못 하는 돈이면 집이나 도시로는 늘지 않으니 돈만 나온다
    if (day === 0) assert.ok(tapes.every((t) => "krw" in t));
  }
});
test("붙이는 돈은 그날까지 버티는 가장 적은 10만 원 단위다", () => {
  for (const pref of [13, 27, 40, 47]) for (const d of [14, MONTH]) {
    const r = calculate({ ...DEFAULTS, pref }, 8.2), krw = moneyTo(r, d);
    assert.equal(krw % 100_000, 0); assert.ok(tearDay(r, krw)! > d); assert.ok(tearDay(r, krw - 100_000)! <= d);
  }
  assert.equal(gainKo(0, 17), "+17일"); assert.equal(gainKo(17, null), "1년 넘게");
});
test("GenRank 링크는 API가 준 주소로만 만든다", () => {
  const d = saved as unknown as AskData;
  for (const q of QUESTIONS) assert.match(genrankUrl(q.id), /^https:\/\/www\.genrank\.com\/ko-kr\/q\/[a-z0-9-]+$/);
  assert.equal(brandUrl(d, "agency", "없는 유학원"), null);
  const l = named(d);
  assert.ok(l.filter((x) => x.url).length >= l.length * .9, "이름마다 브랜드 페이지가 있다");
  for (const x of l) if (x.url) assert.ok(x.url.startsWith("https://www.genrank.com/ko-kr/e/") && x.url.length > 34, x.name);
});

const PD = pairs as unknown as PairData, HOMES = homes as unknown as Home[];
test("알뜰폰 답에서 회사, 용량, 요금을 짝짓는다", () => {
  const f = (t: string) => readFees(t).map((x) => `${x.brand} ${x.gb} ${x.yen}`);
  assert.deepEqual(f("LINEMO（ソフトバンク回線）: ミニプラン（3GB）が月額990円"), ["LINEMO 3 990"]);
  // 회사 이름은 위 제목에, 요금은 아래 줄에 있다
  assert.deepEqual(f("- 楽天モバイル\n  - 料金目安：〜3GB：1,078円 ／ 〜20GB：2,178円 ／ 20GB超（無制限）：3,278円"), ["楽天モバイル 3 1078", "楽天モバイル 20 2178", "楽天モバイル 0 3278"]);
  // 한 줄에 회사가 둘이면 금액 바로 앞의 회사 것이다
  assert.deepEqual(f("月3GB前後ならLINEMOやpovo2.0。LINEMOは990円から、povo2.0は基本料0円から"), ["LINEMO 3 990"]);
  assert.deepEqual(f("| とにかく安く | **日本通信SIM** | 1GB・月290円など |"), ["日本通信SIM 1 290"]);
  // 회사를 모르는 금액과, 답 끝에 붙은 검색 결과의 금액은 세지 않는다
  assert.deepEqual(f("月5,000円以上の節約になります"), []);
  assert.deepEqual(f("ahamo\n  References\n  [格安SIM比較](https://a.b) 40GBまで3,135円"), []);
});
test("다른 회사의 요금이나 월 요금이 아닌 금액을 앞 회사의 것으로 읽지 않는다", () => {
  const f = (t: string) => readFees(t).map((x) => `${x.brand} ${x.gb} ${x.yen}`);
  // 요금을 알아 두지 않은 회사가 뒤에 나오면 그 금액은 버린다. 한 줄, 다음 제목, 빈 줄, 표
  assert.deepEqual(f("LINEMOは3GB 990円、イオンモバイルは3GB 1,078円"), ["LINEMO 3 990"]);
  assert.deepEqual(f("### LINEMO\n- 3GB 990円\n\n### HISモバイル\n- 3GB 770円"), ["LINEMO 3 990"]);
  assert.deepEqual(f("**NUROモバイル**\n\n3GB 792円\n\n**ahamo**\n\n40GB 3,135円"), ["ahamo 40 3135"]);
  assert.deepEqual(f("| LINEMO | 3GB | 990円 |\n| b-mobile | 1GB | 1,089円 |\n| 楽天モバイル | 3GB | 1,078円 |"), ["LINEMO 3 990", "楽天モバイル 3 1078"]);
  // 한 줄에 아는 회사 둘과 요금 여럿
  assert.deepEqual(f("LINEMO（3GB 990円・10GB 2,090円）と日本通信SIM（1GB 290円・20GB 1,390円）"), ["LINEMO 3 990", "LINEMO 10 2090", "日本通信SIM 1 290", "日本通信SIM 20 1390"]);
  // 수수료, 아끼는 돈, 다른 통신사의 평균은 월 요금이 아니다
  assert.deepEqual(f("日本通信SIMは20GBで月1,390円、初期手数料は3,300円"), ["日本通信SIM 20 1390"]);
  assert.deepEqual(f("LINEMOに変えると毎月5,000円の節約。ahamoなら月4,000円以上安くなる"), []);
  assert.deepEqual(f("大手の平均8,000円に対し、LINEMOは3GB 990円"), ["LINEMO 3 990"]);
});
test("할인, 캐시백, 개통비는 통신 요금으로 읽지 않는다", () => {
  const f = (t: string) => readFees(t).map((x) => `${x.brand} ${x.gb} ${x.yen}`);
  assert.deepEqual(f("LINEMOは3GB 990円。今なら3,000円キャッシュバック"), ["LINEMO 3 990"]);
  assert.deepEqual(f("楽天モバイルは家族割引で110円引き、3GB 1,078円"), ["楽天モバイル 3 1078"]);
  assert.deepEqual(f("日本通信SIMは初期費用3,300円、20GB 1,390円"), ["日本通信SIM 20 1390"]);
  assert.deepEqual(f("ahamoは事務手数料3,300円が無料、40GB 2,970円"), ["ahamo 40 2970"]);
});
test("생활비에서 통신비를 빼도 0원 아래로 내려가거나 범위가 뒤집히지 않는다", () => {
  assert.deepEqual(lessPhone(8_000, 15_000, { lo: 990, hi: 3_278 }), { lo: 7_010, hi: 11_722 });
  assert.deepEqual(lessPhone(8_000, 9_000, { lo: 500, hi: 9_500 }), { lo: 7_500, hi: 7_500 }); assert.deepEqual(lessPhone(900, 950, { lo: 990, hi: 3_278 }), { lo: 0, hi: 0 });
  assert.deepEqual(lessPhone(8_000, 15_000, null), { lo: 8_000, hi: 15_000 });
});
test("한국어 답에서 한 서비스가 두 이름으로 나오면 하나로 센다", () => {
  const d: PairData = { answers: [{ q: "sim", lang: "ko", week: "2026-12-27", model: "가", name: "가", names: ["A모바일", "에이모바일", "KB국민은행", "KB 리브모바일", "mv\u200b\u200bnoplan.com"], slugs: {} }, { q: "job", lang: "ko", week: "2026-12-27", model: "가", name: "가", names: ["당근", "당근알바", "당근 (동네 생활 앱)", "동네알바"], slugs: {} }, { q: "house", lang: "ko", week: "2026-12-27", model: "가", name: "가", names: ["홈즈스튜디오", "홈즈 (코리빙 브랜드)", "미스터홈즈", "맹그로브 (코리빙 브랜드)"], slugs: {} }] };
  assert.deepEqual(namesIn(d, "sim", "ko").map((x) => [x.name, x.count]), [["에이모바일", 1], ["KB 리브모바일", 1], ["mvnoplan.com", 1]]);
  assert.deepEqual(namesIn(d, "job", "ko").map((x) => x.name), ["당근알바", "동네알바"]);
  assert.deepEqual(namesIn(d, "house", "ko").map((x) => x.name), ["홈즈스튜디오", "미스터홈즈", "맹그로브 (코리빙 브랜드)"]);
});
test("두 언어의 이름 수는 두 언어에 모두 답한 AI끼리 센다", () => {
  const o = overlap(PD);
  assert.ok(o.ais.length >= 3 && !o.ais.some((n) => /네이버|야후|AI 모드/.test(n)), o.ais.join());
  assert.ok(o.ko <= o.rows.reduce((s, x) => s + x.ko, 0) && o.ja <= o.rows.reduce((s, x) => s + x.ja, 0));
  for (const p of PAIRS) for (const lang of ["ko", "ja"] as const) for (const n of o.ais) assert.ok(answersIn(PD, p.id, lang).some((a) => a.name === n), `${p.id} ${lang} ${n}`);
  // 한 언어에만 있는 AI가 말한 이름은 더해도 수가 그대로다
  const more: PairData = { answers: [...PD.answers, { q: "sim", lang: "ko", week: "2026-12-27", model: "새", name: "새 AI", names: ["새 알뜰폰"], slugs: {} }] };
  assert.deepEqual(overlap(more), o);
  assert.deepEqual(overlap({ answers: PD.answers.filter((a) => a.lang === "ko") }).ais, []);
});
test("같은 회사의 한국어와 일본어 표기를 하나로 센다", () => {
  const a = (lang: "ko" | "ja", names: string[]): PairData["answers"][number] => ({ q: "house", lang, week: "2026-12-27", model: names.join(), name: "가", names, slugs: { [names[0]]: "주소" } });
  const d: PairData = { answers: [a("ko", ["보더리스 하우스", "에피소드"]), a("ja", ["ボーダレスハウス", "オークハウス"]), a("ja", ["オークハウス", "Oakhouse"])] };
  assert.deepEqual(namesIn(d, "house", "ja").map((x) => [x.ko, x.count]), [["오크하우스", 2], ["보더리스 하우스", 1]]);
  // 운영 회사의 이름으로 나와도 같은 곳이다
  assert.deepEqual(namesIn({ answers: [a("ja", ["ボーダレスジャパン", "ボーダレスハウス"])] }, "house", "ja").map((x) => x.count), [1]);
  assert.equal(namesIn(d, "house", "ja")[0].url, "https://www.genrank.com/ja-jp/e/%EC%A3%BC%EC%86%8C");
  assert.deepEqual([pairUrl("sim", "ko"), pairUrl("sim", "ja")], ["https://www.genrank.com/ko-kr/q/telecom-best-general-4", "https://www.genrank.com/ja-jp/q/telecom-best-general-4-ja"]);
});
test("저장된 일본어 답으로 월세와 통신비를 정한다", () => {
  for (const p of PAIRS) for (const lang of ["ko", "ja"] as const) assert.ok(answersIn(PD, p.id, lang).length >= 4, `${p.id} ${lang}`);
  const phone = phoneOf(PD)!, offer = offerOf(PD, HOMES, 13)!, plans = plansIn(PD);
  for (const x of plans.list) assert.ok(x.count > plans.total / 2 && x.yen >= 200 && x.yen < 10_000, x.brand);
  // 추천에 나온 회사의 집만 쓰고, 아무도 추천하지 않으면 지역 평균으로 돌아간다
  assert.ok(offer.n >= ENOUGH && offer.rent.lo <= offer.rent.hi && offer.once.lo <= offer.once.hi);
  assert.equal(offerOf({ answers: PD.answers.filter((a) => a.q !== "house") }, HOMES, 13), null);
  const only: PairData = { answers: PD.answers.map((a) => (a.q === "house" ? { ...a, names: ["ボーダレスハウス"] } : a)) };
  assert.deepEqual(offerOf(only, HOMES, 13)!.by, ["보더리스 하우스"]); assert.ok(offerOf(only, HOMES, 13)!.n < offer.n);
  const r = calculate({ ...DEFAULTS, offer, phone }, 8), avg = calculate({ ...DEFAULTS, offer, phone, basis: "avg" }, 8);
  near(r.costs.rent.lo, offer.rent.lo * 8); near(r.costs.movein.hi, offer.once.hi * 8); near(r.costs.phone.hi, phone.hi * 8);
  near(avg.costs.rent.lo, averageRent(13, "share").lo * 8); assert.equal(avg.offer, null);
  // 집이 적은 지역은 추천 회사의 집 몇 곳으로 정하지 않는다
  const few = offerOf(PD, HOMES, 40)!; assert.ok(few.n < ENOUGH); assert.equal(calculate({ ...DEFAULTS, pref: 40, offer: few, phone }, 8).offer, null);
});
test("통신비를 따로 적어도 생활비와 합친 돈은 그대로다", () => {
  const phone = phoneOf(PD)!;
  for (const pref of [1, 13, 27, 47]) {
    const a = calculate({ ...DEFAULTS, pref }, 8), b = calculate({ ...DEFAULTS, pref, phone }, 8);
    near(a.initialKrw.lo, b.initialKrw.lo); near(a.initialKrw.hi, b.initialKrw.hi);
    assert.ok(b.costs.living.lo <= b.costs.living.hi);
  }
});
test("일본어 답은 새로 잰 언어만 다시 받고, 못 받은 질문은 남긴다", async () => {
  assert.deepEqual(staleLangs(PD, { ko: lastOf(PD, "ko"), ja: lastOf(PD, "ja") }), []);
  assert.deepEqual(staleLangs(PD, { ko: lastOf(PD, "ko"), ja: "2099-01-03" }), ["ja"]);
  const real = globalThis.fetch, seen: string[] = [];
  try {
    globalThis.fetch = (async (u: string) => { seen.push(u); return Response.json({ results: [{ week_start: "2099-01-03", question: { slug: "telecom-best-general-4-ja", text: "" }, models: [], responses: [
      { model_id: "yahoo-japan/agent-i", status: "ok", response_text: "LINEMO 3GB 990円", entities: [{ name: "LINEMO", slug: "linemo", rank: 1 }] }, { model_id: "x", status: "empty", response_text: null, entities: [] }] }] }); }) as typeof fetch;
    const got = await fetchPairs("test-only", ["ja"]);
    assert.equal(seen.length, 1); assert.ok(seen[0].includes("language=ja") && seen[0].includes("realestate-coliving-best-general-ja"));
    assert.equal(got.answers.length, 1); assert.equal(got.answers[0].name, "야후 재팬"); assert.deepEqual(got.answers[0].fees, [{ brand: "LINEMO", gb: 3, yen: 990 }]);
    const m = mergePairs(PD, got);
    assert.equal(answersIn(m, "sim", "ja").length, 1); assert.equal(answersIn(m, "house", "ja").length, answersIn(PD, "house", "ja").length);
  } finally { globalThis.fetch = real; }
});
test("저장 파일에는 답의 원문이 없다", () => {
  for (const a of PD.answers) for (const k of Object.keys(a)) assert.ok(["q", "lang", "week", "model", "name", "names", "slugs", "fees", "size", "card"].includes(k), k);
});
test("GenRank가 안 될 때 까닭을 나눠 알린다", () => {
  const text = [new ApiError(401), new ApiError(429), new ApiError(404), new ApiError(503), Object.assign(new Error(""), { name: "TimeoutError" }), new Error("fetch failed")].map(reason);
  assert.equal(new Set(text).size, text.length);
  assert.match(text[3], /503/); assert.match(text[4], /12초/);
});
test("자료를 못 받으면 인터넷, 시간 초과, 서버 문제를 나눠 알린다", () => {
  const text = [failKo(new Error(""), false), failKo(Object.assign(new Error(""), { name: "TimeoutError" }), true), failKo(new Error("500"), true)];
  assert.equal(new Set(text).size, 3); assert.match(text[0], /인터넷/); assert.match(text[1], /20초/);
});

/** 꼭짓점을 차례로 이은 도형의 넓이 */
const area = (p: Point[]) => Math.abs(p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0)) / 2;
test("방은 넓이를 지키고, 다다미로 빈틈없이 채운다", () => {
  for (const size of [4.3, 4.95, 7.95, 11.6, 32.8]) {
    const { wide, deep } = roomOf(size);
    near(wide * deep, size, 1e-9); near(wide / deep, .8, 1e-9);
    near(tiles(size).reduce((t, x) => t + area(x), 0), size, 1e-6);
  }
});
test("휴대폰을 어떻게 기울여도 바닥의 점이 실제 거리에 그려진다", () => {
  const cam = { w: 390, h: 526, f: focal(390, 526, 720, 1280), up: 1.4 };
  near(cam.f, 1004.6 * 390 / 720, .1);
  // 1.4m 높이에서 45도로 내려다보면 화면 한가운데가 1.4m 앞이다
  const check = (axes: Axes, c = cam) => { for (const d of [.9, 1.4, 2.49, 3.6]) {
    const [[x, y]] = trace([[0, d], [.01, d], [0, d + .01]], aheadOf(axes), axes, c);
    near(x, c.w / 2, 1e-6); near(y, c.h / 2 + c.f * Math.tan(Math.atan(1.4 / d) - Math.PI / 4), 1e-6);
  } };
  check(axesOf({ alpha: 0, beta: 45, gamma: 0 })); check(axesOf({ alpha: 211, beta: 45, gamma: 0 })); check(lookAt(70, 45));
  // 옆으로 눕혀 들면 기울기가 다른 값으로 들어온다
  check(axesOf({ alpha: 30, beta: 0, gamma: -45 }, 90), { ...cam, w: 456, h: 390 });
  // 등 뒤로 넘어간 바닥은 잘라 낸다
  const a = lookAt(0, 20), all = trace(box(-3, 3, -5, 5), aheadOf(a), a, cam);
  assert.ok(all.length >= 3 && all.flat().every(Number.isFinite)); assert.equal(trace(box(-1, 1, -5, -4), aheadOf(a), a, cam).length, 0);
  assert.ok(sketch(4.95, 360, 200).bed); assert.equal(sketch(2, 360, 200).bed, null);
  // 영수증에 그린 방은 네 벽이 다 보인다
  for (const size of [4.3, 11.6, 32.8]) { const p = sketch(size, 360, 200).wall.split(" ").map(Number); assert.equal(p.length, 8); p.forEach((n, i) => assert.ok(n >= 4 && n <= (i % 2 ? 196 : 356), `${size} ${n}`)); }
});
test("깔아 볼 방은 다다미 장수마다 월세가 가장 싼 집이다", () => {
  const all = homes as unknown as Home[], share = all.filter((h) => h.pref === 13 && h.type === "share"), none = () => ({ need: 0, day: null });
  const rooms = ladder(share.flatMap((h) => roomFrom(h, 0, none()) ?? []));
  assert.ok(rooms.length > 5); assert.equal(new Set(rooms.map((r) => mats(r.size))).size, rooms.length);
  for (const r of rooms) for (const h of share) if (h.size && mats(h.size[0]) === mats(r.size)) assert.ok(r.rent <= h.rent[0], h.name);
  const place = { lat: 35.69, lng: 139.7 } as Parameters<typeof roomsOf>[1], local = roomsOf(share, place, none), one = first(local)!;
  assert.ok(local.every((r) => r.rent >= one.rent && r.km <= 15)); assert.equal(withRoom(local, one), local); assert.equal(first([]), undefined);
  assert.equal(roomFrom(all.find((h) => !h.size)!, 0, none()), null);
});
test("방 넓이와 재류카드를 말한 답을 낱말로 찾는다", () => {
  for (const x of ["個室は4.5帖から", "6畳の部屋", "専有面積 10㎡", "3평 정도", "20 m2"]) assert.ok(tellsSize(x), x);
  for (const x of ["全国100店舗", "平均3万円", "5평일 운영", "월 3만엔"]) assert.ok(!tellsSize(x), x);
  for (const x of ["在留カードが必要", "재류카드로 가입", "Residence Card"]) assert.ok(tellsCard(x), x);
  for (const x of ["クレジットカード", "本人確認が必要", "체크카드"]) assert.ok(!tellsCard(x), x);
  const s = sizeSaid(PD, "오크하우스")!; assert.equal(s.all, answersIn(PD, "house", "ja").length); assert.ok(s.named <= s.all && s.size <= s.all);
  assert.equal(sizeSaid({ answers: PD.answers.map((a) => ({ ...a, size: undefined })) }, "오크하우스"), null);
});
test("재류카드 규칙은 아는 회사에만 붙고, 센 수는 답에서 나온다", () => {
  for (const c of CARDS) { assert.ok(KNOWN.some((k) => k.ja === c.ja), c.ja); assert.match(c.url, /^https:/); assert.equal(cardOf(c.ja), c); }
  const sim = cardsIn(PD, "sim"); assert.ok(sim.list.length > 0 && sim.list.length <= sim.total);
  assert.ok(sim.list.every((x) => x.count > sim.answers / 2)); assert.ok(sim.shut.every((x) => ["shop", "no"].includes(x.rule.way)));
  assert.match(cardFinding(PD)!, new RegExp(`${sim.list.length}곳 중 ${sim.shut.length}곳`));
  assert.equal(cardSaid(PD)!.all, answersIn(PD, "sim", "ja").length + answersIn(PD, "job", "ja").length);
  assert.equal(cardSaid({ answers: [] }), null); assert.equal(cardFinding({ answers: [] }), null); assert.equal(cardOf("모르는 회사"), null);
});
test("문의글에는 집 이름과 날짜만 바뀌고 금액은 적지 않는다", () => {
  const t = inquiryOf({ name: "オークハウス中板橋" }, "2027-04-03");
  assert.match(t, /「オークハウス中板橋」/); assert.match(t, /2027年4月3日ごろ/); assert.match(inquiryOf({ name: "A" }, ""), /まだ決まっていません/);
  const there = inquiryOf({ name: "A" }, "2026-12-25", true); assert.match(there, /できるだけ早く/); assert.doesNotMatch(there, /行く予定|韓国にいる間|2026/);
  for (const x of [t, there]) assert.doesNotMatch(x, /円|￥|[가-힣]/);
});
test("도착한 뒤에는 남은 돈으로 다시 센다", () => {
  const r = calculate(DEFAULTS, 8);
  assert.equal(dayNo("2027-01-05", "2027-01-05"), 1); assert.equal(dayNo("2027-01-05", "2027-01-14"), 10);
  for (const now of ["2027-01-04", "2028-02-01", ""]) assert.equal(dayNo("2027-01-05", now), null, now);
  // 계획대로 남았으면 찢어지는 날도 계획과 같다
  for (const w of [1_800_000, 2_500_000]) for (const n of [1, 10, 20]) assert.equal(tearFrom(r, n, planned(r, w, n)), tearDay(r, w), `${w} ${n}`);
  assert.ok(tearFrom(r, 10, 100_000)! < tearFrom(r, 10, 300_000)!);
  assert.deepEqual(readLeft({ on: "2027-01-14", krw: 900_000 }), { on: "2027-01-14", krw: 900_000 });
  for (const x of [null, {}, { on: "어제", krw: 1 }, { on: "2027-01-14", krw: -1 }]) assert.equal(readLeft(x), null);
});
