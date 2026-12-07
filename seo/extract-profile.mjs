#!/usr/bin/env node
// Extracts the REAL text of the 28 company-profile pages from their single source
// (profile-v2/profile.html — the same file the page images and PDFs are rendered from)
// into seo/profile-static.html. seo-static-routes.mjs puts that HTML into dist/index.html
// so crawlers that don't run JavaScript can read the profile; the viewer removes it on load.
//
// Monetary amounts are blurred placeholders in the profile (.amt / blurred chart), so they are
// dropped here together with their labels — no amount, real or placeholder, reaches the text copy.
// Page folios ("RAYAT NAJD · COMPANY PROFILE" + page number) are decoration and are skipped.
//
// Usage (needs Playwright; run locally after the profile changes):  node seo/extract-profile.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(repo, "profile-v2", "profile.html");
const out = path.join(repo, "seo", "profile-static.html");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("file://" + src); await page.waitForTimeout(500);
const res = await page.evaluate(() => {
  // ---- 1. remove blurred amounts and their labels ----
  const cleanPrev = (n, re) => { const t = n && n.previousSibling; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(re, ""); };
  const cleanNext = (n, re) => { const t = n && n.nextSibling; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(re, " "); };
  document.querySelectorAll("svg").forEach((s) => s.remove());               // backgrounds + the blurred value chart
  for (const a of [...document.querySelectorAll(".amt")]) {
    if (!a.isConnected) continue;
    const block = a.closest(".fact,.fig");
    if (block) { block.remove(); continue; }                                 // headline value tiles
    const td = a.closest("td");
    if (td) { const tr = td.closest("tr"); if (tr.classList.contains("tot") || /إجمالي/.test(tr.textContent)) tr.remove(); else td.remove(); continue; }
    const em = a.parentElement.tagName === "EM" ? a.parentElement : null;
    if (em) { cleanPrev(em, /\s*(·\s*)?(قيمة العقد\s*)?$/); em.remove(); continue; }
    cleanPrev(a, /\s*(بقيمة|قيمة العقد)\s*$/); cleanNext(a, /^\s*(مليون\s*)?(ريال|﷼)\s*(·\s*)?/); a.remove();
  }
  document.querySelectorAll("table").forEach((t) => t.querySelectorAll("th").forEach((th) => { if (/القيمة/.test(th.textContent)) th.remove(); }));
  // value-chart caption (the chart itself was an SVG)
  document.querySelectorAll("*").forEach((e) => { if (e.children.length === 0 && /حسب سنة البدء — مليون ريال/.test(e.textContent)) e.remove(); });
  document.querySelectorAll(".folio").forEach((e) => e.remove());

  // ---- 2. serialise each page as clean semantic HTML ----
  const KEEP = new Set(["H1", "H2", "H3", "H4", "P", "UL", "OL", "LI", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "STRONG", "B", "EM", "BR", "SMALL"]);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const BLOCK = /^(DIV|SECTION|P|LI|TR|TABLE|H\d|UL|OL)$/;
  function walk(n) {
    if (n.nodeType === 3) return esc(n.nodeValue.replace(/\s+/g, " "));
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|IMG|SVG)$/.test(n.tagName)) return "";
    if (getComputedStyle(n).display === "none") return "";
    const inner = [...n.childNodes].map(walk).join("");
    if (!inner.replace(/<[^>]+>|\s/g, "")) return "";
    const t = n.tagName;
    if (t === "BR") return " ";
    if (t === "SMALL") return ` <small>${inner.trim()}</small> `;
    if (t === "B" || t === "STRONG") return ` <strong>${inner.trim()}</strong> `;
    if (KEEP.has(t)) { const tag = t === "H1" ? "h2" : t.toLowerCase(); return `<${tag}>${inner.trim()}</${tag}>`; }
    // generic containers: leaf-ish divs/spans become paragraphs so words don't run together
    if (BLOCK.test(t) || getComputedStyle(n).display !== "inline") {
      const hasBlockChild = [...n.children].some((c) => /^(DIV|P|H\d|UL|OL|TABLE|LI)$/.test(c.tagName) || getComputedStyle(c).display === "block" || getComputedStyle(c).display === "flex" || getComputedStyle(c).display === "grid");
      return hasBlockChild ? inner : `<p>${inner.trim()}</p>`;
    }
    return " " + inner + " ";
  }
  const pages = [...document.querySelectorAll("section.page")].map((s, i) => {
    let html = walk(s).replace(/\s+/g, " ").replace(/>\s+</g, "><").replace(/<p>\s*<\/p>/g, "").trim();
    // each page gets exactly one H2: its first heading (the page title)
    let first = true;
    html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, x) => (first ? ((first = false), m) : `<h3>${x}</h3>`));
    if (first) html = html.replace(/<h3>([\s\S]*?)<\/h3>/, "<h2>$1</h2>");
    return { n: i + 1, html };
  });
  return pages;
});
await browser.close();

// Page 1 is the cover: its company name becomes the document's single <h1>.
const cover = res[0].html;
const body = [
  `<header><h1>مؤسسة رايات نجد للمقاولات — الملف التعريفي 2026</h1>${cover.replace(/<\/?h[23]>/g, "")}</header>`,
  ...res.slice(1).map((p) => `<section id="p${p.n}" aria-label="صفحة ${p.n}">${p.html}</section>`),
  `<p><a href="/files/Rayat-Najd-Company-Profile.pdf">تحميل الملف التعريفي PDF</a> · <a href="/catalog/">كتالوج المنتجات</a> · <a href="https://www.rayatnajd.com/">الموقع الرسمي www.rayatnajd.com</a> · <a href="tel:+966557555716">0557555716</a> · <a href="mailto:info@rayatnajd.com">info@rayatnajd.com</a></p>`,
].join("");
const leak = body.match(/8,888|88\.8|﷼|8\.8\b/g);
if (leak) { console.error("[profile] placeholder amounts still present:", leak.slice(0, 5)); process.exit(1); }
fs.writeFileSync(out, `<article>${body}</article>\n`);
const words = body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
console.log(`[profile] ${res.length} pages, ${words} words, ${Buffer.byteLength(body)} bytes → ${path.relative(repo, out)}`);
