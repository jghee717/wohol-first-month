"""위치·교실 데이터를 만든다. 표준 라이브러리만 사용. 실행: py scripts/build_data.py

출처
- 역 이름·좌표, 시구정촌 한국어 이름: Wikidata (CC0)
- 도도부현·시구정촌: Geolonia japanese-addresses-v2
- 교실 주소 좌표: 국토지리원 주소 검색
"""
import json, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data"
CACHE = Path(__file__).resolve().parent / ".cache"
UA = {"User-Agent": "static-dataset-builder/1.0"}
PREF_KO = "홋카이도 아오모리현 이와테현 미야기현 아키타현 야마가타현 후쿠시마현 이바라키현 도치기현 군마현 사이타마현 지바현 도쿄도 가나가와현 니가타현 도야마현 이시카와현 후쿠이현 야마나시현 나가노현 기후현 시즈오카현 아이치현 미에현 시가현 교토부 오사카부 효고현 나라현 와카야마현 돗토리현 시마네현 오카야마현 히로시마현 야마구치현 도쿠시마현 가가와현 에히메현 고치현 후쿠오카현 사가현 나가사키현 구마모토현 오이타현 미야자키현 가고시마현 오키나와현".split()


def get(url, accept="application/json", tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, "Accept": accept})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3)


def sparql(name, q):
    """Wikidata는 호출 제한이 있어 받은 응답을 .cache에 두고 다시 쓴다. 새로 받으려면 폴더를 지운다."""
    f = CACHE / f"{name}.json"
    if not f.exists():
        CACHE.mkdir(exist_ok=True)
        url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": q})
        f.write_text(json.dumps(get(url, "application/sparql-results+json")), encoding="utf-8")
    return json.loads(f.read_text(encoding="utf-8"))["results"]["bindings"]


def val(row, key):
    return row[key]["value"] if key in row else None


Q_CITY = """SELECT ?code ?ja ?ko WHERE { ?s wdt:P429 ?code; wdt:P17 wd:Q17; rdfs:label ?ja FILTER(LANG(?ja)="ja"). ?s rdfs:label ?ko FILTER(LANG(?ko)="ko")
 FILTER NOT EXISTS{?s wdt:P576 ?y} }"""
Q_STATION = """SELECT ?s ?ja ?ko ?en ?kana ?c WHERE { ?s wdt:P31/wdt:P279* wd:Q55488; wdt:P17 wd:Q17; wdt:P625 ?c.
 ?s rdfs:label ?ja FILTER(LANG(?ja)="ja").
 OPTIONAL{?s rdfs:label ?ko FILTER(LANG(?ko)="ko")} OPTIONAL{?s rdfs:label ?en FILTER(LANG(?en)="en")}
 OPTIONAL{?s wdt:P1814 ?kana}
 FILTER NOT EXISTS{?s wdt:P3999 ?x} FILTER NOT EXISTS{?s wdt:P576 ?y} }"""
Q_STATION_CITY = """SELECT ?s (SAMPLE(?code) AS ?c) WHERE { ?s wdt:P31/wdt:P279* wd:Q55488; wdt:P17 wd:Q17;
 wdt:P131 ?a. ?a wdt:P429 ?code. } GROUP BY ?s"""


OPERATORS = ("JR東日本|JR西日本|JR東海|東京メトロ|大阪メトロ|都営地下鉄|京都市営地下鉄|名古屋市営地下鉄|横浜市営地下鉄|神戸市営地下鉄|"
             "仙台市地下鉄|福岡市地下鉄|名古屋臨海高速鉄道|横浜高速鉄道|京成電鉄|京浜急行電鉄|京王電鉄|京阪電気鉄道|南海電気鉄道|"
             "名古屋鉄道|小田急電鉄|東急電鉄|東武鉄道|西武鉄道|相模鉄道|近畿日本鉄道|阪急電鉄")
PREFIX = re.compile(rf"^(?:(?:{OPERATORS})・?)+(?:\s?(?:京王|南北|有楽町)線)?\s*(?=.+駅$)")


def merge_operators(rows):
    """운영사별로 따로 등록된 같은 역(東京メトロ新宿駅 등)을 하나로 합친다. JR難波駅처럼 정식 역명인 것은 그대로 둔다."""
    for r in rows:
        name = PREFIX.sub("", r["ja"])
        r["split"] = name != r["ja"]
        if r["split"]:
            r.update(ja=name, kana=None)
    rows.sort(key=lambda r: (r["ja"], r["split"], r["ko"] is None))
    out = []
    for r in rows:
        twin = next((o for o in reversed(out[-12:]) if o["ja"] == r["ja"] and (o["split"] or r["split"])
                     and abs(o["lat"] - r["lat"]) < 0.012 and abs(o["lng"] - r["lng"]) < 0.014), None)
        if twin:
            for k in ("ko", "en", "kana", "city"):
                twin[k] = twin[k] or r[k]
        else:
            out.append(r)
    for r in out:
        del r["split"]
    return out


def main():
    addr = get("https://japanese-addresses-v2.geoloniamaps.com/api/ja.json")
    city_ko_rows = sparql("cities", Q_CITY)
    st_rows = sparql("stations", Q_STATION)
    stc_rows = sparql("station_city", Q_STATION_CITY)

    # Geolonia 코드는 검사 숫자까지 6자리, Wikidata P429도 6자리라 그대로 맞춘다
    city_ko = {}
    for r in city_ko_rows:
        if val(r, "ko"):
            city_ko.setdefault(val(r, "code").zfill(6), val(r, "ko"))

    prefs, cities, missing = [], [], 0
    for i, p in enumerate(addr["data"]):
        prefs.append({"code": i + 1, "ja": p["pref"], "ko": PREF_KO[i], "en": p["pref_r"], "kana": p["pref_k"],
                      "lng": round(p["point"][0], 5), "lat": round(p["point"][1], 5)})
        for c in p["cities"]:
            code = str(c["code"]).zfill(6)
            ja = c.get("county", "") + c["city"] + c.get("ward", "")
            ko = city_ko.get(code)
            if not ko:  # 북방 영토의 폐지된 촌 등, 살 수 있는 곳이 아니다
                missing += 1
                continue
            cities.append({"code": code, "pref": i + 1, "ja": ja, "short": c.get("ward") or c["city"],
                           "kana": c.get("city_k", "") + c.get("ward_k", ""),
                           "en": " ".join(x for x in (c.get("city_r"), c.get("ward_r")) if x),
                           "ko": ko, "lng": round(c["point"][0], 5), "lat": round(c["point"][1], 5)})
    # 정령시의 구에는 시 이름을 붙인다: "주오구" -> "오사카시 주오구"
    city_name_ko = {val(r, "ja"): val(r, "ko") for r in city_ko_rows if val(r, "ko")}
    for c in cities:
        if c["short"] != c["ja"] and c["ja"].endswith("区"):
            parent = c["ja"][: -len(c["short"])]
            if parent in city_name_ko and c["ko"]:
                c["ko"] = f"{city_name_ko[parent]} {c['ko'].split()[-1]}"
    valid = {c["code"] for c in cities}

    st_city = {val(r, "s"): val(r, "c").zfill(6) for r in stc_rows}
    seen, stations = {}, []
    for r in st_rows:
        sid = val(r, "s")
        ja = val(r, "ja")
        m = re.match(r"Point\(([\d.]+) ([\d.]+)\)", val(r, "c"))
        if not m or not ja.endswith("駅"):
            continue
        lng, lat = float(m[1]), float(m[2])
        row = {"ja": ja, "ko": val(r, "ko"), "en": val(r, "en"), "kana": val(r, "kana"),
               "lng": round(lng, 5), "lat": round(lat, 5), "city": st_city.get(sid)}
        if row["city"] not in valid:
            row["city"] = None
        key = (ja, round(lng, 2), round(lat, 2))
        old = seen.get(key)
        if old is None:
            seen[key] = row
        else:
            for k in ("ko", "en", "kana", "city"):
                old[k] = old[k] or row[k]
    stations = merge_operators(list(seen.values()))

    def nearest(lat, lng):
        return min(stations, key=lambda s: (s["lat"] - lat) ** 2 + ((s["lng"] - lng) * 0.82) ** 2)

    def place(c):
        geo = c.pop("geo", None)
        if geo:
            s = next(s for s in stations if s["ja"] == geo.split(":")[1] and s["ko"])
            return {**c, "lat": s["lat"], "lng": s["lng"], "approx": True}
        hits = get("https://msearch.gsi.go.jp/address-search/AddressSearch?" + urllib.parse.urlencode({"q": c["address"]}))
        town = re.sub(r"[\d-]+$", "", c["address"])
        hit = hits[0]
        lng, lat = hit["geometry"]["coordinates"]
        title = hit["properties"]["title"]
        if town.split("区")[-1][:2] not in title:
            raise SystemExit(f"좌표 확인 필요: {c['address']} -> {title}")
        out = {**c, "lat": round(lat, 5), "lng": round(lng, 5), "approx": False}
        if not c.get("station"):
            s = nearest(lat, lng)
            out["station"] = f"{s['ko'] or s['ja']} (지도상 가장 가까운 역)"
        return out

    src = json.loads((ROOT / "scripts" / "classes_src.json").read_text(encoding="utf-8"))
    with ThreadPoolExecutor(3) as ex:
        classes = list(ex.map(place, src))

    dump = lambda n, d: (OUT / n).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    dump("prefs.json", prefs); dump("cities.json", cities); dump("stations.json", stations)
    (OUT / "classes.json").write_text(json.dumps(classes, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"현 {len(prefs)} / 시구정촌 {len(cities)} (한국어 이름 없음 {missing}) / 역 {len(stations)} "
          f"(한국어 없음 {sum(not s['ko'] for s in stations)}, 시 없음 {sum(not s['city'] for s in stations)}) / 교실 {len(classes)}")


if __name__ == "__main__":
    main()
