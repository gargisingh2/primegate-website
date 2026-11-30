/* =========================================================
   PRIMEGATE CONSULTANCY - Analytics (GA4 + Microsoft Clarity)
   IDs are set below. Both tools load ONLY on primegateconsultancy.com (and www); with an empty ID
   or on any other host (staging, previews, localhost) no third-party script is requested; the click
   handlers still run but send nothing.

   GA4_ID: GA4 > Admin > Data streams. CLARITY_ID: Clarity > Settings > Overview.
   NOTE: privacy-policy section 13 still says no analytics are used; the user must update it.
   ========================================================= */
(function () {
  "use strict";

  var GA4_ID = "G-8W51EZF160";
  var CLARITY_ID = "zluy737be5";

  var host = location.hostname.replace(/^www\./, "");
  var isLive = host === "primegateconsultancy.com";
  var gaOn = isLive && /^G-[A-Z0-9]{6,}$/.test(GA4_ID);
  var clarityOn = isLive && /^[a-z0-9]{6,}$/i.test(CLARITY_ID);

  if (gaOn) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID, { page_path: location.pathname });
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(g);
  }

  if (clarityOn) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", CLARITY_ID);
  }

  function track(name, params) {
    var p = { page_path: location.pathname };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
    if (window.gtag) window.gtag("event", name, p);
    document.dispatchEvent(new CustomEvent("pgc:track", { detail: { name: name, params: p } }));
  }
  window.pgcTrack = track;

  // The four CTA events, matched to the standard CTA vocabulary.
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
    if (/wa\.me\//.test(href)) {
      track("whatsapp_click", { link_location: place, link_text: label.slice(0, 80) });
      return;
    }
    var ev = CTA_BY_ATTR[a.getAttribute("data-cta")];
    if (!ev) {
      var low = label.toLowerCase();
      for (var i = 0; i < CTA_EVENTS.length; i++) if (low.indexOf(CTA_EVENTS[i][0]) === 0) { ev = CTA_EVENTS[i][1]; break; }
    }
    if (ev) track(ev, { link_location: place, link_url: href.slice(0, 120) });
  }, true);

  // Form submissions. Zoho Forms runs in a cross-origin iframe, so the page cannot see the submit
  // itself. Two hooks are wired: a custom "pgc:form-submit" event (for a Zoho thank-you script)
  // and a return to ?status=sent after a submission.
  document.addEventListener("pgc:form-submit", function (e) {
    track("form_submit", { form: (e.detail && e.detail.form) || "enquiry" });
  });
  if (/[?&]status=sent\b/.test(location.search)) track("form_submit", { form: "enquiry" });
})();
