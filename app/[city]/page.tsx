import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomeView from "@/components/HomeView";
import { CITIES } from "@/data/costs";
import { describe } from "@/lib/describe";
import { findPage } from "@/lib/plans";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => CITIES.map((c) => ({ city: c.slug }));
type P = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { city } = await params;
  const page = findPage(city);
  if (!page) return {};
  const d = await describe(page);
  return { title: d.title, description: d.description, alternates: { canonical: `/${city}` }, openGraph: { title: d.title, description: d.description, url: `/${city}` } };
}
export default async function Page({ params }: P) {
  const page = findPage((await params).city);
  if (!page) notFound();
  const d = await describe(page);
  return <HomeView inputs={page.inputs} title={d.h1} lead={d.lead} full />;
}
