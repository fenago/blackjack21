#!/usr/bin/env python3
"""Validate a basic-strategy chart JSON file (stdlib only).

Usage:
    python3 validate_chart.py path/to/chart.json [more.json ...]
    python3 validate_chart.py --print path/to/chart.json   # also render the grid

Exit code 0 = all files valid, 1 = at least one problem (each printed).
"""
import json
import sys

UPCARDS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"]
CODES = {"H", "S", "D", "Ds", "P", "Ph", "Rh", "Rs", "Rp"}
ROWS = {
    "hard": [str(t) for t in range(5, 22)],          # hard 5..21
    "soft": [str(t) for t in range(13, 22)],         # soft 13 (A,2) .. 21
    "pairs": ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"],
}
ALLOWED = {  # codes that make sense per section
    "hard": {"H", "S", "D", "Rh", "Rs"},
    "soft": {"H", "S", "D", "Ds"},
    "pairs": {"H", "S", "D", "P", "Ph", "Rp"},
}


def validate(path):
    errs = []
    try:
        with open(path) as f:
            doc = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        return [f"cannot read JSON: {e}"], None
    for key in ("id", "name", "source", "rules", "dealerUpcards", "hard", "soft", "pairs"):
        if key not in doc:
            errs.append(f"missing top-level key '{key}'")
    if doc.get("dealerUpcards") != UPCARDS:
        errs.append(f"dealerUpcards must be exactly {UPCARDS}")
    for section, rows in ROWS.items():
        table = doc.get(section, {})
        missing = [r for r in rows if r not in table]
        extra = [r for r in table if r not in rows]
        if missing:
            errs.append(f"{section}: missing rows {missing}")
        if extra:
            errs.append(f"{section}: unexpected rows {extra} (allowed: {rows})")
        for r in rows:
            cells = table.get(r)
            if cells is None:
                continue
            if len(cells) != 10:
                errs.append(f"{section}[{r}]: has {len(cells)} cells, expected 10")
                continue
            for up, c in zip(UPCARDS, cells):
                if c not in CODES:
                    errs.append(f"{section}[{r}] vs {up}: unknown code '{c}' (valid: {sorted(CODES)})")
                elif c not in ALLOWED[section]:
                    errs.append(f"{section}[{r}] vs {up}: code '{c}' not valid in {section} section")
    # Sanity invariants every correct multi-deck chart satisfies
    pairs, hard, soft = doc.get("pairs", {}), doc.get("hard", {}), doc.get("soft", {})
    for up, c in zip(UPCARDS, pairs.get("A", [])):
        if c != "P":
            errs.append(f"invariant: always split aces (pairs[A] vs {up} is '{c}')")
    for up, c in zip(UPCARDS, pairs.get("8", [])):
        if c not in ("P", "Rp"):
            errs.append(f"invariant: always split 8s (pairs[8] vs {up} is '{c}')")
    for up, c in zip(UPCARDS, pairs.get("10", [])):
        if c != "S":
            errs.append(f"invariant: never split tens (pairs[10] vs {up} is '{c}')")
    for t in ("18", "19", "20", "21"):
        for up, c in zip(UPCARDS, hard.get(t, [])):
            if c != "S":
                errs.append(f"invariant: stand hard {t} (vs {up} is '{c}')")
    for t in ("5", "6", "7", "8"):
        for up, c in zip(UPCARDS, hard.get(t, [])):
            if c != "H":
                errs.append(f"invariant: hit hard {t} (vs {up} is '{c}')")
    for up, c in zip(UPCARDS, soft.get("20", []) + soft.get("21", [])):
        if c != "S":
            errs.append("invariant: stand soft 20/21")
            break
    return errs, doc


def render(doc):
    print(f"\n{doc['id']}: {doc['name']}")
    print("      " + " ".join(f"{u:>3}" for u in UPCARDS))
    for section in ("hard", "soft", "pairs"):
        print(f"-- {section}")
        for r in ROWS[section]:
            if section == "soft":
                label = f"A+{int(r) - 11}"
            elif section == "pairs":
                label = f"{r},{r}"
            else:
                label = r
            print(f"{label:>5} " + " ".join(f"{c:>3}" for c in doc[section][r]))


def main(argv):
    show = "--print" in argv
    files = [a for a in argv if a != "--print"]
    if not files:
        print(__doc__)
        return 1
    bad = False
    for path in files:
        errs, doc = validate(path)
        if errs:
            bad = True
            print(f"FAIL {path}")
            for e in errs:
                print(f"  - {e}")
        else:
            print(f"OK   {path}")
            if show:
                render(doc)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
