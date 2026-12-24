#!/usr/bin/env python3
"""One-off: move the AI parts (VII, VIII) of Kernel to Cortex into src/ai-book.

Volume 1 (src/book): Parts I-VI keep chapters 1-35; Parts IX-XIII become VII-XI
and chapters 46-71 become 36-61.
Volume 2 (src/ai-book): Part I = new Chapter 1 (Python for AI), Part II = old
Chapters 36-43 (now 2-9), Part III = old Chapters 44-45 (now 10-11).
Cross-references are rewritten; references into the other book get a
"Volume N, " prefix. Ambiguous cases are printed for a manual fix.
"""
import re, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
V1, V2 = ROOT / "src" / "book", ROOT / "src" / "ai-book"


def where(n):
    """Old chapter number -> (volume, new number)."""
    if 1 <= n <= 35: return 1, n
    if 36 <= n <= 45: return 2, n - 34
    if 46 <= n <= 71: return 1, n - 10
    raise ValueError(n)


ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"]
manual = []


def rewrite(text, vol, own, fname):
    """vol = volume this file ends up in; own = old chapter number of this file (or None)."""

    def prefix(vols):
        vs = set(vols)
        if len(vs) > 1: return None
        v = vs.pop()
        return "" if v == vol else f"Volume {v}, "

    # Chapter lists: "Chapter 26", "Chapters 23 and 24", "Chapters 36, 38 and 40", "Chapters 22 to 24"
    def ch_list(m):
        word, body = m.group(1), m.group(2)
        nums = [int(x) for x in re.findall(r"\d+", body)]
        mapped = [where(n) for n in nums]
        p = prefix(v for v, _ in mapped)
        if p is None:
            manual.append(f"{fname}: mixed volumes in '{m.group(0)}'")
            return m.group(0)
        it = iter(mapped)
        return p + word + " " + re.sub(r"\d+", lambda _: str(next(it)[1]), body)

    text = re.sub(r"(?<![#\w])([Cc]hapters?) (\d+(?:(?:, | and | to | or |-|–)\d+)*)\b(?!\.\d)", ch_list, text)

    # "Ch 40", "Ch. 46" abbreviations
    def ch_abbr(m):
        v, n = where(int(m.group(2)))
        return ("" if v == vol else f"Vol. {v} ") + m.group(1) + str(n)
    text = re.sub(r"\b(Ch\.? ?)(\d+)\b", ch_abbr, text)

    # Section lists: "section 26.18", "sections 38.5 and 38.6", "sections 36.12 to 36.14"
    def sec_list(m):
        word, body = m.group(1), m.group(2)
        nums = [int(x) for x in re.findall(r"(\d+)\.\d+", body)]
        mapped = [where(n) for n in nums]
        p = prefix(v for v, _ in mapped)
        if p is None:
            manual.append(f"{fname}: mixed volumes in '{m.group(0)}'")
            return m.group(0)
        it = iter(mapped)
        new = re.sub(r"(\d+)(\.\d+)", lambda mm: str(next(it)[1]) + mm.group(2), body)
        if p and word[0] == "S": word = "s" + word[1:]
        return p + word + " " + new
    text = re.sub(r"\b([Ss]ections?) (\d+\.\d+(?:(?:, | and | to | or |-|–)\d+\.\d+)*)", sec_list, text)
    # "Volume 1, Chapter 26, Volume 1, section 26.18" -> "Volume 1, Chapter 26, section 26.18"
    text = re.sub(r"(Volume (\d), [Cc]hapters? [\d, andto–-]+?), Volume \2, (sections?)", r"\1, \3", text)

    if own is not None:
        _, new_own = where(own)
        # the file's own headings and bare self-references such as "(38.13)" or "(62.9, 62.10)"
        text = re.sub(rf"^(#+ ){own}\.(\d+)", rf"\g<1>{new_own}.\2", text, flags=re.M)
        text = re.sub(rf"^# Chapter {own}:", f"# Chapter {new_own}:", text, flags=re.M)
        text = re.sub(rf"(?<=[(, ]){own}\.(\d+)(?=[),])", rf"{new_own}.\1", text)
    return text


def git_mv(src, dst):
    subprocess.run(["git", "mv", str(src), str(dst)], check=True, cwd=ROOT)


def main():
    V2.mkdir(exist_ok=True)
    moves = []  # (old path, new path, volume, old chapter number or None)
    # numeric part order, so a renamed file never lands on a name that is still in use
    files = sorted(V1.glob("p*-*.md"), key=lambda f: tuple(map(int, re.match(r"p(\d+)-(\d+)", f.name).groups())))
    for f in files:
        m = re.match(r"p(\d+)-(\d+)-(.+)", f.name)
        part, ch, rest = int(m.group(1)), int(m.group(2)), m.group(3)
        if part in (7, 8):
            newpart = part - 5  # VII -> II, VIII -> III
            if ch == 0:
                moves.append((f, V2 / f"p{newpart}-00-{rest}", 2, None))
            else:
                moves.append((f, V2 / f"p{newpart}-{ch - 34:02d}-{rest}", 2, ch))
        elif part >= 9:
            newpart = part - 2
            if ch == 0:
                moves.append((f, V1 / f"p{newpart}-00-{rest}", 1, None))
            else:
                moves.append((f, V1 / f"p{newpart}-{ch - 10:02d}-{rest}", 1, ch))
        else:
            moves.append((f, f, 1, ch or None))
    for f in sorted(V1.glob("a-*.md")) + [V1 / "00-preface.md"]:
        moves.append((f, f, 1, None))

    for old, new, vol, ch in moves:
        text = rewrite(old.read_text(), vol, ch, old.name)
        if new != old:
            git_mv(old, new)
        new.write_text(text)
        if new != old:
            print(f"{old.relative_to(ROOT)} -> {new.relative_to(ROOT)}")

    if manual:
        print("\nNeeds a manual fix:")
        print("\n".join(manual))


if __name__ == "__main__":
    sys.exit(main())
