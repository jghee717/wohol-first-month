import { NextRequest, NextResponse } from "next/server";
import { jobsIn } from "@/lib/postings";

export async function GET(req: NextRequest) {
  const pref = Number(req.nextUrl.searchParams.get("pref"));
  if (!Number.isInteger(pref) || pref < 1 || pref > 47) return NextResponse.json({ error: "지역을 골라 주세요." }, { status: 400 });
  return NextResponse.json(await jobsIn(pref), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
