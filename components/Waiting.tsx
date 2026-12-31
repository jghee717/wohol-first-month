"use client";

import { useEffect, useState } from "react";
import { SLOW } from "@/lib/fail";

/** 불러오는 동안의 안내. 오래 걸리면 말을 바꾼다 */
export default function Waiting({ text, slow }: { text: string; slow: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), SLOW); return () => clearTimeout(t); }, []);
  return <p className="empty" role="status">{late ? slow : text}</p>;
}
