// Conversion-tracking check: run before every push to staging and before publishing.
//
//   node tools/check-tracking.mjs
//
// Fails (exit 1) if:
//   1. a page does not load js/analytics.js
//   2. a link that contacts us (WhatsApp, email, phone, contact page, form button, booking or
//      chat service) sends no event, or sends more than one
//   3. a button link leaves the site without an event
//   4. an embedded form is not one that js/analytics.js knows (FORMS), or is a plain HTML form
// Links are run through the real click handler in js/analytics.js, so the check cannot drift
// from it. Button links to our own pages are fine: the page they open is counted as a page view.
// Read-only and offline.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

const HOST = "primegateconsultancy.com";
const CONTACT_SERVICE = /^(sms:|https?:\/\/([a-z0-9-]+\.)*(wa\.me|whatsapp\.com|t\.me|telegram\.me|m\.me|calendly\.com|cal\.com|zohobookings\.com|zohopublic\.[a-z]+|forms\.gle|typeform\.com)(\/|$))/i;
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&nbsp;/g, " ");
const attr = (tag, name) => { const m = new RegExp(`\\s${name}(?:\\s*=\\s*"([^"]*)")?(?=[\\s/>])`, "i").exec(tag); return m ? decode(m[1] || "") : null; };

/** Load js/analytics.js with a minimal fake page and return click(link) -> [event names]. */
export function loadTracker(source) {
  const listeners = {};
  let sent = [];
  const document = {
    readyState: "loading", cookie: "",
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    dispatchEvent: (e) => { if (e.type === "pgc:track") sent.push(e.detail.name); },
    documentElement: {},
  };
  const sandbox = {
    document, location: { hostname: HOST, pathname: "/" }, localStorage: { getItem: () => null, setItem() {} },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } },
    addEventListener() {}, setTimeout,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source, sandbox);
  return ({ tag, text }) => {
    const href = attr(tag, "href") || "";
    let url = null;
    try { url = new URL(href, `https://${HOST}/page`); } catch {}
    const a = {
      textContent: text, hostname: url ? url.hostname : "", pathname: url ? url.pathname : "",
      getAttribute: (n) => attr(tag, n), hasAttribute: (n) => attr(tag, n) !== null,
      closest: (sel) => (sel === "a" ? a : null),
    };
    sent = [];
    (listeners.click || []).forEach((fn) => fn({ target: a }));
    return sent;
  };
}

/** Problems found in one page. */
export function checkPage(html, click, knownForms) {
  const problems = [];
  const src = html.replace(/<!--[\s\S]*?-->/g, "");
  if (!/<script[^>]*src="\/?js\/analytics\.js[^"]*"/.test(src)) problems.push("does not load js/analytics.js");
  const body = src.replace(/<script[\s\S]*?<\/script>/gi, "");

  for (const m of body.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/gi)) {
    const tag = m[1], text = decode(m[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    const href = attr(tag, "href") || "";
    let url = null;
    try { url = new URL(href, `https://${HOST}/page`); } catch {}
    const own = !!url && url.hostname.replace(/^www\./, "") === HOST;
    const isButton = /(^|\s)(btn|link-arrow|cta-box__wa)(\s|$)/.test(attr(tag, "class") || "");
    const contact = /^(tel|mailto):/i.test(href) || CONTACT_SERVICE.test(href) || (own && /^\/contact/.test(url.pathname)) ||
      attr(tag, "data-to-form") !== null || attr(tag, "data-cta") !== null || attr(tag, "data-form-open") !== null || href === "#apply";
    const events = click({ tag, text });
    const what = `"${text.slice(0, 50) || "(no text)"}" -> ${href.slice(0, 70)}`;
    if (events.length > 1) problems.push(`link sends ${events.length} events: ${what}`);
    if (!events.length && (contact || (isButton && !own))) problems.push(`untracked CTA: ${what}`);
  }
  for (const m of body.matchAll(/<button\b[^>]*>/gi))
    if (/onclick=/i.test(m[0]) && attr(m[0], "data-cta") === null) problems.push(`button with onclick is not tracked (use a link): ${m[0].slice(0, 90)}`);
  for (const m of body.matchAll(/(?:<iframe\b[^>]*?\ssrc|\sdata-form-src)="([^"]+)"/gi)) {
    const form = /zohopublic\.[a-z]+\/[^/]+\/form\/([^/?"]+)/.exec(m[1]);
    if (form && !knownForms.includes(form[1])) problems.push(`form "${form[1]}" is not in the FORMS list in js/analytics.js`);
    if (!form && CONTACT_SERVICE.test(m[1])) problems.push(`embedded form or booking tool has no tracking: ${m[1].slice(0, 80)}`);
  }
  for (const m of body.matchAll(/<form\b[^>]*>/gi))
    if (attr(m[0], "data-search-form") === null) problems.push(`HTML form has no tracking (enquiry forms belong in Zoho): ${m[0].slice(0, 90)}`);
  return problems;
}

export function formNames(source) {
  const m = /var FORMS = \{([^}]*)\}/.exec(source);
  return m ? [...m[1].matchAll(/(\w+)\s*:/g)].map((x) => x[1]) : [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const source = fs.readFileSync(path.join(root, "js/analytics.js"), "utf8");
  const click = loadTracker(source), forms = formNames(source);
  const pages = fs.readdirSync(root).filter((f) => f.endsWith(".html"));
  let bad = 0;
  if (!forms.length) { console.log("FAIL js/analytics.js: FORMS list not found"); bad++; }
  for (const p of pages) for (const msg of checkPage(fs.readFileSync(path.join(root, p), "utf8"), click, forms)) { console.log(`FAIL ${p}: ${msg}`); bad++; }
  console.log(bad ? `\n${bad} tracking problem(s). Fix before pushing.` : `ok   ${pages.length} pages: every contact CTA and form is tracked`);
  process.exit(bad ? 1 : 0);
}
