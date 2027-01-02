// 휴대폰을 기울인 각도로, 바닥의 한 점이 화면 어디에 보이는지 계산한다.
// 카메라가 바닥에서 떨어진 높이와 렌즈가 보는 각도를 알면, 내려다보는 각도만으로 바닥까지의 거리가 정해진다.
// 그래서 자 없이도 일본 방 한 칸을 내 방 바닥에 실제 크기로 그릴 수 있다.
import { mats } from "./tatami";
import type { Home } from "./types";

type V3 = [number, number, number];
export type Point = [number, number];
/** 휴대폰의 기울기(도). 브라우저의 deviceorientation이 주는 값 그대로다 */
export type Tilt = { alpha: number; beta: number; gamma: number };
/** 화면의 오른쪽, 위, 나를 향하는 쪽이 세상의 어느 방향인지. 세상은 [동, 북, 하늘] */
export type Axes = [V3, V3, V3];
/** f는 화면 픽셀로 나타낸 초점 거리, up은 바닥에서 카메라까지의 높이(m) */
export type Cam = { w: number; h: number; f: number; up: number };
/** 방을 깔 때 바라보던 쪽. 길이가 1인 방향 */
export type Ahead = { x: number; y: number };

const RAD = Math.PI / 180, NEAR = .05;
/** 휴대폰 기본 카메라가 긴 쪽으로 보는 각도. 기종마다 60~72도라 가운데로 잡고, A4 종이로 맞출 수 있게 했다 */
export const LENS = 65;
/** 서서 휴대폰을 든 높이. 사람마다 달라 화면에서 바꿀 수 있다 */
export const HEIGHT = { lo: .9, usual: 1.4, hi: 1.8 };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a: V3, p: number, b: V3, q: number): V3 => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];

/** W3C Device Orientation의 차례(Z, X, Y)로 돌린다. turn은 화면을 옆으로 눕힌 각도 */
export function axesOf({ alpha, beta, gamma }: Tilt, turn = 0): Axes {
  const [cz, sz, cx, sx, cy, sy] = [alpha, beta, gamma].flatMap((d) => [Math.cos(d * RAD), Math.sin(d * RAD)]);
  const x: V3 = [cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy], y: V3 = [-sz * cx, cz * cx, sx], z: V3 = [cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy];
  const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  return [mix(x, c, y, -s), mix(x, s, y, c), z];
}
/** 끌어서 둘러볼 때의 각도. down은 아래로 내려다본 만큼 */
export const lookAt = (yaw: number, down: number): Axes => axesOf({ alpha: -yaw, beta: 90 - down, gamma: 0 });
/** 바라보는 쪽. 바닥을 똑바로 내려다볼 때도 정해지도록 화면 위쪽 방향을 함께 쓴다 */
export function aheadOf([, up, back]: Axes): Ahead {
  const x = up[0] - back[0], y = up[1] - back[1], n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}
/** 영상을 화면에 꽉 채웠을 때의 초점 거리. vw, vh는 영상의 크기 */
export const focal = (w: number, h: number, vw = w, vh = h) => (Math.max(vw, vh) * Math.max(w / vw, h / vh)) / 2 / Math.tan((LENS / 2) * RAD);

/** 바닥에 그린 도형을 화면 좌표로 옮긴다. 점은 [오른쪽, 앞](m)이고 내 발밑이 0이다. 카메라 뒤로 넘어간 부분은 잘라 낸다 */
export function trace(shape: Point[], ahead: Ahead, axes: Axes, cam: Cam, lift = 0): Point[] {
  const p = shape.map(([u, v]): V3 => {
    const world: V3 = [u * ahead.y + v * ahead.x, v * ahead.y - u * ahead.x, lift - cam.up];
    return [dot(axes[0], world), dot(axes[1], world), dot(axes[2], world)];
  });
  const seen: V3[] = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], ina = a[2] < -NEAR, inb = b[2] < -NEAR;
    if (ina) seen.push(a);
    if (ina !== inb) { const t = (-NEAR - a[2]) / (b[2] - a[2]); seen.push(mix(a, 1 - t, b, t)); }
  });
  return seen.map(([x, y, z]) => [cam.w / 2 - (cam.f * x) / z, cam.h / 2 + (cam.f * y) / z]);
}

/** 업체는 넓이만 적어 둔 곳이 많아서, 가로세로를 4:5로 잡고 넓이만 맞춘다 */
export function roomOf(size: number) { const wide = Math.sqrt(size * .8); return { wide, deep: size / wide }; }
/** 네모 하나의 네 꼭짓점 */
export const box = (u0: number, u1: number, v0: number, v1: number): Point[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** 방을 다다미(0.9m × 1.8m)로 채운다. 벽에 닿는 장은 잘라 넣고, 한 줄씩 어긋나게 놓는다 */
export function tiles(size: number): Point[][] {
  const { wide, deep } = roomOf(size), out: Point[][] = [];
  for (let c = 0; c * .9 < wide - .01; c++) for (let v = c % 2 ? -.9 : 0; v < deep - .01; v += 1.8) {
    const u0 = c * .9 - wide / 2, v0 = Math.max(0, v), v1 = Math.min(deep, v + 1.8);
    if (v1 - v0 > .01) out.push(box(u0, Math.min(wide / 2, u0 + .9), v0, v1));
  }
  return out.sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0]);
}

/** 바닥에 깔아 볼 방. size와 rent는 그 집에서 가장 작은 방과 가장 싼 방, km는 고른 곳에서 떨어진 거리, need는 그 집에서 첫 달에 드는 돈, day는 들고 간 돈이 떨어지는 날 */
export type Room = { id: string; name: string; url: string; by: string; size: number; rent: number; st: string; km: number; need: number; day: number | null; /** 부엌과 욕실까지 합친 넓이로 적는 원룸 */ one: boolean };
export type Stay = { need: number; day: number | null };
export const roomFrom = (h: Home, km: number, s: Stay): Room | null => (h.size ? { id: h.id, name: h.ko ?? h.name, url: h.url, by: h.by, size: h.size[0], rent: h.rent[0], st: h.st, km, one: h.type === "oneroom", ...s } : null);
/** 다다미 장수마다 월세가 가장 싼 집 하나씩, 좁은 방부터. 한 장씩 넓히며 며칠이 줄어드는지 견준다 */
export function ladder(rooms: Room[], most = 20): Room[] {
  const best = new Map<number, Room>();
  for (const r of rooms) { const n = mats(r.size), b = best.get(n); if (n <= most && (!b || r.rent < b.rent)) best.set(n, r); }
  return [...best].sort((a, b) => a[0] - b[0]).map(([, r]) => r);
}
/** 비스듬히 내려다본 방을 그릴 꼭짓점들. 카메라로 깔 때와 같은 계산이라 크기 비율이 실제와 같다. 네 벽이 w × h 안에 꽉 차게 맞춘다. 이불은 100×200cm */
export function sketch(size: number, w: number, h: number, down = 46) {
  const { wide, deep } = roomOf(size), axes = lookAt(0, down), ahead = aheadOf(axes);
  const up = wide * 1.5, gap = up / Math.tan(down * RAD) - deep * .5, pad = w / 50;
  const flat = (s: Point[]) => trace(s.map(([u, v]): Point => [u, v + gap]), ahead, axes, { w: 0, h: 0, f: 1, up });
  const wall = box(-wide / 2, wide / 2, 0, deep), [xs, ys] = [0, 1].map((i) => flat(wall).map((p) => p[i]));
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], f = Math.min((w - pad * 2) / (r - l), (h - pad * 2) / (b - t));
  const at = (s: Point[]) => flat(s).map(([x, y]) => `${Math.round(w / 2 + f * (x - (l + r) / 2))} ${Math.round(h / 2 + f * (y - (t + b) / 2))}`).join(" ");
  const u = -wide / 2 + .06, v = deep - 2.06;
  return { mats: tiles(size).map(at), wall: at(wall),
    bed: wide > 1.1 && deep > 2.1 ? { body: at(box(u, u + 1, v, v + 2)), pillow: at(box(u + .2, u + .8, v + 1.58, v + 1.9)), fold: at([[u, v + 1.35], [u + 1, v + 1.35]]) } : null };
}
