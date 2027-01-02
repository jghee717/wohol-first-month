// 모든 금액은 아래 출처에서 확인한 값이다. 확인하지 못한 항목은 null로 두고 합계에서 뺀다.
export type Range = { lo: number; hi: number };
export type Source = { id: string; name: string; what: string; url: string; checked: string; official: boolean };

const C = "2026-12-28";
const src = <T extends Record<string, Omit<Source, "id" | "checked">>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([id, s]) => [id, { id, checked: C, ...s }])) as Record<keyof T, Source>;

export const SOURCES = src({
  whic: { name: "외교부 워킹홀리데이 인포센터", what: "잔고증명 약 280만 원, 비자 서류, 신청 방법, 서울·부산 관할은 지정 대행기관으로만 접수, 2026년 분기별 신청 기간", url: "https://whic.mofa.go.kr/whic/nation/info.jsp?boardNo=100012", official: true, checked: "2026-12-30" },
  embassy: { name: "주대한민국일본국대사관", what: "2027년 워홀 비자 접수 기간 네 번과 결과 발표일, 잔고 약 280만 원, 지정 대행기관으로만 접수, 평생 두 번까지", url: "https://www.kr.emb-japan.go.jp/itpr_ko/visa_working.html", official: true, checked: "2027-01-01" },
  papers: { name: "주대한민국일본국대사관 제출 자료", what: "워홀 비자 필수 서류 12가지와 해당하면 더 내는 서류", url: "https://www.kr.emb-japan.go.jp/itpr_ko/visa_working_documents.html", official: true, checked: "2027-01-01" },
  wage: { name: "일본 후생노동성", what: "2026년도 지역별 최저임금 47개 현", url: "https://www.mhlw.go.jp/content/11200000/001753404.pdf", official: true },
  jasso: { name: "일본학생지원기구(JASSO)", what: "2023년도 유학생 생활실태조사: 지역별 식비·공과금·교통비·생활비·취미비·주거비 평균. 생활비(그 밖의 일상 경비)에는 옷값, 전화 요금, 소모품이 들어 있음", url: "https://www.studyinjapan.go.jp/ja/_mt/2026/09/re_Seikatsu2023zittai.pdf", official: true },
  athome: { name: "앳홈", what: "2026년 11월 30㎡ 이하 평균 모집 월세 (낮은 값 아파트, 높은 값 맨션)", url: "https://www.athome.co.jp/corporate/news/data/market/chintai-yachin-202611/", official: false },
  shares: { name: "셰어즈(シェアーズ)", what: "쉐어하우스별 최저가 방의 월세 평균", url: "https://shares.house/a_what_guesthouse/", official: false },
  insurance: { name: "삼성화재 장기체류보험 판매 페이지", what: "30세 보험료 예시 (1년 기본형 340,100원, 180일 240,300원). 높은 값은 180일 금액을 두 배로 한 것이라 1년 상품과 조건이 달라요", url: "https://www.tourmoz.com/home/mall/mdetails/1746689162", official: false },
  shareFee: { name: "오크하우스", what: "쉐어하우스 등록비(계약 수수료) 1만~3만 엔, 보증금을 미리 받는 곳은 적고 퇴실 청소·수리비를 여기서 뺌", url: "https://www.oakhouse.jp/eng/column/column_basic/rent-prices", official: false },
  shareDeposit: { name: "Your Home in Japan", what: "쉐어하우스 보증금 2만 엔, 퇴실 때 청소·원상복구비 5천~1만 엔을 뺌", url: "https://www.yourhomeinjapan.com/sharehouse", official: false },
  shareCommon: { name: "크로스하우스", what: "쉐어하우스 관리비 월 1만~1만 5천 엔 (전기·가스·수도·인터넷 포함)", url: "https://x-house.co.jp/column/sharehouse/xross-1706/", official: false },
  roomFee: { name: "앳홈", what: "원룸 초기비용 항목: 보증금·사례금 각 1개월, 중개수수료 1개월+소비세, 보증회사 0.5~1개월, 화재보험 10,067엔, 열쇠 교환 2만 엔", url: "https://www.athome.co.jp/contents/students/livingexpenses/initialcost/", official: false },
  pension: { name: "일본연금기구", what: "2026년도 국민연금 월 17,920엔", url: "https://www.nenkin.go.jp/service/kokunen/hokenryo/hokenryo.html", official: true },
  pensionExempt: { name: "국민연금 면제 안내", what: "국민연금 면제·납부유예 제도", url: "https://www.nenkin.go.jp/service/kokunen/menjo/20150428.html", official: true },
  nhiTokyo: { name: "도쿄 신주쿠구", what: "2026년도 국민건강보험료율", url: "https://www.city.shinjuku.lg.jp/content/000453186.pdf", official: true },
  nhiOsaka: { name: "오사카시", what: "2026년도 국민건강보험료율", url: "https://www.city.osaka.lg.jp/fukushima/page/0000624311.html", official: true },
  nhiFukuoka: { name: "후쿠오카시", what: "2026년도 국민건강보험료율", url: "https://www.city.fukuoka.lg.jp/hofuku/kokuho/hp/seido/06-02.html", official: true },
  airport: { name: "일본 출입국재류관리청 재류카드 안내", what: "입국할 때 재류카드를 바로 주는 공항 10곳", url: "https://www.moj.go.jp/isa/publications/faq/newimmiact_4_port-city.html", official: true },
  guide: { name: "일본 출입국재류관리청 생활·취업 가이드북 (한국어)", what: "재류카드, 전입신고, 건강보험, 연금, 마이넘버카드, 휴대폰, 은행 계좌 절차", url: "https://www.moj.go.jp/isa/content/001450887.pdf", official: true },
  refund: { name: "일본연금기구 탈퇴일시금 안내", what: "탈퇴일시금 조건 (6개월 이상 납부, 2년 안에 청구)", url: "https://www.nenkin.go.jp/service/jukyu/seido/sonota-kyufu/dattai-ichiji/20150406.html", official: true },
  tax: { name: "일본 국세청", what: "비거주자 급여는 일률 20.42% 원천징수", url: "https://www.nta.go.jp/publication/pamph/gensen/0022011-083.pdf", official: true },
  resident: { name: "일본 국세청 거주자 기준", what: "일본에 주소가 있거나 1년 이상 계속 거소가 있으면 거주자", url: "https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2875.htm", official: true },
  agency: { name: "MH유학", what: "2027년 1분기 워홀 비자 대행 12만~15만 원 (대사관 지정 여행사 신청비 5만 원 포함)", url: "https://www.mhuhak.com/%EC%9B%8C%ED%82%B9%ED%99%80%EB%A6%AC%EB%8D%B0%EC%9D%B4/%EC%9D%BC%EB%B3%B8%EC%9B%8C%ED%82%B9%ED%99%80%EB%A6%AC%EB%8D%B0%EC%9D%B4-%EB%8C%80%ED%96%89/", official: false },
  oneq: { name: "원큐비자", what: "일본대사관 지정 대행기관. 워킹홀리데이 비자 50,000원", url: "https://www.oneqvisa.com/shop_view/?idx=22", official: false },
  jec: { name: "JEC투어", what: "일본대사관 지정 대행기관. 2027년 1분기 워홀 접수비 50,000원", url: "https://jectour.co.kr/xe/Period", official: false },
  schoolTokyoA: { name: "슈토쿠 교육학원", what: "도쿄 단기과정 3개월 197,000엔", url: "http://syutoku-edu.jp/shortterm/", official: false },
  schoolTokyoB: { name: "도쿄일본어학교(나가누마)", what: "도쿄 3개월 330,000엔", url: "https://www.naganuma-school.ac.jp/jp/courses/fees.html", official: false },
  schoolOsaka: { name: "오사카YWCA", what: "오사카 단기과정 12주 학비", url: "http://nihongo.osakaywca.ac.jp/ja/fees/", official: false },
  schoolFukuoka: { name: "후쿠오카YMCA 일본어학교", what: "후쿠오카 연 786,500엔을 개월로 나눈 값 + 입학금·전형료", url: "http://www.fukuoka-ymca.or.jp/japanese_info_jp/17997", official: false },
  noBar: { name: "일본 외무성", what: "워킹홀리데이로 풍속영업 등에 종사할 수 없음", url: "https://www.mofa.go.jp/mofaj/toko/visa/working_h.html", official: true },
  classOsakaCity: { name: "오사카시 교육위원회", what: "시 운영 식자·일본어교실은 여행·워킹홀리데이 참가 불가", url: "https://www.city.osaka.lg.jp/kyoiku/page/0000467220.html", official: true },
  classTokyo: { name: "도쿄일본어교실사이트 (도쿄도 쓰나가리창생재단)", what: "도쿄 구·시별 지역 일본어교실", url: "https://nihongo.tokyo-tsunagari.or.jp/jp-class", official: true },
  mextSchools: { name: "일본 문부과학성 日本語教育機関認定法ポータル", what: "인정 일본어학교의 이름, 주소, 과정 이름과 목표 수준, 학비. 학비는 과정 기간으로 나눠 3개월분으로 가공", url: "https://www.nihongokyouiku.mext.go.jp/top/guide-japanese-language-institution", official: true },
  homesOak: { name: "오크하우스 집 목록", what: "쉐어하우스와 원룸의 이름, 위치, 월세, 관리비, 입주비, 방 구조, 넓이", url: "https://www.oakhouse.jp/", official: false },
  homesBorderless: { name: "보더리스 하우스 집 목록", what: "쉐어하우스의 이름, 위치, 월세, 관리비, 입주비", url: "https://www.borderless-house.com/jp/", official: false },
  yoloWork: { name: "YOLO WORK (YOLO JAPAN)", what: "외국인 대상 아르바이트 공고의 제목, 회사, 급여, 역, 근무 시간. 공고마다 원래 모집 페이지로 연결", url: "https://work.yolo-japan.com/ko/jobs", official: false },
  classFukuoka: { name: "후쿠오카현", what: "2026년 6월 현내 일본어교실 목록", url: "https://www.pref.fukuoka.lg.jp/uploaded/life/857827_63182434_misc.pdf", official: true },
  card: { name: "일본 출입국재류관리청 (특정 재류카드)", what: "마이넘버카드를 합친 재류카드를 신청하는 때와 수수료", url: "https://www.moj.go.jp/isa/tokutei.html", official: true, checked: "2027-01-03" },
  newcard: { name: "일본 출입국재류관리청 (재류카드)", what: "2026년 6월 14일부터 바뀐 재류카드", url: "https://www.moj.go.jp/isa/applications/procedures/whatzairyu_00001.html", official: true, checked: "2027-01-03" },
  payday: { name: "일본 후생노동성", what: "급여는 한 달에 한 번 넘게, 정한 날에 줘야 한다는 규칙", url: "https://www.check-roudou.mhlw.go.jp/parttime", official: true, checked: "2027-01-03" },
  geolonia: { name: "Geolonia japanese-addresses-v2", what: "도도부현·시구정촌·동네 주소와 좌표", url: "https://github.com/geolonia/japanese-addresses-v2", official: false },
  wikidata: { name: "Wikidata (CC0)", what: "역 이름과 좌표, 지명의 한국어 표기", url: "https://www.wikidata.org/", official: false },
  gsi: { name: "일본 국토지리원", what: "교실 주소의 좌표", url: "https://maps.gsi.go.jp/", official: true },
  zipcloud: { name: "zipcloud (일본우편 자료)", what: "우편번호 검색", url: "https://zipcloud.ibsnet.co.jp/", official: false },
  fx: { name: "ExchangeRate-API", what: "엔/원 환율 (하루 한 번)", url: "https://www.exchangerate-api.com", official: false },
});
export type SourceId = keyof typeof SOURCES;

export const BALANCE_PROOF_KRW = 2_800_000;
export const PENSION_JPY = 17_920;
export const NONRESIDENT_TAX = 0.2042;
export const DIRECT_FEE_KRW: Range = { lo: 50_000, hi: 50_000 };
export const AGENCY_FEE_KRW: Range = { lo: 120_000, hi: 150_000 };
export const INSURANCE_YEAR_KRW = 340_100;
export const INSURANCE_180D_KRW = 240_300;
export const SHARE_FEE: Range = { lo: 10_000, hi: 30_000 };
export const SHARE_DEPOSIT: Range = { lo: 0, hi: 20_000 };
export const SHARE_COMMON: Range = { lo: 10_000, hi: 15_000 };
/** 원룸 입주비. 개월은 월세에 곱하는 값 */
export const ROOM_FEE = { deposit: 1, key: 1, agent: 1.1, guarantee: { lo: 0.5, hi: 1 }, fire: 10_067, lock: 20_000 };
export const FX_BASE = { krwPerJpy: 8.2447, date: "2026-12-28" };

type RegionKey = "hokkaido" | "tohoku" | "kanto" | "chubu" | "kinki" | "chugoku" | "shikoku" | "kyushu" | "tokyo";
/** JASSO 제7-4표, 월 엔 */
export const LIVING: Record<RegionKey, { ko: string; transport: number; food: number; housing: number; utility: number; hobby: number; daily: number }> = {
  hokkaido: { ko: "홋카이도", transport: 3000, food: 29000, housing: 34000, utility: 10000, hobby: 7000, daily: 8000 },
  tohoku: { ko: "도호쿠", transport: 2000, food: 27000, housing: 26000, utility: 9000, hobby: 6000, daily: 9000 },
  kanto: { ko: "간토", transport: 6000, food: 36000, housing: 51000, utility: 8000, hobby: 10000, daily: 9000 },
  chubu: { ko: "주부", transport: 3000, food: 30000, housing: 30000, utility: 8000, hobby: 6000, daily: 8000 },
  kinki: { ko: "긴키", transport: 4000, food: 32000, housing: 40000, utility: 7000, hobby: 7000, daily: 8000 },
  chugoku: { ko: "주고쿠", transport: 2000, food: 29000, housing: 26000, utility: 9000, hobby: 6000, daily: 9000 },
  shikoku: { ko: "시코쿠", transport: 1000, food: 28000, housing: 27000, utility: 8000, hobby: 5000, daily: 8000 },
  kyushu: { ko: "규슈·오키나와", transport: 3000, food: 27000, housing: 29000, utility: 7000, hobby: 5000, daily: 8000 },
  tokyo: { ko: "도쿄", transport: 6000, food: 37000, housing: 57000, utility: 7000, hobby: 10000, daily: 10000 },
};
export function regionOf(pref: number): RegionKey {
  if (pref === 13) return "tokyo";
  if (pref === 1) return "hokkaido";
  if (pref <= 7) return "tohoku";
  if (pref <= 14) return "kanto";
  if (pref <= 23) return "chubu";
  if (pref <= 30) return "kinki"; // 미에(24)는 조사표에 따라 다를 수 있어 긴키로 둔다
  if (pref <= 35) return "chugoku";
  if (pref <= 39) return "shikoku";
  return "kyushu";
}

export type CityData = {
  slug: "tokyo" | "osaka" | "fukuoka"; pref: number; ko: string;
  share: Range; oneroom: Range;
  /** 만 18~39세 단독 세대 연간 보험료: 낮은 값은 전년 소득이 없어 경감된 금액, 높은 값은 경감 없는 정액분 */
  nhiYear: Range; nhiSource: SourceId; nhiCity: string;
  /** 어학원 3개월 단기과정 학비 */
  school: Range; schoolSources: SourceId[]; schoolNote: string;
};
const r = (lo: number, hi = lo): Range => ({ lo, hi });

export const CITIES: CityData[] = [
  {
    slug: "tokyo", pref: 13, ko: "도쿄",
    share: r(46_041, 57_000), oneroom: r(78_861, 115_210),
    // 의료분 47,600(7.2할 경감) + 지원금분 17,600 + 육아분 1,873(7할 경감)
    nhiYear: r(47_600 * 0.28 + (17_600 + 1_873) * 0.3, 47_600 + 17_600 + 1_873), nhiSource: "nhiTokyo", nhiCity: "신주쿠구",
    school: r(197_000, 330_000),
    schoolSources: ["schoolTokyoA", "schoolTokyoB"], schoolNote: "학교 2곳의 공개 학비",
  },
  {
    slug: "osaka", pref: 27, ko: "오사카",
    share: r(36_390, 40_000), oneroom: r(67_477, 75_229),
    nhiYear: r(92_775 * 0.3, 92_775), nhiSource: "nhiOsaka", nhiCity: "오사카시",
    school: r(163_250, 288_270),
    schoolSources: ["schoolOsaka"], schoolNote: "학교 1곳의 오전반~종일반 학비, 교재비 별도",
  },
  {
    slug: "fukuoka", pref: 40, ko: "후쿠오카",
    share: r(29_000, 30_748), oneroom: r(55_199, 67_334),
    nhiYear: r(60_700 * 0.3, 60_700), nhiSource: "nhiFukuoka", nhiCity: "후쿠오카시",
    school: r(306_625),
    schoolSources: ["schoolFukuoka"], schoolNote: "학교 1곳의 연간 학비를 개월로 나눈 값",
  },
];
export const cityByPref = (pref: number) => CITIES.find((c) => c.pref === pref);

/** 월세를 확인한 지역. shareCount는 셰어즈에 올라온 쉐어하우스 수. 원룸은 앳홈 30㎡ 이하 평균 (낮은 값 아파트, 높은 값 맨션) */
export type Rent = { place: string; share: Range | null; shareCount: number; shareSources: SourceId[]; oneroom: Range };
const rent = (place: string, share: Range | null, shareCount: number, oneroom: Range, shareSources: SourceId[] = ["shares"]): Rent => ({ place, share, shareCount, shareSources, oneroom });
const cityRent = (slug: CityData["slug"], place: string, count: number) => {
  const c = CITIES.find((x) => x.slug === slug)!;
  return rent(place, c.share, count, c.oneroom, ["shares", "jasso"]);
};
const RENTS: Partial<Record<number, Rent>> = {
  1: rent("삿포로", r(38_333), 6, r(44_851, 46_809)),
  4: rent("센다이", r(43_000), 1, r(43_645, 51_645)),
  11: rent("사이타마현", r(34_876), 29, r(66_444, 73_117)),
  12: rent("지바현", r(31_615), 40, r(64_743, 77_692)),
  13: cityRent("tokyo", "도쿄", 533),
  // 쉐어하우스: 요코하마 55곳 40,196엔, 가와사키 17곳 45,735엔
  14: rent("가나가와현", r(40_196, 45_735), 72, r(65_030, 83_224)),
  23: rent("나고야", r(39_333), 3, r(57_028, 65_891)),
  26: rent("교토시", r(39_733), 13, r(58_830, 62_609)),
  27: cityRent("osaka", "오사카", 174),
  28: rent("효고현", r(39_150), 22, r(57_819, 65_362)),
  // 앳홈 표에서 맨션(45,506)이 아파트(52,805)보다 낮다
  34: rent("히로시마시", null, 0, r(45_506, 52_805)),
  40: cityRent("fukuoka", "후쿠오카", 5),
};
export const rentByPref = (pref: number) => RENTS[pref];
/** 이보다 적게 모인 평균에는 "수집 데이터 적음"을 붙인다 */
export const FEW = 10;
