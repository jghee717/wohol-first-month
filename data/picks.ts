// AI가 추천한 곳 가운데 일본에서 쓸 수 있는 곳을 공식 사이트에서 확인한 표. 화면에는 none을 뺀 곳만 나온다.
export type Fit = "yes" | "part" | "none";
export type Pick = { match: RegExp; name: string; fit: Fit; note: string; url: string };
export const PICKS_CHECKED = "2026-12-28";

export const PICKS: Pick[] = [
  { match: /보더리스/, name: "보더리스 하우스", fit: "yes", note: "도쿄, 간사이, 센다이에 쉐어하우스가 있어요.", url: "https://www.borderless-house.com/jp/" },
  { match: /xross\s?house|크로스\s?하우스/i, name: "크로스하우스 (XROSS HOUSE)", fit: "yes", note: "도쿄, 오사카, 후쿠오카 등에 있고 한 달부터 살 수 있어요.", url: "https://x-house.co.jp/" },
  { match: /지지\s?하우스|gg\s?house/i, name: "GG하우스 (GG House)", fit: "yes", note: "도쿄 쉐어하우스를 모아 둔 곳이에요. 보증금과 사례금이 없다고 안내해요.", url: "https://gghouse.co.jp/" },
  { match: /우주|woozoo/i, name: "우주 (WOOZOO)", fit: "none", note: "서울 쉐어하우스", url: "https://www.woozoo.kr/" },
  { match: /맹그로브/, name: "맹그로브", fit: "none", note: "서울, 고성, 제주", url: "https://mangrove.city/" },
  { match: /^고방/, name: "고방", fit: "none", note: "한국 1인 주거", url: "https://gobang.kr/" },

  { match: /^종로유학원/, name: "종로유학원", fit: "part", note: "워홀 비자만은 대행하지 않고, 어학연수와 함께면 된다고 답했어요 (2024년 답변).", url: "https://www.coei.com/info/consult/qna-view.php?no=132171" },
  { match: /워킹홀리데이\s?인포센터/, name: "워킹홀리데이인포센터", fit: "yes", note: "유학원이 아니라 정부 안내 창구예요. 일본 워홀 조건과 신청 방법을 볼 수 있어요.", url: "https://whic.mofa.go.kr/whic/nation/info.jsp?boardNo=100012" },
  { match: /^edm/i, name: "edm 유학센터", fit: "none", note: "워홀 안내는 영어권 5개 나라", url: "https://www.edmuhak.com/programs/working-holiday-programs" },
  { match: /^바른유학원/, name: "바른유학원", fit: "none", note: "캐나다 전문", url: "https://www.barunuhak.com/" },

  { match: /^듀오링고|^duolingo/i, name: "듀오링고", fit: "yes", note: "무료로 짧은 일본어 수업을 들을 수 있어요.", url: "https://www.duolingo.com/course/ja/ko/" },
  { match: /^anki/i, name: "Anki", fit: "yes", note: "단어 암기 카드예요. 컴퓨터용과 안드로이드용은 무료예요.", url: "https://apps.ankiweb.net/" },
  { match: /^lingodeer|^링고디어/i, name: "LingoDeer", fit: "yes", note: "원어민 음성이 있는 짧은 수업이에요. 한국어 화면이 있어요.", url: "https://www.lingodeer.com/ko/" },
  { match: /^renshuu/i, name: "renshuu", fit: "yes", note: "일본어만 배우는 사이트와 앱이에요.", url: "https://www.renshuu.org/" },
  { match: /^bunpo$/i, name: "Bunpo", fit: "yes", note: "문법 중심이에요. 첫 수업들은 무료로 써 볼 수 있어요.", url: "https://bunpo.app/ko/" },
  { match: /^hellotalk/i, name: "HelloTalk", fit: "yes", note: "일본 사람과 대화하며 배우는 언어 교환 앱이에요.", url: "https://www.hellotalk.com/ko" },

  { match: /^알바몬$/, name: "알바몬", fit: "none", note: "한국 지역", url: "https://www.albamon.com/jobs/area" },
  { match: /^알바천국/, name: "알바천국", fit: "none", note: "한국 지역", url: "https://www.alba.co.kr/job/area/MainLocal" },
  { match: /^당근\s?알바/, name: "당근알바", fit: "none", note: "한국 동네", url: "https://jobs.daangn.com/" },
  { match: /^급구/, name: "급구", fit: "none", note: "한국 단기 알바", url: "https://www.gubgoo.com/" },
  { match: /^동네알바/, name: "동네알바", fit: "none", note: "한국 동네", url: "https://www.dongnealba.com/" },
];
