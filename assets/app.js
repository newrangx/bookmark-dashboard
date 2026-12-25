/* 북마크 — 단일 정적 앱. 데이터는 이 브라우저의 localStorage에만 저장됩니다. */
(function () {
  "use strict";

  var LS_ITEMS = "bmhub.v1.items";
  var LS_PREF = "bmhub.v1.pref";
  var PAGE = 30;
  var PRELOAD_MARGIN = 600; /* 이 거리 안으로 하단 센티넬이 들어오면 다음 묶음을 미리 잇습니다 */
  var LEGACY_SEED_SOURCE = "instagram-2026-11-22"; /* 11/22 노션에서 넘어온 옛 시드 표식 */
  var LIVE_SYNC_SOURCE = "live-sync-2026-12-24"; /* 스레드·인스타에서 직접 긁어온 최신 저장글 */
  /* 앞서 배포된 수집본은 스레드 추천 피드가 섞여 있어 보드에서 걷어냅니다. */
  var PURGED_SYNC_SOURCES = ["live-sync-2026-12-11", "live-sync-2026-12-11.1"];
  var TG_SYNC_SOURCE = "telegram-sync-2026-12-24"; /* 텔레그램 '저장한 메시지' 중 링크가 있는 글만 */
  var X_SYNC_SOURCE = "x-sync-2026-12-11"; /* X(@newrangx) '역사 > 북마크'에서 모은 북마크 */
  var X318_SYNC_SOURCE = "x-snvh318-sync-2026-12-24"; /* X 두 번째 계정(@snvh318, 잠사당) 북마크 */
  var XOKNEWR_SYNC_SOURCE = "x-oknewr-sync-2026-12-25"; /* X 계정 @oknewr(잠사당, 구 @snvh318) 북마크 2026-12-25 수집분 */
  var IG318_SYNC_SOURCE = "ig-newr318-sync-2026-12-11"; /* 인스타 두 번째 계정(@newr318) '저장됨 > 모든 게시물' */

  var CATS = {
    A: "툴 튜토리얼", B: "로고·브랜딩", C: "PPT·발표자료", D: "디자인 레퍼런스",
    E: "인쇄·제작 실무", F: "마케팅·비즈니스", G: "커리어·구직", H: "AI·테크·앱",
    I: "생활·DIY·문구", J: "글귀·마인드셋", K: "여행·공간·전시", L: "보관(광고·유머)"
  };

  var PLATFORM = {
    instagram: { label: "인스타그램", short: "인스타그램", color: "var(--badge-ig)" },
    threads: { label: "스레드", short: "스레드", color: "var(--badge-th)" },
    x: { label: "트위터", short: "트위터", color: "var(--badge-x)" },
    telegram: { label: "텔레그램", short: "텔레그램", color: "var(--badge-tg)" },
    other: { label: "기타", short: "＋", color: "var(--badge-other)" }
  };

  var state = {
    items: [],
    view: { platform: "all", status: "all", tag: null, q: "", sort: "new", limit: PAGE, showRead: false },
    todayId: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  var SVG = {
    check: "M20 6 9 17l-5-5",
    undo: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5",
    star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.9-5.2 2.9 1-5.9L3.5 9.7l5.9-.8z",
    box: "M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM3 4h18v4H3zM9 12h6",
    trash: "M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13",
    ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"
  };
  function icon(path, cls) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    s.appendChild(p);
    if (cls) s.setAttribute("class", cls);
    return s;
  }

  /* ---------------- storage ---------------- */
  function load() {
    try {
      var raw = localStorage.getItem(LS_ITEMS);
      state.items = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(state.items)) state.items = [];
    } catch (e) { state.items = []; }
    migrateLegacySeed();
    purgeTelegramTextMemos();
  }

  /* 11/22 노션에서 가져온 옛 시드(470건)는 자동으로 올리지 않습니다. */
  /* 텔레그램 순수 텍스트 메모는 북마크가 아니라 메모장 용도라 보드에서 걷어냅니다.
     링크가 있는 텔레그램 저장글과 사용자가 직접 담은 항목은 그대로 둡니다. */
  function purgeTelegramTextMemos() {
    var before = state.items.length;
    state.items = state.items.filter(function (x) {
      if (x.platform !== "telegram") return true;
      if (String(x.url || "").trim()) return true;
      var src = String(x.source || "");
      return !(src.indexOf("telegram-sync-") === 0 || x.author === "내 저장글");
    });
    if (state.items.length !== before) save();
    return before - state.items.length;
  }

  function migrateLegacySeed() {
    /* 이전 버전 수집본(스레드 추천 피드 혼입)은 한 번 걷어냅니다. 사용자가 직접 담은 항목은 그대로 둡니다. */
    var beforePurge = state.items.length;
    state.items = state.items.filter(function (x) { return PURGED_SYNC_SOURCES.indexOf(x.source) === -1; });
    if (state.items.length !== beforePurge) save();
    if (pref.legacySeedPurged) return;
    var before = state.items.length;
    state.items = state.items.filter(function (x) { return x.source !== LEGACY_SEED_SOURCE; });
    pref.legacySeedPurged = true;
    pref.seeded = true; /* 옛 자동 적재가 다시 돌지 않도록 */
    savePref();
    if (state.items.length !== before) save();
  }
  /* 보관함을 없앴다. 예전 저장본의 'archived'는 읽음으로 옮긴다. */
  function migrateArchive() {
    var changed = false;
    state.items.forEach(function (x) { if (x.status === "archived") { x.status = "read"; changed = true; } });
    if (changed) save();
  }

  function save() {
    var ok = saveLocal();
    pushFlags();
    return ok;
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_ITEMS, JSON.stringify(state.items));
      return true;
    } catch (e) {
      toast("저장 공간이 가득 찼습니다. 설정에서 백업 후 오래된 항목을 정리하세요.", null, 6000);
      return false;
    }
  }

  /* ---------------- 폰·PC 동기화 (읽음·즐겨찾기·보드에서 해제) ----------------
     항목마다 마지막 변경 시각을 남겨(bmhub.v1.flags) 두 기기 기록을 합친다. */
  var SYNC_APP = "bookmark";
  var LS_FLAGS = "bmhub.v1.flags";
  var sync = null;
  var flagsReady = false;

  function loadFlags() {
    try {
      var v = JSON.parse(localStorage.getItem(LS_FLAGS) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function writeFlags(f) {
    try { localStorage.setItem(LS_FLAGS, JSON.stringify(f)); } catch (e) {}
  }

  /* 같은 ms 안에 두 번 바뀌어도 나중 기록이 이기도록 시각을 단조 증가시킨다. */
  function nextT(prev, now) {
    var t = Number(now) || Date.now();
    var p = prev ? (Number(prev.t) || 0) : 0;
    return p && t <= p ? p + 1 : t;
  }

  /* 현재 이 기기의 목록에서 항목별 기록을 만든다.
     목록에 없는 id 는 기록을 그대로 둘 뿐 del(해제)로 바꾸지 않는다.
     기기 localStorage 가 비었거나 일부만 있어도 보드에 없는 항목을 해제로 전파하지 않기 위해서다.
     del:1 은 사용자가 이 기기에서 '보드에서 해제'를 누른 항목에만 markDeleted() 로 붙는다. */
  function flagsFromItems(now) {
    var flags = loadFlags();
    var out = {};
    state.items.forEach(function (x) {
      if (!x || !x.id) return;
      var prev = flags[x.id];
      var st = x.status === "read" ? "read" : "unread";
      var fav = x.fav ? 1 : 0;
      if (prev && !prev.del && prev.st === st && (prev.fav ? 1 : 0) === fav) out[x.id] = prev;
      else out[x.id] = { st: st, fav: fav, t: nextT(prev, now) };
    });
    Object.keys(flags).forEach(function (id) {
      if (out[id]) return;
      out[id] = flags[id];
    });
    writeFlags(out);
    return out;
  }

  /* 사용자가 이 기기에서 '보드에서 해제'한 항목에만 남기는 해제 기록. */
  function markDeleted(item, now) {
    if (!item || !item.id) return;
    var flags = loadFlags();
    var prev = flags[item.id];
    flags[item.id] = {
      st: item.status === "read" ? "read" : "unread",
      fav: item.fav ? 1 : 0,
      t: nextT(prev, now),
      del: 1
    };
    writeFlags(flags);
  }

  function pushFlags() {
    if (!sync || !flagsReady) return;
    sync.put("flags", flagsFromItems(Date.now()));
  }

  function applyRemoteFlags(remote) {
    if (!remote || typeof remote !== "object") return;
    var flags = loadFlags();
    var merged = {};
    var changed = false;
    Object.keys(remote).forEach(function (id) {
      var r = remote[id] || {};
      var l = flags[id];
      var useRemote = !l || (Number(r.t) || 0) > (Number(l.t) || 0);
      merged[id] = useRemote ? r : l;
      if (!useRemote) return;
      var idx = -1;
      for (var i = 0; i < state.items.length; i++) { if (state.items[i] && state.items[i].id === id) { idx = i; break; } }
      if (idx < 0) return;
      if (r.del) { state.items.splice(idx, 1); changed = true; return; }
      var item = state.items[idx];
      var st = r.st === "read" ? "read" : "unread";
      var fav = !!r.fav;
      if (item.status !== st || !!item.fav !== fav) { item.status = st; item.fav = fav; changed = true; }
    });
    Object.keys(flags).forEach(function (id) { if (!merged[id]) merged[id] = flags[id]; });
    writeFlags(merged);
    if (changed) { saveLocal(); render(); }
    if (sync && flagsReady && !DSync.sameJSON(merged, remote)) sync.put("flags", merged);
  }

  function initSync() {
    if (!window.DSync) return;
    sync = DSync.open(SYNC_APP);
    sync.on(function (key, value) { if (key === "flags") applyRemoteFlags(value); });
    sync.start().then(function (ok) {
      if (ok && sync.value("flags") === undefined) sync.put("flags", loadFlags());
    });
  }
  function savePref() {
    try {
      localStorage.setItem(LS_PREF, JSON.stringify(pref));
    } catch (e) { /* ignore */ }
  }

  var pref = { theme: "light", seeded: false, legacySeedPurged: false, syncedVersions: {} };
  try { pref = Object.assign(pref, JSON.parse(localStorage.getItem(LS_PREF) || "{}")); } catch (e) {}

  /* ---------------- url helpers ---------------- */
  function detectPlatform(url) {
    var u = String(url || "").toLowerCase();
    if (/instagram\.com\/(p|reel|reels|tv|share)\//.test(u) || /instagram\.com\/stories\//.test(u)) return "instagram";
    if (/threads\.(net|com)\/@[^/]+\/post\//.test(u)) return "threads";
    if (/(x\.com|twitter\.com)\/[a-z0-9_]+\/status\//.test(u)) return "x";
    if (/instagr\.am\//.test(u)) return "instagram";
    if (/t\.me\//.test(u)) return "telegram";
    return "other";
  }
  function normalizeUrl(url) {
    var s = String(url || "").trim();
    if (!s) return "";
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try {
      var u = new URL(s);
      var host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
      var path = u.pathname.replace(/\/+$/, "");
      return host + path;
    } catch (e) { return s.toLowerCase().replace(/\/+$/, ""); }
  }
  function cleanUrl(url) {
    var s = String(url || "").trim();
    if (!s) return "";
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try {
      var u = new URL(s);
      ["igsh", "igshid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "s", "t", "ref_src", "ref_url"].forEach(function (k) {
        u.searchParams.delete(k);
      });
      if (!u.search) u.search = "";
      return u.toString();
    } catch (e) { return s; }
  }
  function extractAuthor(url) {
    try {
      var u = new URL(url);
      var m = u.pathname.match(/^\/@([^/]+)\//);
      if (m) return "@" + m[1];
      m = u.pathname.match(/^\/([A-Za-z0-9_]{2,})\/status\//);
      if (m && !["i", "home", "search", "intent"].includes(m[1])) return "@" + m[1];
      return "";
    } catch (e) { return ""; }
  }
  function firstLine(text, max) {
    var s = String(text || "").trim().split(/\r?\n/)[0];
    s = s.replace(/\s+/g, " ").trim();
    max = max || 90;
    return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
  }
  function uid() {
    return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* 본문 첫 줄이 제목과 같으면 카드에서 두 번 보이지 않도록 떼어냅니다. */
  function stripLeadingTitle(body, title) {
    if (!body || !title || title === "제목 없음") return body;
    var lines = body.split(/\r?\n/);
    var idx = 0;
    while (idx < lines.length && !lines[idx].trim()) idx++;
    if (idx >= lines.length) return body;
    var first = lines[idx].trim().replace(/\s+/g, " ");
    var t = title.trim().replace(/\s+/g, " ").replace(/…$/, "");
    if (!t) return body;
    if (first === t || first.indexOf(t) === 0 || t.indexOf(first) === 0 && first.length > 10) {
      return lines.slice(idx + 1).join("\n").trim();
    }
    return body;
  }

  /* ---------------- data ---------------- */
  function makeItem(o) {
    var url = cleanUrl(o.url);
    var platform = o.platform || detectPlatform(url);
    var body = String(o.body || "").trim();
    var title = String(o.title || "").trim() || firstLine(body) || "제목 없음";
    body = stripLeadingTitle(body, title);
    var tags = (o.tags || []).filter(Boolean).map(String);
    return {
      id: o.id || uid(),
      url: url,
      platform: platform,
      author: o.author || extractAuthor(url),
      title: title,
      body: body,
      tags: tags,
      status: o.status === "read" || o.status === "archived" ? "read" : "unread",
      fav: !!o.fav,
      thumb: o.thumb || "",
      createdAt: o.createdAt || null,
      source: o.source || "manual"
    };
  }

  function addItem(o, opts) {
    opts = opts || {};
    var item = makeItem(o);
    if (!item.url && !opts.allowEmpty) return { ok: false, reason: "주소가 없습니다" };
    /* 링크 없는 메모(텔레그램 저장 메모)는 id 를 키로 씁니다. */
    var key = item.url ? normalizeUrl(item.url) : ("memo:" + item.id);
    var dup = state.items.find(function (x) { return (x.url ? normalizeUrl(x.url) : ("memo:" + x.id)) === key; });
    if (dup) {
      if (opts.update) {
        if (item.body) dup.body = item.body;
        if (item.title && item.title !== "제목 없음") dup.title = item.title;
        if (item.tags.length) dup.tags = Array.from(new Set(dup.tags.concat(item.tags)));
        save();
        return { ok: true, item: dup, updated: true };
      }
      return { ok: false, reason: "이미 담긴 링크입니다", dup: dup };
    }
    state.items.unshift(item);
    if (!opts.silent) save();
    return { ok: true, item: item };
  }

  /* ---------------- filters ---------------- */
  function matches(item) {
    var v = state.view;
    if (v.platform !== "all" && item.platform !== v.platform) return false;
    if (v.status === "unread" && item.status !== "unread") return false;
    if (v.status === "read" && item.status !== "read") return false;
    /* 읽은 글은 기본 목록에서 숨긴다. '읽은 글 보기'를 켜면 다시 나온다. */
    if (item.status === "read" && v.status !== "read" && !v.showRead) return false;
    if (v.status === "fav" && !item.fav) return false;
    if (v.tag && !(item.tags || []).includes(v.tag)) return false;
    if (v.q) {
      var q = v.q.toLowerCase();
      var hay = [item.title, item.body, item.author, (item.tags || []).join(" ")].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function sorted(list) {
    var out = list.slice();
    var withDate = function (x) { return x.createdAt ? Date.parse(x.createdAt) || 0 : 0; };
    if (state.view.sort === "title") {
      out.sort(function (a, b) { return String(a.title).localeCompare(String(b.title), "ko"); });
    } else if (state.view.sort === "old") {
      out.sort(function (a, b) { return withDate(a) - withDate(b); });
    } else if (state.view.sort === "unread") {
      out.sort(function (a, b) {
        var ua = a.status === "unread" ? 0 : 1, ub = b.status === "unread" ? 0 : 1;
        if (ua !== ub) return ua - ub;
        return withDate(b) - withDate(a);
      });
    } else {
      out.sort(function (a, b) { return withDate(b) - withDate(a); });
    }
    return out;
  }

  /* ---------------- render ---------------- */
  function render() {
    if ($("showReadBtn")) $("showReadBtn").setAttribute("aria-pressed", String(!!state.view.showRead));
    if ($("showReadChk")) $("showReadChk").checked = !!state.view.showRead;
    renderTop();
    renderPlatforms();
    renderStatusChips();
    renderTags();
    renderFeed();
    renderRail();
    renderToday();
    renderFilterSummary();
  }

  function renderTop() {
    var total = state.items.length;
    var unread = state.items.filter(function (x) { return x.status === "unread"; }).length;
    $("topCount").textContent = total ? total + "개 · 안 읽음 " + unread : "아직 비어 있음";
  }

  function renderPlatforms() {
    var host = $("platformTiles");
    host.innerHTML = "";
    var defs = [
      { key: "all", label: "전체", color: "var(--accent)" },
      { key: "instagram", label: "인스타그램", color: PLATFORM.instagram.color },
      { key: "threads", label: "스레드", color: PLATFORM.threads.color },
      { key: "x", label: "트위터", color: PLATFORM.x.color },
      { key: "telegram", label: "텔레그램", color: PLATFORM.telegram.color }
    ];
    // 전체 타일은 별도 컨트롤로 두고, 수집한 플랫폼만 노출
    defs.slice(1).forEach(function (d) {
      var list = state.items.filter(function (x) { return x.platform === d.key; });
      var un = list.filter(function (x) { return x.status === "unread"; }).length;
      var b = el("button", "tile");
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.view.platform === d.key));
      var top = el("div", "tile-top");
      var dot = el("span", "dot");
      dot.style.background = d.color;
      top.appendChild(dot);
      top.appendChild(el("span", "tile-name", d.label));
      var num = el("div", "tile-num", String(un));
      var sub = el("div", "tile-sub", "전체 " + list.length);
      b.appendChild(top); b.appendChild(num); b.appendChild(sub);
      b.addEventListener("click", function () {
        state.view.platform = state.view.platform === d.key ? "all" : d.key;
        state.view.limit = PAGE;
        render();
      });
      host.appendChild(b);
    });
  }

  function renderStatusChips() {
    var host = $("statusChips");
    host.innerHTML = "";
    var count = function (fn) { return state.items.filter(fn).length; };
    var defs = [
      { key: "all", label: "전체", n: state.items.length },
      { key: "unread", label: "안 읽음", n: count(function (x) { return x.status === "unread"; }) },
      { key: "fav", label: "즐겨찾기", n: count(function (x) { return !!x.fav; }) }
    ];
    defs.forEach(function (d) {
      var b = el("button", "chip");
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.view.status === d.key));
      b.appendChild(el("span", null, d.label));
      b.appendChild(el("span", "n", String(d.n)));
      b.addEventListener("click", function () {
        state.view.status = d.key;
        state.view.limit = PAGE;
        render();
      });
      host.appendChild(b);
    });
    if (state.view.platform !== "all") {
      var p = el("button", "chip");
      p.type = "button";
      p.setAttribute("aria-pressed", "true");
      p.appendChild(el("span", null, PLATFORM[state.view.platform].label + " 해제"));
      p.addEventListener("click", function () { state.view.platform = "all"; render(); });
      host.appendChild(p);
    }
  }

  function tagCounts() {
    var map = new Map();
    state.items.forEach(function (x) {
      (x.tags || []).forEach(function (t) { map.set(t, (map.get(t) || 0) + 1); });
    });
    return Array.from(map.entries()).sort(function (a, b) { return b[1] - a[1]; });
  }

  function renderTags() {
    var host = $("tagChips");
    host.innerHTML = "";
    var tags = tagCounts().slice(0, 14);
    if ($("tagHelper")) $("tagHelper").textContent = tagCounts().length + "종";
    tags.forEach(function (t) {
      var b = el("button", "chip tag");
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.view.tag === t[0]));
      b.appendChild(el("span", null, t[0]));
      b.appendChild(el("span", "n", String(t[1])));
      b.addEventListener("click", function () {
        state.view.tag = state.view.tag === t[0] ? null : t[0];
        state.view.limit = PAGE;
        render();
      });
      host.appendChild(b);
    });
  }

  function renderFilterSummary() {
    var v = state.view;
    var bits = [];
    bits.push(v.platform === "all" ? "모든 플랫폼" : PLATFORM[v.platform].label);
    var st = { all: "전체", unread: "안 읽음", read: "읽음", fav: "즐겨찾기" }[v.status] || "전체";
    bits.push(st);
    if (v.showRead && v.status !== "read") bits.push("읽은 글 포함");
    if (v.tag) bits.push("#" + v.tag);
    if (v.q) bits.push('"' + v.q + '"');
    $("filterSummary").textContent = bits.join(" · ");
  }

  function card(item) {
    var c = el("article", "card" + (item.status === "read" ? " is-read" : "") + (item.status === "archived" ? " is-archived" : "") + (item.title === "제목 없음" ? " no-title" : ""));
    c.dataset.id = item.id;

    var head = el("div", "card-head");
    var badge = el("span", "badge " + item.platform, PLATFORM[item.platform].short);
    badge.title = PLATFORM[item.platform].label;
    head.appendChild(badge);
    head.appendChild(el("span", "date", item.createdAt ? fmtDate(item.createdAt) : ""));
    c.appendChild(head);

    if (item.thumb) {
      var img = el("img", "card-thumb");
      img.src = item.thumb; img.alt = ""; img.loading = "lazy";
      img.addEventListener("error", function () {
        /* 썸네일 주소가 만료됐거나 막혔을 때는 깨진 아이콘 대신 영역만 숨깁니다. */
        img.remove();
      });
      c.appendChild(img);
    }

    var h = el("h3", "card-title", item.title);
    c.appendChild(h);

    if (item.body) {
      c.appendChild(el("p", "card-body", item.body));
      var more = el("button", "card-more", "펼치기");
      more.type = "button";
      more.hidden = item.body.length < 150;
      more.addEventListener("click", function (e) { e.stopPropagation(); toggleCard(); });
      c.appendChild(more);
      var toggleCard = function () {
        var open = c.classList.toggle("expanded");
        more.textContent = open ? "접기" : "펼치기";
      };
      h.addEventListener("click", toggleCard);
      c.querySelector(".card-body").addEventListener("click", toggleCard);
      h.style.cursor = "pointer";
    }

    var foot = el("div", "card-foot");
    var tags = el("div", "card-tags");
    (item.tags || []).slice(0, 3).forEach(function (t) {
      var pill = el("span", "tagpill", "#" + t);
      tags.appendChild(pill);
    });
    if ((item.tags || []).length > 3) tags.appendChild(el("span", "tagpill", "+" + (item.tags.length - 3)));
    foot.appendChild(tags);

    var tools = el("div", "card-tools");
    tools.appendChild(toolBtn(item.status === "read" ? SVG.undo : SVG.check, "읽음 표시 전환", item.status === "read", function () { markRead(item, item.status !== "read"); }, ""));
    tools.appendChild(toolBtn(SVG.star, "즐겨찾기", item.fav, function () {
      item.fav = !item.fav; save(); render();
    }, "fav"));
    if (item.url) {
      var ext = el("a", "tool", null);
      ext.href = item.url; ext.target = "_blank"; ext.rel = "noopener noreferrer";
      ext.title = "원문 열기"; ext.setAttribute("aria-label", "원문 열기");
      ext.appendChild(icon(SVG.ext));
      ext.addEventListener("click", function () { markRead(item, true); });
      tools.appendChild(ext);
    }
    tools.appendChild(toolBtn(SVG.trash, "보드에서 해제 (원본 저장은 유지)", false, function () {
      removeItem(item);
    }, "remove"));
    foot.appendChild(tools);
    c.appendChild(foot);
    return c;
  }

  function toolBtn(path, label, pressed, onClick, cls) {
    var b = el("button", "tool" + (cls ? " " + cls : ""));
    b.type = "button";
    b.title = label; b.setAttribute("aria-label", label);
    b.setAttribute("aria-pressed", String(!!pressed));
    b.appendChild(icon(path));
    b.addEventListener("click", function (e) { e.stopPropagation(); onClick(); });
    return b;
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var y = d.getFullYear() % 100;
    return String(y).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }

  function markRead(item, read) {
    var before = item.status;
    var willVanish = read && before !== "read" && !state.view.showRead && state.view.status !== "read";
    var apply = function () {
      item.status = read ? "read" : "unread";
      save(); render();
      if (willVanish) {
        toast("읽음으로 넘겼습니다", function () {
          item.status = before; save(); render();
        }, 5000);
      }
    };
    var cardEl = willVanish ? document.querySelector('.card[data-id="' + item.id + '"]') : null;
    if (cardEl && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cardEl.classList.add("is-removing");
      setTimeout(apply, 180);
      return;
    }
    apply();
  }

  function removeItem(item) {
    var idx = state.items.indexOf(item);
    if (idx === -1) return;
    state.items.splice(idx, 1);
    markDeleted(item);   /* 이 기기에서 사용자가 직접 해제한 항목만 del 기록을 남긴다 */
    save(); render();
    toast("보드에서 해제했습니다 · 인스타그램 원본 저장은 그대로", function () {
      state.items.splice(idx, 0, item);
      save(); render();   /* 되돌리기: flagsFromItems 가 del 을 지우고 읽음·즐겨찾기 그대로 다시 올린다 */
    }, 6000);
  }

  /* ---------------- 더 보기 (스크롤 자동 펼침) ---------------- */
  var feedList = [];        /* 지금 조건으로 걸러 정렬한 전체 목록 */
  var renderedCount = 0;    /* 화면에 붙인 카드 수 */
  var moreLoading = false;
  var hasIO = typeof window.IntersectionObserver === "function";

  function renderFeed() {
    var host = $("feed");
    host.innerHTML = "";
    feedList = sorted(state.items.filter(matches));
    renderedCount = 0;
    $("feedCount").textContent = feedList.length ? feedList.length + "건" : "";
    appendCards(Math.min(state.view.limit, feedList.length));

    var empty = $("feedEmpty");
    if (!feedList.length) {
      empty.hidden = false;
      if (!state.items.length) {
        empty.textContent = "";
        var wrap = el("div", null);
        wrap.appendChild(el("div", null, "아직 담긴 북마크가 없습니다."));
        wrap.appendChild(el("div", null, "위의 ‘빠른 추가’에 주소를 붙여넣거나 북마크렛·공유로 하나씩 담아 보세요."));
        empty.appendChild(wrap);
      } else {
        empty.textContent = "이 조건에 맞는 북마크가 없습니다. 필터를 초기화해 보세요.";
      }
    } else {
      empty.hidden = true;
    }

    syncMore();
  }

  /* 다음 카드 묶음을 기존 목록 뒤에 덧붙입니다(이미 펼친 카드는 다시 그리지 않음). */
  function appendCards(upto) {
    if (upto <= renderedCount) return;
    var frag = document.createDocumentFragment();
    for (var i = renderedCount; i < upto; i++) frag.appendChild(card(feedList[i]));
    $("feed").appendChild(frag);
    renderedCount = upto;
  }

  /* 남은 항목에 따라 하단 센티넬과 버튼 표시를 맞춥니다. */
  function syncMore() {
    var wrap = $("moreWrap");
    var btn = $("moreBtn");
    var remaining = Math.max(0, feedList.length - renderedCount);
    if (!remaining) { wrap.hidden = true; return; }
    wrap.hidden = false;
    if (hasIO) {
      /* 자동으로 이어지므로 버튼은 감추고 센티넬 자리만 남깁니다. */
      btn.hidden = true;
    } else {
      btn.hidden = false;
      btn.textContent = "더 보기 (" + remaining + ")";
    }
  }

  function sentinelNear() {
    var wrap = $("moreWrap");
    if (!wrap || wrap.hidden) return false;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return wrap.getBoundingClientRect().top <= vh + PRELOAD_MARGIN;
  }

  function loadMore() {
    if (moreLoading) return;
    if (renderedCount >= feedList.length) { syncMore(); return; }
    moreLoading = true;
    try {
      state.view.limit += PAGE;
      appendCards(Math.min(state.view.limit, feedList.length));
    } finally {
      moreLoading = false;
    }
    syncMore();
    /* 한 묶음을 붙인 뒤에도 센티넬이 아직 화면 가까이에 있으면(큰 화면 등) 계속 잇습니다. */
    if (renderedCount < feedList.length && sentinelNear()) {
      requestAnimationFrame(loadMore);
    }
  }

  function setupMore() {
    var wrap = $("moreWrap");
    if (!wrap) return;
    if (hasIO) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) { loadMore(); return; }
        }
      }, { root: null, rootMargin: "0px 0px " + PRELOAD_MARGIN + "px 0px", threshold: 0 });
      io.observe(wrap);
      /* 관찰자가 놓친 경우를 대비한 보조 확인(스크롤·화면 크기 변경 시). */
      var ticking = false;
      var check = function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          if (sentinelNear()) loadMore();
        });
      };
      window.addEventListener("scroll", check, { passive: true });
      window.addEventListener("resize", check);
    }
    syncMore();
  }

  function renderRail() {
    var total = state.items.length;
    var read = state.items.filter(function (x) { return x.status === "read"; }).length;
    var pct = total ? Math.round((read / total) * 100) : 0;
    $("readPct").textContent = pct + "%";
    $("readBar").style.width = pct + "%";
    $("statTotal").textContent = total;
    $("statUnread").textContent = state.items.filter(function (x) { return x.status === "unread"; }).length;
    $("statFav").textContent = state.items.filter(function (x) { return !!x.fav; }).length;
    var bytes = new Blob([JSON.stringify(state.items)]).size;
    $("statSize").textContent = bytes > 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function pickToday() {
    var pool = state.items.filter(function (x) {
      return x.id !== state.todayId;
    });
    var fav = pool.filter(function (x) { return x.fav; });
    var unread = pool.filter(function (x) { return x.status === "unread" && x.body; });
    var pick = (fav.length && Math.random() < 0.5 ? fav : (unread.length ? unread : pool));
    if (!pick.length) return null;
    return pick[Math.floor(Math.random() * pick.length)];
  }

  function renderToday() {
    var host = $("todaySlot");
    if (!host) return;
    host.innerHTML = "";
    var item = state.items.find(function (x) { return x.id === state.todayId; });
    if (!item) { item = pickToday(); state.todayId = item ? item.id : null; }
    if (!item) {
      var e = el("div", "empty", "담긴 북마크가 생기면 여기서 하나씩 다시 읽습니다.");
      host.appendChild(e);
      return;
    }
    var meta = el("div", "today-meta");
    var b = el("span", "badge " + item.platform, PLATFORM[item.platform].short);
    meta.appendChild(b);
    meta.appendChild(el("span", null, item.author || PLATFORM[item.platform].label));
    host.appendChild(meta);
    var t = el("h3", "today-title");
    var a = el("a", null, item.title);
    a.href = item.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.addEventListener("click", function () { markRead(item, true); });
    t.appendChild(a);
    host.appendChild(t);
    host.appendChild(el("p", "today-body", item.body || "본문이 저장되어 있지 않습니다. 원문에서 확인하세요."));
    var acts = el("div", "today-actions");
    var readBtn = el("button", "btn sm", item.status === "read" ? "안 읽음으로" : "읽음");
    readBtn.type = "button";
    readBtn.addEventListener("click", function () { markRead(item, item.status !== "read"); });
    acts.appendChild(readBtn);
    var favBtn = el("button", "btn sm ghost", item.fav ? "★ 즐겨찾기" : "☆ 즐겨찾기");
    favBtn.type = "button";
    favBtn.addEventListener("click", function () { item.fav = !item.fav; save(); render(); });
    acts.appendChild(favBtn);
    var openBtn = el("a", "btn sm ghost", "원문 열기");
    openBtn.href = item.url; openBtn.target = "_blank"; openBtn.rel = "noopener noreferrer";
    openBtn.addEventListener("click", function () { markRead(item, true); });
    acts.appendChild(openBtn);
    host.appendChild(acts);
  }

  /* ---------------- toast ---------------- */
  var toastTimer = [];
  function toast(msg, action, ms) {
    var host = $("toasts");
    var t = el("div", "toast");
    t.appendChild(el("span", "msg", msg));
    if (action) {
      var b = el("button", null, "실행 취소");
      b.type = "button";
      b.addEventListener("click", function () {
        action();
        t.remove();
      });
      t.appendChild(b);
    }
    var close = el("button", null, "닫기");
    close.type = "button";
    close.style.color = "var(--text-tertiary)";
    close.addEventListener("click", function () { t.remove(); });
    t.appendChild(close);
    host.appendChild(t);
    var id = setTimeout(function () { t.remove(); }, ms || 3800);
    toastTimer.push(id);
    if (host.children.length > 3) host.firstElementChild.remove();
  }

  /* ---------------- seeding ---------------- */
  /* 옛 시드(2026-11-22 정리분) 적재기는 화면에서 내렸습니다. 데이터 파일은 data/seed-instagram.json에 그대로 보존. */
  function seed(showToast) {
    fetch("data/seed-instagram.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("seed " + r.status); return r.json(); })
      .then(function (rows) {
        var added = 0;
        rows.slice().reverse().forEach(function (r) {
          var res = addItem({
            id: "ig" + r.n,
            url: r.u,
            platform: "instagram",
            title: r.t,
            body: r.b || "",
            tags: r.g ? [r.g] : [],
            status: r.d ? "read" : "unread",
            createdAt: r.at || null,
            source: "instagram-2026-11-22"
          }, { silent: true });
          if (res.ok) added++;
        });
        pref.seeded = true; savePref(); save(); render();
        if (added && showToast) toast("기존 인스타 북마크 " + added + "건을 불러왔습니다");
      })
      .catch(function () {
        render();
        if (showToast) toast("기존 데이터 파일을 불러오지 못했습니다", null, 5000);
      });
  }

  /* ---------------- live sync ---------------- */
  /* data/latest-bookmarks.json 의 version 이 새로우면 한 번만 보드에 병합합니다.
     이미 보드에 있는 링크(사용자가 담았거나 이전에 병합된 항목)는 건드리지 않습니다. */
  function syncLive(showToast) {
    return fetch("data/latest-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("sync " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || LIVE_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0, updated = 0;
        var cutoff = Date.parse((data && data.cutoff) || "2025-12-11T00:00:00Z");
        rows.slice().reverse().forEach(function (r) {
          if (!r || !r.url) return;
          /* 최근 1년 이내 글만 보드에 올립니다. */
          if (r.createdAt && Date.parse(r.createdAt) && Date.parse(r.createdAt) < cutoff) return;
          var key = normalizeUrl(r.url);
          var dup = state.items.find(function (x) { return normalizeUrl(x.url) === key; });
          /* 사용자가 직접 담은 항목은 건드리지 않고, 이 수집기가 넣은 항목만 갱신합니다. */
          if (dup && String(dup.source || "").indexOf("live-sync-") !== 0) return;
          if (dup) {
            if (r.createdAt && dup.createdAt !== r.createdAt) dup.createdAt = r.createdAt;
            if (r.image && dup.thumb !== r.image) dup.thumb = r.image;
          }
          var res = addItem({
            url: r.url,
            platform: r.platform,
            author: r.author || "",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            thumb: r.image || "",
            source: LIVE_SYNC_SOURCE
          }, { silent: true, update: !!dup });
          if (res.ok) { if (res.updated) updated++; else added++; }
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if ((added || updated) && showToast) {
          toast("최신 북마크 " + (added + updated) + "건을 보드에 반영했습니다");
        }
        return { added: added, updated: updated };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- telegram sync ---------------- */
  /* data/telegram-bookmarks.json 을 버전당 한 번만 보드에 병합합니다.
     텔레그램 '저장한 메시지'에서 모은 글·링크라 링크가 없는 메모도 있습니다. */
  function syncTelegram(showToast) {
    return fetch("data/telegram-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("tg " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || TG_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0;
        rows.slice().reverse().forEach(function (r) {
          if (!r) return;
          var res = addItem({
            id: r.url ? "" : "tg" + (r.mid || r.title || ""),
            url: r.url || "",
            platform: "telegram",
            author: r.author || "내 저장글",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            source: TG_SYNC_SOURCE
          }, { silent: true, allowEmpty: true });
          if (res.ok) added++;
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if (added && showToast) toast("텔레그램 저장 메시지 " + added + "건을 보드에 담았습니다");
        return { added: added };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- x sync ---------------- */
  /* data/x-bookmarks.json 을 버전당 한 번만 보드에 병합합니다.
     X 계정(@newrangx)의 북마크를 직접 읽어 모은 목록입니다. */
  function syncX(showToast) {
    return fetch("data/x-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("x " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || X_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0, updated = 0;
        rows.slice().reverse().forEach(function (r) {
          if (!r || !r.url) return;
          var key = normalizeUrl(r.url);
          var dup = state.items.find(function (x) { return normalizeUrl(x.url) === key; });
          /* 사용자가 직접 담은 항목은 건드리지 않고, 이 수집기가 넣은 항목만 갱신합니다. */
          if (dup && String(dup.source || "").indexOf("x-sync-") !== 0) return;
          var res = addItem({
            url: r.url,
            platform: "x",
            author: r.author || "",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            thumb: r.thumb || "",
            source: X_SYNC_SOURCE
          }, { silent: true, update: !!dup });
          if (res.ok) { if (res.updated) updated++; else added++; }
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if ((added || updated) && showToast) {
          toast("X 북마크 " + (added + updated) + "건을 보드에 반영했습니다");
        }
        return { added: added, updated: updated };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- x snvh318 sync ---------------- */
  /* data/x-snvh318-bookmarks.json 을 버전당 한 번만 보드에 병합합니다.
     X 두 번째 계정(@snvh318, 잠사당)의 북마크 중 게시일 2025-12-11 이후 글만 모은 목록입니다. */
  function syncXSnvh318(showToast) {
    return fetch("data/x-snvh318-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("x318 " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || X318_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0, updated = 0;
        var cutoff = Date.parse((data && data.cutoff ? data.cutoff + "T00:00:00+09:00" : "2025-12-11T00:00:00+09:00"));
        rows.slice().reverse().forEach(function (r) {
          if (!r || !r.url) return;
          /* 최근 1년 이내 게시글만 보드에 올립니다. */
          if (r.createdAt && Date.parse(r.createdAt) && Date.parse(r.createdAt) < cutoff) return;
          var key = normalizeUrl(r.url);
          var dup = state.items.find(function (x) { return normalizeUrl(x.url) === key; });
          /* 사용자가 직접 담은 항목은 건드리지 않고, 이 수집기가 넣은 항목만 갱신합니다. */
          if (dup && String(dup.source || "").indexOf("x-snvh318-sync-") !== 0) return;
          var res = addItem({
            url: r.url,
            platform: "x",
            author: r.author || "",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            thumb: r.thumb || "",
            source: X318_SYNC_SOURCE
          }, { silent: true, update: !!dup });
          if (res.ok) { if (res.updated) updated++; else added++; }
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if ((added || updated) && showToast) {
          toast("X @snvh318 북마크 " + (added + updated) + "건을 보드에 반영했습니다");
        }
        return { added: added, updated: updated };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- x oknewr sync ---------------- */
  /* data/x-oknewr-bookmarks.json 을 버전당 한 번만 보드에 병합합니다.
     X 계정(@oknewr, 잠사당 — 구 @snvh318)의 북마크 전량(19건, 컷오프 없음)입니다.
     2026-12-24에 @snvh318 이름으로 모은 17건이 이미 보드에 있으면 URL이 같은 항목은 건너뛰고 새 글 2건만 추가합니다. */
  function syncXOknewr(showToast) {
    return fetch("data/x-oknewr-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("xok " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || XOKNEWR_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0, updated = 0, skipped = 0;
        rows.slice().reverse().forEach(function (r) {
          if (!r || !r.url) return;
          var key = normalizeUrl(r.url);
          var dup = state.items.find(function (x) { return normalizeUrl(x.url) === key; });
          /* 사용자가 직접 담은 항목과 다른 수집기(예: x-snvh318-sync)가 넣은 항목은 건드리지 않고, 이 수집기가 넣은 항목만 갱신합니다. */
          if (dup && String(dup.source || "").indexOf("x-oknewr-sync-") !== 0) { skipped++; return; }
          var res = addItem({
            url: r.url,
            platform: "x",
            author: r.author || "",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            thumb: r.thumb || "",
            source: XOKNEWR_SYNC_SOURCE
          }, { silent: true, update: !!dup });
          if (res.ok) { if (res.updated) updated++; else added++; }
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if ((added || updated) && showToast) {
          toast("X @oknewr 북마크 " + (added + updated) + "건을 보드에 반영했습니다");
        }
        return { added: added, updated: updated, skipped: skipped };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- instagram newr318 sync ---------------- */
  /* data/ig-newr318-bookmarks.json 을 버전당 한 번만 보드에 병합합니다.
     인스타 두 번째 계정(@newr318)의 '저장됨 > 모든 게시물'에서 게시일 2025-12-11 이후 글만 모은 목록입니다. */
  function syncIgNewr318(showToast) {
    return fetch("data/ig-newr318-bookmarks.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("ig318 " + r.status); return r.json(); })
      .then(function (data) {
        var version = (data && data.version) || IG318_SYNC_SOURCE;
        if (!pref.syncedVersions || typeof pref.syncedVersions !== "object") pref.syncedVersions = {};
        if (pref.syncedVersions[version]) return null;
        var rows = (data && Array.isArray(data.items)) ? data.items : [];
        var added = 0, updated = 0;
        var cutoff = Date.parse((data && data.cutoff ? data.cutoff + "T00:00:00+09:00" : "2025-12-11T00:00:00+09:00"));
        rows.slice().reverse().forEach(function (r) {
          if (!r || !r.url) return;
          /* 최근 1년 이내 게시글만 보드에 올립니다. */
          if (r.createdAt && Date.parse(r.createdAt) && Date.parse(r.createdAt) < cutoff) return;
          var key = normalizeUrl(r.url);
          var dup = state.items.find(function (x) { return normalizeUrl(x.url) === key; });
          /* 사용자가 직접 담은 항목은 건드리지 않고, 이 수집기가 넣은 항목만 갱신합니다. */
          if (dup && String(dup.source || "").indexOf("ig-newr318-sync-") !== 0) return;
          var res = addItem({
            url: r.url,
            platform: r.platform || "instagram",
            author: r.author || "",
            title: r.title || "",
            body: r.body || "",
            tags: r.tags || [],
            createdAt: r.createdAt || null,
            thumb: r.image || "",
            source: IG318_SYNC_SOURCE
          }, { silent: true, update: !!dup });
          if (res.ok) { if (res.updated) updated++; else added++; }
        });
        pref.syncedVersions[version] = new Date().toISOString();
        savePref(); save(); render();
        if ((added || updated) && showToast) {
          toast("인스타 @newr318 저장글 " + (added + updated) + "건을 보드에 반영했습니다");
        }
        return { added: added, updated: updated };
      })
      .catch(function () { /* 파일이 없거나 오프라인이면 조용히 넘어갑니다 */ });
  }

  /* ---------------- import ---------------- */
  function parseAny(text, name) {
    var trimmed = String(text || "").trim();
    var data = null;
    if (trimmed[0] === "{" || trimmed[0] === "[") {
      try { data = JSON.parse(trimmed); } catch (e) {}
    }
    if (data == null) {
      var eq = trimmed.indexOf("=");
      if (eq > -1) {
        var body = trimmed.slice(eq + 1).trim().replace(/;\s*$/, "");
        try { data = JSON.parse(body); } catch (e) {}
      }
    }
    if (data == null && /\.csv$/i.test(name || "")) return parseCSV(trimmed);
    if (data == null) throw new Error("읽을 수 없는 형식입니다 (JSON 또는 CSV)");
    return normalizeImport(data);
  }

  function normalizeImport(data) {
    if (Array.isArray(data)) {
      if (data.length && (data[0].items || data[0].entry)) {
        // 구식 뷰어 / 알 수 없는 래퍼
        var flat = [];
        data.forEach(function (d) {
          if (Array.isArray(d.items)) flat = flat.concat(d.items);
          else if (Array.isArray(d.entry)) flat = flat.concat(d.entry);
          else flat.push(d);
        });
        return flat.map(guessItem).filter(Boolean);
      }
      return data.map(guessItem).filter(Boolean);
    }
    if (data && typeof data === "object") {
      if (Array.isArray(data.items)) return data.items.map(guessItem).filter(Boolean);
      var keys = ["saved_saved_media", "saved_media", "saved_posts", "saved"];
      for (var i = 0; i < keys.length; i++) {
        if (Array.isArray(data[keys[i]])) return data[keys[i]].map(guessItem).filter(Boolean);
      }
      // 임의 객체: 배열 값을 가진 첫 키를 사용
      for (var k in data) {
        if (Array.isArray(data[k])) return data[k].map(guessItem).filter(Boolean);
      }
    }
    return [];
  }

  function guessItem(o) {
    if (!o || typeof o !== "object") return null;
    var url = o.url || o.href || o.u || o.link || o.permalink || "";
    var body = o.body || o.bodyText || o.p || o.caption || o.text || o.fullText || "";
    var title = o.title || o.t || "";
    var tags = Array.isArray(o.tags) ? o.tags.slice() : [];
    var createdAt = o.createdAt || null;

    if (o.like) {
      url = (o.like.expandedUrl || (o.like.tweetId ? "https://x.com/i/status/" + o.like.tweetId : ""));
      body = o.like.fullText || body;
    }
    if (o.tweet) {
      url = o.tweet.expandedUrl || (o.tweet.id ? "https://x.com/i/status/" + o.tweet.id : "");
      body = o.tweet.fullText || body;
      if (o.tweet.createdAt) createdAt = new Date(o.tweet.createdAt).toISOString();
    }
    // 인스타 내보내기 구조
    if (o.string_map_data) {
      var sm = o.string_map_data;
      for (var key in sm) {
        if (sm[key] && sm[key].href) {
          url = sm[key].href;
          if (sm[key].timestamp) createdAt = new Date(Number(sm[key].timestamp) * 1000).toISOString();
          break;
        }
      }
      if (!body && o.title) body = o.title;
    }
    // 구 뷰어 형식: c = 카테고리 코드
    if (o.c && CATS[o.c]) tags.push(CATS[o.c]);
    if (o.d != null && !o.status) { /* 구 필드: 무시 */ }
    if (!createdAt && o.timestamp) {
      var ts = Number(o.timestamp);
      createdAt = new Date(ts > 1e11 ? ts : ts * 1000).toISOString();
    }
    url = String(url || "").trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      if (/^[\w.-]+\.[a-z]{2,}\//i.test(url)) url = "https://" + url;
      else return null;
    }
    return {
      url: url,
      title: title,
      body: body,
      tags: tags,
      createdAt: createdAt
    };
  }

  function parseCSV(text) {
    var rows = [];
    var row = [], cell = "", quoted = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (ch !== "\r") cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var find = function (names) {
      for (var n = 0; n < names.length; n++) {
        var idx = head.indexOf(names[n]);
        if (idx > -1) return idx;
      }
      return -1;
    };
    var iUrl = find(["url", "link", "href", "주소", "게시물 url"]);
    var iTitle = find(["title", "제목", "text", "게시물 제목"]);
    var iBody = find(["body", "caption", "본문", "본문 내용 (caption)", "내용"]);
    var iTags = find(["tags", "tag", "태그", "카테고리"]);
    if (iUrl === -1) iUrl = 0;
    return rows.slice(1).map(function (r) {
      var url = (r[iUrl] || "").trim().replace(/^"|"$/g, "");
      if (!url) return null;
      return {
        url: url,
        title: iTitle > -1 ? r[iTitle] : "",
        body: iBody > -1 ? r[iBody] : "",
        tags: iTags > -1 && r[iTags] ? String(r[iTags]).split(/[;,|]/).map(function (s) { return s.trim(); }) : []
      };
    }).filter(Boolean);
  }

  function readFile(file) {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast("25MB가 넘는 파일은 읽을 수 없습니다", null, 5000); return; }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var list = parseAny(String(reader.result), file.name);
        if (!list.length) { toast("가져올 북마크를 찾지 못했습니다", null, 5000); return; }
        var dist = {};
        list.forEach(function (o) {
          var p = detectPlatform(o.url);
          dist[p] = (dist[p] || 0) + 1;
        });
        var distText = Object.keys(dist).map(function (k) { return PLATFORM[k].label + " " + dist[k]; }).join(" · ");
        if (!confirm(file.name + "\n\n" + list.length + "건을 찾았습니다 (" + distText + ")\n이 중 이미 담긴 링크는 건너뜁니다. 가져올까요?")) return;
        var added = 0, skipped = 0;
        list.forEach(function (o) {
          var res = addItem(o, { silent: true });
          if (res.ok) added++; else skipped++;
        });
        save(); render();
        toast(file.name + " · " + added + "건 추가" + (skipped ? ", " + skipped + "건 중복·제외" : ""));
      } catch (err) {
        toast("가져오기 실패: " + err.message, null, 6000);
      }
    };
    reader.onerror = function () { toast("파일을 읽지 못했습니다", null, 5000); };
    reader.readAsText(file, "utf-8");
  }

  function exportJSON() {
    var payload = { app: "bookmark-board", version: 1, exportedAt: new Date().toISOString(), count: state.items.length, items: state.items };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    var d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = "bookmarks-" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast("백업 파일을 내려받았습니다 (" + state.items.length + "건)");
  }

  /* ---------------- theme ---------------- */
  var mql = window.matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    var dark = pref.theme === "dark" || (pref.theme === "system" && mql.matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    var meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute("content", dark ? "#101214" : "#F2F4F6");
    $("themeBtn").title = "테마: " + ({ light: "라이트", dark: "다크", system: "시스템" }[pref.theme]);
  }
  mql.addEventListener("change", function () { if (pref.theme === "system") applyTheme(); });

  /* ---------------- dialogs ---------------- */
  function openDlg(d) {
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  document.querySelectorAll("dialog [data-close]").forEach(function (b) {
    b.addEventListener("click", function () { b.closest("dialog").close(); });
  });
  document.querySelectorAll("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  });

  function buildBookmarklet() {
    var base = location.origin + location.pathname;
    var code = "javascript:(function(){var u=location.href,t=document.title,s='';try{s=String(window.getSelection()||'').slice(0,1500)}catch(e){};window.open('" +
      base + "?add='+encodeURIComponent(u)+'&title='+encodeURIComponent(t)+'&body='+encodeURIComponent(s),'bmb','width=480,height=760');})();";
    $("bmCode").textContent = code;
    return code;
  }

  /* ---------------- events ---------------- */
  function bind() {
    $("addForm").addEventListener("submit", function (e) {
      e.preventDefault();
      submitAdd();
    });
    $("addUrl").addEventListener("input", function () {
      var p = detectPlatform($("addUrl").value);
      var b = $("pfBadge");
      b.textContent = PLATFORM[p].short;
      b.style.background = PLATFORM[p].color;
    });
    $("addUrl").addEventListener("input", function () {
      var v = $("addUrl").value;
      if (v.indexOf("\n") === -1) return;
      var urls = (v.match(/https?:\/\/[^\s]+/g) || []).length ? (v.match(/https?:\/\/[^\s]+/g) || []) : v.split(/\n+/).filter(Boolean);
      $("addUrl").value = urls[0] || "";
      if (urls.length > 1) batchAdd(urls.slice(1));
    });
    $("addUrl").addEventListener("paste", function (e) {
      var block = (e.clipboardData || window.clipboardData).getData("text") || "";
      var urls = block.match(/https?:\/\/[^\s"'<>]+/g) || [];
      if (urls.length > 1) { e.preventDefault(); $("addUrl").value = urls[0]; batchAdd(urls.slice(1)); }
      else setTimeout(function () { $("addUrl").dispatchEvent(new Event("input")); }, 0);
    });

    $("search").addEventListener("input", debounce(function (e) {
      state.view.q = e.target.value.trim();
      state.view.limit = PAGE;
      renderFeed(); renderFilterSummary();
    }, 160));
    $("sortSel").addEventListener("change", function (e) {
      state.view.sort = e.target.value; state.view.limit = PAGE; renderFeed();
    });
    $("pfBadge").style.cursor = "default";
    $("resetBtn").addEventListener("click", function () {
      state.view = { platform: "all", status: "all", tag: null, q: "", sort: "new", limit: PAGE, showRead: false };
      $("search").value = ""; $("sortSel").value = "new";
      render();
    });
    $("moreBtn").addEventListener("click", loadMore);
    if ($("shuffleBtn")) $("shuffleBtn").addEventListener("click", function () {
      state.todayId = null; renderToday();
    });
    $("themeBtn").addEventListener("click", function () {
      pref.theme = pref.theme === "light" ? "dark" : pref.theme === "dark" ? "system" : "light";
      savePref(); applyTheme();
      toast("테마: " + ({ light: "라이트", dark: "다크", system: "시스템" }[pref.theme]));
    });

    $("dropzone").addEventListener("click", function () { $("fileInput").click(); });
    $("dropzone").addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("fileInput").click(); }
    });
    ["dragenter", "dragover"].forEach(function (ev) {
      $("dropzone").addEventListener(ev, function (e) {
        e.preventDefault(); $("dropzone").classList.add("over");
      });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      $("dropzone").addEventListener(ev, function (e) {
        e.preventDefault(); $("dropzone").classList.remove("over");
      });
    });
    $("dropzone").addEventListener("drop", function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      readFile(f);
    });
    $("fileInput").addEventListener("change", function (e) { readFile(e.target.files[0]); e.target.value = ""; });

    $("exportBtn").addEventListener("click", exportJSON);
    $("exportBtn2").addEventListener("click", exportJSON);
    $("importBtn").addEventListener("click", function () { $("fileInput").click(); });
    $("importBtn2").addEventListener("click", function () { $("fileInput").click(); });
    $("bookmarkletBtn").addEventListener("click", function () { buildBookmarklet(); openDlg($("bmDlg")); });
    $("bmCopy").addEventListener("click", function () {
      copyText($("bmCode").textContent, "북마크렛 코드를 복사했습니다");
    });
    $("settingsBtn").addEventListener("click", function () { openDlg($("settingsDlg")); });

    /* 지금 북마크 다시 가져오기 — 요청 문구를 복사한다. */
    var REFRESH_TEXT = "[북마크 새로고침] 북마크(bookmark-dashboard)에 지금 시점 기준으로 새 저장 글을 다시 모아 반영해 줘.\n" +
      "대상: 인스타그램 저장됨(@newr318 포함), 스레드 저장 글, 트위터(@newrangx·@snvh318) 북마크, 텔레그램 '저장한 메시지' 중 링크가 있는 글.\n" +
      "형식: data/ 아래 json으로 넣고 build 스크립트로 반영. 각 항목에 채널·제목·본문 첫 줄·주소·저장일·태그를 담고, 이미 있는 주소는 건너뛰어 중복을 만들지 말아 줘.";
    if ($("refreshBtn")) $("refreshBtn").addEventListener("click", function () {
      copyText(REFRESH_TEXT, "요청 문구를 복사했습니다. 피클 채팅에 붙여넣으세요.");
    });

    /* 읽은 글 보기 토글 */
    function setShowRead(on) {
      state.view.showRead = !!on;
      state.view.limit = PAGE;
      if (state.view.status === "read" && !on) state.view.status = "all";
      savePref(); render();
    }
    if ($("showReadBtn")) $("showReadBtn").addEventListener("click", function () { setShowRead(!state.view.showRead); });
    if ($("showReadChk")) $("showReadChk").addEventListener("change", function (e) { setShowRead(e.target.checked); });

    /* 카드를 오른쪽에서 왼쪽으로 밀면 읽음 처리 */
    (function swipeFeed() {
      var host = $("feed");
      var c = null, item = null, sx = 0, sy = 0, dx = 0, dy = 0, lock = null, dragging = false;
      host.addEventListener("touchstart", function (e) {
        if (e.touches.length !== 1) return;
        var cardEl = e.target.closest(".card");
        if (!cardEl) return;
        c = cardEl; item = state.items.find(function (x) { return x.id === c.dataset.id; });
        if (!item) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        dx = dy = 0; lock = null; dragging = false;
      }, { passive: true });
      host.addEventListener("touchmove", function (e) {
        if (!c) return;
        dx = e.touches[0].clientX - sx;
        dy = e.touches[0].clientY - sy;
        if (lock === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
          lock = Math.abs(dx) > Math.abs(dy) * 1.5 ? "x" : "y";
        }
        if (lock !== "x" || dx > 0) return;
        dragging = true;
        var w = c.getBoundingClientRect().width || 320;
        var d = Math.max(-w * 0.6, dx);
        c.style.transform = "translateX(" + d + "px)";
        c.style.transition = "none";
        c.classList.toggle("swiping", Math.abs(dx) > w * 0.4);
      }, { passive: true });
      host.addEventListener("touchend", function () {
        if (!c) return;
        var elc = c, it = item, w = elc.getBoundingClientRect().width || 320;
        var passed = dragging && Math.abs(dx) > Math.max(80, w * 0.4);
        elc.style.transition = "transform .2s ease-out";
        elc.style.transform = "";
        elc.classList.remove("swiping");
        c = null; item = null; dragging = false;
        if (!passed) return;
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
        it.status = "read"; save(); render();
        toast("읽음으로 넘겼습니다", function () { it.status = "unread"; save(); render(); }, 5000);
      });
    })();
    if ($("quickAddBtn")) $("quickAddBtn").addEventListener("click", function () {
      openDlg($("settingsDlg"));
      setTimeout(function () { $("addUrl").focus(); }, 60);
    });
    $("clearBtn").addEventListener("click", function () {
      if (!confirm("이 브라우저의 북마크 " + state.items.length + "건을 모두 지웁니다.\n백업하지 않았다면 되돌릴 수 없습니다. 계속할까요?")) return;
      var backup = state.items.slice();
      state.items = [];
      /* 이 브라우저만 비운다. 서버의 해제(del) 기록은 건드리지 않는다. */
      state.view = { platform: "all", status: "all", tag: null, q: "", sort: "new", limit: PAGE, showRead: false };
      $("search").value = ""; $("sortSel").value = "new";
      save(); render();
      $("settingsDlg").close();
      toast("모두 비웠습니다", function () { state.items = backup; save(); render(); }, 8000);
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n") { e.preventDefault(); openDlg($("settingsDlg")); setTimeout(function () { $("addUrl").focus(); }, 60); }
      else if (e.key === "/") { e.preventDefault(); $("search").focus(); }
    });
  }

  function submitAdd() {
    var raw = $("addUrl").value.trim();
    if (!raw) { $("addUrl").focus(); return; }
    var m = raw.match(/https?:\/\/[^\s]+/);
    var url = m ? m[0] : raw;
    var res = addItem({
      url: url,
      title: $("addTitle").value.trim(),
      tags: $("addTags").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean)
    }, { update: true });
    if (res.ok && res.updated) {
      $("addUrl").value = ""; $("addTitle").value = ""; $("addTags").value = "";
      render();
      toast("이미 담긴 링크입니다 · 내용을 갱신했습니다");
      return;
    }
    if (!res.ok) {
      toast(res.reason);
      if (res.dup) {
        state.view.q = ""; $("search").value = "";
        state.view.status = "all"; state.view.tag = null; state.view.platform = "all";
        state.view.limit = PAGE;
        render();
        var node = document.querySelector('[data-id="' + res.dup.id + '"]');
        if (node) node.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    $("addUrl").value = ""; $("addTitle").value = ""; $("addTags").value = "";
    $("pfBadge").textContent = "＋"; $("pfBadge").style.background = "var(--badge-other)";
    state.view = { platform: "all", status: "all", tag: null, q: "", sort: "new", limit: PAGE, showRead: false };
    $("search").value = ""; $("sortSel").value = "new";
    render();
    toast("담았습니다 · " + PLATFORM[res.item.platform].label);
    $("addUrl").focus();
  }

  function batchAdd(urls) {
    var list = urls.map(function (u) { return String(u).trim(); }).filter(Boolean).slice(0, 50);
    if (!list.length) return;
    var added = 0, dup = 0;
    list.forEach(function (u) {
      var res = addItem({ url: u, tags: $("addTags").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean) }, { silent: true });
      if (res.ok) added++; else dup++;
    });
    save();
    state.view.limit = PAGE;
    render();
    $("addUrl").value = "";
    toast(added + "개 담았습니다" + (dup ? " · 이미 담긴 " + dup + "개 건너뜀" : ""));
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || "복사했습니다"); },
        function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast(okMsg || "복사했습니다"); }
    catch (e) { toast("복사하지 못했습니다. 코드를 직접 선택하세요.", null, 5000); }
    ta.remove();
  }

  function debounce(fn, ms) {
    var t;
    return function (e) { clearTimeout(t); var ev = e; t = setTimeout(function () { fn(ev); }, ms); };
  }

  /* ---------------- url params / share target ---------------- */
  function handleParams() {
    var sp = new URLSearchParams(location.search);
    var add = sp.get("add") || sp.get("url") || "";
    var text = sp.get("text") || sp.get("body") || "";
    var title = sp.get("title") || "";
    if (!add && text) {
      var m = text.match(/https?:\/\/[^\s]+/);
      if (m) add = m[0];
    }
    if (!add) return;
    if (text === add) text = "";
    var res = addItem({ url: add, title: title, body: text }, { update: true });
    state.view = { platform: "all", status: "all", tag: null, q: "", sort: "new", limit: PAGE, showRead: false };
    save(); render();
    if (res.ok) toast("공유한 링크를 담았습니다 · " + PLATFORM[res.item.platform].label);
    else toast(res.reason);
    try {
      var clean = location.pathname;
      history.replaceState(null, "", clean);
    } catch (e) {}
  }

  /* ---------------- boot ---------------- */
  function boot() {
    load();
    migrateArchive();
    flagsFromItems(0);   /* 기존 읽음·즐겨찾기 기록을 시각 0으로 올려 서버 기록과 합친다 */
    flagsReady = true;
    applyTheme();
    bind();
    setupMore();
    render();
    initSync();
    syncLive(true);
    syncTelegram(true);
    syncX(true);
    syncXSnvh318(true);
    syncXOknewr(true);
    syncIgNewr318(true);
    handleParams();
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
