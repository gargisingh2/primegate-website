/* =========================================================
   PRIMEGATE CONSULTANCY - Interactions
   No dependencies. Vanilla JS.
   ========================================================= */
(function () {
  "use strict";

  /* ---- Sticky header ---- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 40) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile nav ---- */
  var toggle = document.querySelector(".nav__toggle");
  var menu = document.querySelector(".nav__menu");
  if (toggle && menu) {
    function closeMenu() {
      menu.classList.remove("open");
      toggle.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    // Close the mobile menu when tapping anywhere outside it
    document.addEventListener("click", function (e) {
      if (!menu.classList.contains("open")) return;
      if (menu.contains(e.target) || toggle.contains(e.target)) return;
      closeMenu();
    });
    // Close on Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
  }

  /* ---- Scroll reveal ---- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- Count-up counters ----
     The real values (30+, 6, 500+, 40+) are in the static HTML, so crawlers and
     AI tools read them. The count-up is progressive enhancement: it only starts
     after the visitor first scrolls, taps or presses a key, and never runs for
     visitors who prefer reduced motion. */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    var dur = 1400, start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.floor(eased * target);
      el.textContent = prefix + val.toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = prefix + target.toLocaleString() + suffix;
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll("[data-count]");
  var calmMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && counters.length && !calmMotion) {
    var userActed = false, waiting = [];
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        if (userActed) animateCount(e.target); else waiting.push(e.target);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
    var acted = function () {
      if (userActed) return;
      userActed = true;
      ["scroll", "touchstart", "pointerdown", "keydown", "wheel"].forEach(function (n) { window.removeEventListener(n, acted); });
      waiting.splice(0).forEach(animateCount);
    };
    ["scroll", "touchstart", "pointerdown", "keydown", "wheel"].forEach(function (n) { window.addEventListener(n, acted, { passive: true }); });
  }

  /* ---- Accordions (pillars + FAQ) ---- */
  function bindAccordion(headSel, itemSel, bodySel) {
    document.querySelectorAll(headSel).forEach(function (head) {
      head.addEventListener("click", function () {
        var item = head.closest(itemSel);
        var body = item.querySelector(bodySel);
        var isOpen = item.classList.contains("open");
        // close siblings within same group
        var group = item.parentElement;
        group.querySelectorAll(itemSel + ".open").forEach(function (o) {
          if (o !== item) { o.classList.remove("open"); var b = o.querySelector(bodySel); if (b) b.style.maxHeight = null; }
        });
        if (isOpen) { item.classList.remove("open"); body.style.maxHeight = null; }
        else { item.classList.add("open"); body.style.maxHeight = body.scrollHeight + "px"; }
      });
    });
  }
  bindAccordion(".pillar__head", ".pillar", ".pillar__body");
  bindAccordion(".faq__q", ".faq__item", ".faq__a");
  bindAccordion(".prog-acc__head", ".prog-acc__item", ".prog-acc__body");

  /* ---- Flip cards: tap to flip on touch devices ---- */
  document.querySelectorAll(".flip").forEach(function (f) {
    f.addEventListener("click", function () { f.classList.toggle("flipped"); });
  });

  /* ---- Tabs (contact page and homepage enquiry form) ----
     /contact?audience=student|university|agent opens the matching tab. */
  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var btns = Array.prototype.slice.call(group.querySelectorAll(".tabs__btn"));
    var panels = group.querySelectorAll(".tabs__panel");
    function select(btn, focus) {
      var id = btn.getAttribute("data-tab");
      btns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) { p.classList.toggle("active", p.getAttribute("data-panel") === id); });
      if (focus) btn.focus();
    }
    btns.forEach(function (btn, i) {
      btn.addEventListener("click", function () { select(btn); });
      btn.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : -1;
        if (n < 0) return;
        e.preventDefault();
        select(btns[(n + btns.length) % btns.length], true);
      });
    });
    var want = (new URLSearchParams(window.location.search).get("audience") || "").toLowerCase();
    var match = btns.filter(function (b) { return b.getAttribute("data-tab") === want; })[0];
    if (match) select(match);
  });

  /* ---- Contact form submission feedback ---- */
  var formStatus = document.querySelector("[data-form-status]");
  if (formStatus) {
    var submissionStatus = new URLSearchParams(window.location.search).get("status");
    if (submissionStatus === "sent") {
      formStatus.textContent = "Thank you. Your enquiry has been sent successfully. We will respond within one working day.";
      formStatus.classList.add("form-status--success");
      formStatus.hidden = false;
    } else if (submissionStatus === "error") {
      formStatus.textContent = "We could not send your enquiry. Please try again or email info@primegateconsultancy.com.";
      formStatus.classList.add("form-status--error");
      formStatus.hidden = false;
    }
  }

  /* ---- Testimonial carousels ---- */
  document.querySelectorAll("[data-carousel]").forEach(function (car) {
    var slides = car.querySelectorAll(".tslide");
    var dotsWrap = car.querySelector(".tdots");
    var i = 0, timer;
    slides.forEach(function (_, idx) {
      var d = document.createElement("button");
      d.className = "tdot" + (idx === 0 ? " active" : "");
      d.setAttribute("aria-label", "Go to slide " + (idx + 1));
      d.addEventListener("click", function () { go(idx); reset(); });
      if (dotsWrap) dotsWrap.appendChild(d);
    });
    var dots = dotsWrap ? dotsWrap.querySelectorAll(".tdot") : [];
    function go(n) {
      slides[i].classList.remove("active"); if (dots[i]) dots[i].classList.remove("active");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("active"); if (dots[i]) dots[i].classList.add("active");
    }
    function reset() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 5500); }
    if (slides.length > 1) {
      reset();
      car.addEventListener("mouseenter", function () { clearInterval(timer); });
      car.addEventListener("mouseleave", reset);
    }
  });

  /* ---- Hero rotating slideshow ---- */
  var heroSlides = document.querySelectorAll(".hero__slides img");
  if (heroSlides.length > 1) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) {
      var hi = 0;
      setInterval(function () {
        heroSlides[hi].classList.remove("is-active");
        hi = (hi + 1) % heroSlides.length;
        heroSlides[hi].classList.add("is-active");
      }, 4000);
    }
  }

  /* ---- Hero background video ----
     The poster image is the LCP element. The video is only fetched once the
     page has fully loaded AND the poster has decoded, then waits for the
     browser to go idle, so it never competes with the first paint. Skipped
     for reduced-motion / data-saver / slow connections (they keep the
     poster). Portrait screens get a cropped 9:16 file. */
  var heroVideo = document.querySelector(".hero__video video");
  if (heroVideo) {
    var conn = navigator.connection || {};
    var skipVideo = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ||
      conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
    if (!skipVideo) {
      var startHeroVideo = function () {
        var portrait = window.matchMedia("(max-aspect-ratio: 1/1)").matches;
        heroVideo.src = portrait ? heroVideo.dataset.srcPortrait : heroVideo.dataset.src;
        heroVideo.addEventListener("playing", function () { heroVideo.classList.add("is-playing"); }, { once: true });
        var p = heroVideo.play();
        if (p && p.catch) p.catch(function () { /* autoplay blocked (e.g. low-power mode): poster stays */ });
      };
      var poster = document.querySelector(".hero__video img");
      var whenIdle = function () {
        if ("requestIdleCallback" in window) window.requestIdleCallback(startHeroVideo, { timeout: 3000 });
        else setTimeout(startHeroVideo, 1500);
      };
      var afterPoster = function () {
        if (poster && poster.decode && !poster.complete) poster.decode().then(whenIdle, whenIdle);
        else whenIdle();
      };
      if (document.readyState === "complete") afterPoster();
      else window.addEventListener("load", afterPoster, { once: true });
    }
  }

  /* ---- Nav dropdown groups (Services, Partner With Us) ---- */
  var groupToggles = document.querySelectorAll(".nav__grouptoggle");
  groupToggles.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var group = btn.closest(".nav__group");
      var isOpen = group.classList.toggle("open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      document.querySelectorAll(".nav__group").forEach(function (g) {
        if (g !== group) {
          g.classList.remove("open");
          var b = g.querySelector(".nav__grouptoggle");
          if (b) b.setAttribute("aria-expanded", "false");
        }
      });
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nav__group")) {
      document.querySelectorAll(".nav__group.open").forEach(function (g) {
        g.classList.remove("open");
        var b = g.querySelector(".nav__grouptoggle");
        if (b) b.setAttribute("aria-expanded", "false");
      });
    }
  });

  /* ---- Institution directory: name search + destination chips ---- */
  var dir = document.querySelector("[data-directory]");
  if (dir) {
    var dq = dir.querySelector("#dir-q");
    var chips = dir.querySelectorAll("[data-region]");
    var cards = dir.querySelectorAll("[data-name]");
    var blocks = dir.querySelectorAll("[data-region-block]");
    var dirEmpty = dir.querySelector("[data-dir-empty]");
    var dirStatus = dir.querySelector("[data-dir-status]");
    var region = "";
    var filterDir = function () {
      var q = (dq.value || "").trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var inRegion = !region || (" " + c.closest("[data-region-block]").getAttribute("data-region-block") + " ").indexOf(" " + region + " ") !== -1;
        var ok = inRegion && (!q || c.getAttribute("data-name").toLowerCase().indexOf(q) !== -1);
        c.hidden = !ok;
        if (ok) shown++;
      });
      // Hide a region (or sub-region) heading when none of its cards are visible.
      Array.prototype.slice.call(blocks).reverse().forEach(function (b) {
        b.hidden = !b.querySelector("[data-name]:not([hidden])");
      });
      dirEmpty.hidden = shown > 0;
      dirStatus.textContent = shown + (shown === 1 ? " institution shown" : " institutions shown");
    };
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        region = b.getAttribute("data-region");
        chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        filterDir();
      });
    });
    dq.addEventListener("input", filterDir);
  }

  /* ---- Zoho form auto-height ----
     Iframes with data-zoho-autosize load with ?zf_rszfm=1, so Zoho posts
     "formperma|height" (and "formperma|height|scroll" on a page change).
     The fixed inline height stays as the fallback if no message arrives. */
  // Frames are looked up per message, so forms added later (click-to-open panels) resize too.
  if (document.querySelector("iframe[data-zoho-autosize], [data-form-src]")) {
    window.addEventListener("message", function (e) {
      if (!/^https:\/\/forms\.zohopublic\.(com|eu|in)$/.test(e.origin) || typeof e.data !== "string") return;
      var parts = e.data.split("|");
      if (parts.length < 2 || parts.length > 3) return;
      var h = parseInt(parts[1], 10);
      if (!h) return;
      document.querySelectorAll("iframe[data-zoho-autosize]").forEach(function (f) {
        if (f.src.indexOf(parts[0]) === -1) return;
        f.style.height = (h + 15) + "px";
        // Moving to the next form page: bring the top of the form back into view.
        if (parts.length === 3) {
          var card = f.closest("#apply, .form-panel") || f;
          card.scrollIntoView({ block: "start" });
        }
      });
    });
  }

  /* ---- Institution pages: CTAs open the Zoho form in a panel below the cards.
     The iframe is only created on the first click; links fall back to the
     contact / agent pages without JavaScript. ---- */
  document.querySelectorAll("[data-form-open]").forEach(function (cta) {
    var panel = document.getElementById(cta.getAttribute("data-form-open"));
    if (!panel) return;
    cta.addEventListener("click", function (e) {
      e.preventDefault();
      // One form open at a time within the section
      panel.parentElement.querySelectorAll(".form-panel").forEach(function (p) {
        if (p !== panel) p.hidden = true;
      });
      document.querySelectorAll("[data-form-open]").forEach(function (b) {
        b.setAttribute("aria-expanded", b === cta ? "true" : "false");
      });
      panel.hidden = false;
      var holder = panel.querySelector(".form-panel__frame");
      if (holder && !holder.querySelector("iframe")) {
        var f = document.createElement("iframe");
        f.src = panel.getAttribute("data-form-src");
        f.title = panel.getAttribute("data-form-title") || "Enquiry form";
        f.setAttribute("aria-label", f.title);
        f.setAttribute("data-zoho-autosize", "");
        f.style.cssText = "width:100%;height:1150px;border:none;display:block;";
        holder.appendChild(f);
      }
      panel.scrollIntoView({ block: "start" });
      var head = panel.querySelector("h3");
      if (head) head.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll("[data-form-close]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = btn.closest(".form-panel");
      panel.hidden = true;
      var cta = document.querySelector('[data-form-open="' + panel.id + '"]');
      if (cta) { cta.setAttribute("aria-expanded", "false"); cta.focus(); }
    });
  });

  /* ---- Partner pages: "Fill the form" returns to the form on the same page,
     so anything already typed in the iframe is kept ---- */
  var partnerPage = document.querySelector("[data-partner-page]");
  var formCard = document.getElementById("apply");
  if (partnerPage && formCard) {
    document.querySelectorAll("[data-to-form]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        formCard.scrollIntoView({ behavior: "smooth", block: "start" });
        if (history.replaceState) history.replaceState(null, "", "#apply");
      });
    });
    // Mobile: a "Fill the form" bar while the form is scrolled out of view (below it only).
    var bar = document.querySelector(".stickybar");
    if (bar && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var r = entries[0];
        bar.classList.toggle("show", !r.isIntersecting && r.boundingClientRect.top < 0);
      }).observe(formCard);
    }
    // Links that leave the page open in a new tab so a half-filled form is not lost.
    partnerPage.querySelectorAll('a[href^="/"], a[href^="http"]').forEach(function (a) {
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---- "On this page" contents: mark the section being read (aria-current drives the highlight).
     On institution pages the bar is sticky under the header: measure it so anchors and the highlight clear both. ---- */
  var toc = document.querySelector("[data-toc]");
  if (toc) {
    var tocLinks = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var heads = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
    var tocBar = toc.closest(".section--toc");
    var tocList = toc.querySelector("ol");
    var root = document.documentElement;
    var offset = 140;
    var measure = function () {
      if (!tocBar) return;
      var h = header ? header.offsetHeight : 84;
      root.style.setProperty("--hdr-h", h + "px");
      root.style.setProperty("--toc-h", tocBar.offsetHeight + "px");
      offset = h + tocBar.offsetHeight + 50;
      if (tocList) toc.toggleAttribute("data-more", tocList.scrollWidth - tocList.clientWidth - tocList.scrollLeft > 4);
    };
    var setCurrent = function (id) {
      tocLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        if (on) {
          if (a.getAttribute("aria-current") !== "true" && tocBar && tocList) {
            // keep the active chip in view inside the bar (horizontal only; never scrolls the page)
            var li = a.parentNode, target = li.offsetLeft - (tocList.clientWidth - li.offsetWidth) / 2;
            if (tocList.scrollTo) tocList.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
            else tocList.scrollLeft = Math.max(0, target);
          }
          a.setAttribute("aria-current", "true");
        } else a.removeAttribute("aria-current");
      });
    };
    // The current section is the last heading that has scrolled above the top band of the screen.
    var pickCurrent = function () {
      var current = null;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top - offset <= 0) current = h; });
      if (current) setCurrent(current.id);
      else tocLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
    };
    // Chip clicks: smooth-scroll to the section, then correct once the scroll settles so the heading always
    // lands just under the header and the bar, never behind them. The position comes from layout offsets
    // (not getBoundingClientRect) so the not-yet-revealed "reveal" transforms cannot throw it off.
    var docY = function (el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
    var jumpTo = function (el, instant) {
      var land = function () { return Math.max(0, docY(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)); };
      window.scrollTo({ top: land(), behavior: instant ? "instant" : "smooth" });
      var last = -1, still = 0, tries = 0;
      var timer = setInterval(function () {
        tries++;
        var y = window.pageYOffset;
        still = Math.abs(y - last) < 1 ? still + 1 : 0;
        last = y;
        if (still >= 3 || tries > 60) {
          clearInterval(timer);
          if (Math.abs(land() - window.pageYOffset) > 2) window.scrollTo({ top: land(), behavior: "instant" });
        }
      }, 80);
    };
    if (tocBar) toc.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var el = document.getElementById(a.getAttribute("href").slice(1));
      if (!el) return;
      e.preventDefault();
      if (history.pushState) history.pushState(null, "", a.getAttribute("href"));
      jumpTo(el);
    });
    if (tocBar && location.hash.length > 1) {
      var hashEl = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (hashEl) window.addEventListener("load", function () { setTimeout(function () { jumpTo(hashEl, true); }, 150); });
    }
    var tocTick = 0;
    window.addEventListener("scroll", function () {
      if (tocTick) return;
      tocTick = requestAnimationFrame(function () { tocTick = 0; measure(); pickCurrent(); });
    }, { passive: true });
    window.addEventListener("resize", function () { measure(); pickCurrent(); });
    if (tocList) tocList.addEventListener("scroll", function () { toc.toggleAttribute("data-more", tocList.scrollWidth - tocList.clientWidth - tocList.scrollLeft > 4); }, { passive: true });
    if (header) header.addEventListener("transitionend", function () { measure(); pickCurrent(); });
    measure();
    pickCurrent();
  }

  /* ---- Rotating institution logos ----
     All logos are in the HTML as a static grid. With JavaScript (and no reduced-motion preference)
     the grid becomes a slow auto-scrolling strip that pauses on hover, focus and touch, can be
     swiped or scrolled by hand, and has a Pause button. The copies used for the seamless loop are
     aria-hidden and not focusable. */
  document.querySelectorAll("[data-rotor]").forEach(function (r) {
    var track = r.querySelector("[data-rotor-track]");
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!track || (calm && calm.matches)) return;
    var first = track.querySelector(".ptile:not(.rotor__copy)");
    var copy = track.querySelector(".rotor__copy");
    if (!first || !copy) return;
    r.classList.add("rotor--live");
    var btn = r.querySelector("[data-rotor-toggle]");
    var userPaused = false, hover = false, focused = false, touching = false, visible = true, last = 0, acc = 0, touchTimer = 0;
    var loopWidth = function () { return copy.offsetLeft - first.offsetLeft; };
    var tick = function (ts) {
      if (!last) last = ts;
      var dt = Math.min(ts - last, 300); last = ts;
      if (!(userPaused || hover || focused || touching || !visible || document.hidden)) {
        acc += dt * 0.035;
        var px = Math.floor(acc);
        if (px) {
          acc -= px;
          track.scrollLeft += px;
          var w = loopWidth();
          if (w > 0 && track.scrollLeft >= w) track.scrollLeft -= w;
        }
      }
      requestAnimationFrame(tick);
    };
    r.addEventListener("mouseenter", function () { hover = true; });
    r.addEventListener("mouseleave", function () { hover = false; });
    r.addEventListener("focusin", function () { focused = true; });
    r.addEventListener("focusout", function () { focused = false; });
    var touchOn = function () { touching = true; clearTimeout(touchTimer); };
    var touchOff = function () { clearTimeout(touchTimer); touchTimer = setTimeout(function () { touching = false; }, 4000); };
    track.addEventListener("pointerdown", touchOn);
    track.addEventListener("pointerup", touchOff);
    track.addEventListener("pointercancel", touchOff);
    track.addEventListener("touchstart", touchOn, { passive: true });
    track.addEventListener("touchend", touchOff, { passive: true });
    if (btn) btn.addEventListener("click", function () {
      userPaused = !userPaused;
      btn.setAttribute("aria-pressed", userPaused ? "true" : "false");
      btn.textContent = userPaused ? "Resume rotation" : "Pause rotation";
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(r);
    requestAnimationFrame(tick);
  });

  /* ---- Floating WhatsApp button ----
     Only on pages whose <body> carries data-wa="<pre-filled message>". It stays hidden
     until the visitor has scrolled past the first screen. No animation, no badge. */
  var waMsg = document.body && document.body.getAttribute("data-wa");
  if (waMsg) {
    var wa = document.createElement("a");
    wa.className = "wa-float";
    wa.href = "https://wa.me/971553129798?text=" + encodeURIComponent(waMsg);
    wa.target = "_blank";
    wa.rel = "noopener";
    wa.setAttribute("aria-label", "Message an advisor on WhatsApp");
    wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.95L2 22l5.22-1.37A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.3 14.96l-.3-.19-3.1.81.83-3.02-.2-.31A8.1 8.1 0 0 1 12.04 3.8Zm-3.2 3.9c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.07 3.3 5.1 4.5 2.52 1 3.03.8 3.58.75.55-.05 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57Z"/></svg><span>Message an advisor</span>';
    document.body.appendChild(wa);
    var lift = function () { wa.classList.toggle("wa-float--lift", !!document.querySelector(".stickybar.show")); };
    var waTick = 0;
    var formsOnScreen = 0;
    var forms = document.querySelectorAll(".zoho-form-embed, .formcard iframe, iframe[src*='zohopublic']");
    if (forms.length && "IntersectionObserver" in window) {
      var seen = new Set();
      var fio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
        formsOnScreen = seen.size;
        wa.classList.toggle("wa-float--away", formsOnScreen > 0);
      });
      forms.forEach(function (f) { fio.observe(f); });
    }
    var waCheck = function () {
      waTick = 0;
      wa.classList.toggle("show", window.scrollY > Math.max(window.innerHeight * 0.9, 480));
      lift();
    };
    window.addEventListener("scroll", function () { if (!waTick) waTick = requestAnimationFrame(waCheck); }, { passive: true });
    waCheck();
  }

  /* ---- Footer year ---- */
  var yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();
})();
