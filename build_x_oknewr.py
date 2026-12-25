#!/usr/bin/env python3
# X(@oknewr, 잠사당 / 구 @snvh318) 북마크 수집본 생성 — 2026-12-25
# x.com/i/history > 북마크 탭을 끝까지 스크롤해 전량 19건 수집.
# 그중 17건은 data/x-snvh318-bookmarks.json(2026-12-24 재수집분)에 이미 있는 글이라
# 제목·본문·썸네일을 그대로 옮기고, 새로 담긴 2건(Lovandfear, min_anko38)만 새로 정리한다.
import json

OLD = json.load(open("data/x-snvh318-bookmarks.json", encoding="utf-8"))
OLD_BY_ID = {it["url"].rsplit("/", 1)[1]: it for it in OLD["items"]}

SOURCE = "x-oknewr-sync-2026-12-25"
ACCOUNT = "oknewr"

# 목록 맨 위 → 아래 순서(1 = 가장 최근 저장). 2026-12-25 18:2x x.com/i/history 북마크 탭 실측 순서.
ORDER = [
    "2136063009848258962",  # Lovandfear   — 신규
    "2000141419630248310",  # megastro     — 기존
    "1913864404355150189",  # min_anko38   — 신규(구 컷오프로 빠졌던 글)
    "2131110274035794289",  # xmentalactivity — 기존
    "2131023916412109290",  # robjama      — 기존
    "2120139417461371238",  # historyinmemes
    "2106297016972423308",  # magical_autumn0
    "2102727963120951532",  # s_dai_wat
    "2100063625184718908",  # readswithravi
    "2096257814054257104",  # dommenrod
    "2089516537157943753",  # ku_ni_29
    "2089256319928922623",  # didicvj7
    "2089201744479936525",  # magic_ai_skill
    "2081384119876063405",  # not_gonna_tell_
    "2071079322056798257",  # kyocute82
    "2065337679886332072",  # kensy_tsukamoto
    "2053733729299055072",  # wildcatclub_
    "2046909080980406450",  # megastro
    "2041984684062863838",  # Sasaki___web
]

NEW = {
    "2136063009848258962": {
        "handle": "Lovandfear",
        "author": "🍂 (@Lovandfear)",
        "title": "뭘 해야 할지는 이미 아는데, 안락함과 타협하고 있을 뿐",
        "tags": ["글귀·마인드셋"],
        "thumb": None,
        "createdAt": "2026-12-24T11:34:42.000Z",
        "body": "이런 문구를 봤어:\n\n“뭘 해야 할지는 이미 알고 있잖아, 그냥 안락함과 타협하고 있을 뿐이야.”\n\n정말 공감됐어.\n\n(원문 영어 · X 화면의 한국어 자동번역)",
        "originalLang": "영어",
        "originalText": "i saw a quote that said: “You already know what to do, you're just negotiating with comfort.” And I felt that.",
    },
    "1913864404355150189": {
        "handle": "min_anko38",
        "author": "pitano: (@min_anko38)",
        "title": "시간의 밀도를 높이려면 삶을 ‘병렬적’으로 살아야 한다",
        "tags": ["글귀·마인드셋"],
        "thumb": None,
        "createdAt": "2025-04-20T07:56:46.000Z",
        "body": "시간의 밀도를 높이려면 삶을 ‘병렬적’으로 살아야 한다. “돈만 있다면”, “시간만 있다면”, “졸업만 한다면” 같은 조건을 달기 시작하면 삶은 자연스레 ‘직렬적’ 흐름에 갇히고 만다.",
    },
}

out = []
for i, tid in enumerate(ORDER, start=1):
    if tid in NEW:
        it = NEW[tid]
        row = {
            "platform": "x",
            "account": ACCOUNT,
            "url": "https://x.com/%s/status/%s" % (it["handle"], tid),
            "author": it["author"],
            "title": it["title"],
            "body": it["body"],
            "createdAt": it["createdAt"],
            "savedAt": None,
            "savedOrder": i,
            "tags": it["tags"],
            "source": SOURCE,
        }
        if it.get("thumb"):
            row["thumb"] = it["thumb"]
        if it.get("originalLang"):
            row["originalLang"] = it["originalLang"]
        if it.get("originalText"):
            row["originalText"] = it["originalText"]
        out.append(row)
    else:
        old = OLD_BY_ID[tid]
        row = dict(old)
        row["account"] = ACCOUNT
        row["source"] = SOURCE
        row["savedOrder"] = i
        out.append(row)

assert len(out) == len(ORDER)

data = {
    "version": SOURCE,
    "generatedAt": "2026-12-25T18:25:00+09:00",
    "source": "x.com/i/history > 북마크 (계정 @oknewr, 잠사당 — 구 @snvh318)",
    "cutoff": None,
    "note": "X 북마크 탭을 맨 위부터 끝까지 스크롤해 전량 수집(19건). 계정 핸들이 @snvh318에서 @oknewr로 바뀐 같은 계정이며, 2026-12-24 @snvh318 재수집분 17건(이미 data/x-snvh318-bookmarks.json에 있음)에 새로 담긴 2건(Lovandfear 2136063009848258962, min_anko38 1913864404355150189)을 더해 savedOrder 1~19(1 = 목록 맨 위, 가장 최근 저장)로 정리. 게시일 컷오프 없음 — 이전 수집에서 제외됐던 2025-04-20 글(min_anko38)도 이번에는 포함. 긴 글은 '더 보기'를 펼쳐 전문 수집. 원문이 한국어가 아닌 글은 X 화면의 한국어 자동번역문을 본문으로 쓰고, 새로 담긴 Lovandfear 글은 '원본 보기'로 확인한 영어 원문도 originalText에 남김.",
    "counts": {"x": len(out), "new": len(NEW), "duplicate": len(out) - len(NEW), "total": len(out)},
    "items": out,
}

with open("data/x-oknewr-bookmarks.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print("wrote", len(out), "items (new", len(NEW), "/ dup", len(out) - len(NEW), ")")
