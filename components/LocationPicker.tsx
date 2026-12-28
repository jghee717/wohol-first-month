"use client";

import { useEffect, useId, useRef, useState } from "react";
import prefs from "@/data/prefs.json";
import type { Place } from "@/lib/types";

const KEY = "wohol.place";
const KIND = { station: "역", city: "시구정촌", town: "동네" } as const;
type City = { code: string; ko: string; ja: string; lat: number; lng: number };
const nameOf = (p: Place) => (p.ko ? `${p.ko} (${p.ja})` : p.ja);

/** 마지막에 고른 곳 */
function readLast(): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return p && p.ja && p.pref >= 1 && p.pref <= 47 && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? p : null;
  } catch { return null; }
}

const QUICK = [13, 27, 40, 26, 14, 1];

/** restore는 지난번 위치를 이어서 열지, onDone은 마지막까지 골랐을 때 */
export default function LocationPicker({ place, onPick, restore = true, onDone }: { place: Place; onPick: (p: Place) => void; restore?: boolean; onDone?: () => void }) {
  const id = useId();
  // 고른 곳은 바깥에서 바뀔 수도 있어(목록의 바로가기) 따로 저장하지 않는다
  const pref = place.pref, city = place.city ?? "";
  const [cities, setCities] = useState<City[]>([]);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Place[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "slow" | "error">("idle");
  const [active, setActive] = useState(-1);
  const [geo, setGeo] = useState("");
  const [retry, setRetry] = useState(0);
  const restored = useRef(false);

  function choose(p: Place, save = true) {
    onPick(p); setQ(""); setFound(null); setActive(-1); setState("idle"); setGeo("");
    if (!save) return;
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 저장이 막혀 있으면 이번에만 쓴다 */ }
  }

  // 마지막 위치를 이어서 연다. 도시별 페이지에서는 그 도시를 유지한다
  useEffect(() => {
    if (!restore || restored.current) return;
    restored.current = true;
    // 서버가 그린 첫 화면과 맞춘 뒤에 바꾼다
    queueMicrotask(() => {
      const last = readLast();
      if (last && (location.pathname === "/" || last.pref === place.pref)) choose(last, false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let on = true;
    fetch(`/api/cities/${pref}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => on && setCities(d.cities)).catch(() => on && setCities([]));
    return () => { on = false; };
  }, [pref]);

  useEffect(() => {
    const word = q.trim();
    if (!word) return;
    const ctl = new AbortController();
    let slow: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(async () => {
      setState("loading");
      slow = setTimeout(() => setState("slow"), 2500);
      try {
        const get = async (scope: Record<string, string>) => {
          const r = await fetch(`/api/places?${new URLSearchParams({ q: word, ...scope })}`, { signal: ctl.signal });
          if (!r.ok) throw new Error();
          return (await r.json()).places as Place[];
        };
        // 고른 시구정촌 안에서 먼저 찾고, 없으면 전국에서 찾는다
        let list = city ? await get({ city }) : [];
        if (!list.length) list = await get({});
        setFound(list); setActive(-1); setState("idle");
      } catch { if (!ctl.signal.aborted) setState("error"); }
      finally { clearTimeout(slow); }
    }, 220);
    return () => { clearTimeout(t); clearTimeout(slow); ctl.abort(); };
  }, [q, city, retry]);

  function onPref(n: number) {
    const p = prefs[n - 1];
    choose({ kind: "city", ja: p.ja, ko: p.ko, en: p.en, pref: n, city: null, area: "일본", lat: p.lat, lng: p.lng }, false);
  }
  function onCity(code: string) {
    const c = cities.find((x) => x.code === code);
    if (c) choose({ kind: "city", ja: c.ja, ko: c.ko, en: null, pref, city: c.code, area: prefs[pref - 1].ko, lat: c.lat, lng: c.lng });
    else onPref(pref);
  }
  function locate() {
    if (!navigator.geolocation) return setGeo("이 브라우저는 위치를 지원하지 않아요. 검색으로 골라 주세요.");
    setGeo("위치를 확인하고 있어요.");
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const r = await fetch("/api/near", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, resolve: true }) });
        const d = await r.json();
        if (r.ok) choose(d.place); else setGeo(d.error);
      } catch { setGeo("위치를 확인하지 못했어요. 검색으로 골라 주세요."); }
    }, () => setGeo("위치를 쓰지 않아도 돼요. 아래 검색으로 고를 수 있어요."), { timeout: 8000 });
  }

  const open = q.trim() !== "" && (found !== null || state !== "idle");
  return (
    <div className="where">
      <p className="now"><span>위치</span><strong>{place.ko ?? place.ja}</strong><small>{place.area === "일본" ? place.ja : `${place.area} · ${place.ja}`}</small></p>
      <div className="pair">
        <label>도도부현
          <select value={pref} onChange={(e) => onPref(Number(e.target.value))}>
            {prefs.map((p) => <option key={p.code} value={p.code}>{p.ko} {p.ja}</option>)}
          </select>
        </label>
        <label>시구정촌
          <select value={city} onChange={(e) => onCity(e.target.value)}>
            <option value="">전체</option>
            {cities.map((c) => <option key={c.code} value={c.code}>{c.ko} {c.ja}</option>)}
          </select>
        </label>
      </div>
      <div className="search">
        <label htmlFor={`${id}q`}>동네·역·우편번호</label>
        <input id={`${id}q`} type="search" value={q} autoComplete="off" enterKeyHint="search" placeholder="신주쿠, 新宿, Shinjuku, 160-0022"
          role="combobox" aria-expanded={open} aria-controls={`${id}l`} aria-activedescendant={active >= 0 ? `${id}o${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); if (!e.target.value.trim()) { setFound(null); setState("idle"); } }}
          onKeyDown={(e) => {
            if (!found?.length || e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % found.length); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? found.length : a) - 1); }
            else if (e.key === "Enter") { e.preventDefault(); choose(found[Math.max(0, active)]); onDone?.(); }
            else if (e.key === "Escape") { setQ(""); setFound(null); }
          }} />
        {open && (
          <div className="drop">
            {state === "loading" && !found && <p>찾고 있어요.</p>}
            {state === "slow" && <p>주소 서버가 느려요. 조금만 기다려 주세요.</p>}
            {state === "error" && <p>검색하지 못했어요. <button type="button" onClick={() => setRetry((n) => n + 1)}>다시 시도</button> 위의 목록으로도 고를 수 있어요.</p>}
            {state !== "error" && found && !found.length && <p>찾는 곳이 없어요. 역 이름이나 우편번호 7자리로 찾아보세요.</p>}
            <ul id={`${id}l`} role="listbox" aria-label="검색 결과">
              {state !== "error" && found?.map((p, i) => (
                <li key={`${p.kind}${p.city}${p.ja}${p.lat}`} id={`${id}o${i}`} role="option" aria-selected={i === active} onClick={() => { choose(p); onDone?.(); }}>
                  <b>{nameOf(p)}</b><small>{KIND[p.kind]} · {p.area}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="opts cities" role="group" aria-label="많이 가는 곳">
        {QUICK.map((n) => <button key={n} type="button" aria-pressed={pref === n} onClick={() => onPref(n)}>{prefs[n - 1].ko}</button>)}
      </div>
      <div className="quick">
        <button type="button" onClick={locate}>현재 위치 쓰기</button>
      </div>
      {geo && <p className="under" role="status">{geo}</p>}
    </div>
  );
}
