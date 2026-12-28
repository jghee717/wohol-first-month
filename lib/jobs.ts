import type { Place } from "./types";

export const JOB_TYPES = [
  { id: "conv", ko: "편의점", ja: "コンビニ", yolo: null },
  { id: "food", ko: "음식점", ja: "飲食店", yolo: "food" },
  { id: "hotel", ko: "호텔", ja: "ホテル", yolo: "hotel" },
  { id: "warehouse", ko: "창고", ja: "倉庫", yolo: "logistics" },
  { id: "cafe", ko: "카페", ja: "カフェ", yolo: "food" },
  { id: "clean", ko: "청소", ja: "清掃", yolo: "cleaning" },
  { id: "drive", ko: "배달·운전", ja: "配達", yolo: "logistics" },
] as const;
/** 일본 구인 사이트 첫 화면 */
export const JOB_SITES = [
  { name: "타운워크", href: "https://townwork.net/" }, { name: "바이토루", href: "https://www.baitoru.com/" },
  { name: "YOLO JAPAN", href: "https://work.yolo-japan.com/ko/jobs" }, { name: "헬로워크", href: "https://www.hellowork.mhlw.go.jp/" },
];
export type JobType = (typeof JOB_TYPES)[number]["id"];

const YOLO_PREF: Record<number, string> = { 1: "hokkaido", 11: "saitama", 12: "chiba", 13: "tokyo", 14: "kanagawa", 23: "aichi", 26: "kyoto", 27: "osaka", 28: "hyogo", 40: "fukuoka" };
const BAITORU: Record<number, string> = { 13: "kanto/jlist/tokyo", 27: "kansai/jlist/osaka", 40: "kyushu/jlist/fukuoka" };
const NATIONWIDE = "kanto-tokai-kansai-tohoku-koshinetsu-chushikoku-kyushu/jlist";
export const zoomFor = (km: number) => (km <= 1 ? 15 : km <= 3 ? 14 : km <= 6 ? 13 : 12);

export const postingUrl = (id: string) => `https://work.yolo-japan.com/ko/jobs/${id}`;
/** 고른 업종 가운데 하나라도 맞는 공고. 고른 것이 없으면(상관없음) 모두 */
export const matchTypes = <T extends { kinds: string[] }>(list: T[], types: JobType[]) => (types.length ? list.filter((j) => types.some((t) => j.kinds.includes(t))) : list);

/** 다른 구인 사이트의 검색 화면. 업종은 하나만 골랐을 때 검색어에 넣는다 */
export function jobLinks(place: Pick<Place, "ja" | "pref">, types: JobType[]) {
  const job = types.length === 1 ? JOB_TYPES.find((t) => t.id === types[0]) : undefined;
  const words = ["外国人歓迎", "未経験OK", job?.ja, place.ja.replace(/[（(].*?[）)]/g, "")].filter((w): w is string => !!w);
  const enc = words.map(encodeURIComponent);
  const yolo = new URLSearchParams();
  if (YOLO_PREF[place.pref]) yolo.set("prefecture", YOLO_PREF[place.pref]);
  if (job?.yolo) yolo.set("industry", job.yolo);
  return {
    words: words.join(" "),
    links: [
      { name: "타운워크", ja: "タウンワーク", href: `https://townwork.net/job_search/kw/${enc.join("+")}/`, note: "검색어가 들어간 채로 열려요" },
      { name: "바이토루", ja: "バイトル", href: `https://www.baitoru.com/${BAITORU[place.pref] ?? NATIONWIDE}/wrd${enc.join("%20")}/`, note: "검색어가 들어간 채로 열려요" },
      { name: "YOLO JAPAN", ja: "한국어 화면", href: `https://work.yolo-japan.com/ko/jobs${yolo.size ? `?${yolo}` : ""}`, note: `${YOLO_PREF[place.pref] ? "이 지역" : "전국"} 공고를 볼 수 있어요` },
      { name: "헬로워크", ja: "ハローワーク", href: "https://www.hellowork.mhlw.go.jp/kensaku/GECA110010.do?action=initDisp&screenId=GECA110010", note: "조건을 직접 넣는 공공 검색 화면이에요" },
    ],
  };
}
