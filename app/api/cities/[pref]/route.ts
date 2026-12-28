import { NextResponse } from "next/server";
import { citiesOf } from "@/lib/places";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => Array.from({ length: 47 }, (_, i) => ({ pref: String(i + 1) }));

export async function GET(_: Request, { params }: { params: Promise<{ pref: string }> }) {
  return NextResponse.json({ cities: citiesOf(Number((await params).pref)) });
}
