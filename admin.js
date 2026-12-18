/* ==========================================================================
   TAMELASA website — admin panel
   Who sees what is enforced by the database (see supabase-setup.sql).
   Hiding a tab here is only for convenience.
   ========================================================================== */
(function () {
  "use strict";
  var TAM = window.TAM, $ = TAM.$, $$ = TAM.$$, esc = TAM.esc;
  var CFG = window.TAMELASA_CONFIG || {}, D = window.TAMELASA_DATA || {};
  var db, me, panel, isSuper = false;
  var cache = { members: null };
  var state = { page: 1, q: "", status: "", region: "", uni: "", ctype: "news" };
  var PAGE_SIZE = 25;

  /* ---------- small helpers ---------- */
  function loading() { panel.innerHTML = '<p class="muted">Loading...</p>'; }
  function fail(err) { panel.innerHTML = '<div class="notice error">' + esc(TAM.friendly(err)) + "</div>"; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function pill(status) { return '<span class="pill ' + esc(status) + '">' + esc(TAM.STATUS[status] || status) + "</span>"; }
  function field(label, html, hint) {
    return '<div class="field"><label>' + esc(label) + "</label>" + html + (hint ? '<span class="hint">' + esc(hint) + "</span>" : "") + "</div>";
  }
  function trunc(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function log(action, details) { db.rpc("log_event", { p_action: action, p_details: details || null }).then(function () {}, function () {}); }

  function dialog(title, bodyHtml, submitLabel, onSubmit, noSubmit) {
    var d = $("#dlg");
    d.innerHTML = '<form id="dlg-form"><h3>' + esc(title) + '</h3><div id="dlg-msg" class="notice" hidden></div>' + bodyHtml +
      '<div class="dlg-actions"><button type="button" class="btn btn-outline btn-sm" data-close>' + (noSubmit ? "Close" : "Cancel") + "</button>" +
      (noSubmit ? "" : '<button class="btn btn-primary btn-sm" type="submit">' + esc(submitLabel || "Save") + "</button>") + "</div></form>";
    var f = $("#dlg-form");
    f.querySelector("[data-close]").onclick = function () { d.close(); };
    f.onsubmit = async function (e) {
      e.preventDefault();
      var btn = f.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      try {
        var res = await onSubmit(f);
        if (res !== false) d.close();
      } catch (err) { TAM.msg($("#dlg-msg"), "error", TAM.friendly(err)); }
      if (btn) btn.disabled = false;
    };
    d.showModal();
    return f;
  }
  function confirmBox(title, text, label, action) {
    dialog(title, "<p>" + esc(text) + "</p>", label, action);
  }

  /* ---------- Overview ---------- */
  function barTable(title, rows, head) {
    var max = rows.reduce(function (m, r) { return Math.max(m, r.accounts); }, 1);
    var body = rows.length ? rows.map(function (r) {
      return "<tr><td>" + esc(r.name) + '</td><td class="num">' + r.accounts + '</td><td class="num">' + r.confirmed +
        '</td><td><div class="bar"><i style="width:' + Math.round((r.accounts / max) * 100) + '%"></i></div></td></tr>';
    }).join("") : '<tr><td colspan="4" class="muted">No data yet.</td></tr>';
    return '<div class="card"><h3 class="panel-title">' + esc(title) + '</h3><div class="table-wrap"><table class="t"><thead><tr><th>' + esc(head) +
      '</th><th class="num">Accounts</th><th class="num">Confirmed</th><th></th></tr></thead><tbody>' + body + "</tbody></table></div></div>";
  }
  async function tabOverview() {
    loading();
    var r = await db.rpc("report_summary");
    if (r.error) return fail(r.error);
    var d = r.data, t = d.totals, acc = t.accounts || 0;
    var profDone = acc - t.profile_incomplete;
    function pct(n) { return acc ? Math.round((n / acc) * 100) : 0; }
    var pay = {}; (d.payments || []).forEach(function (p) { pay[p.kind] = p; });
    var m = pay.membership || { count: 0, amount: 0, fees: 0 }, dn = pay.donation || { count: 0, amount: 0, fees: 0 };
    panel.innerHTML =
      '<div class="stats">' +
      '<div class="stat"><div class="n">' + acc + '</div><div class="l">Accounts created</div></div>' +
      '<div class="stat"><div class="n">' + t.confirmed + '</div><div class="l">Confirmed members</div></div>' +
      '<div class="stat"><div class="n">' + t.payment_pending + '</div><div class="l">Profile done, payment pending</div></div>' +
      '<div class="stat"><div class="n">' + t.profile_incomplete + '</div><div class="l">Profile incomplete</div></div></div>' +

      '<div class="admin-two"><div class="card"><h3 class="panel-title">Registration funnel</h3>' +
      [["Accounts created", acc, 100], ["Profile completed", profDone, pct(profDone)], ["Membership paid", t.confirmed, pct(t.confirmed)]].map(function (x, i) {
        return '<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;font-size:.9rem"><span>' + x[0] + "</span><strong>" + x[1] + " (" + x[2] + '%)</strong></div><div class="bar"><i class="' + (i === 2 ? "gold" : "") + '" style="width:' + x[2] + '%"></i></div></div>';
      }).join("") + "</div>" +
      '<div class="card"><h3 class="panel-title">Money received (recorded payments)</h3><div class="table-wrap"><table class="t" style="min-width:0"><thead><tr><th>Type</th><th class="num">Payments</th><th class="num">Amount</th><th class="num">Fees</th></tr></thead><tbody>' +
      "<tr><td>Membership</td><td class=\"num\">" + m.count + '</td><td class="num">' + TAM.money(m.amount) + '</td><td class="num">' + TAM.money(m.fees) + "</td></tr>" +
      "<tr><td>Donations</td><td class=\"num\">" + dn.count + '</td><td class="num">' + TAM.money(dn.amount) + '</td><td class="num">' + TAM.money(dn.fees) + "</td></tr>" +
      "</tbody></table></div></div></div>" +

      '<div class="admin-two" style="margin-top:20px">' + barTable("By region", d.by_region || [], "Region") + barTable("By university", d.by_university || [], "University") + "</div>" +
      '<div class="admin-two" style="margin-top:20px">' + barTable("By year of study", d.by_year || [], "Year") + barTable("Growth by month", (d.monthly || []).map(function (x) { return { name: x.month, accounts: x.accounts, confirmed: x.confirmed }; }), "Month") + "</div>" +
      '<p class="hint" style="margin-top:16px">Website visits, traffic sources and page views come from your analytics tool, not from this panel.</p>';
  }

  /* ---------- Members ---------- */
  async function loadMembers(force) {
    if (cache.members && !force) return cache.members;
    var r = await db.from("profiles").select("*").order("created_at", { ascending: false }).limit(5000);
    if (r.error) throw r.error;
    cache.members = r.data || [];
    return cache.members;
  }
  function filteredMembers() {
    var q = state.q.toLowerCase();
    return (cache.members || []).filter(function (m) {
      if (state.status && m.status !== state.status) return false;
      if (state.region && (m.region || "") !== state.region) return false;
      if (state.uni && (m.university || "") !== state.uni) return false;
      if (q && (m.full_name + " " + m.email + " " + (m.reg_no || "") + " " + (m.phone || "")).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }
  function csvEscape(v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function exportCsv(rows) {
    var cols = ["reg_no", "full_name", "email", "phone", "university", "region", "year_of_study", "status", "created_at"];
    var lines = [cols.join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return csvEscape(r[c]); }).join(","); }));
    var blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "tamelasa-members-" + today() + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    log("export_members", { count: rows.length });
  }

  async function tabMembers() {
    loading();
    try { await loadMembers(true); } catch (e) { return fail(e); }
    log("view_members", { count: cache.members.length });
    var regions = TAM.REGIONS.slice();
    var unis = Array.from(new Set((cache.members || []).map(function (m) { return m.university; }).filter(Boolean))).sort();
    panel.innerHTML =
      '<div class="toolbar"><div class="search"><label class="sr-only" for="m-q">Search members</label><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg><input id="m-q" type="search" placeholder="Search name, email, number" value="' + esc(state.q) + '"></div>' +
      '<select class="mini" id="m-status"><option value="">All statuses</option>' + Object.keys(TAM.STATUS).map(function (k) { return '<option value="' + k + '"' + (state.status === k ? " selected" : "") + ">" + TAM.STATUS[k] + "</option>"; }).join("") + "</select>" +
      '<select class="mini" id="m-region"><option value="">All regions</option>' + regions.map(function (x) { return '<option' + (state.region === x ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>" +
      '<select class="mini" id="m-uni"><option value="">All universities</option>' + unis.map(function (x) { return '<option' + (state.uni === x ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>" +
      '<button class="btn btn-outline btn-sm" id="m-export" type="button">Download CSV</button></div>' +
      '<div id="m-table"></div>';
    function draw() {
      var rows = filteredMembers(), pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
      if (state.page > pages) state.page = pages;
      var slice = rows.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
      var html = '<div class="table-wrap"><table class="t"><thead><tr><th>Number</th><th>Name</th><th>Email</th><th>University</th><th>Region</th><th>Year</th><th>Status</th><th>Joined</th>' + (isSuper ? "<th></th>" : "") + "</tr></thead><tbody>";
      html += slice.length ? slice.map(function (m) {
        return "<tr><td>" + esc(m.reg_no || "") + "</td><td>" + esc(m.full_name || "—") + (m.role !== "user" ? ' <span class="pill role-' + m.role + '">' + TAM.ROLES[m.role] + "</span>" : "") + "</td><td>" + esc(m.email) + "</td><td>" + esc(m.university || "") + "</td><td>" + esc(m.region || "") + "</td><td>" + esc(m.year_of_study || "") + "</td><td>" + pill(m.status) + "</td><td>" + esc(TAM.date(m.created_at)) + "</td>" +
          (isSuper ? '<td>' + (m.status !== "confirmed" ? '<button class="mini" data-confirm="' + esc(m.id) + '">Confirm payment</button>' : "") + "</td>" : "") + "</tr>";
      }).join("") : '<tr><td colspan="9" class="muted">No members match.</td></tr>';
      html += "</tbody></table></div>" +
        '<div class="pager"><span>' + rows.length + " member" + (rows.length === 1 ? "" : "s") + '</span><button class="mini" id="pg-prev"' + (state.page <= 1 ? " disabled" : "") + '>Previous</button><span>Page ' + state.page + " of " + pages + '</span><button class="mini" id="pg-next"' + (state.page >= pages ? " disabled" : "") + ">Next</button></div>";
      $("#m-table").innerHTML = html;
      $("#pg-prev").onclick = function () { state.page--; draw(); };
      $("#pg-next").onclick = function () { state.page++; draw(); };
      $$("[data-confirm]", $("#m-table")).forEach(function (b) { b.onclick = function () { confirmPaymentDialog(b.getAttribute("data-confirm")); }; });
    }
    $("#m-q").oninput = function (e) { state.q = e.target.value; state.page = 1; draw(); };
    $("#m-status").onchange = function (e) { state.status = e.target.value; state.page = 1; draw(); };
    $("#m-region").onchange = function (e) { state.region = e.target.value; state.page = 1; draw(); };
    $("#m-uni").onchange = function (e) { state.uni = e.target.value; state.page = 1; draw(); };
    $("#m-export").onclick = function () { exportCsv(filteredMembers()); };
    draw();
  }

  function confirmPaymentDialog(id) {
    var m = (cache.members || []).filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    dialog("Confirm membership payment",
      "<p>Member: <strong>" + esc(m.full_name || m.email) + "</strong><br><span class=\"muted\">" + esc(m.email) + "</span></p>" +
      '<p class="hint">Only confirm after you have seen this payment in the payment provider\'s dashboard.</p>' +
      '<div class="form-row">' + field("Amount received (TZS)", '<input name="amount" type="number" min="0" step="1" required>') + field("Provider fee (TZS)", '<input name="fee" type="number" min="0" step="1" value="0">') + "</div>" +
      '<div class="form-row">' + field("Provider", '<input name="provider" placeholder="e.g. Selcom">') + field("Provider reference", '<input name="ref" placeholder="Transaction ID">', "Stops the same payment being recorded twice.") + "</div>",
      "Confirm payment",
      async function (f) {
        var r = await db.rpc("confirm_membership", { p_user: id, p_amount: Number(f.amount.value), p_fee: Number(f.fee.value || 0), p_provider: f.provider.value.trim() || null, p_ref: f.ref.value.trim() || null, p_source: "manual" });
        if (r.error) throw r.error;
        await loadMembers(true); tabMembers();
        alertTop("Membership confirmed. Registration number: " + r.data);
      });
  }
  function alertTop(text) {
    var n = $("#top-msg"); TAM.msg(n, "ok", text); n.scrollIntoView({ block: "nearest" });
    setTimeout(function () { TAM.msg(n, "ok", ""); }, 8000);
  }

  /* ---------- Content ---------- */
  var CT = { news: "News", event: "Events", photo: "Gallery photos", leader: "Leadership", branch: "Branches", opportunity: "Opportunities", resource: "Documents" };
  function contentFields(type, it) {
    it = it || {};
    var v = function (k, d) { return esc(it[k] != null ? it[k] : (d || "")); };
    if (type === "leader") {
      return field("Full name", '<input name="title" required maxlength="200" value="' + v("title") + '">') +
        '<div class="form-row">' + field("Role", '<input name="category" list="dl-roles" required value="' + v("category") + '" placeholder="e.g. President"><datalist id="dl-roles"><option>President</option><option>Vice-President</option><option>General Secretary</option><option>Deputy Secretary</option><option>Treasurer</option><option>Publicity Secretary</option></datalist>') + field("Term", '<input name="org" value="' + v("org", "2026-2027") + '">') + "</div>" +
        field("Short bio (optional)", '<textarea name="summary" maxlength="600">' + v("summary") + "</textarea>") +
        field("Order on the page", '<input name="sort_order" type="number" min="1" step="1" value="' + v("sort_order") + '">', "1 is shown first. Leave empty to show last.") +
        imageFields(it) +
        '<label class="check"><input type="checkbox" name="published"' + (it.published === false ? "" : " checked") + '> <span>Published (visible on the website)</span></label>';
    }
    if (type === "branch") {
      return field("Branch name", '<input name="title" required maxlength="200" value="' + v("title") + '" placeholder="TAMELASA MUHAS">') +
        '<div class="form-row">' + field("Short name", '<input name="category" required maxlength="40" value="' + v("category") + '" placeholder="MUHAS">', 'Use "National" for the national office.') + field("University", '<input name="org" value="' + v("org") + '">') + "</div>" +
        field("Instagram or website link", '<input name="url" type="url" placeholder="https://www.instagram.com/..." value="' + v("url") + '">', "Leave empty if not confirmed yet.") +
        field("Description (optional)", '<textarea name="summary" maxlength="600">' + v("summary") + "</textarea>") +
        field("Order on the page", '<input name="sort_order" type="number" min="1" step="1" value="' + v("sort_order") + '">', "1 is shown first.") +
        imageFields(it) +
        '<label class="check"><input type="checkbox" name="published"' + (it.published === false ? "" : " checked") + '> <span>Published (visible on the website)</span></label>';
    }
    if (type === "photo") {
      return field("Album name", '<input name="category" list="dl-albums" required maxlength="80" value="' + v("category") + '" placeholder="e.g. World AIDS Day 2026"><datalist id="dl-albums">' + albumNames().map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("") + "</datalist>", "Photos with the same album name are shown together on the Gallery page.") +
        field("Caption (optional)", '<input name="title" maxlength="200" value="' + v("title") + '" placeholder="Describe the photo without naming people">', "Used as the picture description for people using screen readers.") +
        field(it.id ? "Replace the photo (optional)" : "Photos", '<input name="imagefile" type="file" accept="image/jpeg,image/png,image/webp"' + (it.id ? "" : " multiple required") + ">", (it.id ? "Choose a new file only to replace it. " : "You can choose many photos at once. ") + "JPG, PNG or WebP. Large photos are shrunk automatically.") +
        '<label class="check"><input type="checkbox" name="published"' + (it.published === false ? "" : " checked") + '> <span>Published (visible on the website)</span></label>';
    }
    var html = field("Title", '<input name="title" required maxlength="200" value="' + v("title") + '">') +
      field("Summary", '<textarea name="summary" maxlength="1200">' + v("summary") + "</textarea>");
    if (type === "news") html += imageFields(it) + '<div class="form-row">' + field("Date", '<input name="item_date" type="date" value="' + v("item_date", today()) + '">') + field("Category", '<input name="category" list="dl-news" value="' + v("category", "Announcement") + '"><datalist id="dl-news"><option>Announcement</option><option>Branches</option><option>Opportunity</option><option>Update</option></datalist>') + "</div>";
    if (type === "event") html += '<div class="form-row">' + field("Date", '<input name="item_date" type="date" required value="' + v("item_date") + '">') + field("Time", '<input name="event_time" placeholder="09:00" value="' + v("event_time") + '">') + "</div>" +
      '<div class="form-row">' + field("Place", '<input name="place" value="' + v("place") + '">') + field("Type", '<input name="category" list="dl-ev" value="' + v("category", "Seminar") + '"><datalist id="dl-ev"><option>Seminar</option><option>Workshop</option><option>Conference</option><option>Outreach</option><option>Meeting</option></datalist>') + "</div>" + imageFields(it);
    if (type === "opportunity") html += '<div class="form-row">' + field("Category", '<select name="category">' + (D.opportunityCategories || []).map(function (c) { return "<option" + (it.category === c ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>") + field("Organisation", '<input name="org" value="' + v("org") + '">') + "</div>" +
      '<div class="form-row">' + field("Deadline", '<input name="deadline" type="date" value="' + v("deadline") + '">') + field("Link to apply", '<input name="url" type="url" placeholder="https://" value="' + v("url") + '">') + "</div>";
    if (type === "resource") html += '<div class="form-row">' + field("Type", '<select name="category">' + (D.resourceTypes || []).map(function (c) { return "<option" + (it.category === c ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>") + field("Year", '<input name="year" maxlength="4" value="' + v("year", String(new Date().getFullYear())) + '">') + "</div>" +
      field("File", '<input name="file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png">', it.file_path ? "Current file: " + it.file_path + ". Choose a new one only to replace it. Maximum 10 MB." : "Maximum 10 MB.") +
      field("Or link to the publisher (no file)", '<input name="url" type="url" placeholder="https://" value="' + v("url") + '">', "Use this when you may not re-host the document. The site shows a View at publisher button.");
    html += '<label class="check"><input type="checkbox" name="published"' + (it.published === false ? "" : " checked") + '> <span>Published (visible on the website)</span></label>';
    return html;
  }
  var albumCache = [];
  function albumNames() { return albumCache; }
  function shrinkImage(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { resolve(b && b.size < file.size ? b : file); }, "image/jpeg", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  async function uploadImage(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Pictures must be JPG, PNG or WebP files.");
    if (file.size > 25 * 1024 * 1024) throw new Error("A picture is larger than 25 MB.");
    var blob = await shrinkImage(file);
    var path = "img/" + Date.now() + "-" + Math.random().toString(36).slice(2, 7) + "-" + file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 40) + ".jpg";
    var r = await db.storage.from("documents").upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: false });
    if (r.error) throw r.error;
    return db.storage.from("documents").getPublicUrl(path).data.publicUrl;
  }
  async function uploadFile(file) {
    if (file.size > 10 * 1024 * 1024) throw new Error("That file is larger than 10 MB.");
    var path = Date.now() + "-" + file.name.replace(/[^A-Za-z0-9._-]+/g, "-");
    var r = await db.storage.from("documents").upload(path, file, { contentType: file.type || undefined, upsert: false });
    if (r.error) throw r.error;
    return path;
  }
  function imageFields(it) {
    var cur = it && it.image ? " Current picture: " + it.image : "";
    return field("Picture (optional)", '<input name="imagefile" type="file" accept="image/jpeg,image/png,image/webp">', "JPG, PNG or WebP, up to 5 MB. It is uploaded and shown automatically." + cur) +
      field("Or a picture file name / web address", '<input name="image" value="' + v2(it, "image") + '" placeholder="amr-climax-01.jpg or https://...">', "Use this if the picture is already in GitHub or on another site. Leave it empty if you upload above.");
  }
  function v2(it, k) { return it && it[k] ? esc(it[k]) : ""; }
  function openContentDialog(item) {
    var type = state.ctype;
    dialog((item ? "Edit " : "Add ") + CT[type].toLowerCase().replace(/s$/, ""), contentFields(type, item), "Save", async function (f) {
      if (type === "photo") {
        var album = f.category.value.trim(), caption = f.title.value.trim(), files = Array.prototype.slice.call(f.imagefile.files || []);
        if (!album) throw new Error("Please enter an album name.");
        if (item) {
          var up = { category: album, title: caption || album, published: f.published.checked };
          if (files[0]) up.image = await uploadImage(files[0]);
          var ur = await db.from("site_content").update(up).eq("id", item.id); if (ur.error) throw ur.error;
        } else {
          if (!files.length) throw new Error("Please choose at least one photo.");
          var rows = [];
          for (var i = 0; i < files.length; i++) rows.push({ type: "photo", category: album, title: caption || album, image: await uploadImage(files[i]), published: f.published.checked });
          var ir = await db.from("site_content").insert(rows); if (ir.error) throw ir.error;
        }
        tabContent();
        return;
      }
      var row = { type: type, title: f.title.value.trim(), summary: f.summary.value.trim() || null, published: f.published.checked };
      if (!row.title) throw new Error("Please enter a title.");
      ["item_date", "event_time", "place", "category", "org", "deadline", "url", "year", "image"].forEach(function (k) { if (f[k]) row[k] = f[k].value.trim() || null; });
      if (f.sort_order) row.sort_order = f.sort_order.value ? Number(f.sort_order.value) : null;
      if (f.imagefile && f.imagefile.files[0] && type !== "photo") row.image = await uploadImage(f.imagefile.files[0]);
      if (type === "resource" && f.file && f.file.files[0]) {
        var file = f.file.files[0];
        row.file_path = await uploadFile(file);
        row.file_format = (file.name.split(".").pop() || "").toUpperCase().slice(0, 5);
      }
      var r = item ? await db.from("site_content").update(row).eq("id", item.id) : await db.from("site_content").insert(row);
      if (r.error) throw r.error;
      tabContent();
    });
  }
  async function tabContent() {
    loading();
    var r = await db.from("site_content").select("*").eq("type", state.ctype).order("created_at", { ascending: false }).limit(500);
    if (r.error) return fail(r.error);
    var items = r.data || [];
    if (state.ctype === "photo") albumCache = Array.from(new Set(items.map(function (x) { return x.category; }).filter(Boolean)));
    panel.innerHTML =
      '<div class="toolbar"><div class="chips" role="group" aria-label="Content type">' + Object.keys(CT).map(function (k) { return '<button class="chip" type="button" data-ct="' + k + '" aria-pressed="' + (state.ctype === k) + '">' + CT[k] + "</button>"; }).join("") + '</div><button class="btn btn-primary btn-sm" id="c-add" type="button" style="margin-left:auto">Add new</button></div>' +
      '<div class="table-wrap"><table class="t"><thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Published</th><th></th></tr></thead><tbody>' +
      (items.length ? items.map(function (it) {
        return "<tr><td>" + esc(trunc(it.title, 70)) + (it.file_path ? ' <span class="pill">' + esc(it.file_format || "file") + "</span>" : "") + "</td><td>" + esc(it.category || "") + "</td><td>" + esc(TAM.date(it.item_date || it.deadline || it.created_at)) + '</td><td><input type="checkbox" data-pub="' + it.id + '"' + (it.published ? " checked" : "") + ' aria-label="Published"></td><td><div class="row-actions"><button class="mini" data-edit="' + it.id + '">Edit</button><button class="mini danger" data-del="' + it.id + '">Delete</button></div></td></tr>';
      }).join("") : '<tr><td colspan="5" class="muted">Nothing here yet. Until you add items, the website shows its sample content.</td></tr>') + "</tbody></table></div>";
    $$("[data-ct]").forEach(function (b) { b.onclick = function () { state.ctype = b.getAttribute("data-ct"); tabContent(); }; });
    $("#c-add").onclick = function () { openContentDialog(null); };
    $$("[data-edit]").forEach(function (b) { b.onclick = function () { openContentDialog(items.filter(function (x) { return x.id === b.getAttribute("data-edit"); })[0]); }; });
    $$("[data-del]").forEach(function (b) {
      b.onclick = function () {
        var it = items.filter(function (x) { return x.id === b.getAttribute("data-del"); })[0];
        confirmBox("Delete this item?", "\"" + trunc(it.title, 60) + "\" will be removed from the website. This cannot be undone.", "Delete", async function () {
          var d = await db.from("site_content").delete().eq("id", it.id); if (d.error) throw d.error;
          if (it.file_path) await db.storage.from("documents").remove([it.file_path]);
          tabContent();
        });
      };
    });
    $$("[data-pub]").forEach(function (c) {
      c.onchange = async function () {
        var u = await db.from("site_content").update({ published: c.checked }).eq("id", c.getAttribute("data-pub"));
        if (u.error) { c.checked = !c.checked; alertTop(TAM.friendly(u.error)); }
      };
    });
  }

  /* ---------- Payments ---------- */
  function linkDialog(link) {
    link = link || {};
    dialog(link.id ? "Edit payment link" : "Add payment link",
      '<div class="form-row">' + field("Type", '<select name="kind"><option value="membership"' + (link.kind === "membership" ? " selected" : "") + '>Membership fee</option><option value="donation"' + (link.kind === "donation" ? " selected" : "") + ">Donation</option></select>") + field("Name shown to people", '<input name="label" required value="' + esc(link.label || "") + '" placeholder="TAMELASA membership">') + "</div>" +
      field("Payment link", '<input name="url" type="url" required placeholder="https://" value="' + esc(link.url || "") + '">', "Created in the payment provider's dashboard. It must pay into TAMELASA's own account.") +
      field("Amount text (optional)", '<input name="amount_label" value="' + esc(link.amount_label || "") + '" placeholder="e.g. TZS 5,000 per year">') +
      '<label class="check"><input type="checkbox" name="active"' + (link.active === false ? "" : " checked") + '> <span>Active (shown to members)</span></label>',
      "Save",
      async function (f) {
        if (!/^https:\/\//i.test(f.url.value.trim())) throw new Error("The link must start with https://");
        var row = { kind: f.kind.value, label: f.label.value.trim(), url: f.url.value.trim(), amount_label: f.amount_label.value.trim() || null, active: f.active.checked, updated_at: new Date().toISOString() };
        var r = link.id ? await db.from("payment_links").update(row).eq("id", link.id) : await db.from("payment_links").insert(row);
        if (r.error) throw r.error;
        tabPayments();
      });
  }
  function donationDialog() {
    dialog("Record a donation",
      '<p class="hint">Record a donation after you have seen it in the payment provider\'s dashboard.</p><div class="form-row">' + field("Amount received (TZS)", '<input name="amount" type="number" min="1" step="1" required>') + field("Provider fee (TZS)", '<input name="fee" type="number" min="0" step="1" value="0">') + "</div>" +
      '<div class="form-row">' + field("Provider", '<input name="provider">') + field("Provider reference", '<input name="ref">') + "</div>",
      "Record donation",
      async function (f) {
        var r = await db.rpc("record_donation", { p_amount: Number(f.amount.value), p_fee: Number(f.fee.value || 0), p_provider: f.provider.value.trim() || null, p_ref: f.ref.value.trim() || null, p_source: "manual" });
        if (r.error) throw r.error;
        tabPayments();
      });
  }
  async function tabPayments() {
    loading();
    var rl = await db.from("payment_links").select("*").order("kind").order("updated_at", { ascending: false });
    var rp = await db.from("payments").select("*, profiles(full_name,email,reg_no)").order("created_at", { ascending: false }).limit(300);
    if (rl.error) return fail(rl.error);
    if (rp.error) return fail(rp.error);
    var links = rl.data || [], pays = rp.data || [];
    var tot = { membership: 0, donation: 0, fees: 0 };
    pays.forEach(function (p) { if (p.status === "paid") { tot[p.kind] += Number(p.amount); tot.fees += Number(p.fee); } });
    panel.innerHTML =
      '<div class="stats"><div class="stat"><div class="n">' + TAM.money(tot.membership) + '</div><div class="l">Membership received</div></div><div class="stat"><div class="n">' + TAM.money(tot.donation) + '</div><div class="l">Donations received</div></div><div class="stat"><div class="n">' + TAM.money(tot.fees) + '</div><div class="l">Provider fees</div></div><div class="stat"><div class="n">' + pays.length + '</div><div class="l">Recorded payments</div></div></div>' +
      '<div class="admin-bar"><h3 class="panel-title" style="margin:0">Payment links</h3>' + (isSuper ? '<button class="btn btn-primary btn-sm" id="l-add" type="button">Add payment link</button>' : '<span class="hint">Only a super admin can change payment links.</span>') + "</div>" +
      '<div class="table-wrap"><table class="t"><thead><tr><th>Type</th><th>Name</th><th>Amount text</th><th>Link</th><th>Active</th>' + (isSuper ? "<th></th>" : "") + "</tr></thead><tbody>" +
      (links.length ? links.map(function (l) {
        return "<tr><td>" + (l.kind === "membership" ? "Membership" : "Donation") + "</td><td>" + esc(l.label) + "</td><td>" + esc(l.amount_label || "") + '</td><td><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(trunc(l.url, 40)) + "</a></td><td>" + (l.active ? "Yes" : "No") + "</td>" +
          (isSuper ? '<td><div class="row-actions"><button class="mini" data-ledit="' + l.id + '">Edit</button><button class="mini danger" data-ldel="' + l.id + '">Delete</button></div></td>' : "") + "</tr>";
      }).join("") : '<tr><td colspan="6" class="muted">No payment links yet. Create them in the payment provider, then add them here.</td></tr>') + "</tbody></table></div>" +
      '<div class="admin-bar" style="margin-top:28px"><h3 class="panel-title" style="margin:0">Recorded payments</h3>' + (isSuper ? '<button class="btn btn-outline btn-sm" id="d-add" type="button">Record a donation</button>' : "") + "</div>" +
      '<div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>Type</th><th>Member</th><th class="num">Amount</th><th class="num">Fee</th><th class="num">Net</th><th>Provider</th><th>Reference</th><th>Source</th></tr></thead><tbody>' +
      (pays.length ? pays.map(function (p) {
        var who = p.profiles ? (p.profiles.full_name || p.profiles.email) + (p.profiles.reg_no ? " (" + p.profiles.reg_no + ")" : "") : (p.kind === "donation" ? "Donation" : "—");
        return "<tr><td>" + esc(TAM.date(p.created_at)) + "</td><td>" + esc(p.kind) + "</td><td>" + esc(who) + '</td><td class="num">' + TAM.money(p.amount) + '</td><td class="num">' + TAM.money(p.fee) + '</td><td class="num">' + TAM.money(Number(p.amount) - Number(p.fee)) + "</td><td>" + esc(p.provider || "") + "</td><td>" + esc(p.provider_ref || "") + "</td><td>" + esc(p.source) + "</td></tr>";
      }).join("") : '<tr><td colspan="9" class="muted">No payments recorded yet.</td></tr>') + "</tbody></table></div>";
    if (isSuper) {
      $("#l-add").onclick = function () { linkDialog(null); };
      $("#d-add").onclick = donationDialog;
      $$("[data-ledit]").forEach(function (b) { b.onclick = function () { linkDialog(links.filter(function (x) { return x.id === b.getAttribute("data-ledit"); })[0]); }; });
      $$("[data-ldel]").forEach(function (b) {
        b.onclick = function () {
          var l = links.filter(function (x) { return x.id === b.getAttribute("data-ldel"); })[0];
          confirmBox("Delete this payment link?", "\"" + l.label + "\" will no longer be shown to members.", "Delete", async function () {
            var d = await db.from("payment_links").delete().eq("id", l.id); if (d.error) throw d.error; tabPayments();
          });
        };
      });
    }
  }

  /* ---------- Access (roles) ---------- */
  async function setRole(id, role) {
    var r = await db.rpc("set_user_role", { target: id, new_role: role });
    if (r.error) throw r.error;
  }
  async function tabAccess() {
    if (!isSuper) { panel.innerHTML = '<div class="notice error">Only a super admin can manage access.</div>'; return; }
    loading();
    var r = await db.from("profiles").select("id,email,full_name,role,created_at").in("role", ["admin", "super_admin"]).order("role", { ascending: false }).order("created_at");
    if (r.error) return fail(r.error);
    var people = r.data || [];
    panel.innerHTML =
      '<div class="admin-two"><div class="card"><h3 class="panel-title">Give someone access</h3>' +
      '<p class="hint">The person must already have created an account on the website.</p>' +
      '<form id="grant-form" class="form"><div class="notice" id="grant-msg" hidden></div>' + field("Their account email", '<input name="email" type="email" required>') +
      field("Role", '<select name="role"><option value="admin">Admin: edits content, sees members and reports</option><option value="super_admin">Super admin: everything, including roles and payments</option></select>') +
      '<div><button class="btn btn-primary btn-sm" type="submit">Give access</button></div></form></div>' +
      '<div class="card"><h3 class="panel-title">Roles at a glance</h3><ul class="list-check">' +
      '<li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Member:</strong> manages their own profile.</span></li>' +
      '<li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Admin:</strong> edits news, events, opportunities and documents; sees members and reports.</span></li>' +
      '<li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Super admin:</strong> all of that, plus roles, payment links and payment records.</span></li></ul></div></div>' +
      '<h3 class="panel-title" style="margin-top:26px">People with access</h3><div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>' +
      people.map(function (p) {
        return "<tr><td>" + esc(p.full_name || "—") + (p.id === me.id ? " (you)" : "") + "</td><td>" + esc(p.email) + '</td><td><select class="mini" data-role="' + p.id + '"><option value="user">Member</option><option value="admin"' + (p.role === "admin" ? " selected" : "") + '>Admin</option><option value="super_admin"' + (p.role === "super_admin" ? " selected" : "") + '>Super admin</option></select></td><td><button class="mini" data-apply="' + p.id + '">Apply</button></td></tr>';
      }).join("") + "</tbody></table></div>";
    $("#grant-form").onsubmit = async function (e) {
      e.preventDefault();
      var f = e.target, out = $("#grant-msg");
      try {
        var m = await db.from("profiles").select("id,email").eq("email", f.email.value.trim().toLowerCase()).maybeSingle();
        if (m.error) throw m.error;
        if (!m.data) return TAM.msg(out, "error", "No account found with that email. Ask them to sign up first.");
        await setRole(m.data.id, f.role.value);
        cache.members = null; tabAccess();
      } catch (err) { TAM.msg(out, "error", TAM.friendly(err)); }
    };
    $$("[data-apply]").forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-apply"), role = $('[data-role="' + id + '"]').value;
        var self = id === me.id && role !== "super_admin";
        confirmBox("Change this role?", self ? "You are changing your own access. You may lose this page after saving." : "The change takes effect immediately.", "Change role", async function () {
          await setRole(id, role); cache.members = null;
          if (self) { location.href = "profile.html"; return; }
          tabAccess();
        });
      };
    });
  }

  /* ---------- Audit log ---------- */
  var ACTIONS = { role_changed: "Role changed", membership_confirmed: "Membership confirmed", donation_recorded: "Donation recorded", view_members: "Viewed member list", export_members: "Exported member list" };
  async function tabAudit() {
    if (!isSuper) { panel.innerHTML = '<div class="notice error">Only a super admin can see the activity log.</div>'; return; }
    loading();
    var r = await db.from("audit_log").select("*").order("created_at", { ascending: false }).limit(300);
    if (r.error) return fail(r.error);
    var rows = r.data || [];
    panel.innerHTML = '<p class="hint">The latest 300 entries. Opening or downloading the member list is recorded here.</p><div class="table-wrap"><table class="t"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (a) {
        var det = a.details ? Object.keys(a.details).map(function (k) { return k + ": " + a.details[k]; }).join(", ") : "";
        return "<tr><td>" + esc(new Date(a.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })) + "</td><td>" + esc(a.actor_name || "system") + "</td><td>" + esc(ACTIONS[a.action] || a.action) + "</td><td>" + esc(trunc(det, 140)) + "</td></tr>";
      }).join("") : '<tr><td colspan="4" class="muted">No entries yet.</td></tr>') + "</tbody></table></div>";
  }

  /* ---------- Start ---------- */
  var TABS = { overview: tabOverview, members: tabMembers, content: tabContent, payments: tabPayments, access: tabAccess, audit: tabAudit };
  function show(name) {
    $$(".tab").forEach(function (t) { t.setAttribute("aria-selected", t.getAttribute("data-tab") === name ? "true" : "false"); });
    state.page = 1;
    Promise.resolve(TABS[name]()).catch(fail);
  }

  document.addEventListener("DOMContentLoaded", async function () {
    var gate = $("#gate"), app = $("#admin-app");
    panel = $("#panel");
    if (!TAM.client) { TAM.msg(gate, "error", TAM.configured ? "The account service could not be loaded. Please refresh the page." : "Accounts are not connected yet."); return; }
    db = TAM.client;
    var session = await TAM.getSession();
    if (!session) { location.replace("login.html?next=admin.html"); return; }
    me = await TAM.getProfile();
    if (!me || (me.role !== "admin" && me.role !== "super_admin")) {
      TAM.msg(gate, "error", "You do not have access to this page. If you should, ask a TAMELASA super admin to give you the Admin role.");
      return;
    }
    isSuper = me.role === "super_admin";
    gate.hidden = true; app.hidden = false;
    $("#who").textContent = me.full_name || me.email;
    var rp = $("#role-pill"); rp.className = "pill role-" + me.role; rp.textContent = TAM.ROLES[me.role];
    $$("[data-super]").forEach(function (e) { e.hidden = !isSuper; });
    $$(".tab").forEach(function (t) { t.onclick = function () { show(t.getAttribute("data-tab")); }; });
    $("#logout-btn").onclick = function () { TAM.signOut(); };
    show("overview");
  });
})();
