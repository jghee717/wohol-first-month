"use client";

import { useState } from "react";

/** 휴대폰에서는 보낼 앱을 고르는 창을 열고, 안 되면 주소를 복사한다. 고른 집이나 출국일은 주소에 넣지 않는다 */
export default function ShareButton({ path, text }: { path: string; text: string }) {
  const [state, setState] = useState<"" | "ok" | "fail">("");
  async function send() {
    const url = new URL(path, location.origin).href;
    if (navigator.share) {
      try { await navigator.share({ title: "워홀 첫 달", text, url }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setState("ok"); } catch { setState("fail"); }
  }
  return <>
    <button type="button" className="more" onClick={send}>{state === "ok" ? "주소를 복사했어요" : "이 결과 보내기"}</button>
    {state === "fail" && <p className="under" role="alert">복사하지 못했어요. 이 주소를 보내 주세요: {path}</p>}
  </>;
}
