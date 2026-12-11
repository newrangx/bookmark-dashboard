# 인스타 newr318 '저장됨 > 모든 게시물' 수집분 -> data/ig-newr318-bookmarks.json + thumbs/ig_newr318_*.jpg
import io, json, os, re, time, urllib.request, datetime
from PIL import Image

AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
EPOCH_MS = 1314220021721

TITLE = {
    "Dd0DnW7A_bh": "오행 문자도 · 한글 키링 브랜딩 (스내빗 하우스)",
    "Dd-4tyMEgUP": "기억 속 파리만 평생 그린 화가, 미셸 들라크루아",
    "DbAstzWvwTj": "유튜버 촬영 장비 4년 세팅 공유 (카메라·렌즈·조명)",
    "Dd_ZJ6Gv_oA": "Adobe Illustrator 2027 — 편집 가능한 3D 텍스트",
    "DdyiLArvo-G": "Adobe Illustrator 2027 — 로고를 배경색에 맞추기",
    "DdgfmHVJNv8": "바퀴 달린 모노포드 + V마운트 촬영 세팅",
    "DafCmi-MDvw": "광고비는 쓰는데 이익이 줄어드는 이유",
    "DdQ6tUugKkS": "LOCAL CREATOR TALK — 더현대 에딧 뎁트 'NEO LOCAL'",
    "DdN3eYDmGMX": "성공노트 — 자기계발 동기부여 채널",
    "Dc_XlFuzBRI": "스낵팩 버튼핀 패키징 (cofecostudio)",
    "DWUlxsxkcvz": "스프링 제본 마감 — stories to feed",
    "DbEXbXQJL34": "Chamadinha com fotos — 유아 출석판 디자인",
    "DaVADbrMCBE": "한 장으로 만드는 원페이지 zine 도구 (onepagezine.com)",
}
TAGS = {
    "Dd0DnW7A_bh": ["디자인 레퍼런스", "로고·브랜딩"],
    "Dd-4tyMEgUP": ["디자인 레퍼런스"],
    "DbAstzWvwTj": ["툴 튜토리얼", "생활·DIY·문구"],
    "Dd_ZJ6Gv_oA": ["툴 튜토리얼"],
    "DdyiLArvo-G": ["툴 튜토리얼"],
    "DdgfmHVJNv8": ["툴 튜토리얼"],
    "DafCmi-MDvw": ["마케팅·비즈니스"],
    "DdQ6tUugKkS": ["여행·공간·전시"],
    "DdN3eYDmGMX": ["글귀·마인드셋"],
    "Dc_XlFuzBRI": ["디자인 레퍼런스", "인쇄·제작 실무"],
    "DWUlxsxkcvz": ["인쇄·제작 실무"],
    "DbEXbXQJL34": ["디자인 레퍼런스"],
    "DaVADbrMCBE": ["인쇄·제작 실무", "툴 튜토리얼"],
}


def decode(sc):
    n = 0
    for ch in sc:
        n = n * 64 + AL.index(ch)
    return n


def created(sc):
    ms = (decode(sc) >> 23) + EPOCH_MS
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def clean(cap, user):
    t = cap or ""
    t = re.sub(r"View all \d+ comments?$", "", t).strip()
    lines = t.split("\n")
    if lines and lines[0].strip().lstrip(">").strip() == user:
        lines = lines[1:]
    t = "\n".join(lines)
    t = re.sub(r"[ \t]+\n", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t).strip()
    return t


raw = json.load(open("data/_ig318_raw.json", encoding="utf-8"))
order = "Dd0DnW7A_bh Dd-4tyMEgUP DbAstzWvwTj Dd_ZJ6Gv_oA DdyiLArvo-G DdgfmHVJNv8 DafCmi-MDvw DdQ6tUugKkS DdN3eYDmGMX Dc_XlFuzBRI DWUlxsxkcvz DbEXbXQJL34 DaVADbrMCBE".split()
os.makedirs("thumbs", exist_ok=True)

items, thumb_ok, thumb_fail = [], [], []
for rank, code in enumerate(order, 1):
    r = raw[code]
    body = clean(r["caption"], r["user"])
    dst_rel = "thumbs/ig_newr318_%s.jpg" % code
    dst = dst_rel
    if not (os.path.exists(dst) and os.path.getsize(dst) > 2000):
        try:
            req = urllib.request.Request(r["img"], headers={"User-Agent": "Mozilla/5.0"})
            b = urllib.request.urlopen(req, timeout=30).read()
            im = Image.open(io.BytesIO(b)).convert("RGB")
            w, h = im.size
            if w > 640:
                im = im.resize((640, int(h * 640 / w)), Image.LANCZOS)
            im.save(dst, "JPEG", quality=80, optimize=True)
            thumb_ok.append(code)
            time.sleep(0.4)
        except Exception as e:
            thumb_fail.append((code, str(e)[:60]))
    else:
        thumb_ok.append(code)
    items.append({
        "platform": "instagram",
        "account": "newr318",
        "url": "https://www.instagram.com/p/%s/" % code,
        "author": "@%s" % r["user"],
        "title": TITLE[code],
        "body": body,
        "createdAt": created(code),
        "savedAt": None,
        "savedOrder": rank,
        "tags": TAGS[code],
        "image": dst_rel if os.path.exists(dst) else "",
        "note": "인스타 저장 목록은 저장 시각을 주지 않아 savedAt 은 null. savedOrder 는 저장됨 그리드 순서(1 = 가장 최근 저장).",
        "source": "ig-newr318-sync-2026-12-11",
    })

out = {
    "version": "ig-newr318-sync-2026-12-11",
    "generatedAt": "2026-12-11T10:05:00+09:00",
    "source": "instagram.com/newr318/saved/all-posts (계정 newr318, 저장됨 > 모든 게시물 전량)",
    "cutoff": "2025-12-11",
    "note": "게시일은 게시물 미디어 ID에서 복원(게시글 페이지 <time datetime>과 대조 확인). 저장 시각은 인스타가 노출하지 않아 null. 13건 모두 2025-12-11 이후 게시물이라 제외분 없음.",
    "counts": {"instagram": len(items), "total": len(items)},
    "items": items,
}
json.dump(out, open("data/ig-newr318-bookmarks.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("items", len(items), "thumbs ok", len(thumb_ok), "fail", thumb_fail)
for it in items:
    print(it["createdAt"][:10], it["author"], it["title"], os.path.getsize(it["image"]) if it["image"] else "NO THUMB")
