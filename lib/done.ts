import { useMemo, useSyncExternalStore } from "react";

/** 끝낸 할 일과 챙긴 서류. 맨 위 남은 날 옆과 할 일 메뉴가 같은 목록을 본다. 이 기기에만 저장한다 */
const KEY = "wohol.todo", EVENT = "wohol:todo";
let memory = "[]";
const read = () => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
const listen = (f: () => void) => { window.addEventListener(EVENT, f); window.addEventListener("storage", f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener("storage", f); }; };
export function parseDone(text: string): string[] {
  try { const v = JSON.parse(text); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export function useDone(): [string[], (id: string) => void] {
  const text = useSyncExternalStore(listen, read, () => "[]");
  const done = useMemo(() => parseDone(text), [text]);
  return [done, (id) => {
    memory = JSON.stringify(done.includes(id) ? done.filter((x) => x !== id) : [...done, id]);
    try { localStorage.setItem(KEY, memory); } catch { /* 저장이 막혀 있으면 이번에만 쓴다 */ }
    window.dispatchEvent(new Event(EVENT));
  }];
}
