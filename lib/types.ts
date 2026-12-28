export type Place = {
  kind: "station" | "city" | "town"; ja: string; ko: string | null; en: string | null;
  pref: number; city: string | null; area: string; lat: number; lng: number;
};
export type NearStation = { ja: string; ko: string | null; lat: number; lng: number; km: number };
export type ClassRoom = {
  id: string; city: string; name: string; place: string; address?: string; when: string; fee: string; free: boolean | null;
  station: string; cond: string; learn: string; url: string; checked: string; lat: number; lng: number; approx: boolean;
};
/** 업체 공개 페이지에서 확인한 집. once는 업체가 안내한 입주비, long은 2년짜리 장기 계약 */
export type Home = {
  id: string; by: string; type: "share" | "oneroom"; name: string; ko?: string; pref: number; addr?: string; lat: number; lng: number; st: string; walk?: number;
  rent: [number, number]; common: [number, number]; once: [number, number]; long?: boolean; term?: number; foreign?: boolean; furnished?: boolean; approx?: boolean; url: string; checked: string;
  /** 방 구조, 넓이(㎡), 업체 페이지의 사진과 도면 자리 */
  layout?: string[]; size?: [number, number]; photo?: string; plan?: string;
};
/** 문부과학성 인정 일본어학교. fee는 과정 학비를 개월로 나눈 값 */
export type School = { id: string; pref: number; name: string; en: string; address: string; fee: [number, number] | null; learn: { tags: string[]; months: [number, number]; goal: string[] }; url: string; lat: number; lng: number; approx?: boolean };
/** YOLO WORK에 공개된 아르바이트 공고의 사실 정보. 좌표는 가까운 역(st)이나 시의 중심 */
export type Posting = {
  id: string; title: string; org: string; pref: number; kinds: string[]; cat?: string; unit: "시급" | "일급" | "월급"; pay: [number, number]; st?: string; by?: string; min?: number;
  city?: string; lat: number; lng: number; level?: string; hours?: string; days?: string; wh?: boolean; novice?: boolean; until?: string;
};
