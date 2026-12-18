/* ==========================================================================
   TAMELASA website — page behaviour
   Reads content from window.TAMELASA_DATA (data.js) and settings from
   window.TAMELASA_CONFIG (config.js).
   ========================================================================== */
(function () {
  "use strict";
  var D = window.TAMELASA_DATA || {};
  var C = window.TAMELASA_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ico(name, cls) { return '<svg class="icon ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function parseDate(s) { return s ? new Date(s + "T00:00:00") : null; }
  function fmt(s, opts) {
    var d = parseDate(s); if (!d) return "";
    return d.toLocaleDateString("en-GB", opts || { day: "numeric", month: "short", year: "numeric" });
  }
  function sampleBadge(x) { return x.sample ? '<span class="badge sample">Sample</span>' : ""; }
  function emptyState(icon, msg) { return '<div class="empty">' + ico(icon) + '<p>' + esc(msg) + '</p></div>'; }
  function today() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }

  /* ---------- Content from the database (falls back to data.js) ---------- */
  var SB = C.supabase || {};
  function rest(path) {
    if (!SB.url || !SB.publishableKey) return Promise.resolve(null);
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 4000) : null;
    return fetch(SB.url + "/rest/v1/" + path, { headers: { apikey: SB.publishableKey }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (x) { if (timer) clearTimeout(timer); return x; });
  }
  function fileUrl(path) { return SB.url + "/storage/v1/object/public/documents/" + encodeURIComponent(path); }
  var remoteLinks = [];
  function loadRemote() {
    return Promise.all([
      rest("site_content?select=*&published=eq.true&order=created_at.desc&limit=500"),
      rest("payment_links?select=*&active=eq.true&order=updated_at.desc")
    ]).then(function (res) {
      var rows = res[0] || [], by = { news: [], event: [], opportunity: [], resource: [], photo: [], leader: [], branch: [] };
      remoteLinks = res[1] || [];
      rows.forEach(function (r) { if (by[r.type]) by[r.type].push(r); });
      D.photos = by.photo;
      function bySort(a, b) { return (a.sort_order == null ? 999 : a.sort_order) - (b.sort_order == null ? 999 : b.sort_order); }
      if (by.leader.length) D.leadership = by.leader.slice().sort(bySort).map(function (r) { return { name: r.title, role: r.category || "", term: r.org || "", image: r.image || "", bio: r.summary || "" }; });
      if (by.branch.length) D.branches = by.branch.slice().sort(bySort).map(function (r) {
        var h = (r.url || "").match(/instagram\.com\/([^\/?#]+)/i);
        return { id: r.id, name: r.title, short: r.category || r.title, uni: r.org || "", url: r.url || "", handle: h ? h[1] : "", national: (r.category || "").toLowerCase() === "national", pending: !r.url, summary: r.summary || "", image: r.image || "" };
      });
      if (by.news.length) D.news = by.news.map(function (r) { return { id: r.id, title: r.title, date: r.item_date || (r.created_at || "").slice(0, 10), category: r.category || "News", summary: r.summary || "", image: r.image || "" }; });
      if (by.event.length) D.events = by.event.map(function (r) { return { id: r.id, title: r.title, date: r.item_date, time: r.event_time || "", place: r.place || "To be announced", type: r.category || "Event", summary: r.summary || "", image: r.image || "" }; });
      if (by.opportunity.length) D.opportunities = by.opportunity.map(function (r) { return { id: r.id, title: r.title, category: r.category || "Career", org: r.org || "", deadline: r.deadline || "", url: r.url || "#", summary: r.summary || "" }; });
      if (by.resource.length) D.resources = by.resource.map(function (r) { return { id: r.id, title: r.title, type: r.category || "Guide", year: r.year || "", format: r.file_format || "", size: "", file: r.file_path ? fileUrl(r.file_path) : null, link: r.url || null, summary: r.summary || "" }; });
    });
  }

  /* ---------- Header: menu + theme ---------- */
  function initChrome() {
    var btn = $(".menu-btn"), nav = $("#site-nav");
    if (btn && nav) {
      btn.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
    }
    var tbtn = $("#theme-toggle");
    if (tbtn) {
      tbtn.addEventListener("click", function () {
        var dark = document.documentElement.getAttribute("data-theme") === "dark";
        var next = dark ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("tamelasa_theme", next); } catch (e) {}
        tbtn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      });
    }
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

    /* Show "My account" instead of "Log in" when a session exists on this device */
    var auth = $("#auth-link");
    if (auth && SB.url) {
      try {
        var ref = SB.url.replace(/^https?:\/\//, "").split(".")[0];
        if (localStorage.getItem("sb-" + ref + "-auth-token")) { auth.textContent = "My account"; auth.href = "profile.html"; }
      } catch (e) {}
    }
  }

  /* ---------- Card builders ---------- */
  function newsCard(n) {
    return '<article class="card hover">' +
      (n.image ? '<div class="thumb has-img"><img src="' + esc(/^https?:/.test(n.image) ? n.image : n.image) + '" alt="" loading="lazy"></div>' : '<div class="thumb">' + ico("news") + '</div>') +
      '<div class="meta"><span class="badge gold">' + esc(n.category) + '</span>' + sampleBadge(n) + '<span>' + ico("calendar") + fmt(n.date) + '</span></div>' +
      '<h3>' + esc(n.title) + '</h3><p>' + esc(n.summary) + '</p></article>';
  }
  function eventCard(e) {
    var d = parseDate(e.date);
    var m = d ? d.toLocaleDateString("en-GB", { month: "short" }) : "";
    return '<article class="card event-card hover">' +
      '<div class="date-tile"><div class="m">' + esc(m) + '</div><div class="d">' + (d ? d.getDate() : "") + '</div></div>' +
      '<div class="event-body">' + (e.image ? '<img class="ev-img" src="' + esc(e.image) + '" alt="" loading="lazy">' : "") + '<div class="meta"><span class="badge">' + esc(e.type) + '</span>' + sampleBadge(e) + '</div>' +
      '<h3>' + esc(e.title) + '</h3>' +
      '<div class="meta">' + (e.time ? '<span>' + ico("clock") + esc(e.time) + '</span>' : "") + '<span>' + ico("pin") + esc(e.place) + '</span><span>' + ico("calendar") + fmt(e.date) + '</span></div>' +
      '<p>' + esc(e.summary) + '</p></div></article>';
  }
  function oppCard(o) {
    var dl = o.deadline ? '<span>' + ico("clock") + 'Deadline: ' + fmt(o.deadline) + '</span>' : "";
    return '<article class="card hover">' +
      '<div class="meta"><span class="badge gold">' + esc(o.category) + '</span>' + sampleBadge(o) + '</div>' +
      '<h3>' + esc(o.title) + '</h3>' +
      '<div class="meta"><span>' + ico("building") + esc(o.org) + '</span>' + dl + '</div>' +
      '<p>' + esc(o.summary) + '</p>' +
      '<div class="card-foot"><a class="btn btn-outline btn-sm" href="' + esc(o.url) + '" target="_blank" rel="noopener" data-track="apply_click" data-track-category="' + esc(o.category) + '" data-track-title="' + esc(o.title) + '">Apply / learn more ' + ico("ext") + '</a></div></article>';
  }
  function docCard(r) {
    var ready = !!r.file;
    var action = ready
      ? '<a class="btn btn-primary btn-sm" href="' + esc(r.file) + '" download data-track="resource_download" data-track-type="' + esc(r.type) + '" data-track-title="' + esc(r.title) + '">' + ico("download") + 'Download</a>'
      : (r.link
        ? '<a class="btn btn-outline btn-sm" href="' + esc(r.link) + '" target="_blank" rel="noopener" data-track="resource_link" data-track-type="' + esc(r.type) + '" data-track-title="' + esc(r.title) + '">View at publisher ' + ico("ext") + '</a>'
        : '<span class="btn btn-outline btn-sm" aria-disabled="true">' + ico("clock") + 'Coming soon</span>');
    return '<article class="card doc">' +
      '<div class="doc-icon">' + ico("file") + '<b>' + esc(r.format || "FILE") + '</b></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;min-width:0;flex:1">' +
      '<div class="meta"><span class="badge">' + esc(r.type) + '</span>' + sampleBadge(r) + '<span>' + esc(r.year) + '</span>' + (r.size ? '<span>' + esc(r.size) + '</span>' : "") + '</div>' +
      '<h3>' + esc(r.title) + '</h3><p>' + esc(r.summary) + '</p>' +
      '<div class="card-foot">' + action + '</div></div></article>';
  }
  function branchCard(b) {
    var link;
    if (b.url) link = '<a class="btn btn-outline btn-sm" href="' + esc(b.url) + '" target="_blank" rel="noopener" data-track="social_click" data-track-channel="instagram" data-track-branch="' + esc(b.short) + '">' + ico("instagram") + 'Follow on Instagram</a>';
    else link = '<span class="btn btn-outline btn-sm" aria-disabled="true">Instagram link to be confirmed</span>';
    return '<article class="card hover">' +
      (b.image ? '<img class="avatar-img" style="border-radius:14px" src="' + esc(b.image) + '" alt="" loading="lazy">' : '<div class="card-icon">' + ico(b.national ? "flag" : "building") + '</div>') +
      (b.national ? '<span class="badge gold">National</span>' : '<span class="badge">University branch</span>') +
      '<h3>' + esc(b.name) + '</h3>' +
      (b.uni ? '<p>' + esc(b.uni) + '</p>' : '<p>The national office of the association.</p>') + (b.summary ? '<p>' + esc(b.summary) + '</p>' : "") +
      (b.handle ? '<p class="branch-handle">@' + esc(b.handle) + '</p>' : "") +
      '<div class="card-foot">' + link + '</div></article>';
  }

  function sortedEvents() {
    var t = today();
    var up = [], past = [];
    (D.events || []).forEach(function (e) { (parseDate(e.date) >= t ? up : past).push(e); });
    up.sort(function (a, b) { return parseDate(a.date) - parseDate(b.date); });
    past.sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); });
    return { up: up, past: past };
  }
  function byNewest(list) { return list.slice().sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); }); }

  /* ---------- Page renderers ---------- */
  var pages = {};

  pages.home = function () {
    var n = $("#home-news"); if (n) n.innerHTML = byNewest(D.news || []).slice(0, 3).map(newsCard).join("");
    var ev = sortedEvents(), e = $("#home-events");
    if (e) e.innerHTML = (ev.up.concat(ev.past)).slice(0, 3).map(eventCard).join("");
    var o = $("#home-opps"); if (o) o.innerHTML = (D.opportunities || []).slice(0, 4).map(oppCard).join("");
    var b = $("#home-branches");
    if (b) b.innerHTML = (D.branches || []).map(function (x) {
      return '<a class="chip" style="text-decoration:none" href="branches.html">' + esc(x.short) + '</a>';
    }).join("");
  };

  pages.news = function () {
    var box = $("#news-list"), list = byNewest(D.news || []);
    box.innerHTML = list.length ? list.map(newsCard).join("") : emptyState("news", "No announcements yet. Please check back soon.");
  };

  pages.events = function () {
    var ev = sortedEvents();
    $("#events-up").innerHTML = ev.up.length ? ev.up.map(eventCard).join("") : emptyState("calendar", "No upcoming events at the moment.");
    $("#events-past").innerHTML = ev.past.length ? ev.past.map(eventCard).join("") : emptyState("calendar", "Past events and reports will appear here.");
  };

  pages.gallery = function () {
    var box = $("#gallery-remote"), list = D.photos || [];
    if (!box || !list.length) return;
    var albums = {}, order = [];
    list.forEach(function (r) { var k = r.category || "Latest photos"; if (!albums[k]) { albums[k] = []; order.push(k); } albums[k].push(r); });
    box.innerHTML = order.map(function (k) {
      return '<h2 class="gal-title">' + esc(k) + '</h2><div class="gallery">' + albums[k].map(function (r) {
        return '<a href="' + esc(r.image) + '" target="_blank" rel="noopener"><img src="' + esc(r.image) + '" alt="' + esc(r.title || k) + '" loading="lazy"></a>';
      }).join("") + "</div>";
    }).join("");
  };

  pages.opportunities = function () {
    var cats = D.opportunityCategories || [], active = "All", box = $("#opp-list"), chips = $("#opp-chips");
    function draw() {
      var list = (D.opportunities || []).filter(function (o) { return active === "All" || o.category === active; });
      box.innerHTML = list.length ? list.map(oppCard).join("") : emptyState("search", "No opportunities in this category right now.");
    }
    chips.innerHTML = ["All"].concat(cats).map(function (c) {
      return '<button class="chip" type="button" aria-pressed="' + (c === "All") + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      active = b.getAttribute("data-cat");
      $$(".chip", chips).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      if (window.track) window.track("opportunity_filter", { category: active });
      draw();
    });
    draw();
  };

  pages.resources = function () {
    var types = D.resourceTypes || [], active = "All", q = "", box = $("#res-list"), chips = $("#res-chips"), input = $("#res-search");
    var timer;
    function draw() {
      var list = (D.resources || []).filter(function (r) {
        var okT = active === "All" || r.type === active;
        var hay = (r.title + " " + r.summary + " " + r.type).toLowerCase();
        return okT && (!q || hay.indexOf(q) !== -1);
      });
      box.innerHTML = list.length ? list.map(docCard).join("") : emptyState("search", "No documents match your search.");
    }
    chips.innerHTML = ["All"].concat(types).map(function (c) {
      return '<button class="chip" type="button" aria-pressed="' + (c === "All") + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      active = b.getAttribute("data-cat");
      $$(".chip", chips).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
    input.addEventListener("input", function () {
      q = input.value.trim().toLowerCase(); draw();
      clearTimeout(timer);
      timer = setTimeout(function () { if (q && window.track) window.track("site_search", { term: q, area: "resources" }); }, 1200);
    });
    draw();
  };

  pages.branches = function () {
    $("#branch-list").innerHTML = (D.branches || []).map(branchCard).join("");
  };

  function personCard(p, small) {
    return '<article class="card person' + (small ? " person-sm" : "") + '">' +
      (p.image ? '<img class="avatar-img" src="' + esc(p.image) + '" alt="Portrait of ' + esc(p.name || p.role) + '" loading="lazy">' : '<div class="avatar">' + ico("user") + '</div>') +
      '<h3>' + (p.name ? esc(p.name) : "Name to be added") + '</h3>' +
      '<p class="branch-handle">' + esc(p.role) + (p.term && !small ? " · " + esc(p.term) : "") + '</p>' +
      (p.bio && !small ? '<p>' + esc(p.bio) + '</p>' : "") + '</article>';
  }
  pages.leadership = function () {
    $("#lead-list").innerHTML = (D.leadership || []).map(function (p) { return personCard(p, false); }).join("");
  };
  pages.about = function () {
    var box = $("#about-leaders");
    if (box) box.innerHTML = (D.leadership || []).filter(function (p) { return p.name; }).slice(0, 5).map(function (p) { return personCard(p, true); }).join("");
  };

  pages.partners = function () {
    $("#partner-list").innerHTML = (D.partners || []).map(function (p) {
      return '<a class="card hover" href="' + esc(p.url) + '" target="_blank" rel="noopener" data-track="partner_click" data-track-partner="' + esc(p.name) + '">' +
        '<div style="background:#fff;border-radius:10px;padding:18px;border:1px solid var(--c-border)"><img src="' + esc(p.logo) + '" alt="' + esc(p.name) + ' logo" style="height:48px;width:auto;margin:0 auto"></div>' +
        '<h3>' + esc(p.name) + '</h3><p>' + esc(p.role) + '</p></a>';
    }).join("");
  };

  pages.membership = function () {
    var M = C.membership || {}, Dn = C.donations || {};
    var join = $("#join-btn"), login = $("#login-btn"), don = $("#donate-btn"), fee = $("#fee-label");
    var donLink = remoteLinks.filter(function (l) { return l.kind === "donation"; })[0];
    var memLink = remoteLinks.filter(function (l) { return l.kind === "membership"; })[0];
    if (memLink && memLink.amount_label && fee) M = Object.assign({}, M, { feeLabel: memLink.amount_label });
    if (fee) fee.textContent = M.feeLabel || "To be confirmed";
    function enable(el, url, track) {
      if (!el) return;
      if (url) { el.href = url; el.removeAttribute("aria-disabled"); el.setAttribute("data-track", track); }
    }
    enable(join, M.open && M.signupUrl, "membership_start");
    enable(login, M.open && M.loginUrl, "member_login_click");
    enable(don, Dn.open && donLink && donLink.url, "donation_click");
    if (don && donLink) { don.target = "_blank"; don.rel = "noopener"; }
    var note = $("#join-note");
    if (note && M.open && M.signupUrl) note.style.display = "none";
  };

  pages.contact = function () {
    var f = $("#contact-form"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = f.name.value.trim(), from = f.email.value.trim(), subj = f.subject.value.trim() || "Message from the TAMELASA website", msg = f.message.value.trim();
      var body = msg + "\n\n— " + name + (from ? " (" + from + ")" : "");
      var to = (C.org && C.org.email) || "";
      if (window.track) window.track("contact_submit", { method: "email_draft" });
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    initChrome();
    var p = document.body.getAttribute("data-page");
    if (p === "index") p = "home";
    if (!p || !pages[p]) return;
    var needs = { home: 1, about: 1, leadership: 1, branches: 1, gallery: 1, news: 1, events: 1, opportunities: 1, resources: 1, membership: 1 };
    var ready = needs[p] ? loadRemote().catch(function () {}) : Promise.resolve();
    ready.then(function () { pages[p](); });
  });
})();
