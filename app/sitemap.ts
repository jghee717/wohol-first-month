import type { MetadataRoute } from "next";
import { CITIES } from "@/data/costs";
import { QUESTIONS } from "@/lib/ask";
import { PLANS, siteUrl } from "@/lib/plans";
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/sources", ...QUESTIONS.map((q) => `/ask/${q.id}`), ...CITIES.flatMap((c) => [`/${c.slug}`, ...PLANS.map((p) => `/${c.slug}/${p.slug}`)])];
  return paths.map((p) => ({ url: `${siteUrl()}${p}`, changeFrequency: "weekly" }));
}
