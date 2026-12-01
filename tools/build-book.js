// Usage: node build-book.js <bookDir> <outputPdf>
// bookDir contains book.json { series, number, title, subtitle, author, year, chapters: [...] }
const fs = require("fs");
const path = require("path");
const { Marked } = require("marked");
const hljs = require("highlight.js");
const puppeteer = require("puppeteer-core");

const [bookDir, outPdf] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(path.join(bookDir, "book.json"), "utf8"));

const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toc = [];

// Box types: start a blockquote with **Label:** to pick a style.
const BOXES = {
  "note": "Note", "tip": "Tip", "warning": "Warning", "interview": "Interview question",
  "key-idea": "Key idea", "remember": "Remember", "analogy": "Analogy",
  "the-problem-it-solved": "The problem it solved", "difference": "Difference",
  "real-world-example": "Real-world example", "in-one-line": "In one line", "try-it": "Try it",
  "common-mistake": "Common mistake",
  "from-the-past": "From the past", "looking-ahead": "Looking ahead",
};

const marked = new Marked({
  renderer: {
    code({ text, lang }) {
      const l = (lang || "").trim();
      const out = l && hljs.getLanguage(l) ? hljs.highlight(text, { language: l }).value : hljs.highlightAuto(text).value;
      const label = l && l !== "text" ? `<span class="lang">${l}</span>` : "";
      return `<pre class="code${l === "text" ? " plain" : ""}">${label}<code>${out}</code></pre>`;
    },
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const id = slug(html) + "-" + toc.length;
      if (depth <= 2) toc.push({ depth, html, id });
      if (depth === 1 && /^Part [IVX]+:/.test(html)) {
        const pm = html.match(/^(Part [IVX]+):\s*(.*)$/);
        return `<div class="part-open" id="${id}"><div class="part-label">${pm[1]}</div><div class="part-title">${pm[2]}</div></div>`;
      }
      if (depth === 1) {
        const m = html.match(/^(Chapter \d+|Appendix [A-Z]):\s*(.*)$/);
        if (m) return `<div class="chapter-open" id="${id}"><div class="chap-label">${m[1]}</div><h1 class="chapter">${m[2]}</h1></div>`;
        return `<div class="chapter-open" id="${id}"><h1 class="chapter">${html}</h1></div>`;
      }
      return `<h${depth} id="${id}">${html}</h${depth}>`;
    },
    blockquote({ tokens }) {
      const body = this.parser.parse(tokens);
      const m = body.match(/^<p><strong>([^<:]+):?<\/strong>:?\s*/);
      const kind = m ? slug(m[1]) : "note";
      if (m && BOXES[kind]) {
        const rest = body.slice(m[0].length);
        return `<div class="box ${kind}"><div class="box-title">${m[1]}</div><p>${rest}</div>`;
      }
      return `<div class="box note">${body}</div>`;
    },
  },
});

const chaptersHtml = meta.chapters
  .map((f) => marked.parse(fs.readFileSync(path.join(bookDir, f), "utf8")))
  .join("\n");

const tocHtml = toc
  .map((t) => `<li class="d${t.depth}"><a href="#${t.id}">${t.html}</a></li>`)
  .join("");

const css = fs.readFileSync(path.join(__dirname, "book.css"), "utf8");
const hlcss = fs.readFileSync(require.resolve("highlight.js/styles/github.css"), "utf8");

const html = `<!doctype html><html><head><meta charset="utf-8"><title>${meta.title} | ${meta.author}</title>
<style>${hlcss}\n${css}</style></head><body>
<section class="copyright">
  <p><strong>${meta.title}</strong><br>${meta.series}</p>
  <p>Written and published by ${meta.author}.</p>
  <p>© ${meta.year} ${meta.author}. All rights reserved. No part of this book may be reproduced without the written permission of the author.</p>
  <p>Edition 1.0, ${meta.year}</p>
</section>
<section class="toc"><h2 class="toc-title">Contents</h2><ul>${tocHtml}</ul></section>
<main>${chaptersHtml}</main>
</body></html>`;

fs.writeFileSync(path.join(bookDir, "book.html"), html);

const coverHtml = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
@page { size: A4; margin: 0; } html, body { margin: 0; background: #14110e; }</style></head><body>
<section class="cover">
  <div class="series">${meta.series}</div>
  <div class="rule"></div>
  <div class="title">${meta.title}</div>
  <div class="sub">${meta.subtitle}</div>
  <div class="byline">by</div>
  <div class="author">${meta.author}</div>
  <div class="rule"></div>
</section></body></html>`;
fs.writeFileSync(path.join(bookDir, "cover.html"), coverHtml);

(async () => {
  const { PDFDocument } = require("pdf-lib");
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu", "--user-data-dir=/tmp/book-chrome"], timeout: 90000 });
  const page = await browser.newPage();

  await page.goto("file://" + path.resolve(bookDir, "cover.html"), { waitUntil: "load", timeout: 0 });
  const coverPdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });

  await page.goto("file://" + path.resolve(bookDir, "book.html"), { waitUntil: "load", timeout: 0 });
  const bodyPdf = await page.pdf({
    timeout: 0,
    format: "A4",
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="width:100%;font-size:7.5pt;color:#777;font-family:Arial;padding:0 20mm;display:flex;justify-content:space-between">
      <span>${meta.author} · ${meta.title}</span><span class="pageNumber"></span></div>`,
    margin: { top: "20mm", bottom: "20mm", left: "20mm", right: "20mm" },
  });
  await browser.close();

  const out = await PDFDocument.create();
  for (const bytes of [coverPdf, bodyPdf]) {
    const src = await PDFDocument.load(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  out.setTitle(`${meta.title} | ${meta.author}`);
  out.setAuthor(meta.author);
  fs.writeFileSync(outPdf, await out.save());
  console.log("PDF written:", outPdf);
})();
