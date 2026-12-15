/* ==========================================================================
   TAMELASA website — privacy-friendly analytics layer
   - Asks the visitor once, in plain words.
   - Loads nothing and sends nothing until the visitor accepts.
   - Reports counts and groups (aggregate), never profiles of individuals.
   - Any element with  data-track="event_name"  is recorded when clicked.
   ========================================================================== */
(function () {
  "use strict";
  var CFG = (window.TAMELASA_CONFIG || {}).analytics || { provider: "none" };
  var KEY = "tamelasa_consent_v1";

  function getConsent() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  var loaded = false;
  function loadProvider() {
    if (loaded || CFG.provider === "none") return;
    var s = document.createElement("script");
    s.defer = true;
    if (CFG.provider === "plausible" && CFG.domain) {
      s.setAttribute("data-domain", CFG.domain);
      s.src = CFG.scriptSrc || "https://plausible.io/js/script.tagged-events.outbound-links.js";
    } else if (CFG.provider === "umami" && CFG.scriptSrc && CFG.websiteId) {
      s.setAttribute("data-website-id", CFG.websiteId);
      s.src = CFG.scriptSrc;
    } else { return; }
    document.head.appendChild(s);
    loaded = true;
  }

  /* Public helper: window.track("event_name", {prop: "value"}) */
  window.track = function (name, props) {
    if (getConsent() !== "granted") return;
    if (CFG.debug) { try { console.log("[track]", name, props || {}); } catch (e) {} }
    try {
      if (CFG.provider === "plausible" && window.plausible) window.plausible(name, { props: props || {} });
      if (CFG.provider === "umami" && window.umami && window.umami.track) window.umami.track(name, props || {});
    } catch (e) {}
  };

  /* Click tracking by attribute:
       <a data-track="apply_click" data-track-category="Scholarship" ...> */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest ? ev.target.closest("[data-track]") : null;
    if (!el) return;
    var props = {};
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      if (a.name.indexOf("data-track-") === 0) props[a.name.slice(11)] = a.value;
    }
    window.track(el.getAttribute("data-track"), props);
  });

  /* Scroll depth on pages that ask for it (<body data-scroll-depth>) */
  function scrollDepth() {
    if (!document.body.hasAttribute("data-scroll-depth")) return;
    var sent = {};
    window.addEventListener("scroll", function () {
      var h = document.documentElement;
      var pct = Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100);
      [25, 50, 75, 100].forEach(function (m) {
        if (pct >= m && !sent[m]) { sent[m] = 1; window.track("scroll_depth", { percent: String(m), page: document.body.dataset.page || "" }); }
      });
    }, { passive: true });
  }

  /* Consent notice */
  function banner() {
    if (CFG.provider === "none") return;          // nothing to ask while analytics is off
    if (getConsent()) return;
    var b = document.createElement("div");
    b.className = "consent show"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Data notice");
    b.innerHTML =
      '<p><strong>Your data, in plain words.</strong> We count visits (for example, how many students from which regions use this site) to improve it for TAMELASA. ' +
      'We do not sell data, and it is used only as TAMELASA authorises. <a href="privacy.html">Read the data policy</a>.</p>' +
      '<div class="actions"><button class="btn btn-outline btn-sm" data-act="no">No thanks</button><button class="btn btn-primary btn-sm" data-act="yes">Accept</button></div>';
    document.body.appendChild(b);
    b.addEventListener("click", function (e) {
      var act = e.target.getAttribute && e.target.getAttribute("data-act");
      if (!act) return;
      setConsent(act === "yes" ? "granted" : "denied");
      b.remove();
      if (act === "yes") { loadProvider(); }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (getConsent() === "granted") loadProvider();
    banner();
    scrollDepth();
    /* Lets visitors change their mind from the privacy page */
    var reset = document.getElementById("reset-consent");
    if (reset) reset.addEventListener("click", function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); });
  });
})();
