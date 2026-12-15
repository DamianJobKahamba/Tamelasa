/* ==========================================================================
   TAMELASA website — shared helpers for accounts and the admin panel
   Needs: config.js, and the Supabase library (loaded from a CDN) on the
   pages that use it (signup, login, reset, profile, admin).
   ========================================================================== */
(function () {
  "use strict";
  var CFG = window.TAMELASA_CONFIG || {};
  var S = CFG.supabase || {};
  var TAM = (window.TAM = {});

  TAM.configured = !!(S.url && S.publishableKey);
  TAM.client = null;
  if (TAM.configured && window.supabase && window.supabase.createClient) {
    TAM.client = window.supabase.createClient(S.url, S.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }

  TAM.esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  TAM.$ = function (s, r) { return (r || document).querySelector(s); };
  TAM.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  TAM.REGIONS = [
    "Arusha", "Dar es Salaam", "Dodoma", "Geita", "Iringa", "Kagera", "Katavi", "Kigoma", "Kilimanjaro",
    "Lindi", "Manyara", "Mara", "Mbeya", "Morogoro", "Mtwara", "Mwanza", "Njombe", "Pwani", "Rukwa",
    "Ruvuma", "Shinyanga", "Simiyu", "Singida", "Songwe", "Tabora", "Tanga",
    "Kaskazini Unguja", "Kusini Unguja", "Mjini Magharibi", "Kaskazini Pemba", "Kusini Pemba",
    "Outside Tanzania"
  ];
  TAM.YEARS = ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5 or above", "Intern", "Graduate"];
  TAM.STATUS = { profile_incomplete: "Profile incomplete", payment_pending: "Payment pending", confirmed: "Confirmed" };
  TAM.ROLES = { user: "Member", admin: "Admin", super_admin: "Super admin" };

  /* Show a message in a .notice element; empty text hides it */
  TAM.msg = function (el, kind, text) {
    if (!el) return;
    el.className = "notice " + (kind || "info");
    el.textContent = text || "";
    el.hidden = !text;
  };

  /* Turn technical errors into plain words */
  TAM.friendly = function (err) {
    var m = (err && (err.message || err.error_description)) || String(err || "");
    var l = m.toLowerCase();
    if (l.indexOf("invalid login") !== -1) return "That email or password is not correct.";
    if (l.indexOf("email not confirmed") !== -1) return "Please confirm your email first. Check your inbox for the confirmation link.";
    if (l.indexOf("rate limit") !== -1 || l.indexOf("too many") !== -1) return "Too many attempts. Please wait a few minutes and try again.";
    if (l.indexOf("already registered") !== -1) return "An account with this email already exists. Try logging in.";
    if (l.indexOf("password") !== -1 && l.indexOf("characters") !== -1) return "Your password is too short. Use at least 8 characters.";
    if (l.indexOf("failed to fetch") !== -1 || l.indexOf("network") !== -1) return "Could not reach the server. Please check your internet connection and try again.";
    if (l.indexOf("not allowed") !== -1 || l.indexOf("permission denied") !== -1 || l.indexOf("row-level security") !== -1) return "You do not have permission to do that.";
    return m || "Something went wrong. Please try again.";
  };

  TAM.getSession = function () {
    return TAM.client.auth.getSession().then(function (r) { return (r && r.data && r.data.session) || null; });
  };
  TAM.getProfile = function () {
    return TAM.getSession().then(function (s) {
      if (!s) return null;
      return TAM.client.from("profiles").select("*").eq("id", s.user.id).single()
        .then(function (r) { return r.error ? null : r.data; });
    });
  };
  TAM.signOut = function () {
    return TAM.client.auth.signOut().then(function () { window.location.href = "login.html"; });
  };
  TAM.money = function (n, cur) {
    var v = Number(n || 0);
    return (cur || "TZS") + " " + v.toLocaleString("en-GB", { maximumFractionDigits: 0 });
  };
  TAM.date = function (s) {
    if (!s) return "";
    var d = new Date(s);
    return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  TAM.track = function (name, props) { if (window.track) window.track(name, props); };

  /* Fill a <select> with options. first = optional placeholder label */
  TAM.fillSelect = function (sel, items, first, current) {
    var html = first ? '<option value="">' + TAM.esc(first) + "</option>" : "";
    items.forEach(function (x) {
      html += '<option value="' + TAM.esc(x) + '"' + (x === current ? " selected" : "") + ">" + TAM.esc(x) + "</option>";
    });
    sel.innerHTML = html;
  };

  /* If Supabase is not connected, say so on pages that need it */
  TAM.requireConfigured = function (msgEl, formEl) {
    if (TAM.client) return true;
    TAM.msg(msgEl, "error", TAM.configured
      ? "The account service could not be loaded. Please check your internet connection and refresh the page."
      : "Accounts are not connected yet.");
    if (formEl) TAM.$$("input,select,button,textarea", formEl).forEach(function (e) { e.disabled = true; });
    return false;
  };
})();
