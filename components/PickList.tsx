"use client";

import { useId, useRef, useState } from "react";

const SIZES = [10, 30, 50];
type Item = { id: string };
type Props<T extends Item> = {
  title: string; unit?: string; order?: string; items: T[]; picked?: string[]; onPick?: (ids: string[]) => void; onClear?: () => void;
  name: (t: T) => React.ReactNode; /** 이름 아래 한 줄 */ sub: (t: T) => React.ReactNode; /** 크게 보일 금액 */ cost?: (t: T) => React.ReactNode; /** 오른쪽 그림 */ pic?: (t: T) => React.ReactNode; children: (t: T) => React.ReactNode; intro?: React.ReactNode; empty: React.ReactNode;
};

/** 10·30·50개씩 나눠 보는 목록. onPick을 주면 체크해서 영수증에 넣을 수 있다 */
export default function PickList<T extends Item>({ title, unit = "곳", order = "가까운 순", items, picked = [], onPick, onClear, name, sub, cost, pic, children, intro, empty }: Props<T>) {
  const [size, setSize] = useState(SIZES[0]);
  const [page, setPage] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const id = useId();
  const pages = Math.max(1, Math.ceil(items.length / size));
  const at = Math.min(page, pages - 1);
  const go = (n: number) => { setPage(n); top.current?.scrollIntoView(); };
  return (
    <>
      <div className="listhead" ref={top}>
        <h2>{title}</h2>
        {items.length > 0 && <label htmlFor={id}><span className="sr">한 번에 볼 개수</span>
          <select id={id} value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}>
            {SIZES.map((n) => <option key={n} value={n}>{n}개씩</option>)}
          </select>
        </label>}
      </div>
      {intro}
      {items.length === 0 ? empty : (
        <>
          <p className="count" aria-live="polite">{order} {items.length}{unit}{pages > 1 && ` 중 ${at * size + 1}~${Math.min(items.length, (at + 1) * size)}번째`}
            {picked.length > 0 && <> · <b>{picked.length}{unit} 체크</b> <button type="button" className="txt" onClick={onClear}>모두 해제</button></>}</p>
          <ul className="rooms">
            {items.slice(at * size, (at + 1) * size).map((t) => {
              const on = picked.includes(t.id);
              return (
                <li key={t.id} className={on ? "on" : undefined}>
                  <h3>{onPick ? <label><input type="checkbox" checked={on} onChange={() => onPick(on ? picked.filter((x) => x !== t.id) : [...picked, t.id])} /><span>{name(t)}</span></label> : name(t)}</h3>
                  <p className="sub1">{sub(t)}</p>
                  {cost && <p className="cost">{cost(t)}</p>}
                  {pic && <div className="pic">{pic(t)}</div>}
                  {children(t)}
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <div className="pager">
              <button type="button" disabled={at === 0} onClick={() => go(at - 1)}>이전</button>
              <span>{at + 1} / {pages}</span>
              <button type="button" disabled={at === pages - 1} onClick={() => go(at + 1)}>다음</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
