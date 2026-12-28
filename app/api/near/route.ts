import { NextRequest, NextResponse } from "next/server";
import { nearStations, placeAt } from "@/lib/places";

// 현재 위치 좌표가 주소나 로그에 남지 않도록 본문으로 받고, 저장하지 않는다
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const lat = Number(b?.lat), lng = Number(b?.lng), radius = Math.min(10, Math.max(1, Number(b?.radius) || 1));
  if (!(lat > 20 && lat < 46 && lng > 122 && lng < 154))
    return NextResponse.json({ error: "일본 안의 위치가 아니에요. 검색으로 골라 주세요." }, { status: 400 });
  return NextResponse.json({ stations: nearStations({ lat, lng }, radius), place: b?.resolve ? placeAt({ lat, lng }) : undefined });
}
