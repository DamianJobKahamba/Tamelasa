/* ==========================================================================
   TAMELASA website — sign up, log in, password reset, member profile
   ========================================================================== */
(function () {
  "use strict";
  var TAM = window.TAM, $ = TAM.$, esc = TAM.esc;
  var CFG = window.TAMELASA_CONFIG || {};
  var pages = {};

  function safeNext(def) {
    var n = new URLSearchParams(location.search).get("next") || "";
    return /^(profile|admin)\.html$/.test(n) ? n : def;
  }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || "Please wait..."; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  /* ---------------- Sign up ---------------- */
  pages.signup = function () {
    var f = $("#signup-form"), out = $("#form-msg");
    if (!TAM.requireConfigured(out, f)) return;
    TAM.client.auth.getSession().then(function (r) { if (r.data.session) location.replace("profile.html"); });
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var name = f.full_name.value.trim(), email = f.email.value.trim().toLowerCase();
      var pw = f.password.value, pw2 = f.password2.value, btn = f.querySelector("button[type=submit]");
      if (name.length < 3) return TAM.msg(out, "error", "Please enter your full name.");
      if (pw.length < 8) return TAM.msg(out, "error", "Your password must be at least 8 characters.");
      if (pw !== pw2) return TAM.msg(out, "error", "The two passwords do not match.");
      if (!f.consent.checked) return TAM.msg(out, "error", "Please confirm that you have read the data policy.");
      TAM.msg(out, "info", "");
      busy(btn, true, "Creating account...");
      try {
        var r = await TAM.client.auth.signUp({
          email: email, password: pw,
          options: { data: { full_name: name, consented: true }, emailRedirectTo: new URL("login.html", location.href).href }
        });
        if (r.error) throw r.error;
        TAM.track("registration_started", { step: "account_created" });
        if (r.data && r.data.session) { location.href = "profile.html"; return; }
        f.hidden = true;
        TAM.msg(out, "ok", "Almost done. We sent a confirmation link to " + email + ". Open it, then log in to complete your profile. If you do not see it, check your spam folder.");
      } catch (err) {
        TAM.msg(out, "error", TAM.friendly(err));
        busy(btn, false);
      }
    });
  };

  /* ---------------- Log in ---------------- */
  pages.login = function () {
    var f = $("#login-form"), out = $("#form-msg");
    if (!TAM.requireConfigured(out, f)) return;
    TAM.client.auth.getSession().then(function (r) { if (r.data.session) location.replace(safeNext("profile.html")); });
    var qs = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (qs.get("type") === "signup" || location.hash.indexOf("access_token") !== -1) {
      TAM.msg(out, "ok", "Your email is confirmed. Please log in.");
    }
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var btn = f.querySelector("button[type=submit]");
      TAM.msg(out, "info", ""); busy(btn, true, "Logging in...");
      try {
        var r = await TAM.client.auth.signInWithPassword({ email: f.email.value.trim().toLowerCase(), password: f.password.value });
        if (r.error) throw r.error;
        location.href = safeNext("profile.html");
      } catch (err) {
        TAM.msg(out, "error", TAM.friendly(err)); busy(btn, false);
      }
    });
    $("#forgot").addEventListener("click", async function (e) {
      e.preventDefault();
      var email = f.email.value.trim().toLowerCase();
      if (!email) return TAM.msg(out, "error", "Type your email above first, then choose \"Forgot password\".");
      var r = await TAM.client.auth.resetPasswordForEmail(email, { redirectTo: new URL("reset.html", location.href).href });
      if (r.error) return TAM.msg(out, "error", TAM.friendly(r.error));
      TAM.msg(out, "ok", "If an account exists for " + email + ", we sent a link to set a new password.");
    });
  };

  /* ---------------- Reset password ---------------- */
  pages.reset = function () {
    var f = $("#reset-form"), out = $("#form-msg");
    if (!TAM.requireConfigured(out, f)) return;
    var ready = false;
    function enable() { ready = true; TAM.$$("input,button", f).forEach(function (x) { x.disabled = false; }); TAM.msg(out, "info", "Choose a new password."); }
    TAM.$$("input,button", f).forEach(function (x) { x.disabled = true; });
    TAM.client.auth.onAuthStateChange(function (ev) { if (ev === "PASSWORD_RECOVERY" || ev === "SIGNED_IN") enable(); });
    TAM.client.auth.getSession().then(function (r) { if (r.data.session) enable(); });
    setTimeout(function () { if (!ready) TAM.msg(out, "error", "This link is not valid or has expired. Go to the login page and choose \"Forgot password\" again."); }, 2500);
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var pw = f.password.value, btn = f.querySelector("button[type=submit]");
      if (pw.length < 8) return TAM.msg(out, "error", "Your password must be at least 8 characters.");
      if (pw !== f.password2.value) return TAM.msg(out, "error", "The two passwords do not match.");
      busy(btn, true, "Saving...");
      var r = await TAM.client.auth.updateUser({ password: pw });
      if (r.error) { TAM.msg(out, "error", TAM.friendly(r.error)); busy(btn, false); return; }
      TAM.msg(out, "ok", "Password updated. Taking you to your profile...");
      setTimeout(function () { location.href = "profile.html"; }, 1200);
    });
  };

  /* ---------------- Member profile ---------------- */
  pages.profile = async function () {
    var out = $("#page-msg"), app = $("#profile-app"), load = $("#loading");
    if (!TAM.requireConfigured(out)) { if (load) load.hidden = true; return; }
    var session = await TAM.getSession();
    if (!session) { location.replace("login.html?next=profile.html"); return; }
    var p = await TAM.getProfile();
    if (!p) { load.hidden = true; return TAM.msg(out, "error", "We could not load your profile. Please refresh the page or log in again."); }
    load.hidden = true; app.hidden = false;

    var f = $("#profile-form"), fmsg = $("#profile-msg");
    TAM.fillSelect(f.region, TAM.REGIONS, "Select your region");
    TAM.fillSelect(f.year_of_study, TAM.YEARS, "Select your year");
    var unis = (CFG.universities || []).concat(["Other"]);
    TAM.fillSelect(f.university, unis, "Select your university");
    f.university.addEventListener("change", syncOther);

    function syncOther() { $("#other-wrap").hidden = f.university.value !== "Other"; }
    function fillForm() {
      f.full_name.value = p.full_name || "";
      f.phone.value = p.phone || "";
      f.region.value = p.region || "";
      f.year_of_study.value = p.year_of_study || "";
      if (p.university && (CFG.universities || []).indexOf(p.university) === -1) { f.university.value = "Other"; f.university_other.value = p.university; }
      else f.university.value = p.university || "";
      syncOther();
    }

    function render() {
      var complete = p.status !== "profile_incomplete";
      $("#p-hello").textContent = (p.full_name ? p.full_name.split(" ")[0] : "Member");
      $("#p-email").textContent = p.email || "";
      var pill = $("#p-status");
      pill.className = "pill " + p.status; pill.textContent = TAM.STATUS[p.status] || p.status;
      var role = $("#p-role");
      if (p.role !== "user") { role.hidden = false; role.className = "pill role-" + p.role; role.textContent = TAM.ROLES[p.role]; } else role.hidden = true;
      $("#admin-link-wrap").hidden = p.role === "user";

      var steps = [
        { t: "Account created", d: "Your email is registered.", done: true },
        { t: "Profile completed", d: "Name, university, region and year of study.", done: complete },
        { t: "Membership fee paid", d: "Pay securely, then TAMELASA confirms it.", done: p.status === "confirmed" },
        { t: "Registration number", d: "Issued when payment is confirmed.", done: p.status === "confirmed" && !!p.reg_no }
      ];
      var nowSet = false;
      $("#p-progress").innerHTML = steps.map(function (s, i) {
        var cls = s.done ? "done" : (!nowSet ? (nowSet = true, "now") : "");
        return '<li class="' + cls + '"><span class="dot">' + (s.done ? "&#10003;" : (i + 1)) + '</span><div><div class="t">' + esc(s.t) + '</div><div class="d">' + esc(s.d) + "</div></div></li>";
      }).join("");

      var reg = $("#regno-box");
      if (p.reg_no) { reg.hidden = false; $("#p-regno").textContent = p.reg_no; } else reg.hidden = true;
      renderPay();
    }

    async function renderPay() {
      var box = $("#pay-body");
      if (p.status === "confirmed") {
        box.innerHTML = '<p>Thank you. Your membership is <strong>confirmed</strong>' + (p.paid_at ? " on " + esc(TAM.date(p.paid_at)) : "") + ".</p>";
        return;
      }
      if (p.status === "profile_incomplete") {
        box.innerHTML = "<p>Complete your profile on the left first. Then the payment step opens here.</p>";
        return;
      }
      box.innerHTML = '<p class="muted">Loading payment details...</p>';
      var r = await TAM.client.from("payment_links").select("*").eq("kind", "membership").eq("active", true).order("updated_at", { ascending: false }).limit(1);
      var link = r.data && r.data[0];
      if (!link) {
        box.innerHTML = "<p>The membership payment link is not available yet. Please check back soon, or write to <a href=\"mailto:" + esc(CFG.org.email) + "\">" + esc(CFG.org.email) + "</a>.</p>";
        return;
      }
      box.innerHTML =
        '<p><strong>' + esc(link.label) + "</strong>" + (link.amount_label ? "<br><span class=\"muted\">" + esc(link.amount_label) + "</span>" : "") + "</p>" +
        '<p><a class="btn btn-primary" id="pay-btn" href="' + esc(link.url) + '" target="_blank" rel="noopener">Pay membership fee ' + '<svg class="icon" aria-hidden="true"><use href="#i-ext"/></svg></a></p>' +
        '<div class="callout"><strong>When you pay, use this as the payment reference:</strong><br>' + esc(p.email) + "<br>" +
        "After TAMELASA receives your payment it is confirmed here, and you get your registration number. This can take a little time.</div>" +
        '<p style="margin-top:14px"><button class="btn btn-outline btn-sm" id="refresh-status" type="button">I have paid: refresh my status</button></p>';
      $("#pay-btn").addEventListener("click", function () { TAM.track("payment_link_click", { kind: "membership" }); });
      $("#refresh-status").addEventListener("click", async function () {
        var np = await TAM.getProfile(); if (np) { p = np; render(); }
      });
    }

    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var uni = f.university.value === "Other" ? f.university_other.value.trim() : f.university.value;
      var name = f.full_name.value.trim();
      if (name.length < 3) return TAM.msg(fmsg, "error", "Please enter your full name.");
      if (!uni) return TAM.msg(fmsg, "error", "Please choose or type your university.");
      if (!f.region.value) return TAM.msg(fmsg, "error", "Please choose your region.");
      if (!f.year_of_study.value) return TAM.msg(fmsg, "error", "Please choose your year of study.");
      var btn = f.querySelector("button[type=submit]");
      busy(btn, true, "Saving...");
      var before = p.status;
      var r = await TAM.client.from("profiles").update({
        full_name: name, phone: f.phone.value.trim() || null, university: uni, region: f.region.value, year_of_study: f.year_of_study.value
      }).eq("id", p.id).select().single();
      busy(btn, false);
      if (r.error) return TAM.msg(fmsg, "error", TAM.friendly(r.error));
      p = r.data; render();
      TAM.msg(fmsg, "ok", "Profile saved.");
      if (before === "profile_incomplete" && p.status !== "profile_incomplete") TAM.track("profile_completed", {});
    });

    $("#logout-btn").addEventListener("click", function () { TAM.signOut(); });
    fillForm(); render();
  };

  document.addEventListener("DOMContentLoaded", function () {
    var key = document.body.getAttribute("data-page");
    if (pages[key]) pages[key]();
  });
})();
