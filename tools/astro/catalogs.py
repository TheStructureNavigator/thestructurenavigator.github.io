"""Katalogi obiektów dla galerii (tylko lokalnie, podczas budowania).

Każdy loader zwraca listę słowników:
  id, label, group, kind ("dso"|"star"), type, ra, dec (deg J2000), size_arcmin [maj, min] | None,
  mag, names, note
Brak pliku albo nieczytelna struktura => CatalogError. Pojedyncze uszkodzone wiersze są pomijane i liczone
(loader zapisuje je w LAST_SKIPPED[group]), więc nic nie znika po cichu.
"""
import csv
import math
import re
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

CACHE_DIR = Path(__file__).resolve().parent / "cache" / "catalogs"
GROUPS = ["ngc", "ic", "sh2", "ldn", "star"]

# publishable: czy dane wolno umieścić w publikowanym gallery.js.
# True tylko tam, gdzie licencja została potwierdzona (OpenNGC, HYG: CC BY-SA 4.0).
# Katalogi z CDS/VizieR: licencja redystrybucji NIE została potwierdzona (strona zasad CDS niedostępna,
# a zasady ogólne mówią o użyciu naukowym + cytowaniu autorów) -> publishable=False do czasu weryfikacji.
META = {
    "ngc": {"name": "OpenNGC", "license": "CC BY-SA 4.0", "publishable": True,
            "credit": "OpenNGC (M. Verga), CC BY-SA 4.0"},
    "ic": {"name": "OpenNGC", "license": "CC BY-SA 4.0", "publishable": True,
           "credit": "OpenNGC (M. Verga), CC BY-SA 4.0"},
    "star": {"name": "HYG Database v4.1", "license": "CC BY-SA 4.0", "publishable": True,
             "credit": "HYG Database v4.1 (astronexus.com), CC BY-SA 4.0"},
    "sh2": {"name": "Sharpless 1959 (VizieR VII/20)", "license": "unverified", "publishable": False,
            "credit": "Sharpless 1959, ApJS 4, 257, via VizieR (CDS)"},
    "ldn": {"name": "Lynds 1962 LDN (VII/7A) + Barnard 1927 (VII/220A)", "license": "unverified", "publishable": False,
            "credit": "Lynds 1962, ApJS 7, 1 and Barnard 1927, via VizieR (CDS)"},
}

LAST_SKIPPED = {}


class CatalogError(Exception):
    pass


def _sexa(s, hours):
    p = [float(x) for x in s.replace("+", "").replace("-", "").split(":")]
    v = p[0] + p[1] / 60 + p[2] / 3600
    if hours:
        return 15.0 * v
    return -v if s.strip().startswith("-") else v


def pretty_name(name):
    m = re.match(r"^(NGC|IC)0*(\d+)(\w*)$", name)
    return f"{m.group(1)} {m.group(2)}{m.group(3)}" if m else name


def norm(s):
    return re.sub(r"[^A-Z0-9]", "", str(s).upper())


def _num(s):
    s = (s or "").strip()
    return float(s) if s else None


# ---------------------------------------------------------------- OpenNGC (NGC, IC, Messier)
def load_openngc(path):
    path = Path(path)
    if not path.exists():
        raise CatalogError(f"brak pliku OpenNGC: {path}")
    need = {"Name", "Type", "RA", "Dec", "MajAx", "MinAx", "M", "Common names", "OpenNGC notes"}
    out = {"ngc": [], "ic": []}
    skipped = 0
    with open(path, encoding="utf-8", newline="") as f:
        rd = csv.DictReader(f, delimiter=";")
        if not need <= set(rd.fieldnames or []):
            raise CatalogError(f"OpenNGC: brakuje kolumn {sorted(need - set(rd.fieldnames or []))}")
        for r in rd:
            if r["Type"] in ("Dup", "NonEx"):  # duplikaty i obiekty nieistniejące są w katalogu osobno oznaczone
                continue
            try:
                ra, dec = _sexa(r["RA"], True), _sexa(r["Dec"], False)
                size = [_num(r["MajAx"]), _num(r["MinAx"])]
            except (ValueError, IndexError):
                skipped += 1
                continue
            base = pretty_name(r["Name"])
            m = r["M"].strip().lstrip("0")
            label = f"M {m} · {base}" if m else base  # Messier: jeden znacznik z nazwą alternatywną
            names = [n for n in r["Common names"].split(",") if n]
            out["ic" if r["Name"].startswith("IC") else "ngc"].append({
                "id": r["Name"], "label": label, "kind": "dso", "type": r["Type"], "ra": ra, "dec": dec,
                "size_arcmin": size if size[0] else None, "names": names, "note": r["OpenNGC notes"] or None,
                "mag": None, "_weak": r["Type"] in ("*", "**")})
    LAST_SKIPPED["ngc"] = LAST_SKIPPED["ic"] = skipped
    if not out["ngc"]:
        raise CatalogError("OpenNGC: brak obiektów NGC (zły plik?)")
    return out


# ---------------------------------------------------------------- jasne gwiazdy (HYG)
GREEK = {"Alp": "α", "Bet": "β", "Gam": "γ", "Del": "δ", "Eps": "ε", "Zet": "ζ", "Eta": "η", "The": "θ", "Iot": "ι",
         "Kap": "κ", "Lam": "λ", "Mu": "μ", "Nu": "ν", "Xi": "ξ", "Omi": "ο", "Pi": "π", "Rho": "ρ", "Sig": "σ",
         "Tau": "τ", "Ups": "υ", "Phi": "φ", "Chi": "χ", "Psi": "ψ", "Ome": "ω"}


def _star_designation(r):
    """Bayer (np. 'ε Cyg') albo Flamsteed ('52 Cyg') z kolumn bayer/flam/con; '' gdy brak."""
    con = (r.get("con") or "").strip()
    bayer = (r.get("bayer") or "").strip().split("-")[0]
    if bayer in GREEK and con:
        return f"{GREEK[bayer]} {con}"
    flam = (r.get("flam") or "").strip()
    if flam and con:
        return f"{flam} {con}"
    return ""


def load_stars(path, mag_limit):
    """Gwiazdy HYG o V <= mag_limit. Etykieta: nazwa własna > Bayer/Flamsteed > HIP > HD > HR."""
    path = Path(path)
    if not path.exists():
        raise CatalogError(f"brak pliku gwiazd: {path} (uruchom tools/astro/fetch_catalogs.py)")
    out, skipped = [], 0
    with open(path, encoding="utf-8", newline="") as f:
        rd = csv.DictReader(f)
        need = {"hip", "hd", "hr", "bayer", "flam", "con", "proper", "ra", "dec", "mag"}
        if not need <= set(rd.fieldnames or []):
            raise CatalogError(f"gwiazdy: brakuje kolumn {sorted(need - set(rd.fieldnames or []))}")
        for r in rd:
            try:
                mag = float(r["mag"])
                if mag > mag_limit or mag < -5:  # -5: pomijamy Słońce
                    continue
                ra, dec = float(r["ra"]) * 15.0, float(r["dec"])
            except ValueError:
                skipped += 1
                continue
            des = _star_designation(r)
            ids = [("HIP " + r["hip"]) if r["hip"] else "", ("HD " + r["hd"]) if r["hd"] else "",
                   ("HR " + r["hr"]) if r["hr"] else ""]
            ids = [i for i in ids if i]
            if not (r["proper"] or des or ids):
                skipped += 1
                continue
            label = r["proper"] or des or ids[0]
            names = [x for x in [des if des != label else "", ids[0] if ids and ids[0] != label else ""] if x]
            out.append({"id": ids[0] if ids else label, "label": label, "kind": "star", "type": "*", "ra": ra,
                        "dec": dec, "size_arcmin": None, "mag": round(mag, 2), "names": names, "note": None})
    LAST_SKIPPED["star"] = skipped
    return out


# ---------------------------------------------------------------- VizieR: Sharpless, LDN, Barnard
def _vizier_first_table(path):
    path = Path(path)
    if not path.exists():
        raise CatalogError(f"brak pliku: {path} (uruchom tools/astro/fetch_catalogs.py)")
    lines = [l for l in path.read_text(encoding="utf-8", errors="replace").split("\n") if not l.startswith("#")]
    while lines and not lines[0].strip():
        lines.pop(0)
    if len(lines) < 4 or "_RAJ2000" not in lines[0]:
        raise CatalogError(f"{path.name}: nieoczekiwany format (brak kolumn _RAJ2000/_DEJ2000)")
    hdr = lines[0].split("\t")
    rows = []
    for l in lines[3:]:
        if not l.strip():
            break  # koniec pierwszej tabeli
        rows.append(dict(zip(hdr, l.split("\t"))))
    return rows


def load_sh2(path):
    out, skipped = [], 0
    for r in _vizier_first_table(path):
        try:
            n = r["Sh2"].strip()
            out.append({"id": f"Sh2-{n}", "label": f"Sh2-{n}", "kind": "dso", "type": "HII",
                        "ra": float(r["_RAJ2000"]), "dec": float(r["_DEJ2000"]),
                        "size_arcmin": [_num(r["Diam"]), None] if _num(r["Diam"]) else None,
                        "names": [], "note": None, "mag": None})
        except (ValueError, KeyError):
            skipped += 1
    LAST_SKIPPED["sh2"] = skipped
    return out


def load_ldn_barnard(ldn_path, barnard_path):
    out, skipped = [], 0
    for r in _vizier_first_table(ldn_path):
        try:
            area = _num(r["Area"])
            size = round(2 * math.sqrt(area / math.pi) * 60, 1) if area else None  # średnica równoważna z pola
            n = r["LDN"].strip()
            out.append({"id": f"LDN {n}", "label": f"LDN {n}", "kind": "dso", "type": "DN",
                        "ra": float(r["_RAJ2000"]), "dec": float(r["_DEJ2000"]),
                        "size_arcmin": [size, None] if size else None, "names": [],
                        "note": f"opacity {r['Opacity'].strip()}; size derived from catalogue area", "mag": None})
        except (ValueError, KeyError):
            skipped += 1
    for r in _vizier_first_table(barnard_path):
        try:
            n = r["Barn"].strip()
            d = _num(r["Diam"])
            out.append({"id": f"B {n}", "label": f"B {n}", "kind": "dso", "type": "DN",
                        "ra": float(r["_RAJ2000"]), "dec": float(r["_DEJ2000"]),
                        "size_arcmin": [d, None] if d else None, "names": [], "note": None, "mag": None})
        except (ValueError, KeyError):
            skipped += 1
    LAST_SKIPPED["ldn"] = skipped
    return out


# ---------------------------------------------------------------- dedupe
def drop_stars_listed_as_dso(dso, stars, radius_arcsec=20.0):
    """Wpisy NGC/IC typu '*'/'**' pokrywające się z gwiazdą HYG (<= radius) są duplikatem gwiazdy."""
    if not dso or not stars:
        return dso, 0

    def vec(o):
        ra, de = np.radians([x["ra"] for x in o]), np.radians([x["dec"] for x in o])
        return np.c_[np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)]
    tree = cKDTree(vec(stars))
    lim = 2 * math.sin(math.radians(radius_arcsec / 3600) / 2)
    keep, dropped = [], 0
    d, _ = tree.query(vec(dso))
    for o, dist in zip(dso, d):
        if o.get("_weak") and dist <= lim:
            dropped += 1
        else:
            keep.append(o)
    return keep, dropped
