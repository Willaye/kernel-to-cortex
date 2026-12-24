#!/usr/bin/env python3
"""Rebuild the chapter list in <book dir>/book.json from the files that exist.

Usage: update-book-json.py [BOOK_DIR]   (default: src/book)
"""
import json, re, sys, pathlib
book = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "src" / "book"
cfg = json.loads((book / "book.json").read_text())
def key(name):
    m = re.match(r"p(\d+)-(\d+)-", name)
    if m: return (1, int(m.group(1)), int(m.group(2)))
    m = re.match(r"a-(\d+)-", name)
    if m: return (2, int(m.group(1)), 0)
    return (0, 0, 0)
files = [f.name for f in book.glob("*.md") if f.name not in ("PLAN.md", "STYLE.md")]
# a part opener with no chapters is skipped
chapters = sorted(files, key=key)
parts_with_chapters = {key(f)[1] for f in chapters if key(f)[0] == 1 and key(f)[2] > 0}
chapters = [f for f in chapters if not (key(f)[0] == 1 and key(f)[2] == 0 and key(f)[1] not in parts_with_chapters)]
cfg["chapters"] = chapters
(book / "book.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n")
print("\n".join(chapters))
