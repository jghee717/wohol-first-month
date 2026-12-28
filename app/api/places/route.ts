import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/lib/places";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const pref = Number(p.get("pref")) || undefined;
  const city = /^\d{6}$/.test(p.get("city") ?? "") ? p.get("city")! : undefined;
  try {
    const places = await searchPlaces(p.get("q") ?? "", pref, city);
    return NextResponse.json({ places }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "주소 검색 서버가 응답하지 않아요." }, { status: 502 });
  }
}
