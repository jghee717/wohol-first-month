/* eslint-disable @typescript-eslint/no-require-imports */
// 휴대폰 화면을 진짜 크롬에서 재는 검사.
//   npm i --no-save playwright-core && npm run build && npm start   (다른 창에서) npm run test:phone
// 화면 크기 8가지 × 메뉴 6개에서 가로 넘침, 누르는 칸의 높이, 입력 글자 크기, 글자 대비를 재고, 들고 갈 돈을 실제로 끌어 본다.
const { chromium } = require("playwright-core");
const SITE = process.env.SITE || "http://localhost:3000";
const SIZES = [[320, 568], [344, 882], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024]];
const MENUS = ["bill", "home", "study", "work", "agency", "todo"];

/** 화면 안에서 돈다. 보이는 것만 잰다 */
function measure() {
  const lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const rgb = (s) => s.match(/[\d.]+/g).map(Number);
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && +s.opacity > 0 && !e.closest(".sr") && e.checkVisibility(); };
  const behind = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if ((c[3] ?? 1) > .9) return c; } return [255, 255, 255]; };
  const low = [], small = [], tiny = [];
  let ratio = 99, height = 999;
  for (const e of document.querySelectorAll("body *")) {
    if (!shown(e)) continue;
    const s = getComputedStyle(e);
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.disabled) {
      const a = lum(rgb(s.color).slice(0, 3)), b = lum(behind(e).slice(0, 3)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (rgb(s.color)[3] !== 0) { const big = parseFloat(s.fontSize) >= 24; if (!big) ratio = Math.min(ratio, k); if (k < (big ? 3 : 4.5)) low.push(`${e.textContent.trim().slice(0, 14)} ${k.toFixed(2)}`); }
    }
    if (e.matches("button,select,summary,.look a,.dock *:not(svg,svg *)") && !e.closest(".dock button b,.dock button span")) { const h = e.closest("label,button,a,summary,select").getBoundingClientRect().height; height = Math.min(height, h); if (h < 32) small.push(`${e.textContent.trim().slice(0, 14)} ${Math.round(h)}`); }
    if (e.matches("input:not([type=checkbox],[type=range]),select,textarea") && parseFloat(s.fontSize) < 16) tiny.push(e.id || e.tagName);
  }
  return { over: document.documentElement.scrollWidth - innerWidth, low, small, tiny, ratio, height };
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const bad = [];
  let screens = 0, ratio = 99, height = 999;
  // 서버와 폰의 언어가 달라도 같은 화면이어야 한다. 순서나 숫자 모양이 다르면 React가 오류를 낸다
  const lang = async (locale) => {
    const page = await (await browser.newContext({ locale, timezoneId: "Asia/Seoul" })).newPage();
    page.on("pageerror", (e) => bad.push(`${locale} 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
  };
  const one = async ([width, height0]) => {
    const ctx = await browser.newContext({ viewport: { width, height: height0 }, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => bad.push(`${width} 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
    for (const m of MENUS) {
      await page.locator(`#dock-${m}`).click();
      if (m === "work") await page.locator("#jobs .rooms li").first().waitFor();
      await page.waitForTimeout(400);
      const x = await page.evaluate(measure);
      screens++; ratio = Math.min(ratio, x.ratio); height = Math.min(height, x.height);
      for (const k of ["low", "small", "tiny"]) if (x[k].length) bad.push(`${width} ${m} ${k}: ${x[k].slice(0, 4).join(" / ")}`);
      if (x.over > 0) bad.push(`${width} ${m} 가로 넘침 ${x.over}px`);
    }
    if (width === 390) {
      await page.locator("#dock-bill").click();
      await page.evaluate(() => scrollTo(0, 0));
      const top = await page.evaluate(() => Object.fromEntries([["제목", "h1"], ["위치", ".wherebar"], ["초기 자금", ".total strong"], ["들고 갈 돈", ".wallet"], ["찢어진 자리", ".rip"], ["아래 메뉴", ".dock"]].map(([k, s]) => [k, Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY)])));
      console.log("390×844에서 위치(px)", top);
      if (top["찢어진 자리"] > 740) bad.push("찢어진 자리가 첫 화면 밖에 있음");
      // 손가락으로 돈을 끌면 찢어지는 날이 늦어져야 한다
      const b = await page.locator(".wallet").boundingBox(), days = [await page.locator(".rip strong").innerText()];
      await page.mouse.move(b.x + 18, b.y + b.height / 2); await page.mouse.down();
      for (const f of [.3, .5, .7, .95]) { await page.mouse.move(b.x + b.width * f, b.y + b.height / 2, { steps: 4 }); days.push(await page.locator(".rip strong").innerText()); }
      await page.mouse.up();
      console.log("돈을 끌 때", days.join(" → "));
      const n = days.map((d) => (d.startsWith("출국") ? 0 : parseInt(d) || 999));
      if (n.some((d, i) => i && d < n[i - 1]) || n.at(-1) <= n[0]) bad.push("돈을 늘려도 날이 늘지 않음");
    }
    await ctx.close();
  };
  for (let i = 0; i < SIZES.length; i += 4) await Promise.all(SIZES.slice(i, i + 4).map(one));
  await Promise.all(["en-US", "ja-JP"].map(lang));
  await browser.close();
  console.log(`화면 ${screens}개, 작은 글자의 가장 낮은 대비 ${ratio.toFixed(2)}:1, 가장 낮은 단추 ${Math.round(height)}px, 문제 ${bad.length}건`);
  for (const b of bad) console.log("-", b);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
