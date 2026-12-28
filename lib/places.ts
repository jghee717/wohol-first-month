import "server-only";
import prefs from "@/data/prefs.json";
import cities from "@/data/cities.json";
import stations from "@/data/stations.json";
import { distanceKm } from "./geo";
import { foldHangul, kanaToHangul, toHira } from "./hangul";
import type { NearStation, Place } from "./types";

type City = (typeof cities)[number];
const cityByCode = new Map(cities.map((c) => [c.code, c]));
const areaKo = (c: City) => `${prefs[c.pref - 1].ko} ${c.ko}`;

function nearestCity(p: { lat: number; lng: number }) {
  let best = cities[0], d = Infinity;
  for (const c of cities) {
    const k = (c.lat - p.lat) ** 2 + ((c.lng - p.lng) * 0.82) ** 2;
    if (k < d) { d = k; best = c; }
  }
  return best;
}

// 비교용 정규화
const latin = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/ou|oo/g, "o").replace(/uu/g, "u");
const strip = (s: string) => s.normalize("NFKC").replace(/[\s\-・()（）]/g, "");
const koKey = (s: string) => foldHangul(strip(s).replace(/역$/, ""));
const jaKey = (s: string) => strip(s).replace(/駅$/, "").replace(/ヶ|ケ/g, "が").replace(/[ァ-ヶ]/g, (c) => toHira(c));
const enKey = (s: string) => latin(s.replace(/ station.*$/i, ""));

type Entry = { p: Place; ko: string[]; ja: string[]; en: string[] };
const uniq = (a: (string | null | undefined)[]) => [...new Set(a.filter((x): x is string => !!x))];

let index: Entry[] | null = null;
function getIndex() {
  if (index) return index;
  index = [];
  for (const c of cities) {
    const bare = c.short.replace(/[市区町村]$/, "");
    const koLast = c.ko.split(" ").at(-1)!;
    index.push({
      p: { kind: "city", ja: c.ja, ko: c.ko, en: c.en, pref: c.pref, city: c.code, area: prefs[c.pref - 1].ko, lat: c.lat, lng: c.lng },
      ko: uniq([c.ko, koLast, koLast.replace(/(시|구|정|촌|마치|무라)$/, "")]).map(koKey),
      ja: uniq([c.ja, c.short, bare, c.kana]).map(jaKey),
      en: uniq([c.en, c.en.replace(/-(shi|ku|cho|machi|son|mura)\b/gi, ""), c.en.split(" ").at(-1)!.replace(/-\w+$/, "")]).map(enKey),
    });
  }
  for (const s of stations) {
    const c = (s.city && cityByCode.get(s.city)) || nearestCity(s);
    const kana = s.kana?.replace(/えき$/, "");
    index.push({
      p: { kind: "station", ja: s.ja, ko: s.ko, en: s.en, pref: c.pref, city: c.code, area: areaKo(c), lat: s.lat, lng: s.lng },
      ko: uniq([s.ko, kana && kanaToHangul(kana)]).map(koKey),
      ja: uniq([s.ja, kana]).map(jaKey),
      en: uniq([s.en]).map(enKey),
    });
  }
  return index;
}

type Town = { oaza_cho?: string; oaza_cho_k?: string; oaza_cho_r?: string; point?: [number, number] };
async function townsOf(city: City): Promise<Entry[]> {
  const pref = prefs[city.pref - 1].ja;
  const url = `https://japanese-addresses-v2.geoloniamaps.com/api/ja/${encodeURIComponent(pref)}/${encodeURIComponent(city.ja)}.json`;
  const res = await fetch(url, { next: { revalidate: 30 * 86_400 }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const seen = new Map<string, Entry>();
  for (const t of ((await res.json()).data ?? []) as Town[]) {
    if (!t.oaza_cho || !t.point || seen.has(t.oaza_cho)) continue;
    const ko = t.oaza_cho_k ? kanaToHangul(t.oaza_cho_k) : null;
    seen.set(t.oaza_cho, {
      p: { kind: "town", ja: t.oaza_cho, ko, en: t.oaza_cho_r ?? null, pref: city.pref, city: city.code, area: areaKo(city), lat: t.point[1], lng: t.point[0] },
      ko: uniq([ko]).map(koKey), ja: uniq([t.oaza_cho, t.oaza_cho_k]).map(jaKey), en: uniq([t.oaza_cho_r]).map(enKey),
    });
  }
  return [...seen.values()];
}

async function byZip(zip: string): Promise<Place[]> {
  const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${zip}`, { next: { revalidate: 30 * 86_400 }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("zip");
  const rows = ((await res.json()).results ?? []) as { prefcode: string; address2: string; address3: string }[];
  const out: Place[] = [];
  for (const r of rows) {
    const city = cities.find((c) => c.pref === Number(r.prefcode) && c.ja === r.address2);
    if (!city) continue;
    const town = r.address3 && (await townsOf(city).catch(() => [])).find((t) => t.p.ja === r.address3);
    const cityPlace = getIndex().find((e) => e.p.kind === "city" && e.p.city === city.code)!.p;
    if (town) out.push(town.p);
    if (!out.includes(cityPlace)) out.push(cityPlace);
  }
  return out;
}

const score = (keys: string[], q: string) => {
  let best = 0;
  for (const k of keys) best = Math.max(best, k === q ? 100 : k.startsWith(q) ? 60 - Math.min(20, k.length - q.length) : q.length > 1 && k.includes(q) ? 25 : 0);
  return best;
};

export async function searchPlaces(raw: string, pref?: number, cityCode?: string): Promise<Place[]> {
  const q = raw.normalize("NFKC").trim().slice(0, 40);
  if (!q) return [];
  const zip = q.replace(/[〒\s\-ー−]/g, "");
  if (/^\d{7}$/.test(zip)) return byZip(zip);
  const field = /[가-힣]/.test(q) ? "ko" : /[a-z]/i.test(q) ? "en" : "ja";
  const key = field === "ko" ? koKey(q) : field === "en" ? enKey(q) : jaKey(q);
  if (!key) return [];

  let pool = getIndex();
  const city = cityCode ? cityByCode.get(cityCode) : undefined;
  if (city) {
    // 고른 시구정촌의 동네와 역. 경계 근처 역도 쓰도록 중심에서 6km까지 넣는다
    pool = [...(await townsOf(city).catch(() => [])), ...pool.filter((e) => e.p.kind === "station" && (e.p.city === city.code || distanceKm(e.p, city) < 6))];
  } else if (pref) pool = pool.filter((e) => e.p.pref === pref);

  const major = new Set([13, 27, 40]);
  return pool
    .map((e) => ({ e, s: score(e[field], key) }))
    .filter((x) => x.s > 0)
    .map((x) => ({ p: x.e.p, s: x.s + (x.e.p.ko ? 3 : 0) + (x.e.p.kind === "city" ? 2 : 0) + (major.has(x.e.p.pref) ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || a.p.ja.length - b.p.ja.length)
    .slice(0, 12)
    .map((x) => x.p);
}

export function nearStations(at: { lat: number; lng: number }, radius: number): NearStation[] {
  const seen = new Set<string>();
  return stations
    .filter((s) => Math.abs(s.lat - at.lat) < 0.1 && Math.abs(s.lng - at.lng) < 0.13)
    .map((s) => ({ ja: s.ja, ko: s.ko, lat: s.lat, lng: s.lng, km: distanceKm(at, s) }))
    .filter((s) => s.km <= radius)
    .sort((a, b) => a.km - b.km || (a.ko ? -1 : 1))
    .filter((s) => !seen.has(s.ja) && seen.add(s.ja));
}

export function placeAt(at: { lat: number; lng: number }): Place {
  let best: Entry | null = null, d = Infinity;
  for (const e of getIndex()) {
    if (e.p.kind !== "station") continue;
    const k = distanceKm(at, e.p);
    if (k < d) { d = k; best = e; }
  }
  return best!.p;
}
export const citiesOf = (pref: number) => cities.filter((c) => c.pref === pref).map((c) => ({ code: c.code, ko: c.ko, ja: c.ja, lat: c.lat, lng: c.lng }));
