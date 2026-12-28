"use client";

import { useState } from "react";

export default function CopyButton({ text, label, className = "more" }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<{ text: string; ok: boolean } | null>(null);
  const now = state?.text === text ? state : null;
  return (
    <>
      <button type="button" className={className} onClick={() => navigator.clipboard.writeText(text).then(() => setState({ text, ok: true }), () => setState({ text, ok: false }))}>
        {now?.ok ? "복사했어요" : label}
      </button>
      {now && !now.ok && <textarea readOnly rows={5} value={text} aria-label="복사할 글" onFocus={(e) => e.target.select()} />}
    </>
  );
}
