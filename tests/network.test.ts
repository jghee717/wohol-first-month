// 주소와 우편번호 API에 실제로 접속하는 테스트. 인터넷이 필요하다
import assert from "node:assert/strict";
import { test } from "node:test";
import { searchPlaces } from "@/lib/places";

test("신주쿠·新宿·Shinjuku는 같은 역을, 우편번호는 같은 구를 찾는다", async () => {
  for (const q of ["신주쿠", "新宿", "Shinjuku", "しんじゅく", "신주쿠역"]) {
    const list = await searchPlaces(q);
    assert.ok(list.some((p) => p.kind === "station" && p.ja === "新宿駅" && p.city === "131041"), q);
    assert.ok(list.some((p) => p.kind === "city" && p.city === "131041"), q);
  }
  const zip = await searchPlaces("160-0022");
  assert.equal(zip[0].ja, "新宿");
  assert.ok(zip.every((p) => p.city === "131041"));
});

test("시구정촌을 고르면 동네도 찾는다", async () => {
  for (const q of ["다카다노바바", "高田馬場", "takadanobaba"]) {
    const list = await searchPlaces(q, 13, "131041");
    assert.ok(list.some((p) => p.kind === "town" && p.ja === "高田馬場"), q);
  }
});
