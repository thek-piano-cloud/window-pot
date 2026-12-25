"""농사로 '잎을 관상하는 실내식물'의 광도 검색 분류를 읽어
src/config.mjs 표에 있는 식물만 이름·학명·광도 구간을 원문 그대로 data/source/rda_light.json 에 적는다. 한 번 받아 두고 쓴다.
출처: 농촌진흥청 농사로 https://www.nongsaro.go.kr/portal/ps/psz/psza/contentMain.ps?menuId=PS00376"""
import html, json, pathlib, re, time, urllib.parse, urllib.request

URL = "https://www.nongsaro.go.kr/portal/ps/psz/psza/contentMain.ps"
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "source" / "rda_light.json"
UA = {"User-Agent": "Mozilla/5.0"}


def page(extra, idx=1):
    q = [("menuId", "PS00376"), ("pageIndex", idx), ("pageSize", 100), ("pageUnit", 100)] + extra
    with urllib.request.urlopen(urllib.request.Request(URL + "?" + urllib.parse.urlencode(q), headers=UA), timeout=40) as r:
        return r.read().decode("utf-8", "replace")


def rows(t):
    out = {}
    for no, body in re.findall(r"fncContentSub\('(\d+)'\)([\s\S]*?)</li>", t):
        dt = re.search(r"<dt[^>]*><span>(.*?)</span><br/?>([\s\S]*?)</dt>", body)
        dd = re.search(r"<dd>([\s\S]*?)</dd>", body)
        clean = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()
        out[no] = {"name": clean(dt[2]), "family": clean(dt[1]), "sci": clean(dd[1]) if dd else ""}
    return out


def every(extra):
    got, idx = {}, 1
    while True:
        t = page(extra, idx)
        total = int(re.search(r"전체[\s\S]{0,120}?([\d,]+)[\s\S]{0,60}?개의 정보", t)[1].replace(",", ""))
        r = rows(t)
        got.update(r)
        time.sleep(0.6)
        if len(got) >= total or not r:
            return got, total
        idx += 1


def main():
    first = page([])
    plants, total = every([])
    print("전체", total, len(plants))
    for field, key in (("Light", "light"),):
        opts = re.findall(rf'name="sDtlSrch{field}C" value="(\d+)"\s*/>&nbsp;([^<]+)</label>', first)
        for code, label in opts:
            got, n = every([("detailSrch", "Y"), (f"sDtlSrch{field}", code), (f"sDtlSrch{field}C", code)])
            print(key, code, label, n, len(got))
            for no in got:
                plants.setdefault(no, got[no]).setdefault(key, []).append(label.strip())
    used = set(re.findall(r"id: '(\d+)'", (OUT.parents[2] / "src" / "config.mjs").read_text(encoding="utf-8")))
    plants = {no: {k: p[k] for k in ("name", "sci", "light") if k in p} for no, p in sorted(plants.items()) if no in used}
    OUT.write_text(json.dumps({"source": URL + "?menuId=PS00376", "read": time.strftime("%Y-%m-%d"), "plants": plants},
                              ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
