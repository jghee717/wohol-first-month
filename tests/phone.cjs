/* eslint-disable @typescript-eslint/no-require-imports */
// 휴대폰과 넓은 화면을 진짜 크롬에서 재는 검사.
//   npm i --no-save playwright-core && npm run build && npm start   (다른 창에서) npm run test:phone
// 화면 크기 8가지 × 메뉴 6개에서 가로 넘침, 누르는 칸의 높이, 입력 글자 크기, 글자 대비를 재고, 영수증을 손가락으로 당겨 찢고, 일본어 답을 이어 붙이고, 테이프로 붙이고, 들고 갈 돈을 끌어 본다.
// 방 깔기는 화면 크기마다 열어 보고, 카메라와 기울기를 허용했을 때와 하나씩 막았을 때 무엇이 나오는지 본다.
// 주소창이 보이는 낮은 화면 2가지에서는 손잡이가 아래 메뉴에 가리지 않는지 본다.
// 넓은 화면 4가지에서는 첫 화면에 영수증과 메뉴만 있는지, 메뉴를 누르면 목록이 영수증 옆에 열리고 뒤로 가면 돌아오는지 본다.
const { chromium } = require("playwright-core");
const SITE = process.env.SITE || "http://localhost:3000";
const SIZES = [[320, 568], [344, 882], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024]];
const SHORT = [[390, 664], [360, 640]]; // 주소창이 보이는 동안의 아이폰과 갤럭시
const WIDE = [[860, 900], [1024, 768], [1366, 650], [1920, 1080]];
const PAGES = ["/room", "/ask/agency", "/ask/japan-sharehouse", "/ask/japan-sim", "/ask/japan-job-app", "/sources"];
/** 가짜 카메라를 꽂은 크롬. 허용할지는 화면마다 정한다 */
const CAMERA = ["--use-fake-device-for-media-stream"], TILT = ["accelerometer", "gyroscope", "magnetometer"];
const MENUS = ["bill", "home", "study", "work", "agency", "todo"];

/** 화면 안에서 돈다. 보이는 것만 잰다 */
function measure() {
  const lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const rgb = (s) => s.match(/[\d.]+/g).map(Number);
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && +s.opacity > 0 && !e.closest(".sr") && e.checkVisibility(); };
  const behind = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if ((c[3] ?? 1) > .9) return c; } return [255, 255, 255]; };
  const low = [], small = [], tiny = [];
  let ratio = 99, height = 999, dim = "";
  for (const e of document.querySelectorAll("body *")) {
    if (!shown(e)) continue;
    const s = getComputedStyle(e);
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.disabled) {
      const a = lum(rgb(s.color).slice(0, 3)), b = lum(behind(e).slice(0, 3)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (rgb(s.color)[3] !== 0) { const big = parseFloat(s.fontSize) >= 24; if (!big && k < ratio) { ratio = k; dim = e.textContent.trim().slice(0, 24); } if (k < (big ? 3 : 4.5)) low.push(`${e.textContent.trim().slice(0, 14)} ${k.toFixed(2)}`); }
    }
    if (e.matches("button,select,summary,.look a,.dock *:not(svg,svg *)") && !e.closest(".dock button b,.dock button span")) { const h = e.closest("label,button,a,summary,select").getBoundingClientRect().height; height = Math.min(height, h); if (h < 32) small.push(`${e.textContent.trim().slice(0, 14)} ${Math.round(h)}`); }
    if (e.matches("input:not([type=checkbox],[type=range]),select,textarea") && parseFloat(s.fontSize) < 16) tiny.push(e.id || e.tagName);
  }
  return { over: document.documentElement.scrollWidth - innerWidth, low, small, tiny, ratio, height, dim };
}

(async () => {
  const [browser, filmed] = await Promise.all([[], CAMERA].map((args) => chromium.launch({ channel: "chrome", args })));
  const bad = [];
  let screens = 0, ratio = 99, height = 999, dim = "";
  // 서버와 폰의 언어가 달라도 같은 화면이어야 한다. 순서나 숫자 모양이 다르면 React가 오류를 낸다
  const lang = async (locale) => {
    const page = await (await browser.newContext({ locale, timezoneId: "Asia/Seoul" })).newPage();
    page.on("pageerror", (e) => bad.push(`${locale} 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
  };
  const check = async (page, width, m) => {
    const x = await page.evaluate(measure);
    screens++; if (x.ratio < ratio) { ratio = x.ratio; dim = `${width} ${m} "${x.dim}"`; } height = Math.min(height, x.height);
    for (const k of ["low", "small", "tiny"]) if (x[k].length) bad.push(`${width} ${m} ${k}: ${x[k].slice(0, 4).join(" / ")}`);
    if (x.over > 0) bad.push(`${width} ${m} 가로 넘침 ${x.over}px`);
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
      await check(page, width, m);
    }
    await page.locator("#dock-bill").click();
    await page.locator("#room .lay").click(); await page.waitForTimeout(900);
    await check(page, width, "방 깔기");
    await page.locator(".floor .shut").click(); await page.locator(".floor").waitFor({ state: "detached" });
    if (width === 390) {
      await page.evaluate(() => scrollTo(0, 0));
      const top = await page.evaluate(() => Object.fromEntries([["제목", "h1"], ["위치", ".wherebar"], ["초기 자금", ".total strong"], ["들고 갈 돈", ".days h3"], ["당기는 손잡이", ".pull span"], ["종이 끝", ".end"], ["아래 메뉴", ".dock"]].map(([k, s]) => [k, Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY)])));
      console.log("390×844에서 위치(px)", top);
      const pull = await page.locator(".pull span").boundingBox();
      if (pull.y + pull.height > top["아래 메뉴"]) bad.push("당기는 손잡이가 첫 화면 밖에 있음");
      // 손잡이를 아래로 끌면 종이가 나오다가 찢어진다
      const px = pull.x + pull.width / 2, py = pull.y + pull.height / 2;
      await page.mouse.move(px, py); await page.mouse.down(); await page.mouse.move(px, py + 40, { steps: 8 });
      if (await page.locator(".rip:not(.wait)").count()) bad.push("다 당기기 전에 찢어짐");
      await page.mouse.move(px, py + 110, { steps: 8 }); await page.mouse.up();
      await page.locator(".rip:not(.wait)").waitFor();
      // 종이가 떨어지는 동안에도 화면 폭이 그대로여야 아래 메뉴가 제자리에 있다
      const wide = await page.evaluate(async () => { let w = 0; for (let i = 0; i < 40; i++) { await new Promise(requestAnimationFrame); w = Math.max(w, document.documentElement.scrollWidth, innerWidth); } return w; });
      if (wide > 390) bad.push(`찢어질 때 화면 폭이 ${wide}px로 넓어짐`);
      const none = await page.locator(".rip strong").innerText();
      if (!none.startsWith("출국")) bad.push(`한국어 답만으로 ${none}`);
      await check(page, width, "찢어진 자리");
      // 버튼을 누르면 일본어 답이 0원부터 채워지며 인쇄되고, 다 나오면 찢어지는 날이 늦어진다
      await page.locator(".say-go").click(); await page.locator(".end").waitFor();
      await check(page, width, "이어 나오는 화면");
      await page.locator(".rip:not(.wait)").waitFor({ timeout: 40_000 });
      const said = await page.locator(".rip strong").innerText(), known = await page.locator(".ja-slip summary b").innerText();
      console.log("일본어 답을 붙이면", none, "→", said, known);
      if (said.startsWith("출국") || !(parseInt(known) > 0)) bad.push(`일본어 답을 붙여도 ${said}`);
      await page.waitForTimeout(900);
      await check(page, width, "일본어 답을 붙인 영수증");
      const tears = [said];
      // 돈을 붙이면 끊긴 자리부터 이어서 나오고, 떼면 되돌아간다
      await page.locator(".strip-tape").first().click(); await page.locator(".on-tape").waitFor(); await page.locator(".rip:not(.wait)").waitFor();
      tears.push(await page.locator(".rip strong").innerText());
      await page.locator(".on-tape button").click(); await page.locator(".on-tape").waitFor({ state: "detached" });
      tears.push(await page.locator(".rip strong").innerText());
      console.log("당기고, 붙이고, 떼면", tears.join(" → "));
      const low = await page.evaluate(() => Math.round(document.querySelector(".dock").getBoundingClientRect().bottom - visualViewport.height));
      if (low) bad.push(`아래 메뉴가 ${low}px 밀려남`);
      if (tears[1] === tears[0] || tears[2] !== tears[0]) bad.push(`붙이고 떼기가 맞지 않음: ${tears.join(" → ")}`);
      await page.locator(".wallet").scrollIntoViewIfNeeded();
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
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" };
  /** 카메라로 방 깔기. why가 있으면 막았을 때 나오는 말 */
  const floor = async ([name, from, permissions, tilt, why]) => {
    const ctx = await from.newContext({ ...phone, permissions }), page = await ctx.newPage();
    page.on("pageerror", (e) => bad.push(`${name} 오류 ${e.message}`));
    await page.addInitScript(() => { const get = navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices); if (get) navigator.mediaDevices.getUserMedia = async (o) => (window.film = await get(o)); });
    await page.goto(`${SITE}/room`, { waitUntil: "load" });
    if (tilt) await (await ctx.newCDPSession(page)).send("DeviceOrientation.setDeviceOrientationOverride", { alpha: 0, beta: 45, gamma: 0 });
    await page.waitForFunction(() => Object.keys(document.querySelector("#room .lay")).some((k) => k.startsWith("__reactProps")));
    await page.locator("#room .lay").click(); await page.locator(".floor .cam").click();
    if (why) {
      const said = await page.locator(".floor .why").innerText({ timeout: 8_000 });
      if (!said.startsWith(why)) bad.push(`${name}: ${said}`);
      await check(page, 390, name);
    } else {
      await page.locator(".floor[data-mode=live]").waitFor({ timeout: 8_000 });
      await check(page, 390, "바닥 비추기");
      await page.getByRole("button", { name: "여기에 깔기" }).click(); await page.waitForTimeout(1_000);
      await check(page, 390, "내 방에 깐 화면");
      await page.getByRole("button", { name: "A4로 크기 맞추기" }).click();
      await check(page, 390, "A4로 맞추기");
    }
    // 닫으면 카메라가 꺼져야 한다
    await page.locator(".floor .shut").click(); await page.locator(".floor").waitFor({ state: "detached" });
    if (await page.evaluate(() => window.film?.getTracks().some((t) => t.readyState !== "ended"))) bad.push(`${name}: 닫아도 카메라가 켜져 있음`);
    await ctx.close();
  };
  /** 깔아 본 집을 고르고, 문의글을 복사하고, 통신사를 확인하고, 도착한 뒤 남은 돈을 적는다 */
  const after = async () => {
    const ctx = await browser.newContext({ ...phone, permissions: ["clipboard-read", "clipboard-write"] }), page = await ctx.newPage();
    page.on("pageerror", (e) => bad.push(`도착한 뒤 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
    await page.locator("#room .lay").click(); await page.getByRole("button", { name: "이 집으로 계산" }).click();
    await page.getByRole("button", { name: "일본어 문의글 복사" }).click();
    await page.getByRole("button", { name: "복사했어요" }).waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    if (!/「.+」/.test(text)) bad.push(`문의글에 집 이름이 없음: ${text.slice(0, 40)}`);
    await page.getByRole("button", { name: "가입되는 통신사 보기" }).click();
    await page.locator("#card[open] .cards li").first().waitFor();
    await check(page, 390, "재류카드 표");
    await page.locator("#leave").fill(new Date(Date.now() + (9 - 9 * 24) * 36e5).toISOString().slice(0, 10));
    await page.locator("#dock-bill").click(); await page.locator("#left").fill("90");
    console.log("도착 10일째에 90만 원이면", await page.locator(".today [role=status]").innerText());
    await check(page, 390, "도착한 뒤");
    await ctx.close();
  };
  const short = async ([width, height0]) => {
    const page = await (await browser.newContext({ viewport: { width, height: height0 }, isMobile: true, hasTouch: true, locale: "ko-KR", timezoneId: "Asia/Seoul" })).newPage();
    page.on("pageerror", (e) => bad.push(`${width}×${height0} 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
    await check(page, width, "낮은 첫 화면");
    const [pull, dock] = await page.evaluate(() => { const p = document.querySelector(".pull"); return [Math.round(p.getBoundingClientRect().top + parseFloat(getComputedStyle(p).paddingTop) + 56), Math.round(document.querySelector(".dock").getBoundingClientRect().top)]; });
    console.log(`${width}×${height0} 손잡이 아래 끝 ${pull}px, 아래 메뉴 ${dock}px`);
    if (pull > dock) bad.push(`${width}×${height0} 손잡이가 아래 메뉴에 가림`);
  };
  const wide = async ([width, height0]) => {
    const ctx = await browser.newContext({ viewport: { width, height: height0 }, locale: "ko-KR", timezoneId: "Asia/Seoul" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => bad.push(`${width} 오류 ${e.message}`));
    await page.goto(SITE, { waitUntil: "load" });
    await page.waitForFunction(() => localStorage.getItem("wohol.saved"));
    await check(page, width, "첫 화면");
    const low = (s) => page.evaluate((x) => Math.round([...document.querySelectorAll(x)].at(-1).getBoundingClientRect().bottom), s);
    for (const [k, s] of [["당기는 손잡이", ".pull span"], ["마지막 메뉴", ".menu a"]]) { const y = await low(s); if (y > height0) bad.push(`${width} ${k}가 첫 화면 밖에 있음 (${y}px)`); }
    if (await page.locator(".panel > *").count()) bad.push(`${width} 메뉴를 누르기 전에 목록이 그려져 있음`);
    for (const m of MENUS.slice(1)) {
      await page.locator(m === "home" ? ".menu a[href='#home']" : `#tab-${m}`).click();
      if (m === "work") await page.locator("#jobs .rooms li").first().waitFor();
      await page.waitForTimeout(400);
      await check(page, width, m);
      const [list, paper] = await page.evaluate((id) => [`#panel-${id}`, ".receipt"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height }; }), m);
      if (!(list.h > 100 && list.r < paper.l && paper.t < 120)) bad.push(`${width} ${m} 목록이 영수증 옆에 없음`);
    }
    await page.goBack(); await page.locator(".menu").waitFor();
    if (await page.locator(".panel:visible").count()) bad.push(`${width} 뒤로 가도 목록이 남아 있음`);
    if (width === 1024) {
      // 어학원까지 체크하고 다시 열면 그대로 남아 있어야 한다
      await page.locator(".menu a[href='#study']").click(); await page.locator("#schools input[type=checkbox]").first().check();
      await page.goto(SITE, { waitUntil: "load" });
      await page.locator(".part summary", { hasText: "교육비" }).waitFor({ timeout: 5_000 }).catch(() => bad.push("다시 열면 체크한 어학원이 사라짐"));
    }
    await ctx.close();
  };
  /** 질문과 자료 페이지 */
  const sub = async (path) => {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: "ko-KR" })).newPage();
    page.on("pageerror", (e) => bad.push(`${path} 오류 ${e.message}`));
    await page.goto(SITE + path, { waitUntil: "load" });
    await check(page, 360, path);
  };
  for (let i = 0; i < SIZES.length; i += 4) await Promise.all(SIZES.slice(i, i + 4).map(one));
  await Promise.all([...WIDE.map(wide), ...SHORT.map(short)]);
  await Promise.all([...["en-US", "ja-JP"].map(lang), ...PAGES.map(sub)]);
  await Promise.all([after(), ...[
    ["카메라 허용", filmed, ["camera", ...TILT], true],
    ["카메라를 막음", filmed, TILT, true, "카메라를 허용하지 않아서"],
    ["기울기를 막음", browser, [], false, "기울기를 허용하지 않아서"],
    ["기울기 센서가 없음", filmed, ["camera", ...TILT], false, "이 기기는 기울기를 알려 주지 않아서"],
  ].map(floor)]);
  await Promise.all([browser.close(), filmed.close()]);
  console.log(`화면 ${screens}개, 작은 글자의 가장 낮은 대비 ${ratio.toFixed(2)}:1(${dim}), 가장 낮은 단추 ${Math.round(height)}px, 문제 ${bad.length}건`);
  for (const b of bad) console.log("-", b);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
