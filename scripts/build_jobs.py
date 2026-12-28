"""YOLO WORK(YOLO JAPAN)가 검색엔진에 공개한 공고 주소 목록에서 아르바이트 공고의 사실 정보만 모아 data/jobs.json 을 만든다. Python 3.11, 추가 패키지 없음.

사용: python scripts/build_jobs.py <받은 내용을 둘 파일.jsonl> [--no-fetch]
- 공고 제목, 회사 이름, 급여, 가까운 역, 근무 시간, 일본어 수준만 쓴다. 사진과 업무 소개 글은 가져오지 않는다.
- robots.txt가 막은 /api/ 는 쓰지 않고, 공개된 공고 쪽을 한 번씩만 천천히 받는다. 거절(403, 429)되면 바로 멈춘다.
- 이미 받은 공고는 다시 받지 않는다."""
import gzip, html, json, re, sys, threading, time, unicodedata, urllib.error, urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://work.yolo-japan.com"
UA = {"User-Agent": "job-list-reader/1.0", "Accept-Encoding": "gzip"}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        body = r.read()
        return (gzip.decompress(body) if r.headers.get("Content-Encoding") == "gzip" else body).decode("utf-8")


def parse(page):
    found = [json.loads(m) for m in re.findall(r'<script type="application/ld\+json"[^>]*>([\s\S]*?)</script>', page)]
    d = next(x for x in found if x.get("@type") == "JobPosting")
    t = html.unescape(re.sub(r"<[^>]+>", "\n", re.sub(r"<(script|style)[\s\S]*?</\1>", "", page)))
    t = [x.strip() for x in t.split("\n") if x.strip()]
    i = t.index("공개 중") if "공개 중" in t else 0
    j = next((k for k in range(i, len(t)) if t[k].startswith("이 채용에 지원")), i + 60)
    at = d.get("jobLocation") or {}
    at = at[0] if isinstance(at, list) and at else at
    det = dict(re.findall(r"<li><strong>(최소 근무일수|최소 근무시간|근무 시간)</strong><br>([^<]*)", d.get("description", "")))
    return {"org": (d.get("hiringOrganization") or {}).get("name"), "posted": d.get("datePosted"), "until": d.get("validThrough"), "type": d.get("employmentType"),
            "pay": (d.get("baseSalary") or {}).get("value"), "addr": (at or {}).get("address"), "det": det, "head": t[i:j]}


def fetch(out):
    done = {json.loads(l)["id"] for l in out.open(encoding="utf-8")} if out.exists() else set()
    ids = [x for x in dict.fromkeys(re.findall(r"/ko/jobs/([0-9a-f-]{36})", get(SITE + "/sitemap.xml?file=jobs-ko"))) if x not in done]
    todo, lock, stop = iter(ids), threading.Lock(), threading.Event()
    with out.open("a", encoding="utf-8") as f:
        def run():
            while not stop.is_set():
                with lock:
                    x = next(todo, None)
                if x is None:
                    return
                t0 = time.time()
                try:
                    row = json.dumps({"id": x, **parse(get(f"{SITE}/ko/jobs/{x}"))}, ensure_ascii=False)
                    with lock:
                        f.write(row + "\n")
                        f.flush()
                except urllib.error.HTTPError as e:
                    if e.code in (403, 429):
                        print("거절돼서 멈춤", e.code)
                        stop.set()
                except Exception as e:
                    print("못 받음", x, e)
                time.sleep(max(0, 1.1 - (time.time() - t0)))
        ts = [threading.Thread(target=run) for _ in range(2)]
        [t.start() for t in ts]
        [t.join() for t in ts]


LEVEL = {"일본어 불문": "일본어 못해도 됨", "자기소개 수준": "자기소개 정도", "간단한 회화 수준": "간단한 회화", "일상 회화 수준": "일상 회화", "비즈니스 회화 수준": "업무 회화", "원어민 수준": "원어민 수준"}
UNIT = {"HOUR": "시급", "DAY": "일급", "MONTH": "월급"}
# 워킹홀리데이로 일할 수 없는 풍속영업으로 보이는 공고는 싣지 않는다
NIGHT = re.compile(r"파칭코|파친코|パチンコ|슬롯|캬바|キャバ|카바레|호스트|호스티스|ホスト|스낵\s?바|スナック|나이트|ラウンジ|라운지 스태프|걸즈|ガールズ|マージャン|마작")

# 제목에 다른 비자를 가진 사람을 뽑는다고 적힌 공고는 워홀로 지원할 수 없어 뺀다
OTHER_VISA = re.compile(r"영주.{0,2}정주|정주자|배우자\s?(비자|OK)|기술.{0,2}인문지식|특정기능")


def kinds(cat, title):
    c = " ".join(cat)
    got = [k for k, p in (("conv", r"편의점|コンビニ"), ("cafe", r"카페|カフェ"), ("hotel", r"호텔|여관|리조트|ホテル|旅館"), ("warehouse", r"창고|물류센터|倉庫|포장|피킹|仕分"), ("clean", r"청소|清掃|クリーニング"), ("drive", r"배달|배송|운전사|드라이버|配達")) if re.search(p, c + " " + title)]
    if cat and cat[0] == "음식" and "cafe" not in got or re.search(r"조리|주방|홀 스태프|레스토랑|식당", c):
        got.append("food")
    return got


def main():
    raw = Path(sys.argv[1])
    if "--no-fetch" not in sys.argv:
        fetch(raw)
    load = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
    prefs, cities, stations = {p["ko"]: p["code"] for p in load("prefs.json")}, load("cities.json"), load("stations.json")
    pref_of = {c["code"]: c["pref"] for c in cities}
    bare = lambda s: re.sub(r"[〈<（(].*$|駅$", "", re.sub(r"[〈<（(].*$", "", unicodedata.normalize("NFKC", s))).replace("ヶ", "ケ").strip()
    by_name = {}
    for s in stations:
        by_name.setdefault(bare(s["ja"]), []).append(s)
    d2 = lambda a, b: (a["lat"] - b["lat"]) ** 2 + ((a["lng"] - b["lng"]) * 0.82) ** 2
    out, seen, drop = [], set(), {}
    miss = lambda why: drop.__setitem__(why, drop.get(why, 0) + 1)
    for line in raw.open(encoding="utf-8"):
        x = json.loads(line)
        h, addr, pay = x["head"], x["addr"] or {}, x["pay"] or {}
        if x["type"] != "PART_TIME" and "워킹홀리데이 OK" not in h:
            miss("아르바이트가 아님"); continue
        pref = prefs.get(addr.get("addressRegion"))
        lo, hi = pay.get("minValue", pay.get("value")), pay.get("maxValue", pay.get("value"))
        if h[0] != "공개 중" or not pref or not lo or pay.get("unitText") not in UNIT:
            miss("급여나 지역이 없음"); continue
        title = re.sub(r"\s+", " ", re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F★☆◆◇■□●○♪]", "", h[1])).strip()
        cut = h.index("급여")
        cat = [c for c in h[2:cut] if c not in ("›", "사진")]
        if NIGHT.search(title + " " + " ".join(cat)):
            miss("풍속영업일 수 있음"); continue
        if OTHER_VISA.search(title) and "워킹홀리데이" not in title and "워킹홀리데이 OK" not in h:
            miss("다른 비자용"); continue
        city = next((c for c in cities if c["pref"] == pref and addr.get("addressLocality") and c["ja"].endswith(addr["addressLocality"])), None)
        m = re.match(r"（(.+?)(?:\s+(徒歩|車|バス)(\d+)分)?）$", h[h.index("근무지") + 2]) if "근무지" in h else None
        st = None
        if m:
            near = [s for s in by_name.get(bare(m[1]), []) if (d2(s, city) < 0.09 if city else pref_of.get(s["city"]) == pref)]
            st = min(near, key=lambda s: d2(s, city) if city else 0) if near else None
        at = st or city
        if not at:
            miss("위치를 못 찾음"); continue
        key = (x["org"], title, pay.get("unitText"), lo, hi, at["lat"])
        if key in seen:
            miss("같은 공고"); continue
        seen.add(key)
        level = next((LEVEL[v] for v in h if v in LEVEL), None)
        hours = re.sub(r"(\d\d:\d\d):00", r"\1", x["det"].get("근무 시간", "")).replace("〜", "~")
        out.append({k: v for k, v in {
            "id": x["id"], "title": title, "org": x["org"], "pref": pref, "kinds": kinds(cat, title), "cat": " · ".join(dict.fromkeys(c for c in cat if c != "기타")),
            "unit": UNIT[pay["unitText"]], "pay": [lo, hi], "st": (st["ko"] or st["ja"]) if st else None, "by": {"徒歩": "걸어서", "車": "차로", "バス": "버스로"}.get(m[2]) if st and m else None, "min": int(m[3]) if st and m and m[3] else None,
            "city": city["ko"] or city["ja"] if city else None, "lat": at["lat"], "lng": at["lng"], "level": level, "hours": hours,
            "days": x["det"].get("최소 근무일수", "").replace("~", " 이상"), "wh": "워킹홀리데이 OK" in h, "novice": "미경험 OK" in h or bool(re.search(r"미경험|未経験", title)), "until": (x["until"] or "")[:10],
        }.items() if v not in (None, "", False)})
    checked = datetime.fromtimestamp(raw.stat().st_mtime).strftime("%Y-%m-%d")
    (ROOT / "data" / "jobs.json").write_text(json.dumps({"checked": checked, "list": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    count = {}
    for j in out:
        for k in j["kinds"] or ["그 밖"]:
            count[k] = count.get(k, 0) + 1
    print(len(out), "건, 업종", count, "/ 뺀 것", drop)


if __name__ == "__main__":
    main()
