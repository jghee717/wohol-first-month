"use client";

import { useEffect, useRef } from "react";

/** 휴대폰에서 아래에서 올라오는 창. 브라우저의 dialog라 초점과 뒤로 가려진 화면은 브라우저가 맡는다 */
export default function Sheet({ title, done, onClose, children }: { title: string; done: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={box} className="sheet" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="in">
        <div className="head"><h2>{title}</h2><button type="button" onClick={() => box.current?.close()}>닫기</button></div>
        {children}
        <button type="button" className="main" onClick={() => box.current?.close()}>{done}</button>
      </div>
    </dialog>
  );
}
