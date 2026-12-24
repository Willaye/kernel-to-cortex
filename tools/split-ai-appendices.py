#!/usr/bin/env python3
"""One-off: split Appendix A (dictionary) and Appendix B (websites) between the two volumes.

Run after split-ai-book.py. The dictionary's last column holds OLD chapter numbers.
A row goes to every volume that teaches it; chapters of the other volume are listed
after "Vol. N:".
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
V1, V2 = ROOT / "src" / "book", ROOT / "src" / "ai-book"


def where(n):
    if 1 <= n <= 35: return 1, n
    if 36 <= n <= 45: return 2, n - 34
    if 46 <= n <= 71: return 1, n - 10
    raise ValueError(n)


def split_dictionary():
    src = (V1 / "a-01-dictionary.md").read_text().split("\n")
    order, sections, cur = [], {}, None
    for line in src:
        if line.startswith("## "):
            cur = line[3:]
            order.append(cur); sections[cur] = []
        elif cur and line.startswith("| ") and not line.startswith("| Term |"):
            cells = re.split(r"(?<!\\)\|", line)[1:-1]
            nums = [int(x) for x in re.findall(r"\d+", cells[-1])]
            sections[cur].append((cells, nums))
    # canonical letter order (the source had C after E)
    order.sort(key=lambda s: (s != "Numbers and symbols", s))

    def table(vol):
        out = []
        for sec in order:
            rows = []
            for cells, nums in sections[sec]:
                mapped = [where(n) for n in nums]
                mine = sorted({c for v, c in mapped if v == vol})
                other = sorted({c for v, c in mapped if v != vol})
                if not mine: continue
                col = ", ".join(map(str, mine))
                if other: col += f"; Vol. {3 - vol}: " + ", ".join(map(str, other))
                rows.append("|" + "|".join(cells[:-1]) + f"| {col} |")
            if rows:
                out += [f"## {sec}", "", "| Term | Simple meaning | Example | Chapter |", "|---|---|---|---|"] + rows + [""]
        return out, sum(1 for l in out if l.startswith("| ") and not l.startswith("| Term"))

    intro = ("This dictionary collects the main terms from all {n} chapters in one place. Use it when you "
             "meet a word you have forgotten, when you revise for an interview, or when you prepare a lesson. "
             "Each row gives the term, a one-sentence meaning in plain English, a tiny example and the chapter "
             "numbers where the term is taught. {other} Read the meaning first, then go to the first chapter "
             "listed for the full story. Terms that start with a digit or a symbol, such as `{sym}`, are in the "
             "first section. Inside each letter, terms are sorted alphabetically and capital letters are ignored.")
    t1, n1 = table(1)
    t2, n2 = table(2)
    head1 = ["# Appendix A: A–Z Dictionary", "", intro.format(n=61, sym=".env",
             other="Chapters after \"Vol. 2:\" are in Volume 2, *AI Engineering*, which teaches the AI terms in depth."), ""]
    head2 = ["# Appendix A: A–Z Dictionary of AI Terms", "", intro.format(n=11, sym="@",
             other="Chapters after \"Vol. 1:\" are in Volume 1, *Full-Stack Engineering*."), ""]
    if not any(l.startswith("## Numbers") for l in t2):
        head2[2] = head2[2].replace(" Terms that start with a digit or a symbol, such as `@`, are in the first section.", "")
    (V1 / "a-01-dictionary.md").write_text("\n".join(head1 + t1).rstrip() + "\n")
    (V2 / "a-01-dictionary.md").write_text("\n".join(head2 + t2).rstrip() + "\n")
    print(f"dictionary: volume 1 has {n1} terms, volume 2 has {n2} terms")


AI_SECTIONS = ("Data science", "AI and machine learning")
AI_BOOK_WORDS = ("Python for Data Analysis", "Hands-On Machine Learning", "Statistical Learning",
                 "Deep Learning, by", "Understanding Deep Learning", "Build a Large Language Model",
                 "AI Engineering, by", "Hands-On Large Language Models", "Artificial Intelligence: A Modern")


def split_websites():
    text = (V1 / "a-02-websites-and-references.md").read_text()
    head, *chunks = re.split(r"(?m)^(?=## )", text)
    v1, v2 = [], []
    for c in chunks:
        title = c.split("\n", 1)[0][3:]
        if title in AI_SECTIONS:
            v2.append(c)
        elif title == "Books for further reading":
            lines = c.rstrip("\n").split("\n")
            keep = [l for l in lines if not any(w in l for w in AI_BOOK_WORDS)]
            ai = [l for l in lines if l.startswith("| ") and any(w in l for w in AI_BOOK_WORDS)]
            v1.append("\n".join(keep) + "\n\n")
            hdr = [l for l in lines if not l.startswith("| ") or l.startswith("| Website") ]
            v2.append("\n".join(lines[:lines.index("|---|---|---|") + 1] + ai) + "\n")
        else:
            v1.append(c)
    (V1 / "a-02-websites-and-references.md").write_text(
        head.replace("in the same order as the book.", "in the same order as the book. Data science and AI sites are in Appendix B of Volume 2.")
        + "".join(v1).rstrip() + "\n")
    head2 = head.replace("in the same order as the book.", "from data science to research papers. Websites for the rest of the stack are in Appendix B of Volume 1.")
    (V2 / "a-02-websites-and-references.md").write_text(head2 + "".join(v2).rstrip() + "\n")


split_dictionary()
split_websites()
