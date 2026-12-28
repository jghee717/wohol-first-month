// 가나를 한글로 옮기고, 표기 차이(카/가, 쿄/교, 신/신구)를 접어 비교하기 위한 도구
const KANA: Record<string, string> = {};
const put = (kana: string, ko: string) => kana.split(" ").forEach((k, i) => (KANA[k] = ko.split(" ")[i]));
put("あ い う え お か き く け こ が ぎ ぐ げ ご", "아 이 우 에 오 카 키 쿠 케 코 가 기 구 게 고");
put("さ し す せ そ ざ じ ず ぜ ぞ た ち つ て と", "사 시 스 세 소 자 지 즈 제 조 타 치 쓰 테 토");
put("だ ぢ づ で ど な に ぬ ね の は ひ ふ へ ほ", "다 지 즈 데 도 나 니 누 네 노 하 히 후 헤 호");
put("ば び ぶ べ ぼ ぱ ぴ ぷ ぺ ぽ ま み む め も", "바 비 부 베 보 파 피 푸 페 포 마 미 무 메 모");
put("や ゆ よ ら り る れ ろ わ ゐ ゑ を ゔ", "야 유 요 라 리 루 레 로 와 이 에 오 부");
put("きゃ きゅ きょ ぎゃ ぎゅ ぎょ しゃ しゅ しょ じゃ じゅ じょ", "캬 큐 쿄 갸 규 교 샤 슈 쇼 자 주 조");
put("ちゃ ちゅ ちょ にゃ にゅ にょ ひゃ ひゅ ひょ びゃ びゅ びょ", "차 추 초 냐 뉴 뇨 햐 휴 효 뱌 뷰 뵤");
put("ぴゃ ぴゅ ぴょ みゃ みゅ みょ りゃ りゅ りょ", "퍄 퓨 표 먀 뮤 묘 랴 류 료");
put("てぃ でぃ ふぁ ふぃ ふぇ ふぉ うぃ うぇ しぇ じぇ ちぇ", "티 디 파 피 페 포 위 웨 셰 제 체");

export const toHira = (s: string) => s.normalize("NFKC").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

const withFinal = (syl: string, final: number) => {
  const n = syl.charCodeAt(0) - 0xac00;
  return n >= 0 && n < 11172 && n % 28 === 0 ? String.fromCharCode(0xac00 + n + final) : syl;
};

export function kanaToHangul(input: string) {
  const s = toHira(input);
  let out = "";
  let vowel = "";
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    const c = s[i];
    if (c === "ん" && out) { out = out.slice(0, -1) + withFinal(out.at(-1)!, 4); vowel = ""; continue; }
    if (c === "っ" && out) { out = out.slice(0, -1) + withFinal(out.at(-1)!, 19); vowel = ""; continue; }
    if (c === "ー") continue;
    // 장음: おう·おお → 오, うう → 우
    if ((c === "う" && (vowel === "o" || vowel === "u")) || (c === "お" && vowel === "o")) { vowel = ""; continue; }
    const key = KANA[two] ? two : c;
    if (key === two) i++;
    const ko = KANA[key];
    if (!ko) { out += key; vowel = ""; continue; }
    out += ko;
    const v = Math.floor(((ko.charCodeAt(0) - 0xac00) % 588) / 28);
    vowel = v === 8 || v === 12 ? "o" : v === 13 || v === 17 ? "u" : "";
  }
  return out;
}

const CHO = [0, 0, 2, 3, 3, 5, 6, 7, 8, 9, 9, 11, 12, 12, 12, 0, 3, 17, 18]; // ㄲㅋ→ㄱ ㄸㅌ→ㄷ ㅃ→ㅂ ㅆ→ㅅ ㅉㅊ→ㅈ
const JUNG: Record<number, number> = { 2: 0, 3: 1, 6: 4, 7: 5, 12: 8, 17: 13 }; // ㅑ→ㅏ ㅛ→ㅗ ㅠ→ㅜ
/** 외래어 표기 차이를 무시하는 비교용 키 */
export function foldHangul(s: string) {
  let out = "";
  for (const ch of s) {
    const n = ch.charCodeAt(0) - 0xac00;
    if (n < 0 || n >= 11172) { out += ch; continue; }
    const jung = Math.floor((n % 588) / 28), jong = n % 28;
    const j = jong === 21 || jong === 16 ? 4 : jong; // ㅇ,ㅁ 받침 → ㄴ
    out += String.fromCharCode(0xac00 + CHO[Math.floor(n / 588)] * 588 + (JUNG[jung] ?? jung) * 28 + j);
  }
  return out;
}
