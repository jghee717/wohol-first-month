import "server-only";
import homeData from "@/data/homes.json";
import prefs from "@/data/prefs.json";
import { calculate, DEFAULTS, type HomeType } from "./calc";
import { MONTH } from "./days";
import { ladder, roomFrom, type Room } from "./floor";
import { getFx } from "./fx";
import { getPairs } from "./genrank";
import { phoneOf } from "./pair";
import { startPlace } from "./plans";
import { first, roomsOf } from "./rooms";
import { moneyTo } from "./tape";
import type { Home } from "./types";

/** 방 크기 페이지의 표. 넓이를 공개한 집이 스무 곳 넘는 지역만 싣는다 */
const SETS: [pref: number, type: HomeType, ko: string][] = [[13, "share", "쉐어하우스"], [14, "share", "쉐어하우스"], [13, "oneroom", "원룸"], [27, "oneroom", "원룸"]];
export async function sizes() {
  const [fx, { data: pairs }] = await Promise.all([getFx(), getPairs()]);
  const phone = phoneOf(pairs);
  const sets = SETS.map(([pref, type, ko]) => {
    const list = (homeData as unknown as Home[]).filter((h) => h.pref === pref && h.type === type && h.size);
    const priced = (r: Room) => ({ ...r, km: 0, need: moneyTo(calculate({ ...DEFAULTS, pref, housing: type, homes: [list.find((h) => h.id === r.id)!], phone }, fx.rate), MONTH) });
    const none = () => ({ need: 0, day: null });
    return { title: `${prefs[pref - 1].ko} ${ko}`, place: prefs[pref - 1].ko, total: list.length, rooms: ladder(list.flatMap((h) => roomFrom(h, 0, none()) ?? [])).map(priced), /** 첫 화면의 영수증에 처음 나오는 방 */ one: priced(first(roomsOf(list, startPlace(pref), none))!) };
  });
  return { fx: fx.rate, pairs, sets };
}
