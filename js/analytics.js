/* =========================================================
   PRIMEGATE CONSULTANCY - Cookie consent + analytics (GA4 + Microsoft Clarity)

   TWO gates must both be open before any Google or Microsoft script is requested:
     1. HOST gate:    the page is on primegateconsultancy.com (or www). Staging, deploy
                      previews and localhost never load either tool, even after Accept.
     2. CONSENT gate: the visitor clicked Accept (banner or Cookie settings).
                      Until then nothing is requested and no cookie is set (GA4 Consent
                      Mode v2 "basic": default denied, the tag is not even loaded).
   The banner itself shows on every host so it can be reviewed on staging.

   GA4_ID: GA4 > Admin > Data streams. CLARITY_ID: Clarity > Settings > Overview.
   The visitor's choice is kept in localStorage "pgc_consent" for 12 months.
   ========================================================= */
(function () {
  "use strict";

  var GA4_ID = "G-8W51EZF160";
  var CLARITY_ID = "zluy737be5";
  var KEY = "pgc_consent";
  var TTL = 365 * 24 * 60 * 60 * 1000;

  var host = location.hostname.replace(/^www\./, "");
  var isLive = host === "primegateconsultancy.com";                       // HOST gate
  var gaOk = isLive && /^G-[A-Z0-9]{6,}$/.test(GA4_ID);
  var clarityOk = isLive && /^[a-z0-9]{6,}$/i.test(CLARITY_ID);

  var gaLoaded = false, clarityLoaded = false, granted = false;

  /* ---------- stored choice ---------- */
  function readChoice() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v && v.v === 1 && typeof v.analytics === "boolean" && typeof v.ts === "number" && Date.now() - v.ts < TTL) return v;
    } catch (e) {}
    return null;
  }
  function writeChoice(a) {
    try { localStorage.setItem(KEY, JSON.stringify({ analytics: !!a, ts: Date.now(), v: 1 })); } catch (e) {}
  }

  /* ---------- GA4 Consent Mode v2: default denied, set before any tag ---------- */
  if (gaOk) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  }

  function loadTags() {                                                    // only called after Accept
    if (gaOk && !gaLoaded) {
      gaLoaded = true;
      window.gtag("consent", "update", { analytics_storage: "granted" }); // ad_* stay denied: no ads on this site
      window.gtag("js", new Date());
      window.gtag("config", GA4_ID, { page_path: location.pathname });
      var g = document.createElement("script");
      g.async = true;
      g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
      document.head.appendChild(g);
    } else if (gaLoaded) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
    }
    if (clarityOk && !clarityLoaded) {
      clarityLoaded = true;
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, "clarity", "script", CLARITY_ID);
      window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    } else if (clarityLoaded && window.clarity) {
      window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    }
  }

  function eraseCookies() {
    var names = document.cookie.split(";").map(function (c) { return c.split("=")[0].trim(); });
    var parts = location.hostname.split(".");
    var domains = ["", location.hostname, "." + location.hostname];
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    names.forEach(function (n) {
      if (n === "_ga" || n.indexOf("_ga_") === 0 || n === "_clck" || n === "_clsk") {
        domains.forEach(function (d) { document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : ""); });
      }
    });
  }
  function revoke() {
    if (gaLoaded && window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
    if (clarityLoaded && window.clarity) window.clarity("consent", false);   // Clarity erases its own cookies
    eraseCookies();
  }
  function apply(on) {
    granted = !!on;
    if (granted) loadTags(); else revoke();
  }

  /* ---------- events (send nothing unless GA4 is loaded AND consent is granted) ---------- */
  function track(name, params) {
    var p = { page_path: location.pathname };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
    if (granted && gaLoaded && window.gtag) window.gtag("event", name, p);
    document.dispatchEvent(new CustomEvent("pgc:track", { detail: { name: name, params: p } }));
  }
  window.pgcTrack = track;

  var CTA_EVENTS = [
    ["book a free consultation", "click_student_consult"],
    ["find your programme", "click_find_programme"],
    ["partner with us", "click_university_partner"],
    ["recruit with primegate consultancy", "click_agent_recruit"]
  ];
  var CTA_BY_ATTR = { student_consult: "click_student_consult", find_programme: "click_find_programme", university_partner: "click_university_partner", agent_recruit: "click_agent_recruit" };

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var label = (a.textContent || "").replace(/\s+/g, " ").trim();
    var place = a.closest("header") ? "header" : a.closest("footer") ? "footer" : a.closest(".wa-float") ? "floating" : a.closest(".cta-box") ? "article_box" : "page";
    if (/wa\.me\//.test(href)) { track("whatsapp_click", { link_location: place, link_text: label.slice(0, 80) }); return; }
    // Never send the address itself to GA4: "info" is the shared inbox, anything else is "other".
    if (/^mailto:/i.test(href)) { track("email_click", { link_location: place, email_inbox: /^mailto:info@/i.test(href) ? "info" : "other" }); return; }
    if (/^tel:/i.test(href)) { track("phone_click", { link_location: place }); return; }
    var ev = CTA_BY_ATTR[a.getAttribute("data-cta")];
    if (!ev) {
      var low = label.toLowerCase();
      for (var i = 0; i < CTA_EVENTS.length; i++) if (low.indexOf(CTA_EVENTS[i][0]) === 0) { ev = CTA_EVENTS[i][1]; break; }
    }
    if (ev) { track(ev, { link_location: place, link_url: href.slice(0, 120) }); return; }
    // Anything left that jumps to a form, or leads to the contact page (menu, footer, "Send an enquiry").
    if (a.hasAttribute("data-to-form")) { track("form_button_click", { link_location: place, link_text: label.slice(0, 80) }); return; }
    if (a.hostname === location.hostname && /^\/contact(\.html)?\/?$/.test(a.pathname)) track("contact_click", { link_location: place, link_text: label.slice(0, 80) });
  }, true);

  /* ---------- Zoho form submissions ----------
     The forms are Zoho iframes, so their content can't be read from here. After a successful
     submission Zoho moves the iframe to its thank-you page, which fires a second "load" on it.
     A load counts as a submission only if this same form had already loaded AND the visitor
     (or Zoho's own autofocus) has put focus in it. Counted once per loaded form. Only the form type is sent, never answers.
     Needs Zoho's thank-you page to open in the same frame: re-test if that setting changes.
     Not named "form_submit": GA4 sends its own event with that name (e.g. for site search). */
  var FORMS = { StudyAbroadEnquiry: "student", UniversityPartnershipEnquiry: "university", PGCPartnerApplicationForm: "agent" };
  var frames = new WeakMap();
  function zohoForm(f) {
    var m = f && f.tagName === "IFRAME" && /^https:\/\/forms\.zohopublic\.[a-z]+\/[^\/]+\/form\/([^\/?]+)/.exec(f.src);
    return m ? FORMS[m[1]] || "other" : null;
  }
  function markUsed() {
    var s = frames.get(document.activeElement);
    if (s) s.used = true;
  }
  window.addEventListener("blur", function () { setTimeout(markUsed, 0); });   // focus moved into an iframe
  document.addEventListener("load", function (e) {                             // "load" doesn't bubble: capture it
    var f = e.target, form = zohoForm(f);
    if (!form) return;
    var s = frames.get(f);
    if (!s || s.src !== f.src) { frames.set(f, { src: f.src, used: false, sent: false }); return; }
    markUsed();
    if (s.used && !s.sent) { s.sent = true; track("enquiry_form_submit", { form: form }); }
  }, true);

  /* ---------- consent banner + settings panel ---------- */
  var banner, panel, lastFocus;
  var root = document.documentElement;

  function setOffset() {
    var h = banner && !banner.hidden && !banner.classList.contains("consent--away") ? banner.offsetHeight : 0;
    root.style.setProperty("--pgc-banner-h", h + "px");
  }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }

  function build() {
    banner = el('<div id="pgc-consent" class="consent" role="region" aria-label="Cookie consent" hidden>' +
      '<button type="button" class="consent__x" data-consent="reject" aria-label="Close and reject analytics cookies">&times;</button>' +
      '<p class="consent__title">Cookies on this website</p>' +
      '<p class="consent__text">We&rsquo;d like to use Google Analytics and Microsoft Clarity (heatmaps and session recordings) to see how our website is used and improve it. They stay off unless you accept. <a href="/privacy-policy#cookies">Read our Privacy Policy</a></p>' +
      '<div class="consent__btns"><button type="button" class="consent__btn consent__btn--yes" data-consent="accept">Accept</button><button type="button" class="consent__btn" data-consent="reject">Reject</button><button type="button" class="consent__btn consent__btn--link" data-consent="settings">Settings</button></div>' +
      '</div>');
    panel = el('<div id="pgc-consent-panel" class="consent-panel" role="dialog" aria-modal="true" aria-labelledby="pgc-cp-title" hidden>' +
      '<div class="consent-panel__box">' +
      '<button type="button" class="consent__x" data-consent="close" aria-label="Close cookie settings">&times;</button>' +
      '<h2 id="pgc-cp-title" class="consent-panel__title">Cookie settings</h2>' +
      '<div class="consent-panel__row"><div><p class="consent-panel__name">Strictly necessary</p><p class="consent-panel__desc">Always on. Remembers your cookie choice. (No other cookies of our own.)</p></div><span class="consent-panel__state">Always on</span></div>' +
      '<div class="consent-panel__row"><div><p class="consent-panel__name"><label for="pgc-cp-analytics">Analytics</label></p><p class="consent-panel__desc">Google Analytics (visits, pages, button clicks) and Microsoft Clarity (heatmaps and session recordings). Up to 2 years. Off until you switch it on.</p></div><input type="checkbox" id="pgc-cp-analytics" class="consent-panel__switch" /></div>' +
      '<div class="consent-panel__btns"><button type="button" class="consent__btn consent__btn--yes" data-consent="save">Save choices</button><button type="button" class="consent__btn" data-consent="accept">Accept all</button><button type="button" class="consent__btn" data-consent="reject">Reject all</button></div>' +
      '<p class="consent-panel__more"><a href="/privacy-policy#cookies">Read our Privacy Policy</a></p>' +
      '</div></div>');
    document.body.appendChild(banner);
    document.body.appendChild(panel);
    document.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-consent]") : null;
      if (b) { act(b.getAttribute("data-consent")); return; }
      var f = e.target.closest ? e.target.closest("[data-cookie-settings]") : null;
      if (f) { e.preventDefault(); openPanel(); }
    });
    panel.addEventListener("click", function (e) { if (e.target === panel) closePanel(); });
    document.addEventListener("keydown", function (e) {
      if (panel.hidden) return;
      if (e.key === "Escape") { closePanel(); return; }
      if (e.key === "Tab") {
        var f = panel.querySelectorAll("button, input, a[href]");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", setOffset);
    // The banner slides away while an enquiry form is on screen, so it can never cover a form's Submit button.
    var forms = document.querySelectorAll(".zoho-form-embed, .formcard iframe, iframe[src*='zohopublic']");
    if (forms.length && "IntersectionObserver" in window) {
      var seen = new Set();
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
        banner.classList.toggle("consent--away", seen.size > 0);
        setOffset();
      });
      forms.forEach(function (f) { io.observe(f); });
    }
  }

  function showBanner() { banner.hidden = false; setOffset(); }
  function hideBanner() { banner.hidden = true; setOffset(); }
  function openPanel() {
    lastFocus = document.activeElement;
    var c = readChoice();
    document.getElementById("pgc-cp-analytics").checked = !!(c && c.analytics);
    panel.hidden = false;
    document.getElementById("pgc-cp-analytics").focus();
  }
  function closePanel() { panel.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  function act(what) {
    if (what === "settings") { openPanel(); return; }
    if (what === "close") { closePanel(); return; }
    var on = what === "accept" ? true : what === "save" ? document.getElementById("pgc-cp-analytics").checked : false;
    writeChoice(on);
    apply(on);
    hideBanner();
    if (!panel.hidden) closePanel();
  }

  function init() {
    build();
    var c = readChoice();
    if (c) apply(c.analytics); else showBanner();
  }
  // wait for the stylesheet (loaded without blocking) so the banner never flashes unstyled
  function start() { if (document.body) init(); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });

  // The stored choice is applied as early as possible on pages where it is already "accept".
  var early = readChoice();
  if (early && early.analytics) granted = true;
})();
