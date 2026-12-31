// 마이크로 소리 크기만 잰다. 소리를 녹음하거나 글로 바꾸거나 보내지 않는다
export type Mic = { stop: () => void };
/** 조용한 곳의 소리보다 이만큼 커야 말하는 것으로 본다 */
const LOUD = 2.4, LEAST = .012;

/** 화면이 그려질 때마다 지난 시간(ms), 소리 크기(0~1), 말하는 중인지를 알려 준다. 허용하지 않았거나 마이크가 없으면 오류를 던진다 */
export async function openMic(on: (dt: number, level: number, loud: boolean) => void): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("no mic");
  // 아이폰은 버튼을 누른 순간에 만들어야 소리를 들을 수 있다
  const ctx = new AudioContext();
  let stream: MediaStream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { void ctx.close(); throw e; }
  await ctx.resume();
  const ear = ctx.createAnalyser(), wave = new Float32Array(1024);
  ear.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(ear);
  let raf = 0, last = 0, floor = .02;
  const step = (t: number) => {
    const dt = last ? Math.min(t - last, 40) : 16; last = t;
    ear.getFloatTimeDomainData(wave);
    const size = Math.sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length);
    // 주변 소음은 조용할 때 빨리, 시끄러울 때 천천히 따라간다
    floor += (size - floor) * (size < floor ? .2 : .002);
    raf = requestAnimationFrame(step);
    on(dt, Math.min(1, size * 6), size > Math.max(LEAST, floor * LOUD));
  };
  raf = requestAnimationFrame(step);
  return { stop: () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); } };
}

/** 기기에 있는 일본어 목소리로 읽어 준다. 목소리가 없으면 false */
export function readAloud(text: string): boolean {
  if (typeof speechSynthesis === "undefined") return false;
  const all = speechSynthesis.getVoices(), voice = all.find((v) => v.lang.replace("_", "-").startsWith("ja"));
  if (all.length && !voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP"; u.rate = .85; if (voice) u.voice = voice;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  return true;
}
