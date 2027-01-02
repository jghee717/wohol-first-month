"use client";

import { useEffect, useRef, useState } from "react";
import { aheadOf, axesOf, box, focal, HEIGHT, lookAt, roomOf, tiles, trace, type Ahead, type Axes, type Cam, type Point, type Room } from "@/lib/floor";
import { km, sign, won } from "@/lib/format";
import { tearKo } from "@/lib/days";
import { mats, pyeong } from "@/lib/tatami";

const RED = "#c8201a", INK = "#111", PAPER = "#fff", TINT = "#f8e6e3", RULE = "#dfc0bb";
/** 다다미 한 장이 떨어지는 시간과 다음 장까지의 사이(초) */
const DROP = .18, GAP = .07;
/** 한 사람이 깔고 자는 이불. 크기를 가늠하는 데 쓴다 */
const BED = { wide: 1, deep: 2 };
const START = { yaw: 0, down: 45 };
/** 그린 바닥은 방문에서 몇 걸음 물러나 내려다본다(m). 그래야 네 벽이 다 보인다 */
const DRAWN = { back: .8, up: 2.3 };
const yen = (n: number) => `${n.toLocaleString("ko-KR")}엔`;

type Scene = { axes: Axes; ahead: Ahead; cam: Cam; size: number; /** 깔기 시작한 지 몇 초. 아직 안 깔았으면 null */ since: number | null; /** 카메라 대신 그린 바닥 */ drawn: boolean; /** 내 발끝에서 방문까지의 거리(m) */ back: number; /** A4 종이를 겹쳐 본다 */ paper: boolean };
/** 방을 그리고, 바닥에 닿은 다다미가 몇 장인지 돌려준다 */
function paint(g: CanvasRenderingContext2D, s: Scene) {
  const { cam, ahead, axes } = s, { wide, deep } = roomOf(s.size);
  const draw = (shape: Point[], o: { fill?: string; line?: string; width?: number; lift?: number; dash?: number[] }) => {
    const p = trace(shape.map(([u, v]): Point => [u, v + s.back]), ahead, axes, cam, o.lift);
    if (p.length < 2) return;
    g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.setLineDash(o.dash ?? []);
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.width ?? 1; g.lineJoin = "round"; g.stroke(); }
  };
  /** 바닥의 한 점 위에 글씨를 쓴다 */
  const write = (at: Point, text: string) => {
    const [u, v] = [at[0], at[1] + s.back], [p] = trace([[u, v], [u + .01, v], [u, v + .01]], ahead, axes, cam);
    if (!p || p[0] < 30 || p[0] > cam.w - 30 || p[1] < 20 || p[1] > cam.h - 12) return;
    g.font = "700 15px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.setLineDash([]);
    g.lineWidth = 5; g.strokeStyle = PAPER; g.strokeText(text, p[0], p[1]); g.fillStyle = INK; g.fillText(text, p[0], p[1]);
  };
  if (s.drawn) {
    g.fillStyle = PAPER; g.fillRect(0, 0, cam.w, cam.h);
    draw(box(-60, 60, -60, 60), { fill: TINT });
    for (let i = -8; i <= 8; i++) { draw([[i, -4], [i, 12]], { line: RULE }); draw([[-8, i + 4], [8, i + 4]], { line: RULE }); }
  }
  const sheet = box(-.105, .105, .9, 1.197);
  if (s.paper) { draw(sheet, { fill: "rgb(255 255 255/.25)", line: PAPER, width: 7 }); draw(sheet, { line: RED, width: 3 }); return 0; }
  const room = box(-wide / 2, wide / 2, 0, deep);
  let laid = 0;
  if (s.since === null) draw(room, { line: RED, width: 3, dash: [10, 8] });
  else {
    const all = tiles(s.size);
    all.forEach((t, i) => {
      const k = Math.min(1, (s.since! - i * GAP) / DROP);
      if (k <= 0) return;
      if (k === 1) laid++;
      draw(t, { fill: `rgb(255 250 246/${(.62 * k).toFixed(2)})`, line: RED, width: 1.5, lift: (1 - k) * .3 });
    });
    if (laid === all.length) {
      draw(room, { line: RED, width: 4 });
      if (wide > BED.wide + .1 && deep > BED.deep + .1) {
        const u = -wide / 2 + .06, v = deep - BED.deep - .06;
        draw(box(u, u + BED.wide, v, v + BED.deep), { fill: s.drawn ? PAPER : "rgb(255 255 255/.86)", line: INK, width: 2 });
        draw(box(u + .2, u + .8, v + BED.deep - .42, v + BED.deep - .1), { fill: TINT, line: INK, width: 1.5 });
        draw([[u, v + 1.35], [u + BED.wide, v + 1.35]], { line: INK, width: 1.5 });
      }
      write([0, .02], `약 ${wide.toFixed(1)}m`); write([wide / 2, deep / 2], `약 ${deep.toFixed(1)}m`);
    }
  }
  return laid;
}

/** AI가 추천한 회사의 방을 실제 크기로 내 방 바닥에 깐다. 카메라와 기울기 센서만 쓰고, 영상은 이 기기 밖으로 보내지 않는다. 카메라가 없으면 그린 바닥에 깐다 */
export default function Floor({ rooms, start, place, krw, fx, onPick, onClose }: {
  rooms: Room[]; /** 처음에 깔 방 */ start?: string; place: string; /** 들고 갈 돈. 정하지 않았으면 null */ krw: number | null; fx: number; onPick?: (id: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false), [busy, setBusy] = useState(false);
  const [why, setWhy] = useState("");
  const [at, setAt] = useState(() => Math.max(0, rooms.findIndex((r) => r.id === start)));
  const [laid, setLaid] = useState(true), [fit, setFit] = useState(false), [tall, setTall] = useState(HEIGHT.usual);
  const [sent, setSent] = useState("");
  const room = rooms[Math.min(at, rooms.length - 1)], n = mats(room.size);
  const axes = useRef<Axes>(lookAt(START.yaw, START.down)), ahead = useRef<Ahead | null>(aheadOf(lookAt(START.yaw, START.down))), from = useRef(0), landed = useRef(0), stream = useRef<MediaStream | null>(null);
  const look = useRef({ ...START }), finger = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    from.current = performance.now();
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  function lay() { ahead.current = aheadOf(axes.current); from.current = performance.now(); landed.current = 0; setLaid(true); }
  function draw(reason: string) {
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    look.current = { ...START }; axes.current = lookAt(START.yaw, START.down);
    setWhy(reason); setLive(false); setBusy(false); setFit(false); lay();
  }
  async function camera() {
    setWhy(""); setBusy(true);
    let felt = false;
    const feel = (e: DeviceOrientationEvent) => { if (e.beta !== null) felt = true; };
    const wait = async (ms: number) => { for (let t = 0; t < ms && !felt; t += 100) await new Promise((r) => setTimeout(r, 100)); return felt; };
    const stop = (reason: string) => { window.removeEventListener("deviceorientation", feel); draw(reason); };
    window.addEventListener("deviceorientation", feel);
    // 아이폰은 기울기를 쓰기 전에 한 번 묻는다. 누른 직후에만 물을 수 있어서 카메라보다 먼저 부른다
    const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission;
    if (ask && (await ask.call(window.DeviceOrientationEvent).catch(() => "denied")) !== "granted" && !(await wait(600))) return stop("기울기를 허용하지 않아서 그린 바닥에 깔았어요.");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, resizeMode: { ideal: "none" } } as MediaTrackConstraints });
    } catch (e) {
      return stop((e as Error).name === "NotAllowedError" ? "카메라를 허용하지 않아서 그린 바닥에 깔았어요. 브라우저 설정에서 이 사이트의 카메라를 허용하면 내 방이 보여요." : "카메라를 켜지 못해서 그린 바닥에 깔았어요.");
    }
    if (!(await wait(1500))) return stop("이 기기는 기울기를 알려 주지 않아서 그린 바닥에 깔았어요.");
    window.removeEventListener("deviceorientation", feel);
    setLaid(false); ahead.current = null; setBusy(false); setLive(true);
    video.current!.srcObject = stream.current;
  }
  useEffect(() => {
    if (!live) return;
    video.current?.play().catch(() => {});
    let felt = false;
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const now = axesOf({ alpha: e.alpha ?? 0, beta: e.beta, gamma: e.gamma }, screen.orientation?.angle ?? 0);
      // 첫 값은 그대로 쓰고, 그다음부터는 손떨림을 줄이려고 앞의 값과 섞는다
      if (!felt) { felt = true; axes.current = now; return; }
      axes.current = axes.current.map((a, i) => { const m = a.map((v, j) => v * .6 + now[i][j] * .4), s = Math.hypot(...m) || 1; return m.map((v) => v / s); }) as unknown as Axes;
    };
    window.addEventListener("deviceorientation", tilt);
    return () => window.removeEventListener("deviceorientation", tilt);
  }, [live]);

  const scene = (w: number, h: number): Scene => {
    const v = video.current, seen = live && v?.videoWidth;
    return { axes: axes.current, ahead: ahead.current ?? aheadOf(axes.current), size: room.size, drawn: !live, back: live ? 0 : DRAWN.back, paper: fit,
      cam: { w, h, up: live ? tall : DRAWN.up, f: seen ? focal(w, h, v!.videoWidth, v!.videoHeight) : focal(w, h) }, since: laid ? (performance.now() - from.current) / 1000 : null };
  };
  useEffect(() => {
    const c = canvas.current!, g = c.getContext("2d")!;
    let raf = 0;
    const step = () => {
      const k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
      if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
      const s = scene(w, h);
      if (s.since !== null && matchMedia("(prefers-reduced-motion: reduce)").matches) s.since = 99;
      const down = paint(g, s);
      if (down > landed.current) { landed.current = down; navigator.vibrate?.(7); }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  });

  /** 지금 화면을 사진 한 장으로 만들어 보낸다. 보내기를 누르기 전에는 어디로도 나가지 않는다 */
  async function photo() {
    const c = canvas.current!, v = video.current, W = c.width, H = c.height, u = W / 390, foot = Math.round(112 * u), line = W - 36 * u;
    const out = Object.assign(document.createElement("canvas"), { width: W, height: H + foot }), g = out.getContext("2d")!;
    if (live && v?.videoWidth) { const k = Math.max(W / v.videoWidth, H / v.videoHeight); g.drawImage(v, (W - v.videoWidth * k) / 2, (H - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k); }
    g.drawImage(c, 0, 0);
    const face = getComputedStyle(dialog.current!.querySelector("h2")!).fontFamily;
    g.fillStyle = PAPER; g.fillRect(0, H, W, foot); g.fillStyle = INK; g.textBaseline = "alphabetic";
    g.font = `400 ${26 * u}px ${face}`; g.fillText(`${place} 월 ${yen(room.rent)}부터, 다다미 ${n}장`, 18 * u, H + 40 * u, line);
    g.font = `400 ${14 * u}px system-ui, sans-serif`; g.fillText(`${live ? "내 방 바닥에 깔아 본 크기 (어림)" : "이불 한 채를 깐 모습"}, ${room.size}㎡`, 18 * u, H + 68 * u, line); g.fillText("wohol-first-month.vercel.app/room", 18 * u, H + 90 * u, line);
    const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", .9));
    if (!blob) { setSent("사진을 만들지 못했어요."); return; }
    const file = new File([blob], "wohol-room.jpg", { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${place}에서 월 ${yen(room.rent)}부터 하는 방이에요. 다다미 ${n}장 크기예요. ${new URL("/room", location.origin).href}` }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setSent("사진을 저장했어요.");
  }
  const go = (i: number) => { setAt(i); setSent(""); if (laid) { from.current = performance.now(); landed.current = 0; } };
  const drag = (e: React.PointerEvent) => {
    if (!finger.current || live) return;
    const l = look.current;
    l.yaw -= (e.clientX - finger.current.x) * .22; l.down = Math.min(82, Math.max(8, l.down - (e.clientY - finger.current.y) * .18));
    finger.current = { x: e.clientX, y: e.clientY }; axes.current = lookAt(l.yaw, l.down);
  };

  return (
    <dialog ref={dialog} className="floor" aria-labelledby="floor-title" onClose={onClose} data-mode={live ? "live" : "drawn"}>
      <div className="stage">
        <video ref={video} playsInline muted autoPlay hidden={!live} />
        <canvas ref={canvas} role="img" aria-label={`${place} ${room.name}의 가장 작은 방 ${room.size}㎡를 바닥에 깐 그림. 다다미 ${n}장 크기`}
          onPointerDown={(e) => { finger.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={drag} onPointerUp={() => { finger.current = null; }} onPointerCancel={() => { finger.current = null; }} />
        <p className="tell">{live ? (fit ? "바닥에 A4 종이를 놓고 네모와 크기를 맞추세요" : laid ? "제자리에서 휴대폰을 돌려 보세요" : "방문 앞에 섰다고 생각하고 바닥을 비추세요") : "끌어서 둘러보세요. 한 칸은 1m예요"}</p>
        <button type="button" className="shut" onClick={() => dialog.current?.close()}>닫기</button>
      </div>
      <div className="ticket">
        {live && !laid ? <>
          <h2 id="floor-title">{place} 월 {yen(room.rent)}부터</h2>
          <p>빨간 점선이 이 집에서 가장 작은 방이에요. 다다미 {n}장, {room.size}㎡이고 발끝이 방문이에요. 넓이만 맞춘 어림이에요.</p>
          <button type="button" className="main" onClick={lay}>여기에 깔기</button>
        </> : fit ? <>
          <h2 id="floor-title">크기 맞추기</h2>
          <label className="tall">휴대폰을 든 높이 <b>{Math.round(tall * 100)}cm</b><input type="range" min={HEIGHT.lo} max={HEIGHT.hi} step={.02} value={tall} onChange={(e) => setTall(Number(e.target.value))} /></label>
          <p className="under">화면의 네모는 A4 종이 크기예요. 바닥에 놓은 종이보다 네모가 크면 왼쪽으로, 작으면 오른쪽으로 미세요.</p>
          <button type="button" className="main" onClick={() => setFit(false)}>다 맞췄어요</button>
        </> : <>
          {why && <p className="why" role="status">{why}</p>}
          <h2 id="floor-title">다다미 {n}장 <small>{room.size}㎡, {pyeong(room.size)}평</small></h2>
          {!live && <p className="room"><span>{room.st} 근처 {room.by}</span>{room.km > .05 && <small>고른 곳에서 {km(room.km)}</small>}</p>}
          <p className="bill2"><span>월 <b>{yen(room.rent)}</b>부터 {!live && <small>({sign(room.rent * fx)})</small>}</span><span>첫 달 <b>{won({ lo: room.need, hi: room.need })}</b></span></p>
          {krw !== null && !live && <p className="room"><span>{Math.round(krw / 10_000)}만 원을 들고 가면 {tearKo(room.day)}{room.day === null ? " 버텨요" : "에 비어요"}</span></p>}
          {rooms.length > 1 && <label className="mats"><span>좁은 방</span><input type="range" min={0} max={rooms.length - 1} value={at} aria-label="다다미 장수" aria-valuetext={`다다미 ${n}장, 월 ${yen(room.rent)}`} onChange={(e) => go(Number(e.target.value))} /><span>넓은 방</span></label>}
          {!live && <button type="button" className="main cam coarse" disabled={busy} onClick={camera}>{busy ? "카메라를 켜는 중" : why ? "카메라 다시 켜기" : "카메라로 내 방 바닥에 깔기"}</button>}
          {!live && <p className="fine">휴대폰으로 wohol-first-month.vercel.app/room 을 열면 카메라로 내 방 바닥에 깔 수 있어요.</p>}
          <div className="acts">
            {onPick && <button type="button" className={live ? "main" : "main line"} onClick={() => { onPick(room.id); dialog.current?.close(); }}>이 집으로 계산</button>}
            {!onPick && <a className={live ? "main" : "main line"} href={room.url} target="_blank" rel="noopener noreferrer">집 페이지</a>}
            <button type="button" className="main line" onClick={photo}>사진 보내기</button>
          </div>
          {live && <p className="more2"><button type="button" className="txt" onClick={lay}>다시 깔기</button><button type="button" className="txt" onClick={() => setFit(true)}>A4로 크기 맞추기</button></p>}
          {sent && <p className="under" role="status">{sent}</p>}
          {!live && <p className="under"><span className="coarse">카메라 화면은 이 기기 밖으로 나가지 않아요. </span>그 집에서 가장 작은 방의 넓이만 맞춘 어림이라, 모양은 도면에서 확인하세요. {room.one && "원룸은 부엌과 욕실까지 합친 넓이예요. "}이불은 100×200cm예요.</p>}
        </>}
      </div>
    </dialog>
  );
}
