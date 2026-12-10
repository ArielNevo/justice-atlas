#!/usr/bin/env python3
"""
Justice Atlas - חילוץ נתונים מכרטיסיות היחידות ומסמך הידע המרכז.

קורא:
  ../כרטיסיות היחידות/*.html      (מקור ראשי: כרטיסיות "הערכת מצב יחידה")
  ../מידע ונתונים/*.docx           (מקור משלים: מסמך ידע מרכז)
כותב:
  data/build/extracted.json        (לא נשמר בגיט; עובר הצפנה בשלב הבנייה)

שני פורמטים של כרטיסייה:
  1. נתונים מוטמעים כ-JSON בין /*DS*/ ל-/*DE*/  (רוב הכרטיסיות)
  2. נתונים בשדות הטופס בדף השמור (section-general, section-services ...)
"""
import glob
import hashlib
import json
import os
import re
import sys
from datetime import date

from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT = os.path.dirname(ROOT)
CARDS_DIR = os.path.join(PROJECT, "כרטיסיות היחידות")
INFO_DIR = os.path.join(PROJECT, "מידע ונתונים")
OUT = os.path.join(ROOT, "data", "build", "extracted.json")

B64 = re.compile(r"data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+")
METRIC_KEYS = ["opened", "closed", "inventory", "sla", "digital", "satisfaction"]
ROW_LABELS = {
    "נפתחו": "opened",
    "נסגרו": "closed",
    "Clearance": "cr",
    "מלאי": "inventory",
    "SLA": "sla",
    "דיגיטלי": "digital",
    "שביעות רצון": "satisfaction",
}
HR_LABELS = {
    "תקן": "standard",
    "מצבה": "actual",
    "לא מאוישים": "vacant",
    "עזבו": "departures",
    "עזיבות": "departures",
    "נקלטו": "hires",
    "גיוסים": "hires",
    "וותק": "seniority",
    "ותק": "seniority",
}
BREAKDOWN_LABELS = {
    "משפטנים": "lawyers",
    "מנהלה": "admin",
    "סטודנטים": "students",
    "מתמחים": "interns",
    "אזרחים ותיקים": "veterans",
    "בנות שירות": "serviceGirls",
    "אחר": "other",
}


def clean(s):
    if s is None:
        return ""
    s = str(s).replace("﻿", "").replace("​", "").replace("\xa0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


# ---------------------------------------------------------------- format 1
def from_embedded_json(html):
    m = re.search(r"/\*DS\*/return (.*?);/\*DE\*/", html, re.S)
    if not m:
        return None
    return json.loads(m.group(1))


# ---------------------------------------------------------------- format 2
def own_descendants(sec, name):
    """descendants of `sec` matching tag `name`, excluding nested section-* blocks."""
    out = []
    for el in sec.find_all(name):
        p = el.parent
        nested = False
        while p is not None and p is not sec:
            if p.get("id", "").startswith("section-"):
                nested = True
                break
            p = p.parent
        if not nested:
            out.append(el)
    return out


def val(el):
    if el is None:
        return ""
    if el.name == "input":
        return clean(el.get("value", ""))
    if el.name == "textarea":
        return clean(el.get_text())
    return clean(el.get_text(" "))


def row_cells(tr):
    """values of a table row: inputs/textareas, or plain cell text."""
    cells = []
    for td in tr.find_all(["td", "th"], recursive=False):
        f = td.find(["input", "textarea"])
        cells.append(val(f) if f else clean(td.get_text(" ")))
    return cells


def from_dom(html):
    s = BeautifulSoup(html, "html.parser")
    for t in s(["script", "style"]):
        t.decompose()
    secs = {e.get("id"): e for e in s.find_all(id=re.compile(r"^section-"))}
    if "section-general" not in secs:
        return None
    d = {"unitName": "", "unitMission": "", "employeeCount": "", "mainServices": [],
         "intlMetrics": [], "services": [], "unitMetrics": [], "hr": {}, "hrBreakdown": {},
         "hrStandardBreakdown": {}, "budget": {}, "eventsTable": [], "analysisText": "", "_format": "dom"}

    # --- general
    g = secs["section-general"]
    inputs = own_descendants(g, "input")
    tas = own_descendants(g, "textarea")
    if inputs:
        d["unitName"] = val(inputs[0])
    if len(inputs) > 1:
        d["employeeCount"] = val(inputs[1])
    if tas:
        d["unitMission"] = val(tas[0])
    d["mainServices"] = [val(i) for i in inputs[2:] if val(i)]
    if not d["unitName"]:
        h = s.find("h1")
        if h:
            d["unitName"] = clean(h.get_text())

    # --- international metrics
    if "section-intl" in secs:
        for tr in own_descendants(secs["section-intl"], "tr"):
            c = row_cells(tr)
            if len(c) >= 4 and c[0] and c[0] != "שם המדד":
                d["intlMetrics"].append({"name": c[0], "score": c[1], "position": c[2], "details": c[3]})

    # --- services: blocks start with a service-name input followed by a table
    if "section-services" in secs:
        sec = secs["section-services"]
        for table in own_descendants(sec, "table"):
            trs = table.find_all("tr")
            if not trs:
                continue
            head = row_cells(trs[0])
            years = [h for h in head if re.fullmatch(r"20\d\d", h)]
            svc = {"name": "", "sourceText": ""}
            for k in METRIC_KEYS:
                svc[k] = {y: "" for y in years}
            for tr in trs[1:]:
                c = row_cells(tr)
                if not c:
                    continue
                key = next((v for lbl, v in ROW_LABELS.items() if lbl in c[0]), None)
                if key and key != "cr":
                    for y, v in zip(years, c[1:]):
                        svc[key][y] = v
            # name: nearest preceding input outside a table
            name_el = table.find_previous("input")
            while name_el is not None and name_el.find_parent("table") is not None:
                name_el = name_el.find_previous("input")
            svc["name"] = val(name_el)
            src = table.find_next("textarea")
            if src is not None and src.find_previous("table") is table:
                svc["sourceText"] = val(src)
            d["services"].append(svc)

    # --- human resources
    if "section-hr" in secs:
        sec = secs["section-hr"]
        for table in own_descendants(sec, "table"):
            trs = table.find_all("tr")
            if len(trs) < 2:
                continue
            head = row_cells(trs[0])
            for tr in trs[1:]:
                c = row_cells(tr)
                if not c or not re.fullmatch(r"20\d\d", c[0] or ""):
                    continue
                year = c[0]
                for h, v in zip(head[1:], c[1:]):
                    key = next((k for lbl, k in HR_LABELS.items() if lbl in h), None)
                    if key:
                        v = "" if v in ("—", "(מחושב אוטומטית)") else re.sub(r"\(מחושב אוטומטית\)", "", v).strip()
                        d["hr"].setdefault(key, {})[year] = v
        # breakdowns: label followed by input, in two blocks (standard, actual)
        text_blocks = own_descendants(sec, "input")
        mode = None
        for el in sec.find_all(string=True):
            t = clean(el)
            if "פילוח תקן" in t:
                mode = "hrStandardBreakdown"
            elif "פילוח מצבה" in t:
                mode = "hrBreakdown"
            elif mode:
                key = next((k for lbl, k in BREAKDOWN_LABELS.items() if t.startswith(lbl) or lbl in t), None)
                if key and el.parent is not None:
                    inp = el.parent.find_next("input")
                    if inp is not None and inp in text_blocks:
                        d[mode][key] = val(inp)
        if not d["hr"].get("vacant"):
            for y, st in d["hr"].get("standard", {}).items():
                try:
                    d["hr"].setdefault("vacant", {})[y] = str(int(float(st)) - int(float(d["hr"]["actual"][y])))
                except Exception:
                    pass

    # --- events
    if "section-events" in secs:
        for tr in own_descendants(secs["section-events"], "tr"):
            c = row_cells(tr)
            if len(c) >= 2 and c[0] and c[0] != "אירוע":
                d["eventsTable"].append({"event": c[0], "detail": c[1]})

    # --- analysis (rich text)
    if "section-gaps" in secs:
        ce = secs["section-gaps"].find(attrs={"contenteditable": "true"})
        if ce is not None:
            d["analysisText"] = ce.decode_contents().strip()

    # --- unit north-star metrics
    if "section-unit" in secs:
        sec = secs["section-unit"]
        for table in own_descendants(sec, "table"):
            trs = table.find_all("tr")
            if not trs:
                continue
            head = row_cells(trs[0])
            years = [h for h in head if re.fullmatch(r"20\d\d", h)]
            for tr in trs[1:]:
                c = row_cells(tr)
                if len(c) >= 2 and c[0]:
                    d["unitMetrics"].append({"name": c[0], "target": c[1],
                                             "values": {y: v for y, v in zip(years, c[2:])}})
    return d


# ---------------------------------------------------------------- format 3 (static doc)
def from_static_doc(html):
    """כרטיסייה סטטית (לשכת היועצת המשפטית): מידע כללי, שירותים עם טקסט עשיר, אירועים."""
    s = BeautifulSoup(html, "html.parser")
    for t in s(["script", "style"]):
        t.decompose()
    gen = s.find(id="section-general")
    if gen is None:
        return None
    d = {"unitName": "", "unitMission": "", "employeeCount": "", "mainServices": [],
         "intlMetrics": [], "services": [], "unitMetrics": [], "hr": {}, "hrBreakdown": {},
         "hrStandardBreakdown": {}, "budget": {}, "eventsTable": [], "analysisText": "", "_format": "static"}
    labels = gen.find_all("label")
    for lb in labels:
        t = clean(lb.get_text())
        fields = []
        sib = lb.find_next_sibling()
        while sib is not None and sib.name != "label":
            if "field" in sib.get("class", []):
                fields.append(sib)
            sib = sib.find_next_sibling()
        if "שם היחידה" in t and fields:
            d["unitName"] = clean(fields[0].get_text(" "))
        elif "ייעוד" in t and fields:
            d["unitMission"] = "\n\n".join(clean(p.get_text(" ")) for p in fields[0].find_all("p")) or clean(fields[0].get_text(" "))
        elif "שירותים" in t:
            d["mainServices"] = [re.sub(r"^\d+\.\s*", "", clean(f.get_text(" "))) for f in fields]
        elif "עובדים" in t and fields:
            d["employeeCount"] = clean(fields[0].get_text(" "))
    svcs = s.find(id="section-services")
    if svcs is not None:
        for b in svcs.select(".svc"):
            h = b.select_one(".svc-h")
            name = re.sub(r"^\d+\s*", "", clean(h.get_text(" "))) if h else ""
            body = b.select_one(".field")
            d["services"].append({"name": name, "richText": body.decode_contents().strip() if body else "",
                                  "sourceText": ""})
    ev = s.find(id="section-events")
    if ev is not None:
        for tr in ev.find_all("tr"):
            c = [clean(td.get_text(" ")) for td in tr.find_all(["td", "th"])]
            if len(c) >= 2 and c[0] and c[0] != "אירוע":
                d["eventsTable"].append({"event": c[0], "detail": c[1]})
        if not d["eventsTable"]:
            items = ev.select(".field, li, p")
            for it in items:
                t = clean(it.get_text(" "))
                if t:
                    d["eventsTable"].append({"event": t, "detail": ""})
    return d


# ---------------------------------------------------------------- normalisation
def is_filled(v):
    return bool(clean(v)) and clean(v) not in ("—", "-")


def strip_empty(d):
    d["mainServices"] = [clean(x) for x in d.get("mainServices", []) if is_filled(x)]
    d["intlMetrics"] = [
        {k: clean(m.get(k, "")) for k in ("name", "score", "scale", "position", "details")}
        for m in d.get("intlMetrics", []) if is_filled(m.get("name", ""))
    ]
    svcs = []
    for sv in d.get("services", []):
        name = clean(sv.get("name", ""))
        has_values = any(is_filled(v) for k in METRIC_KEYS for v in (sv.get(k) or {}).values())
        if not name and not has_values:
            continue
        out = {"name": name, "sourceText": clean(sv.get("sourceText", ""))}
        if sv.get("richText"):
            out["richText"] = sv["richText"]
        for k in METRIC_KEYS:
            out[k] = {y: clean(v) for y, v in (sv.get(k) or {}).items()}
        svcs.append(out)
    d["services"] = svcs
    d["unitMetrics"] = [
        {"name": clean(m.get("name", "")), "target": clean(m.get("target", "")),
         "values": {y: clean(v) for y, v in (m.get("values") or {}).items()}}
        for m in d.get("unitMetrics", []) if is_filled(m.get("name", ""))
    ]
    d["eventsTable"] = [
        {"event": clean(e.get("event", "")), "detail": clean(e.get("detail", ""))}
        for e in d.get("eventsTable", []) if is_filled(e.get("event", "")) or is_filled(e.get("detail", ""))
    ]
    a = d.get("analysisText", "") or ""
    d["analysisText"] = a if clean(re.sub(r"<[^>]+>", " ", a)).strip() else ""
    for k in ("unitName", "unitMission", "employeeCount", "bannerSubtitle"):
        if k in d:
            d[k] = clean(d[k])
    return d


def richness(d):
    return len(json.dumps(d, ensure_ascii=False))


def extract_cards():
    cards = []
    for fn in sorted(glob.glob(os.path.join(CARDS_DIR, "*.html"))):
        raw = open(fn, encoding="utf-8").read()
        html = B64.sub("DATA", raw)
        d = from_embedded_json(html)
        fmt = "json"
        if d is None:
            static = 'class="svc"' in html and "<input" not in html
            d = from_static_doc(html) if static else from_dom(html)
            fmt = d.get("_format", "dom") if d else None
        if d is None:
            print("!! לא חולצו נתונים:", os.path.basename(fn), file=sys.stderr)
            continue
        d.pop("_format", None)
        d.pop("_v", None)
        d = strip_empty(d)
        cards.append({
            "file": os.path.basename(fn),
            "format": fmt,
            "sha1": hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12],
            "modified": date.fromtimestamp(os.path.getmtime(fn)).isoformat(),
            "data": d,
        })
    return cards


# ---------------------------------------------------------------- knowledge doc
def extract_doc():
    import docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    files = glob.glob(os.path.join(INFO_DIR, "*.docx"))
    if not files:
        return None
    path = files[0]
    doc = docx.Document(path)
    body = doc.element.body
    seq = []
    for child in body.iterchildren():
        tag = child.tag.split("}")[-1]
        if tag == "p":
            p = Paragraph(child, doc)
            t = clean(p.text)
            if t:
                seq.append(("p", t, p.style.name if p.style is not None else ""))
        elif tag == "tbl":
            tb = Table(child, doc)
            rows = []
            for r in tb.rows:
                cells = []
                for c in r.cells:
                    ct = clean("\n".join(clean(pp.text) for pp in c.paragraphs if clean(pp.text)))
                    if not cells or cells[-1] != ct or len(r.cells) <= 2:
                        cells.append(ct)
                rows.append(cells)
            seq.append(("t", rows, ""))

    # --- parse unit sections in part ב'
    units = []
    cur = None
    mode = None
    in_part_b = False
    part_label = None
    for kind, content, style in seq:
        if kind == "p":
            t = content
            if t.startswith("חלק ב'"):
                in_part_b = True
                continue
            if t.startswith("חלק ג'"):
                in_part_b = False
                if cur:
                    units.append(cur)
                cur = None
                continue
            if not in_part_b:
                continue
            if re.match(r"^ב\.\d", t):
                part_label = re.sub(r"^ב\.\d\s*", "", t)
                continue
            if t.startswith("משימות מרכזיות 2026"):
                mode = "tasks"
                continue
            if t.startswith("עבודה משותפת עם יחידת ה-CDO"):
                mode = "cdo"
                continue
            if t == "אין מידע מתוקף.":
                continue
            if "Heading" in style or "כותרת" in style:
                if cur:
                    units.append(cur)
                cur = {"name": t, "cluster": part_label, "mission": "", "scope": "", "tasks": [], "cdoWork": [], "notes": []}
                mode = None
                continue
            if cur is not None:
                if mode == "cdo":
                    cur["cdoWork"].append(t)
                else:
                    cur["notes"].append(t)
        else:
            if not in_part_b or cur is None:
                continue
            rows = content
            if rows and rows[0] and rows[0][0] == "ייעוד":
                for r in rows:
                    if len(r) >= 2:
                        if r[0] == "ייעוד":
                            cur["mission"] = r[1]
                        elif r[0].startswith("היקף"):
                            cur["scope"] = r[1]
            elif rows and rows[0] and rows[0][0] == "משימה":
                for r in rows[1:]:
                    if len(r) >= 2 and r[0]:
                        cur["tasks"].append({"task": r[0], "status": r[1]})

    # --- budget table (part א.3)
    budget = {"summary": [], "programs": []}
    for kind, content, _ in seq:
        if kind != "t":
            continue
        rows = content
        if rows and rows[0][:2] == ["פריט", "2026 (הצעה)"]:
            budget["summary"] = [{"item": r[0], "value": r[1]} for r in rows[1:] if len(r) >= 2]
        if rows and rows[0] and rows[0][0] == "קוד":
            budget["programs"] = [{"code": r[0], "name": r[1], "positions": r[2], "gross": r[3]} for r in rows[1:] if len(r) >= 4]

    # --- strategic goals (part א.4), groups (א.2), tasks summary
    goals, groups, timeline, glossary, gaps = [], [], [], [], []
    for kind, content, _ in seq:
        if kind != "t" or not content or not content[0]:
            continue
        h = content[0]
        if h[:2] == ["יעד", "כיווני פעולה"]:
            for r in content[1:]:
                if len(r) >= 2:
                    goals.append({"goal": re.sub(r"^\d+\.\s*", "", r[0]), "directions": [x.strip() for x in r[1].split(";") if x.strip()]})
        elif h[:2] == ["קבוצה", "יחידות"]:
            for r in content[1:]:
                if len(r) >= 2:
                    groups.append({"group": r[0], "units": [x.strip() for x in r[1].split(";") if x.strip()]})
        elif h[:2] == ["מועד", "אירוע"]:
            timeline = [{"when": r[0], "event": r[1]} for r in content[1:] if len(r) >= 2]
        elif h[:2] == ["מונח", "הסבר"]:
            glossary = [{"term": r[0], "definition": r[1]} for r in content[1:] if len(r) >= 2]
        elif h[:3] == ["נושא", "פירוט", "טיפול"]:
            gaps = [{"topic": r[0], "detail": r[1], "handling": r[2]} for r in content[1:] if len(r) >= 3]

    return {
        "file": os.path.basename(path),
        "modified": date.fromtimestamp(os.path.getmtime(path)).isoformat(),
        "units": units,
        "budget": budget,
        "goals": goals,
        "groups": groups,
        "timeline": timeline,
        "glossary": glossary,
        "gaps": gaps,
    }


def main():
    cards = extract_cards()
    doc = extract_doc()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"extractedAt": date.today().isoformat(), "cards": cards, "doc": doc},
              open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"חולצו {len(cards)} כרטיסיות; מסמך ידע: {len(doc['units']) if doc else 0} יחידות -> {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
