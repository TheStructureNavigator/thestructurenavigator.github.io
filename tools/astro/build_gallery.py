#!/usr/bin/env python
"""Lokalny pipeline galerii astrofotografii (nic z tego nie trafia do przeglądarki).

FITS (nagłówek WCS + gwiazdy) + JPG + katalog OpenNGC
  -> walidacja zgodności FITS/JPG na gwiazdach
  -> RA/Dec obiektów -> piksele JPG -> ułamki szerokości/wysokości
  -> portfolio/astro/data/gallery.json + zoptymalizowane WebP
  -> tools/astro/report/<id>/ (validation.json, overlay, kadry kontrolne)

Użycie:  python tools/astro/build_gallery.py [--gaia] [--only ID]
  --gaia   dodatkowa, opcjonalna kontrola WCS względem Gaia DR3 (wymaga sieci; wynik w cache)
Wymagane: numpy, scipy, astropy, opencv-python.  Opcjonalnie: requests (tylko z --gaia).
"""
import argparse, csv, io, json, re, sys
from pathlib import Path

import cv2
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy.wcs.utils import proj_plane_pixel_scales
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(__file__).resolve().parent
OUT = ROOT / "portfolio" / "astro"
REPORT = TOOLS / "report"
CACHE = TOOLS / "cache"

# Progi akceptacji (w pikselach pełnej rozdzielczości JPG)
MIN_MATCHED = 300
MIN_MATCH_FRACTION = 0.30
MAX_RMS_PX = 1.5
MAX_P95_PX = 3.0
GAIA_MIN_FRACTION = 0.60
GAIA_MAX_MEDIAN_PX = 2.0

WEBP = {"thumb": (640, 78), "view": (2200, 82), "zoom": (4400, 80)}  # (dłuższy bok, jakość)


# ---------------------------------------------------------------- katalog OpenNGC
def hms(s):
    h, m, sec = (float(x) for x in s.split(":"))
    return 15.0 * (h + m / 60 + sec / 3600)


def dms(s):
    sign = -1.0 if s.strip().startswith("-") else 1.0
    d, m, sec = (abs(float(x)) for x in s.replace("+", "").replace("-", "").split(":"))
    return sign * (d + m / 60 + sec / 3600)


def pretty_name(name):
    m = re.match(r"^(NGC|IC|M)0*(\d+)(\w*)$", name)
    return f"{m.group(1)} {m.group(2)}{m.group(3)}" if m else name


def load_catalog(path, names):
    rows = {}
    with open(path, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f, delimiter=";"):
            if r["Name"] in names:
                rows[r["Name"]] = r
    missing = [n for n in names if n not in rows]
    if missing:
        sys.exit(f"Brak w katalogu OpenNGC: {missing}")
    return rows


# ---------------------------------------------------------------- gwiazdy
def detect_stars(img, n=4000, k=8.0):
    """Wysokoprzepustowy filtr + maksima lokalne + centroid. Zwraca (N,2) x,y (0-based)."""
    img = img.astype(np.float32)
    b = cv2.GaussianBlur(img, (0, 0), 2.0) - cv2.GaussianBlur(img, (0, 0), 12.0)
    sig = 1.4826 * np.median(np.abs(b - np.median(b)))
    pk = (b == maximum_filter(b, size=13)) & (b > k * sig)
    ys, xs = np.nonzero(pk)
    h, w = img.shape
    keep = (xs > 4) & (xs < w - 5) & (ys > 4) & (ys < h - 5)
    xs, ys = xs[keep], ys[keep]
    order = np.argsort(b[ys, xs])[::-1][:n]
    xs, ys = xs[order], ys[order]
    out = []
    for x, y in zip(xs, ys):
        win = np.clip(b[y - 2:y + 3, x - 2:x + 3], 0, None)
        s = win.sum()
        if s <= 0:
            continue
        gx, gy = np.meshgrid(np.arange(-2, 3), np.arange(-2, 3))
        out.append((x + (win * gx).sum() / s, y + (win * gy).sum() / s))
    return np.array(out)


def match(a, b, tol):
    """Wzajemni najbliżsi sąsiedzi a->b w promieniu tol. Zwraca indeksy (ia, ib)."""
    ta, tb = cKDTree(a), cKDTree(b)
    d, j = tb.query(a, distance_upper_bound=tol)
    ok = np.isfinite(d)
    ia = np.nonzero(ok)[0]
    ib = j[ok]
    back = ta.query(b[ib])[1]
    m = back == ia
    return ia[m], ib[m]


def fit_affine(src, dst):
    A = np.c_[src, np.ones(len(src))]
    M, *_ = np.linalg.lstsq(A, dst, rcond=None)
    return M  # (3,2): dst = [x y 1] @ M


def apply_affine(M, p):
    p = np.atleast_2d(p)
    return np.c_[p, np.ones(len(p))] @ M


def validate_fits_vs_jpg(fits_stars, jpg_stars, fits_shape, jpg_shape):
    """Dopasowanie gwiazd FITS->JPG. Testuje 4 orientacje (id, flipY, flipX, rot180) z ewentualną
    jednorodną zmianą skali; wynik to dopasowana transformacja afiniczna FITS->JPG i jej reszty."""
    fh, fw = fits_shape
    jh, jw = jpg_shape
    scale = jw / fw
    if abs(jh / fh - scale) > 0.01:
        return {"status": "failed", "reason": f"proporcje JPG {jw}x{jh} nie pasują do FITS {fw}x{fh} "
                                              "(kadrowanie/obrót nieobsługiwane)"}, None
    cands = {}
    for name, (sx, sy) in {"identity": (1, 1), "flip_y": (1, -1), "flip_x": (-1, 1), "rot180": (-1, -1)}.items():
        p = fits_stars.copy()
        if sx < 0:
            p[:, 0] = fw - 1 - p[:, 0]
        if sy < 0:
            p[:, 1] = fh - 1 - p[:, 1]
        p *= scale
        ia, ib = match(p, jpg_stars, tol=6.0)
        cands[name] = (len(ia), p, ia, ib)
    best = max(cands, key=lambda k: cands[k][0])
    n0, p, ia, ib = cands[best]
    info = {"candidates_matched": {k: v[0] for k, v in cands.items()}, "orientation": best}
    if n0 < 20:
        info.update(status="failed", reason="brak spójnego dopasowania gwiazd w żadnej orientacji")
        return info, None
    M = None
    for tol in (6.0, 3.0, 2.0):
        M = fit_affine(p[ia], jpg_stars[ib])
        ia, ib = match(apply_affine(M, p), jpg_stars, tol=tol)
    M = fit_affine(p[ia], jpg_stars[ib])
    res = np.linalg.norm(apply_affine(M, p[ia]) - jpg_stars[ib], axis=1)
    n_ref = min(len(fits_stars), len(jpg_stars))
    frac = len(ia) / max(n_ref, 1)
    info.update(
        stars_fits=len(fits_stars), stars_jpg=len(jpg_stars), matched=int(len(ia)),
        match_fraction=round(float(frac), 3), rms_px=round(float(np.sqrt((res ** 2).mean())), 3),
        median_px=round(float(np.median(res)), 3), p95_px=round(float(np.percentile(res, 95)), 3),
        affine_linear=[[round(float(M[0, 0]), 6), round(float(M[1, 0]), 6)],
                       [round(float(M[0, 1]), 6), round(float(M[1, 1]), 6)]],
        affine_shift_px=[round(float(M[2, 0]), 2), round(float(M[2, 1]), 2)],
        scale_fits_to_jpg=round(float(scale), 6),
    )
    reasons = []
    if len(ia) < MIN_MATCHED:
        reasons.append(f"za mało dopasowań ({len(ia)} < {MIN_MATCHED})")
    if frac < MIN_MATCH_FRACTION:
        reasons.append(f"niski udział dopasowań ({frac:.2f} < {MIN_MATCH_FRACTION})")
    if info["rms_px"] > MAX_RMS_PX or info["p95_px"] > MAX_P95_PX:
        reasons.append(f"zbyt duże reszty (rms {info['rms_px']} px, p95 {info['p95_px']} px)")
    info["status"] = "ok" if not reasons else "failed"
    if reasons:
        info["reason"] = "; ".join(reasons)

    def to_jpg(xy_fits):  # FITS 0-based (x,y) -> JPG 0-based
        q = np.atleast_2d(np.asarray(xy_fits, float)).copy()
        if best in ("flip_x", "rot180"):
            q[:, 0] = fw - 1 - q[:, 0]
        if best in ("flip_y", "rot180"):
            q[:, 1] = fh - 1 - q[:, 1]
        return apply_affine(M, q * scale)

    return info, to_jpg


def wcs_sanity(hdr, w):
    problems = []
    ct = [hdr.get("CTYPE1", ""), hdr.get("CTYPE2", "")]
    if not (ct[0].startswith("RA---TAN") and ct[1].startswith("DEC--TAN")):
        problems.append(f"nieobsługiwana projekcja {ct}")
    if not w.wcs.has_cd() and not w.wcs.has_pc():
        problems.append("brak macierzy PC/CD")
    sc = proj_plane_pixel_scales(w) * 3600
    if not (0.05 < sc.mean() < 60):
        problems.append(f"nierealna skala {sc.mean():.3f}\"/px")
    if abs(sc[0] / sc[1] - 1) > 0.05:
        problems.append("skala X/Y różni się >5%")
    if not (0 <= w.wcs.crval[0] <= 360 and -90 <= w.wcs.crval[1] <= 90):
        problems.append("CRVAL poza zakresem")
    return problems, sc


def gaia_check(w, to_jpg, jpg_stars, shape, epoch, cache_file):
    """Opcjonalna niezależna kontrola WCS na gwiazdach Gaia DR3 (G<10.5)."""
    h, w_px = shape
    rows = None
    if cache_file.exists():
        rows = list(csv.DictReader(open(cache_file, encoding="utf-8")))
    else:
        try:
            import requests
            c = w.pixel_to_world_values(w_px / 2, h / 2)
            rad = float(np.hypot(w_px, h) / 2 * proj_plane_pixel_scales(w).mean() * 1.05)
            q = ("SELECT source_id,ra,dec,pmra,pmdec,phot_g_mean_mag FROM gaiadr3.gaia_source WHERE "
                 f"1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',{c[0]},{c[1]},{rad})) AND phot_g_mean_mag<10.5")
            r = requests.post("https://gea.esac.esa.int/tap-server/tap/sync", timeout=120,
                              data={"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "csv", "QUERY": q})
            r.raise_for_status()
            CACHE.mkdir(exist_ok=True)
            cache_file.write_text(r.text, encoding="utf-8")
            rows = list(csv.DictReader(io.StringIO(r.text)))
        except Exception as e:  # sieć jest opcjonalna
            return {"status": "skipped", "reason": f"Gaia niedostępna: {type(e).__name__}"}
    ra = np.array([float(r["ra"]) for r in rows])
    de = np.array([float(r["dec"]) for r in rows])
    dt = epoch - 2016.0
    pmra = np.array([float(r["pmra"] or 0) for r in rows])
    pmde = np.array([float(r["pmdec"] or 0) for r in rows])
    ra = ra + pmra / np.cos(np.radians(de)) * dt / 3.6e6
    de = de + pmde * dt / 3.6e6
    fx, fy = w.all_world2pix(ra, de, 0)
    p = to_jpg(np.c_[fx, fy])
    jh, jw = shape
    inside = (p[:, 0] > 20) & (p[:, 0] < jw - 20) & (p[:, 1] > 20) & (p[:, 1] < jh - 20)
    d, _ = cKDTree(jpg_stars).query(p[inside])
    frac, med = float(np.mean(d < 3)), float(np.median(d))
    ok = frac >= GAIA_MIN_FRACTION and med <= GAIA_MAX_MEDIAN_PX
    out = {"status": "ok" if ok else "failed", "stars_in_field": int(inside.sum()),
           "fraction_within_3px": round(frac, 3), "median_px": round(med, 3)}
    if not ok:
        out["reason"] = "WCS niezgodny z gwiazdami Gaia"
    return out


# ---------------------------------------------------------------- obrazy
def save_webp(img, long_side, quality, path):
    h, w = img.shape[:2]
    s = long_side / max(h, w)
    if s < 1:
        img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), img, [cv2.IMWRITE_WEBP_QUALITY, quality])
    return {"src": path.relative_to(OUT).as_posix(), "w": img.shape[1], "h": img.shape[0],
            "kb": round(path.stat().st_size / 1024)}


def draw_report(jpg, markers_px, stars_px, path):
    s = 1100 / jpg.shape[0]
    im = cv2.resize(jpg, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    for label, (x, y) in markers_px:
        c = (int(x * s), int(y * s))
        cv2.circle(im, c, 14, (255, 220, 120), 1, cv2.LINE_AA)
        cv2.putText(im, label, (c[0] + 18, c[1] + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 220, 120), 1, cv2.LINE_AA)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), im, [cv2.IMWRITE_JPEG_QUALITY, 88])


def crop_report(jpg, label, x, y, path, half=150):
    x, y = int(round(x)), int(round(y))
    h, w = jpg.shape[:2]
    c = jpg[max(y - half, 0):min(y + half, h), max(x - half, 0):min(x + half, w)]
    c = cv2.resize(c, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    cy, cx = (y - max(y - half, 0)) * 3, (x - max(x - half, 0)) * 3
    cv2.drawMarker(c, (cx, cy), (0, 255, 255), cv2.MARKER_CROSS, 40, 1)
    cv2.putText(c, label, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(str(path), c, [cv2.IMWRITE_JPEG_QUALITY, 90])


# ---------------------------------------------------------------- główny przebieg
def process(photo, source_dir, catalog_path, use_gaia):
    pid = photo["id"]
    rep = REPORT / pid
    rep.mkdir(parents=True, exist_ok=True)
    fits_path, jpg_path = source_dir / photo["fits"], source_dir / photo["jpg"]
    print(f"[{pid}] FITS {fits_path.name}, JPG {jpg_path.name}")

    jpg = cv2.imread(str(jpg_path), cv2.IMREAD_COLOR)
    if jpg is None:
        sys.exit(f"Nie można odczytać {jpg_path}")
    jh, jw = jpg.shape[:2]

    with fits.open(fits_path, memmap=True) as hl:
        hdr = hl[0].header
        data = np.asarray(hl[0].data, dtype=np.float32)
    lum = data.mean(axis=0) if data.ndim == 3 else data
    del data
    fh, fw = lum.shape

    w = WCS(hdr, naxis=2)
    problems, scale_as = wcs_sanity(hdr, w)
    val = {"wcs_problems": problems, "pixel_scale_arcsec": [round(float(x), 4) for x in scale_as],
           "plate_solved_flag": hdr.get("PLTSOLVD"), "ctype": [hdr.get("CTYPE1"), hdr.get("CTYPE2")],
           "sip": "SIP" in str(hdr.get("CTYPE1", ""))}

    markers, to_jpg = None, None
    if problems:
        val.update(status="failed", reason="WCS: " + "; ".join(problems))
    else:
        print("  wykrywanie gwiazd…")
        fs = detect_stars(lum)
        js = detect_stars(cv2.cvtColor(jpg, cv2.COLOR_BGR2GRAY))
        del lum
        match_info, to_jpg = validate_fits_vs_jpg(fs, js, (fh, fw), (jh, jw))
        val.update(match_info)
        print(f"  dopasowanie FITS<->JPG: {match_info.get('status')} "
              f"matched={match_info.get('matched')} rms={match_info.get('rms_px')} p95={match_info.get('p95_px')}")
        if val["status"] == "ok" and use_gaia:
            epoch = float(str(hdr.get("DATE-OBS", "2016"))[:4]) + 0.5
            g = gaia_check(w, to_jpg, js, (jh, jw), epoch, CACHE / f"{pid}_gaia.csv")
            val["gaia_check"] = g
            print(f"  kontrola Gaia: {g}")
            if g["status"] == "failed":
                val.update(status="failed", reason=g["reason"])

    # --- obiekty
    cat = load_catalog(catalog_path, photo["objects"])
    targets = []
    for oid in photo["objects"]:
        r = cat[oid]
        targets.append({
            "id": oid, "label": pretty_name(oid), "kind": "dso", "type": r["Type"],
            "ra": hms(r["RA"]), "dec": dms(r["Dec"]), "const": r["Const"],
            "size_arcmin": [float(r["MajAx"]) if r["MajAx"] else None, float(r["MinAx"]) if r["MinAx"] else None],
            "names": [n for n in r["Common names"].split(",") if n],
            "note": r["OpenNGC notes"] or None, "source": "OpenNGC",
        })
    for s in photo.get("stars", []):
        targets.append({"id": s["label"], "label": s["label"], "kind": "star", "type": "*", "ra": s["ra"],
                        "dec": s["dec"], "mag": s.get("mag"), "source": s["source"]})

    skipped, report_pts = [], []
    if val["status"] == "ok":
        markers = []
        for t in targets:
            fx, fy = w.all_world2pix(t["ra"], t["dec"], 0)
            x, y = to_jpg([fx, fy])[0]
            if not (0 <= x < jw and 0 <= y < jh):
                skipped.append({"id": t["id"], "reason": "poza kadrem", "xy": [round(float(x)), round(float(y))]})
                continue
            m = {k: v for k, v in t.items() if k not in ("ra", "dec")}
            m.update(ra=round(t["ra"], 5), dec=round(t["dec"], 5),
                     x=round(float((x + 0.5) / jw), 5), y=round(float((y + 0.5) / jh), 5))
            markers.append(m)
            report_pts.append((t["label"], (float(x), float(y))))
            print(f"  {t['label']:10s} px=({x:7.1f},{y:7.1f})")
            if t["kind"] == "star":
                crop_report(jpg, t["label"], x, y, rep / f"crop_{t['id'].replace(' ', '')}.jpg")
        draw_report(jpg, report_pts, [], rep / "overlay.jpg")
    val["skipped_objects"] = skipped
    (rep / "validation.json").write_text(json.dumps(val, indent=2, ensure_ascii=False), encoding="utf-8")

    # --- obrazy WebP
    imgs = {k: save_webp(jpg, ls, q, OUT / "img" / pid / f"{k}.webp") for k, (ls, q) in WEBP.items()}
    for k, v in imgs.items():
        print(f"  {k}: {v['w']}x{v['h']}  {v['kb']} KB")

    fov = [round(float(fw * scale_as[0] / 3600), 2), round(float(fh * scale_as[1] / 3600), 2)]
    return {
        "id": pid, "title": photo["title"], "description": photo["description"],
        "equipment": photo.get("equipment"), "width": jw, "height": jh,
        "scale_arcsec_px": round(float(scale_as.mean()), 2), "fov_deg": fov,
        "focal_length_mm": hdr.get("FOCALLEN"),
        "images": imgs,
        "validation": {k: val.get(k) for k in ("status", "reason", "matched", "rms_px") if val.get(k) is not None},
        "markers": markers,
    }


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--gaia", action="store_true")
    ap.add_argument("--only")
    a = ap.parse_args()
    cfg = json.loads((TOOLS / "photos.json").read_text(encoding="utf-8"))
    src = Path(cfg["source_dir"])
    photos = [p for p in cfg["photos"] if not a.only or p["id"] == a.only]
    result = [process(p, src, src / cfg["catalog"], a.gaia) for p in photos]
    out = OUT / "data" / "gallery.json"
    if a.only and out.exists():  # --only: podmień tylko wybrany wpis, resztę zostaw
        done = {r["id"] for r in result}
        old = json.loads(out.read_text(encoding="utf-8"))["photos"]
        result = [r for r in old if r["id"] not in done] + result
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"version": 1, "photos": result}, ensure_ascii=False, separators=(",", ":")),
                   encoding="utf-8")
    print(f"zapisano {out.relative_to(ROOT)} ({out.stat().st_size} B)")


if __name__ == "__main__":
    main()
