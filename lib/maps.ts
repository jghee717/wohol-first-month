import prefs from "@/data/prefs.json";
import type { Place } from "./types";

type Spot = Pick<Place, "ja" | "lat" | "lng" | "pref">;
/** 넓은 지역일수록 멀리서 본다 */
export const placeZoom = (p: Pick<Place, "kind" | "city">) => (p.kind !== "city" ? 15 : p.city ? 13 : 11);

/** 구글 지도에서 그 지역의 장소를 찾는 주소. embed는 화면 안에 띄울 때 쓴다 */
export function mapLinks(what: string, p: Spot, zoom: number) {
  const pref = prefs[p.pref - 1].ja;
  const name = p.ja.replace(/[（(].*?[）)]/g, "");
  const q = `${what} ${name.startsWith(pref) ? "" : pref}${name}`;
  return {
    q,
    href: `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${p.lat},${p.lng},${zoom}z`,
    embed: `https://maps.google.com/maps?${new URLSearchParams({ q, ll: `${p.lat},${p.lng}`, z: String(zoom), hl: "ko", output: "embed" })}`,
  };
}
