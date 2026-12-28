"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main><div className="state"><h1>화면을 불러오지 못했어요</h1><p>잠시 뒤 다시 시도해 주세요.</p><button type="button" className="main" onClick={reset}>다시 시도</button></div></main>;
}
