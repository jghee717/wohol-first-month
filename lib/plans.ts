import { DEFAULTS, type Inputs } from "./calc";
import { CITIES } from "@/data/costs";
import prefs from "@/data/prefs.json";
import type { Place } from "./types";

export const PLANS = [
  { slug: "sharehouse", ko: "쉐어하우스", input: { housing: "share" } },
  { slug: "oneroom", ko: "원룸", input: { housing: "oneroom" } },
] as const satisfies readonly { slug: string; ko: string; input: Partial<Inputs> }[];

export function findPage(city: string, plan?: string) {
  const c = CITIES.find((x) => x.slug === city);
  const p = plan ? PLANS.find((x) => x.slug === plan) : undefined;
  if (!c || (plan && !p)) return null;
  const inputs: Inputs = { ...DEFAULTS, pref: c.pref, ...p?.input };
  return { city: c, plan: p, inputs };
}
export function startPlace(pref: number): Place {
  const p = prefs[pref - 1];
  return { kind: "city", ja: p.ja, ko: p.ko, en: p.en, pref, city: null, area: "일본", lat: p.lat, lng: p.lng };
}
export const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
