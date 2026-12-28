"""문부과학성 인정 일본어교육기관 목록을 받아 data/schools.json 을 만든다. Python 3.11, 추가 패키지 없음.
출처: 日本語教育機関認定法ポータル (문부과학성 웹사이트 이용규약에 따라 가공해 이용)"""
import json, re, time, unicodedata, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://www.nihongokyouiku.mext.go.jp/api/publish/japanese-language-institution/"
PAGE = "https://www.nihongokyouiku.mext.go.jp/top/guide-japanese-language-institution/detail?certification_number="
LIST = "freeWords=&openingStatus[]=1&openingStatus[]=2&skillObjective=achievement_goal&orderBy=inst_location_prefecture&order=asc&perPage=30&page="


def get(url):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
            return json.load(urllib.request.urlopen(req, timeout=30))
        except Exception:
            if i == 2:
                raise
            time.sleep(3)


def locate(pref, address):
    """국토지리원 주소 검색. 건물 이름은 빼고, 현 이름이 다르면 쓰지 않는다"""
    a = unicodedata.normalize("NFKC", address).split()[0]
    a = re.sub(r"[‐−–—ー](?=\d)", "-", a)
    area = re.match(r".+?[市区町村](?:.+?区)?", a)
    for q in (pref + a, pref + re.split(r"\d", a)[0], pref + area[0] if area else pref):
        for h in get("https://msearch.gsi.go.jp/address-search/AddressSearch?" + urllib.parse.urlencode({"q": q}))[:1]:
            if h["properties"]["title"].startswith(pref):
                lng, lat = h["geometry"]["coordinates"]
                return round(lat, 5), round(lng, 5), bool(area) and q == pref + area[0]
    return None


# 공식 과정 이름에 든 말로 나눈 수업 내용
TAGS = [("진학 준비", "進学|準備教育"), ("취업 준비", "就職|キャリア|Career|特定技能"), ("비즈니스 일본어", "ビジネス"), ("돌봄 분야 일본어", "介護"),
        ("미술 진학", "美術"), ("실용 일본어", "実用|Practical|運用力"), ("일본 문화와 사회", "文化|日本社会|日本理解|日本を学ぶ")]


def learn(programs):
    names = [unicodedata.normalize("NFKC", c["course_name"]) for c in programs]
    months = [int(c["training_period_year"] or 0) * 12 + int(c["training_period_month"] or 0) for c in programs]
    goals = sorted({c["program_objectives"] for c in programs if c["program_objectives"]})
    return {"tags": [ko for ko, p in TAGS if any(re.search(p, n) for n in names)] or ["일본어 종합"], "months": [min(months), max(months)], "goal": goals}


def main():
    rows, page = [], 1
    while True:
        d = get(API + "get-jpLangInst-list?" + LIST + str(page))
        rows += d["data"]
        if page >= d["last_page"]:
            break
        page += 1
        time.sleep(0.5)
    out, lost, skipped = [], [], []
    for r in rows:
        x = get(API + "get-jpLangInst-detail?certification_number=" + r["certification_number"])["jp_lang_inst_detail"]
        time.sleep(0.4)
        pos = locate(x["inst_location_prefecture"], x["inst_location_address"])
        if not pos:
            lost.append(x["jp_inst_name"])
            continue
        fees, open_to = [], []
        for c in x["educational_programs"]:
            if "1" not in c["objective_types"] and "2" not in c["objective_types"]:
                continue  # 외교관, 회사원 연수처럼 직업용 과정은 뺀다
            open_to.append(c)
            months = int(c["training_period_year"] or 0) * 12 + int(c["training_period_month"] or 0)
            named = re.search(r"(\d)年(?:(\d+)[かヶカケヵ]月)?", unicodedata.normalize("NFKC", c["course_name"]))
            if named and int(named[1]) * 12 + int(named[2] or 0) != months:
                continue  # 과정 이름과 적힌 기간이 다르면 금액을 믿지 않는다
            if months and int(c["total_fee"] or 0) > 0:
                fees.append(int(c["total_fee"]) / months)
        if not open_to:
            skipped.append(x["jp_inst_name"])
            continue
        out.append({
            "id": r["certification_number"], "pref": int(r["inst_location_prefecture_code"]),
            "name": re.sub(r"\s+", " ", x["jp_inst_name"]).strip(), "en": re.sub(r"\s+", " ", unicodedata.normalize("NFKC", x["jp_inst_name_alpha"] or "")).strip(),
            "address": x["inst_location_prefecture"] + re.sub(r"\s+", " ", x["inst_location_address"]).strip(),
            "fee": [round(min(fees)), round(max(fees))] if fees else None, "learn": learn(open_to),
            "url": PAGE + r["certification_number"], "lat": pos[0], "lng": pos[1], **({"approx": True} if pos[2] else {}),
        })
    (ROOT / "data" / "schools.json").write_text(json.dumps({"checked": str(date.today()), "list": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "곳, 위치를 못 찾아 뺀 곳", lost, "/ 직업용 과정만 있어 뺀 곳", skipped)


if __name__ == "__main__":
    main()
