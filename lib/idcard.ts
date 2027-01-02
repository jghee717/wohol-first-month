// 2026년 6월 14일부터 공항에서 주는 새 재류카드로, AI가 추천한 통신사와 알바 앱에 가입되는지. 각 회사의 공식 안내에서 확인한 것만 적는다
import { answersIn, known, lastOf, namesIn, type PairData, type PairId } from "./pair";

export const CARD_CHECKED = "2027-01-03";
/** web은 인터넷에서 바로, door는 배달하는 사람이 확인, shop은 매장에서만, no는 재류카드만으로 안 됨, unsaid는 새 카드 이야기가 안내에 없음 */
export type CardWay = "web" | "door" | "shop" | "no" | "unsaid";
/** ja는 KNOWN에 적은 일본어 이름 */
export type CardRule = { ja: string; way: CardWay; t: string; d: string; url: string };
export const CARDS: CardRule[] = [
  { ja: "楽天モバイル", way: "web", t: "인터넷으로 가입", d: "카드 앞뒤 사진을 올려요. 전입신고로 주소가 적힌 뒤에 할 수 있어요.", url: "https://network.mobile.rakuten.co.jp/guide/verify/" },
  { ja: "UQモバイル", way: "web", t: "인터넷으로 가입", d: "여권도 함께 내요.", url: "https://www.uqwimax.jp/mobile/flow/document/" },
  { ja: "LINEMO", way: "door", t: "배달 때 확인", d: "새 카드는 앱으로 확인할 수 없어서, 배달하는 사람에게 보여 주는 방법을 골라야 해요. 여권도 내요.", url: "https://www.linemo.jp/process/necessary/" },
  { ja: "ワイモバイル", way: "door", t: "배달 때 확인", d: "여권도 내고, 체류 기간이 90일 넘게 남아 있어야 해요.", url: "https://www.ymobile.jp/store/to_beginner/honkaku/" },
  { ja: "IIJmio", way: "shop", t: "매장에서만", d: "인터넷 가입은 올겨울에 된다고 안내해요.", url: "https://www.iijmio.jp/info/iij/1780389340.html" },
  { ja: "ahamo", way: "shop", t: "매장에서만", d: "인터넷으로는 안 되고 판매점에 가야 해요.", url: "https://ahamo.com/support/procedure/other/requirements/index.html" },
  { ja: "日本通信SIM", way: "no", t: "마이넘버카드 필요", d: "전화가 되는 요금제는 재류카드만으로 가입할 수 없어요.", url: "https://www.nihontsushin.com/support/faqItems.html?qid=id_001" },
  { ja: "mineo", way: "unsaid", t: "안내 없음", d: "재류카드를 받지만, 새 카드가 되는지는 적혀 있지 않아요.", url: "https://mineo.jp/apply/verifying/" },
  { ja: "タイミー", way: "no", t: "마이넘버카드 필요", d: "보통 재류카드로는 못 써요. 마이넘버카드나, 둘을 합친 특정 재류카드가 있어야 해요.", url: "https://worker-help.timee.co.jp/hc/ja/articles/16715565985817" },
  { ja: "シェアフル", way: "web", t: "재류카드로 가능", d: "앱에서 재류카드로 본인을 확인해요. 새 카드 이야기는 따로 없어요.", url: "https://support.sharefull.com/hc/ja/articles/900005313126" },
];
export const cardOf = (name: string) => CARDS.find((c) => c.ja === known(name)?.ja) ?? null;

/** 일본어 답의 절반 넘게 나온 곳마다 재류카드 규칙을 붙인다. shut은 새 재류카드만으로는 인터넷에서 가입할 수 없는 곳 */
export function cardsIn(d: PairData, q: PairId) {
  const answers = answersIn(d, q, "ja").length, most = namesIn(d, q, "ja").filter((x) => x.count > answers / 2);
  const list = most.flatMap((x) => { const rule = cardOf(x.name); return rule ? [{ name: x.ko ?? x.name, count: x.count, rule }] : []; });
  return { answers, total: most.length, list, shut: list.filter((x) => x.rule.way === "shop" || x.rule.way === "no") };
}
/** 통신사와 알바 앱을 추천한 일본어 답 가운데 재류카드를 말한 답의 수. 세지 않고 저장한 옛 자료면 null */
export function cardSaid(d: PairData) {
  const all = [...answersIn(d, "sim", "ja"), ...answersIn(d, "job", "ja")];
  return all.length && all.every((a) => a.card !== undefined) ? { week: lastOf(d, "ja"), all: all.length, said: all.filter((a) => a.card).length } : null;
}
export function cardFinding(d: PairData): string | null {
  const c = cardsIn(d, "sim");
  return c.shut.length ? `AI가 추천한 일본 통신사 ${c.list.length < c.total ? "가운데 확인한 " : ""}${c.list.length}곳 중 ${c.shut.length}곳은 새 재류카드로 인터넷 가입이 안 돼요` : null;
}
