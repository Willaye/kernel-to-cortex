#!/usr/bin/env python3
"""Check a chapter file against STYLE.md rules. Usage: check-chapter.py FILE..."""
import re, sys, pathlib
TAGS = {"typescript","tsx","javascript","jsx","dart","python","sql","bash","json","yaml","ini",
        "html","css","dockerfile","nginx","text",
        # extra tags allowed for Part XII language chapters
        "java","kotlin","swift","csharp","go","rust","cpp","php","xml","toml","graphql",
        "groovy","cmake","makefile","scss"}
LABELS = {"The problem it solved","Analogy","Difference","Real-world example","Key idea",
          "Common mistake","Warning","Tip","Try it","Note","Remember","In one line",
          "From the past","Looking ahead","Interview"}
ENDING = ["## Chapter summary","## Key terms","## Exercises","## Interview questions"]
def check(path):
    p = pathlib.Path(path); lines = p.read_text().split("\n"); errs = []; name = p.name
    appendix = name.startswith("a-")
    if appendix:
        if not re.match(r"^# Appendix [A-Z]: \S", lines[0]): errs.append("first line must be '# Appendix X: Title'")
    else:
        n = int(re.match(r"p\d+-(\d+)-", name).group(1))
        if not re.match(rf"^# Chapter {n}: \S", lines[0]): errs.append(f"first line must be '# Chapter {n}: Title'")
    in_code = False; tag = None; counts = {}
    h2 = []
    for i, l in enumerate(lines, 1):
        if l.startswith("```"):
            if not in_code:
                in_code = True; tag = l[3:].strip()
                if tag not in TAGS: errs.append(f"L{i}: bad code tag '{tag}'")
            else:
                if l.strip() != "```": errs.append(f"L{i}: odd fence close")
                in_code = False
            continue
        if in_code:
            if tag == "text" and len(l) > 80: errs.append(f"L{i}: text line {len(l)} chars > 80")
            continue
        if l.startswith("# ") and i != 1: errs.append(f"L{i}: extra level-1 heading")
        if l.startswith("## "): h2.append(l.strip())
        if re.search(r"</?[a-zA-Z][a-zA-Z0-9]*[ >/]", l) and not l.startswith(">") and "`" not in l:
            errs.append(f"L{i}: possible HTML tag")
        m = re.match(r"^> \*\*([^*]+?):\*\*", l)
        if m:
            lab = m.group(1)
            if lab not in LABELS: errs.append(f"L{i}: unknown box label '{lab}'")
            counts[lab] = counts.get(lab, 0) + 1
        elif l.startswith("> **") and not l.startswith("> **Difference"):
            pass
    if in_code: errs.append("unclosed code block")
    if not appendix:
        ends = [h for h in h2 if h in ENDING]
        if ends != ENDING: errs.append(f"ending sections wrong/out of order: {ends}")
        elif h2[-4:] != ENDING: errs.append("ending sections must be the last four ## sections")
        for lab, need in (("From the past",5),("Looking ahead",5),("Real-world example",5)):
            if counts.get(lab,0) < need: errs.append(f"{lab}: {counts.get(lab,0)} < {need}")
        for lab, need in (("Difference",4),("Common mistake",3),("In one line",3)):
            if counts.get(lab,0) < need: errs.append(f"{lab}: {counts.get(lab,0)} < {need}")
        if counts.get("Interview",0) < 7: errs.append(f"Interview: {counts.get('Interview',0)} < 7")
    banned = [w for w in ("delve","leverage","robust","seamless","crucial","pivotal") if re.search(rf"\b{w}", p.read_text(), re.I)]
    summary = ", ".join(f"{k}={v}" for k, v in sorted(counts.items()))
    print(f"{name}: {len(lines)} lines | {summary}")
    if banned: print(f"  note: banned words present: {banned}")
    for e in errs: print("  ERROR", e)
    return not errs
ok = all([check(f) for f in sys.argv[1:]])
sys.exit(0 if ok else 1)
