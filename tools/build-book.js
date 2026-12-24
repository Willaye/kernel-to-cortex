// Usage: node build-book.js <bookDir> <outputPdf>
// bookDir contains book.json { series, volume?, title, subtitle, author, year, chapters: [...] }
const fs = require("fs");
const path = require("path");
const { Marked } = require("marked");
const hljs = require("highlight.js");
const puppeteer = require("puppeteer-core");

const [bookDir, outPdf] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(path.join(bookDir, "book.json"), "utf8"));

// "Kernel to Cortex, Volume 2: AI Engineering" when book.json has a volume
const fullTitle = meta.volume ? `${meta.title}, ${meta.volume}` : meta.title;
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


// Each chapter file is printed on its own and the PDFs are joined afterwards.
// One huge HTML page is too big for Chrome to print, so the book is built in pieces.
const css = fs.readFileSync(path.join(__dirname, "book.css"), "utf8");
const hlcss = fs.readFileSync(require.resolve("highlight.js/styles/github.css"), "utf8");
const doc = (body) => `<!doctype html><html><head><meta charset="utf-8"><title>${fullTitle}</title>
<style>${hlcss}\n${css}</style></head><body>${body}</body></html>`;
const esc = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const parts = meta.chapters.map((f) => {
  const from = toc.length;
  const html = marked.parse(fs.readFileSync(path.join(bookDir, f), "utf8"));
  return { file: f, html, entries: toc.slice(from) };
});

const copyrightHtml = `<section class="copyright">
  <p><strong>${fullTitle}</strong><br>${meta.series}</p>
  <p>Written and published by ${meta.author}.</p>
  <p>© ${meta.year} ${meta.author}. All rights reserved. No part of this book may be reproduced without the written permission of the author.</p>
  <p>Edition 1.0, ${meta.year}</p>
</section>`;

// Contents: parts and chapters get page numbers, sections are listed under them.
const tocHtml = (pageOf) => `<section class="toc"><h2 class="toc-title">Contents</h2><ul>${parts
  .flatMap((p, i) => p.entries.map((t, j) => {
    const num = t.depth === 1 && j === 0 && pageOf ? `<span class="toc-page">${pageOf(i)}</span>` : "";
    return `<li class="d${t.depth}"><a href="#${t.id}">${t.html}</a>${num}</li>`;
  }))
  .join("")}</ul></section>`;

const coverHtml = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
@page { size: A4; margin: 0; } html, body { margin: 0; background: #14110e; }</style></head><body>
<section class="cover">
  <div class="series">${meta.series}</div>
  <div class="rule"></div>
  <div class="title">${meta.title}</div>
  ${meta.volume ? `<div class="volume">${meta.volume}</div>` : ""}
  <div class="sub">${meta.subtitle}</div>
  <div class="byline">by</div>
  <div class="author">${meta.author}</div>
  <div class="rule"></div>
</section></body></html>`;
fs.writeFileSync(path.join(bookDir, "cover.html"), coverHtml);
fs.writeFileSync(path.join(bookDir, "book.html"), doc(copyrightHtml + tocHtml() + "<main>" + parts.map((p) => p.html).join("\n") + "</main>"));
if (process.env.HTML_ONLY) process.exit(0); // only write book.html (for layout checks)

const PAGE = { format: "A4", printBackground: true, margin: { top: "20mm", bottom: "20mm", left: "20mm", right: "20mm" }, timeout: 0 };
const TOC_CSS = `<style>.toc li { display: flex; gap: 6pt; } .toc li a { flex: 1; } .toc-page { font-weight: normal; }</style>`;

(async () => {
  const { PDFDocument, StandardFonts, rgb, PDFName, PDFString, PDFNumber } = require("pdf-lib");
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "k2c-build-"));
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu", "--user-data-dir=/tmp/book-chrome"], timeout: 90000, protocolTimeout: 600000 });

  // Print one HTML string to PDF bytes, using a fresh tab each time to keep memory low.
  const print = async (html, opts = PAGE) => {
    const file = path.join(tmp, `p${Math.random().toString(36).slice(2)}.html`);
    fs.writeFileSync(file, html);
    const page = await browser.newPage();
    try {
      await page.goto("file://" + file, { waitUntil: "load", timeout: 0 });
      return await page.pdf(opts);
    } finally {
      await page.close();
      fs.unlinkSync(file);
    }
  };
  const count = async (bytes) => (await PDFDocument.load(bytes)).getPageCount();

  const coverPdf = await print(coverHtml, { format: "A4", printBackground: true, preferCSSPageSize: true, margin: { top: 0, bottom: 0, left: 0, right: 0 }, timeout: 0 });
  const copyPdf = await print(doc(copyrightHtml));

  // Print chapters a few at a time.
  const pdfs = new Array(parts.length);
  let next = 0;
  const worker = async () => {
    while (next < parts.length) {
      const i = next++;
      const t0 = Date.now();
      pdfs[i] = await print(doc("<main>" + parts[i].html + "</main>"));
      console.log(`[${i + 1}/${parts.length}] ${parts[i].file}: ${await count(pdfs[i])} pages, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const counts = await Promise.all(pdfs.map(count));

  // Body page 1 is the copyright page, then the contents, then the chapters.
  const copyPages = await count(copyPdf);
  let tocPages = await count(await print(doc(TOC_CSS + tocHtml(() => "0000"))));
  const starts = [];
  const pageOf = (i) => starts[i];
  let tocPdf;
  for (;;) {
    let p = copyPages + tocPages + 1;
    counts.forEach((c, i) => { starts[i] = p; p += c; });
    tocPdf = await print(doc(TOC_CSS + tocHtml(pageOf)));
    const n = await count(tocPdf);
    if (n === tocPages) break;
    tocPages = n;
  }

  const out = await PDFDocument.create();
  // Reprint the chapters in groups of about 700 pages. Fonts are embedded once per printed
  // file, so fewer, larger files keep the final PDF small. Page counts must match the
  // single-chapter prints, because the contents page numbers come from those.
  const groups = [];
  let cur = { from: 0, pages: 0 };
  counts.forEach((c, i) => {
    if (cur.pages > 0 && cur.pages + c > 700) { groups.push(cur); cur = { from: i, pages: 0 }; }
    cur.pages += c; cur.to = i;
  });
  groups.push(cur);
  const groupPdfs = [];
  for (const g of groups) {
    const t0 = Date.now();
    const bytes = await print(doc("<main>" + parts.slice(g.from, g.to + 1).map((p) => p.html).join("\n") + "</main>"));
    const n = await count(bytes);
    console.log(`group ${parts[g.from].file} .. ${parts[g.to].file}: ${n} pages, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    if (n !== g.pages) throw new Error(`page count changed in group starting ${parts[g.from].file}: ${n} vs ${g.pages}`);
    groupPdfs.push(bytes);
  }

  for (const bytes of [coverPdf, copyPdf, tocPdf, ...groupPdfs]) {
    const src = await PDFDocument.load(bytes);
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
  }

  // Footer on every page after the cover, as the old builder had.
  const font = await out.embedFont(StandardFonts.Helvetica);
  const grey = rgb(0x77 / 255, 0x77 / 255, 0x77 / 255);
  const mm = 72 / 25.4;
  const left = `${meta.author} · ${fullTitle}`;
  out.getPages().forEach((pg, k) => {
    if (k === 0) return;
    const { width } = pg.getSize();
    const num = String(k);
    pg.drawText(left, { x: 20 * mm, y: 10 * mm, size: 7.5, font, color: grey });
    pg.drawText(num, { x: width - 20 * mm - font.widthOfTextAtSize(num, 7.5), y: 10 * mm, size: 7.5, font, color: grey });
  });

  // Bookmarks: one per part and chapter, pointing at its first page.
  const pageRefs = out.getPages().map((p) => p.ref);
  const items = parts.map((p, i) => ({ title: esc(p.entries[0] ? p.entries[0].html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : p.file), page: starts[i] }));
  items.unshift({ title: "Contents", page: copyPages + 1 });
  const outlineRef = out.context.nextRef();
  const refs = items.map(() => out.context.nextRef());
  items.forEach((it, i) => {
    const dict = out.context.obj({
      Title: PDFString.of(it.title),
      Parent: outlineRef,
      Dest: [pageRefs[it.page], PDFName.of("Fit")],
    });
    if (i > 0) dict.set(PDFName.of("Prev"), refs[i - 1]);
    if (i < refs.length - 1) dict.set(PDFName.of("Next"), refs[i + 1]);
    out.context.assign(refs[i], dict);
  });
  out.context.assign(outlineRef, out.context.obj({ Type: "Outlines", First: refs[0], Last: refs[refs.length - 1], Count: PDFNumber.of(refs.length) }));
  out.catalog.set(PDFName.of("Outlines"), outlineRef);
  out.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));

  out.setTitle(`${fullTitle} | ${meta.author}`);
  out.setAuthor(meta.author);
  fs.writeFileSync(outPdf, await out.save());
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("PDF written:", outPdf, `(${out.getPageCount()} pages)`);
})().catch((e) => { console.error(e); process.exit(1); });
