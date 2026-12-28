"""오크하우스와 보더리스 하우스의 공개 페이지에서 집의 사실 정보만 모아 data/homes.json 을 만든다. Python 3.11, 추가 패키지 없음.

사용: python scripts/build_homes.py <받은 페이지를 둘 폴더>
- 이름, 동네, 가까운 역, 월세, 관리비, 입주비, 방 구조, 넓이, 좌표, 공식 주소만 쓴다.
- 사진과 도면은 가져오지 않고, 업체 페이지에 도면이 있는지만 적어 그 자리로 연결한다.
- 이미 받은 페이지는 다시 받지 않고, 한 번에 두 개까지만 천천히 받는다.
- robots.txt가 막은 크로스하우스와, 재사용에 허락이 필요한 GG하우스는 쓰지 않는다."""
import gzip, html, json, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OAK, BL = "https://www.oakhouse.jp", "https://www.borderless-house.com/jp/sharehouse/"
PREF = {"東京都": 13, "埼玉県": 11, "千葉県": 12, "神奈川県": 14, "愛知県": 23, "京都府": 26, "大阪府": 27, "兵庫県": 28, "福岡県": 40}
# 지도 좌표가 없는 보더리스 하우스: 공식 페이지 ACCESS에 적힌 가장 가까운 역, 걷는 시간(분), 현
BL_STATION = {
    "asakusa-iriya": ("入谷", 9, 13), "bentencho": ("弁天町", None, 27), "honkomagome1": ("本駒込", 2, 13), "itabashi_kuyakushomae": ("板橋区役所前", 1, 13),
    "kamigamo": ("北山", 19, 26), "kasuga": ("春日", 8, 13), "kikukawa": ("菊川", 6, 13), "kikukawa2": ("菊川", 6, 13), "kitasenju2": ("北千住", 3, 13),
    "kobe-motomachi": ("元町", 4, 28), "kyoto-hanazono1": ("花園", 4, 26), "kyoto-kuramaguchi": ("鞍馬口", 15, 26), "kyoto-saiin": ("西院", None, 26),
    "kyoto-saiin2": ("西院", None, 26), "kyoto_kinugasa": ("北野白梅町", 20, 26), "nishijin": ("北野白梅町", 20, 26), "machiya2": ("町屋", 8, 13),
    "meidaimae": ("明大前", 8, 13), "nakano": ("中野", 10, 13), "nakano3": ("新中野", 6, 13), "nihombashi": ("人形町", 4, 13), "omori": ("大森", 3, 13),
    "omori2": ("大森", 10, 13), "omotesando": ("明治神宮前", 10, 13), "roppongi": ("六本木", 4, 13), "sangen_jaya": ("三軒茶屋", 9, 13),
    "shinagawa_togoshi3": ("戸越公園", 5, 13), "shinjuku_nakai": ("中井", 3, 13), "tabata": ("田端", 8, 13), "tamatsukuri": ("今里", 7, 27),
}
APARTMENTS = 240  # 원룸은 전체 목록에서 고르게 뽑는다


def get(url):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=40)
        return r.read()
    except Exception as e:
        print("못 받음", url, e)


def save(job):
    url, path = job
    if not path.exists():
        body = get(url)
        if body:
            path.write_bytes(gzip.compress(body))
        time.sleep(0.8)


def fetch(cache):
    (cache / "raw").mkdir(parents=True, exist_ok=True)
    (cache / "rawbl").mkdir(exist_ok=True)
    listing = cache / "oak_urls.txt"
    if not listing.exists():
        top = (get(OAK + "/sitemap.xml") or b"").decode("utf-8", "replace")
        urls = re.findall(r"<loc>\s*(.*?)\s*</loc>", top)
        for child in [u for u in urls if u.endswith(".xml")]:
            urls += re.findall(r"<loc>\s*(.*?)\s*</loc>", (get(child) or b"").decode("utf-8", "replace"))
        listing.write_text("\n".join(urls), encoding="utf-8")
    urls = listing.read_text(encoding="utf-8").split()
    houses = [u for u in urls if re.search(r"\.jp/house/\d+$", u)]
    rooms = [u for u in urls if re.search(r"\.jp/apartment/\d+$", u)]
    n = min(APARTMENTS, len(rooms))
    rooms = [rooms[int(i * len(rooms) / n)] for i in range(n)]
    with ThreadPoolExecutor(2) as ex:
        list(ex.map(save, [(u, cache / "raw" / (u.split(".jp/")[1].replace("/", "_") + ".gz")) for u in houses + rooms]))
    slugs = set()
    for region in ("jp", "osaka", "sendai"):
        f = cache / f"bl_{region}.json"
        if not f.exists():
            f.write_text(json.dumps(json.loads(get(BL + "searchplan/?region=" + region))["housePlans"], ensure_ascii=False), encoding="utf-8")
        slugs |= {p["house"]["slug"] for p in json.loads(f.read_text(encoding="utf-8"))}
    for s in sorted(slugs):
        save((BL + s + "/", cache / "rawbl" / (s + ".gz")))


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


num = lambda m: int(m[1].replace(",", "")) if m else None
span = lambda xs: [min(xs), max(xs)] if xs else None
day = lambda f: datetime.fromtimestamp(f.stat().st_mtime).strftime("%Y-%m-%d")


def rooms(raw):
    """방 구조(1K, 1R 등)와 넓이, 업체 페이지의 도면 자리"""
    kinds = set(re.findall(r"間取り[：:]?\s*</strong>\s*(?:<span>)?\s*(\d(?:R|S?L?D?K))(?![A-Z])", raw))
    size = [float(x) for x in re.findall(r"広さ[：:]?\s*</strong>\s*(\d+(?:\.\d+)?)\s*(?:㎡|m&sup2;|m²)", raw)]
    k = raw.find('id="drawing"')
    plan = "drawing" if k > 0 and "<img" in raw[k:raw.find("</section>", k)] else None
    return {"layout": sorted(kinds) or None, "size": span([x for x in size if x > 3]), "plan": plan}


def oak(f):
    raw = gzip.decompress(f.read_bytes()).decode("utf-8", "replace")
    kind, no = f.stem.split("_")
    body = re.sub(r"(?s)<(script|style).*?</\1>|<!--.*?-->", "", raw)
    title = text(re.search(r"(?s)<title>(.*?)</title>", raw)[1])
    name = re.sub(r"^【オークハウス】|の(シェアハウス|ソーシャルレジデンス|アパート|賃貸)?(物件)?情報.*$", "", title).split("|")[0].strip()
    lat, lng = re.search(r"\blat\s*=\s*([\d.]+)", raw), re.search(r"\blng\s*=\s*([\d.]+)", raw)
    k = body.find(">住所<")
    addr = text(body[k + 1:body.find("</li>", k)]).removeprefix("住所").strip()
    addr = next((addr[addr.find(p):] for p in PREF if p in addr), addr)
    pref = next((v for p, v in PREF.items() if addr.startswith(p)), None)
    st = re.search(r"(?s)最寄り駅1：.*?</a>\s*/\s*<a[^>]*>(.*?)</a>\s*まで(.*?)</span>", body)
    walk = re.search(r"徒歩\s*(\d+)分", text(st[2])) if st else None
    rent, common, once, term, long = [], [], [], None, False
    # 오크하우스가 직접 빌려주는 방: 방 종류마다 월세 범위, 계약료, 관리비가 적혀 있다
    for m in re.finditer(r'(?s)p-room__common__description">(.*?)</p>', body):
        got = [int(x.replace(",", "")) for x in re.findall(r"¥\s*([\d,]+)", m[1].split("<span")[0])]
        rest = text(m[1])
        fee, com = re.search(r"契約料[^¥]*¥\s*([\d,]+)", rest), re.search(r"共益費[^¥]*¥\s*([\d,]+)", rest)
        if got and fee and com:
            rent += got; once.append(num(fee)); common.append(num(com))
    # 중개하는 장기 계약 원룸: 방마다 월세와 초기비용 견적이 적혀 있다
    if not rent and "毎月費用" in body:
        for part in text(body).split("毎月費用")[1:]:
            part = part[:900]
            r, c = num(re.search(r"賃料 ¥\s*([\d,]+)", part)), num(re.search(r"共益費・管理費 ¥\s*([\d,]+)", part)) or 0
            est = num(re.search(r"初期費用概算 ¥\s*([\d,]+)", part))
            if r and est and est > r + c:
                rent.append(r); common.append(c); once.append(est - r - c); long = True
                t = re.search(r"契約期間 (\d+)年", part)
                term = int(t[1]) if t else term
    if not (rent and lat and lng and pref and st and walk):
        return None
    cond = text(body)
    cond = cond[cond.find("初期費用と条件"):][:400]
    return {"id": ("os" if kind == "house" else "oa") + no, "by": "오크하우스", "type": "share" if kind == "house" else "oneroom", "name": name, "pref": pref,
            "addr": addr, "lat": round(float(lat[1]), 6), "lng": round(float(lng[1]), 6), "st": re.sub(r"\(.*?\)", "", text(st[1])), "walk": int(walk[1]),
            "rent": span(rent), "common": span(common), "once": span(once), "long": long, "term": term,
            "foreign": "外国人入居可" in cond, "furnished": "家具・家電付き" in cond, "url": f"{OAK}/{kind}/{no}", "checked": day(f), **rooms(raw)}


def borderless(cache, stations, cities):
    plans = {}
    for region in ("jp", "osaka", "sendai"):
        for p in json.loads((cache / f"bl_{region}.json").read_text(encoding="utf-8")):
            if not (p["isDisable"] or p["isExpired"] or p["isHidden"] or p["house"]["isDisable"] or p["house"]["isExpired"]):
                plans.setdefault(p["house"]["slug"], []).append(p)
    for slug, ps in sorted(plans.items()):
        f = cache / "rawbl" / (slug + ".gz")
        if not f.exists():
            continue
        raw = gzip.decompress(f.read_bytes()).decode("utf-8", "replace")
        m = re.search(r"ll=([\d.]+)(?:%2C|,)([\d.]+)", raw)
        ref = None
        if not m:
            ja, walk, pref = BL_STATION.get(slug, (None, None, None))
            ref = next((s for s in stations if s["ja"].startswith(ja) and s["ja"][len(ja):len(ja) + 1] in ("駅", "〈", "(", "（") and min(cities.values(), key=lambda c: (c["lat"] - s["lat"]) ** 2 + (c["lng"] - s["lng"]) ** 2)["pref"] == pref), None) if ja else None
            if not ref:
                print("역을 못 찾음", slug, ja)
                continue
        lat, lng = (float(m[1]), float(m[2])) if m else (ref["lat"], ref["lng"])
        yield {"id": "bl-" + slug, "by": "보더리스 하우스", "type": "share", "name": ps[0]["i18n"]["ja"]["name"], "ko": (ps[0]["i18n"].get("ko") or {}).get("name"),
               "pref": None if m else pref, "addr": "", "lat": round(lat, 6), "lng": round(lng, 6), "st": None if m else ref["ja"], "walk": None if m else walk, "approx": not m,
               "rent": span([p["monthlyRent"] for p in ps]), "common": span([p["monthlySumCost"] - p["monthlyRent"] for p in ps]), "once": [45000, 45000],
               "long": False, "term": None, "foreign": True, "furnished": True, "url": f"{BL}{slug}/", "checked": day(f),
               "photo": "house-photo" if 'id="house-photo"' in raw else None, "plan": "house-floor-plan" if re.search(r'(?s)id="house-floor-plan".{0,300}?rel="floorPlan"', raw) else None}


def main():
    cache = Path(sys.argv[1])
    if "--no-fetch" not in sys.argv:
        fetch(cache)
    stations = json.loads((ROOT / "data" / "stations.json").read_text(encoding="utf-8"))
    cities = {c["code"]: c for c in json.loads((ROOT / "data" / "cities.json").read_text(encoding="utf-8"))}
    d2 = lambda a, b: (a["lat"] - b["lat"]) ** 2 + ((a["lng"] - b["lng"]) * 0.82) ** 2
    files = [f for f in sorted((cache / "raw").glob("*.gz")) if re.fullmatch(r"(house|apartment)_\d+", f.stem)]
    homes = [h for h in map(oak, files) if h]
    print("오크하우스", len(files), "쪽 중", len(homes))
    out = []
    for h in homes + list(borderless(cache, stations, cities)):
        near = min(stations, key=lambda s: d2(s, h))
        if h["st"]:
            same = [s for s in stations if s["ja"] == h["st"] and d2(s, h) < 0.003]
            h["st"] = (min(same, key=lambda s: d2(s, h))["ko"] if same else None) or h["st"]
        else:  # 보더리스는 역 이름이 본문에만 있어 지도상 가장 가까운 역을 쓴다
            h["st"] = near["ko"] or near["ja"]
        if not h["pref"]:
            h["pref"] = min(cities.values(), key=lambda c: d2(c, h))["pref"]
        out.append({k: v for k, v in h.items() if v not in (None, False, "")})
    (ROOT / "data" / "homes.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    count = {}
    for h in out:
        count[(h["type"], h["pref"])] = count.get((h["type"], h["pref"]), 0) + 1
    print(len(out), "곳", sorted(count.items()))


if __name__ == "__main__":
    main()
