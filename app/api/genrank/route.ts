import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { answersOf, weeksOf } from "@/lib/ask";
import { getAsk, getPairs } from "@/lib/genrank";
import { lastOf } from "@/lib/pair";

export const dynamic = "force-dynamic";
/** 화면의 "다시 불러오기"가 부른다. 새 답을 받았으면 저장된 화면도 새로 만든다. 답의 원문이나 키는 내보내지 않는다 */
export async function GET() {
  const [ask, pairs] = await Promise.all([getAsk(), getPairs()]);
  const message = ask.message ?? pairs.message;
  if (!message) revalidatePath("/", "layout");
  return NextResponse.json({
    ok: !message, message, ko: ask.data ? weeksOf(answersOf(ask.data, "agency")).at(-1) ?? null : null, ja: pairs.data ? lastOf(pairs.data, "ja") : null,
  }, { status: message ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
