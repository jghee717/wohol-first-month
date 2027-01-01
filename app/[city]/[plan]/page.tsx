import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomeView from "@/components/HomeView";
import { CITIES } from "@/data/costs";
import { describe } from "@/lib/describe";
import { PLANS, findPage } from "@/lib/plans";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => CITIES.flatMap((c) => PLANS.map((p) => ({ city: c.slug, plan: p.slug })));
type P = { params: Promise<{ city: string; plan: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { city, plan } = await params;
  const page = findPage(city, plan);
  if (!page) return {};
  const d = await describe(page);
  const url = `/${city}/${plan}`;
  return { title: d.title, description: d.description, alternates: { canonical: url }, openGraph: { title: d.title, description: d.description, url } };
}
export default async function Page({ params }: P) {
  const { city, plan } = await params;
  const page = findPage(city, plan);
  if (!page) notFound();
  const d = await describe(page);
  return <HomeView inputs={page.inputs} title={d.h1} lead={d.lead} full />;
}
