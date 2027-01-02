import { distanceKm } from "./geo";
import { ladder, roomFrom, type Room, type Stay } from "./floor";
import type { Home, Place } from "./types";

/** 걸어서나 전철로 다닐 만한 거리(km). 이 안에서 먼저 고른다 */
const NEAR = 15;
/** 바닥에 깔아 볼 방들. 고른 곳에서 가까운 집만으로 여러 크기를 못 채우면 현 전체에서 고른다 */
export function roomsOf(homes: Home[], place: Place, of: (h: Home) => Stay): Room[] {
  const all = homes.flatMap((h) => roomFrom(h, distanceKm(place, h), of(h)) ?? []), near = ladder(all.filter((x) => x.km <= NEAR));
  return near.length >= 4 ? near : ladder(all);
}
export const roomOfHome = (h: Home, place: Place, s: Stay) => roomFrom(h, distanceKm(place, h), s);
/** 목록에서 고른 집을 그 크기 자리에 끼워 넣는다 */
export const withRoom = (rooms: Room[], one: Room | null) => (!one || rooms.some((x) => x.id === one.id) ? rooms : [...rooms, one].sort((a, b) => a.size - b.size));
/** 처음 보여 줄 방은 가장 싼 방 */
export const first = (rooms: Room[]): Room | undefined => [...rooms].sort((a, b) => a.rent - b.rent || a.size - b.size)[0];
