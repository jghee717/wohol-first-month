import type { MetadataRoute } from "next";
import { CITIES } from "@/data/costs";
import { named, withPage } from "@/lib/agency";
import { QUESTIONS } from "@/lib/ask";
import { getAsk } from "@/lib/genrank";
import { PAIRS } from "@/lib/pair";
import { PLANS, siteUrl } from "@/lib/plans";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await getAsk();
  const paths = ["", "/sources", "/room", ...QUESTIONS.map((q) => `/ask/${q.id}`), ...PAIRS.map((p) => `/ask/${p.page}`), ...(data ? withPage(named(data)).map((x) => `/agency/${encodeURIComponent(x.slug)}`) : []), ...CITIES.flatMap((c) => [`/${c.slug}`, ...PLANS.map((p) => `/${c.slug}/${p.slug}`)])];
  return paths.map((p) => ({ url: `${siteUrl()}${p}`, changeFrequency: "weekly" }));
}
