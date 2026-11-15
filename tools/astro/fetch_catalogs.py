#!/usr/bin/env python
"""Pobiera (ręcznie, jednorazowo) katalogi dla galerii do tools/astro/cache/catalogs/ (poza repozytorium).

  hyg_slim.csv      HYG v4.1 (CC BY-SA 4.0), gwiazdy V <= 9, kolumny potrzebne galerii
  sh2.tsv, ldn.tsv, barnard.tsv   VizieR VII/20, VII/7A, VII/220A (licencja redystrybucji niepotwierdzona,
                                  dane służą tylko lokalnej walidacji; nie trafiają do publikowanego JSON)
  SOURCES.json      adres, data pobrania, suma SHA-256, liczba wierszy

Użycie:  python tools/astro/fetch_catalogs.py [--only hyg|sh2|ldn|barnard]
OpenNGC (NGC.csv) jest wskazywany w photos.json i nie jest tu pobierany.
"""
import argparse, csv, hashlib, io, json, sys, urllib.parse, urllib.request
from datetime import date
from pathlib import Path

DEST = Path(__file__).resolve().parent / "cache" / "catalogs"
HYG_URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"
VIZIER = ["https://vizier.cds.unistra.fr", "https://vizier.cfa.harvard.edu", "https://vizier.idia.ac.za"]
VIZ_SRC = {"sh2": "VII/20", "ldn": "VII/7A", "barnard": "VII/220A"}
HYG_COLS = ["id", "hip", "hd", "hr", "bf", "proper", "ra", "dec", "mag", "bayer", "flam", "con"]


def get(url, timeout=180):
    req = urllib.request.Request(url, headers={"User-Agent": "astro-gallery-build/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def fetch_hyg():
    raw = get(HYG_URL).decode("utf-8")
    rows = list(csv.DictReader(io.StringIO(raw)))
    keep = [r for r in rows if r["mag"] and -5 < float(r["mag"]) <= 9.0]
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=HYG_COLS, extrasaction="ignore")
    w.writeheader()
    w.writerows(keep)
    data = buf.getvalue().encode("utf-8")
    (DEST / "hyg_slim.csv").write_bytes(data)
    return {"url": HYG_URL, "rows": len(keep), "of": len(rows), "license": "CC BY-SA 4.0",
            "sha256": hashlib.sha256(data).hexdigest()}


def fetch_vizier(name):
    q = urllib.parse.urlencode({"-source": VIZ_SRC[name], "-out.max": "unlimited", "-out.add": "_RAJ,_DEJ"})
    last = None
    for host in VIZIER:
        url = f"{host}/viz-bin/asu-tsv?{q}"
        try:
            data = get(url, 120)
            if b"_RAJ2000" not in data:
                raise ValueError("odpowiedź bez kolumn _RAJ2000")
            (DEST / f"{name}.tsv").write_bytes(data)
            n = sum(1 for l in data.decode("utf-8", "replace").split("\n") if l and not l.startswith("#")) - 3
            return {"url": url, "rows_approx": n, "license": "unverified (CDS/VizieR; cite original authors)",
                    "sha256": hashlib.sha256(data).hexdigest()}
        except Exception as e:
            last = f"{host}: {type(e).__name__} {e}"
            print("  ", last)
    raise SystemExit(f"nie udało się pobrać {name}: {last}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", choices=["hyg", "sh2", "ldn", "barnard"])
    a = ap.parse_args()
    DEST.mkdir(parents=True, exist_ok=True)
    src_file = DEST / "SOURCES.json"
    src = json.loads(src_file.read_text(encoding="utf-8")) if src_file.exists() else {}
    for name in ([a.only] if a.only else ["hyg", "sh2", "ldn", "barnard"]):
        print("pobieranie", name)
        info = fetch_hyg() if name == "hyg" else fetch_vizier(name)
        info["retrieved"] = date.today().isoformat()
        src[name] = info
        print("  ok", {k: v for k, v in info.items() if k != "sha256"})
    src_file.write_text(json.dumps(src, indent=2, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
