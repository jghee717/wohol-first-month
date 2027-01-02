import type { Range } from "@/data/costs";
import { isDay } from "./calendar";
import type { Housing } from "./calc";
import { readLeft, type Left } from "./today";
import type { Place } from "./types";

/** 이 기기에만 저장하는 고른 조건. 목록은 번호만 적어 두고 다시 열 때 최신 자료에서 찾는다 */
export type Saved = { place: Place; housing: Housing; rent: Range | null; agency: boolean; homes: string[]; classes: string[]; schools: string[]; ai: string; leave: string; fx: number; day: string; /** 마지막으로 본 GenRank 측정 주 */ week: string; /** 들고 갈 돈. 정하지 않았으면 null */ money: number | null; /** 영수증을 당겨 본 적이 있는지 */ pulled: boolean; /** 일본어 답을 이어 붙였는지 */ asked: boolean; /** 그때 지갑이 비던 날. null은 1년 넘게, 적지 않았으면 -1 */ tear: number | null; /** 도착한 뒤에 적은 남은 돈 */ left: Left | null };
const KEY = "wohol.saved";
const ids = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);

export function parseSaved(text: string | null): Saved | null {
  try {
    const s = JSON.parse(text ?? "null"), p = s?.place;
    if (!p?.ja || !(p.pref >= 1 && p.pref <= 47) || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
    const rent = Number.isFinite(s.rent?.lo) && Number.isFinite(s.rent?.hi) && s.rent.lo <= s.rent.hi ? { lo: s.rent.lo, hi: s.rent.hi } : null;
    return {
      place: p, housing: ["share", "oneroom", "both"].includes(s.housing) ? s.housing : "share", rent, agency: s.agency === true,
      homes: ids(s.homes), classes: ids(s.classes), schools: ids(s.schools), ai: typeof s.ai === "string" ? s.ai : "",
      leave: isDay(s.leave) ? s.leave : "", fx: Number.isFinite(s.fx) ? s.fx : 0, day: isDay(s.day) ? s.day : "", week: isDay(s.week) ? s.week : "", money: Number.isFinite(s.money) && s.money >= 0 ? s.money : null, pulled: s.pulled === true, asked: s.asked === true, tear: s.tear === null || (Number.isInteger(s.tear) && s.tear >= 0) ? s.tear : -1, left: readLeft(s.left),
    };
  } catch { return null; }
}
export const readSaved = () => { try { return parseSaved(localStorage.getItem(KEY)); } catch { return null; } };
export const writeSaved = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장이 막혀 있으면 이번에만 쓴다 */ } };
