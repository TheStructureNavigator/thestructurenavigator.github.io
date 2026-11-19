"""Kompozycje zdjęć bez astrometrii (np. fazy Księżyca): składanie kadrów i faza Księżyca.

Wejście (photos.json, wpis z "composition"):
  source_dir, tile (bok kadru w px), center [x, y] (domyślny środek tarczy), gap, columns,
  items: [{file, label{en,pl}, utc?, center?, frames?, exposure_s?}]

Z `utc` (moment wykonania zdjęcia) liczona jest data; dla `"body": "moon"` także oświetlenie tarczy (efemeryda astropy,
bez sieci). Opcjonalne `focal_length_mm` na poziomie kompozycji jest tylko przepisywane.
`frames` i `exposure_s` są opcjonalne i tylko przepisywane, jeśli podasz je w manifeście (nic nie jest zgadywane
z innych plików). Żadne dane o położeniu obserwatora nie są odczytywane.
"""
import math
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np


# ---------------------------------------------------------------- faza Księżyca
def moon_phase(utc):
    """(oświetlenie 0-100 %, czy przybywa) dla momentu UTC ('YYYY-MM-DDTHH:MM:SS')."""
    from astropy.coordinates import GeocentricTrueEcliptic, get_body, get_sun, solar_system_ephemeris
    from astropy.time import Time
    with solar_system_ephemeris.set("builtin"):
        t = Time(utc, scale="utc")
        moon, sun = get_body("moon", t), get_sun(t)
    el = sun.separation(moon)
    i = math.atan2(sun.distance.value * math.sin(el.rad), moon.distance.value - sun.distance.value * math.cos(el.rad))
    k = (1 + math.cos(i)) / 2
    lm = moon.transform_to(GeocentricTrueEcliptic(equinox=t)).lon.deg
    ls = sun.transform_to(GeocentricTrueEcliptic(equinox=t)).lon.deg
    return 100 * k, ((lm - ls) % 360) < 180


def _parse_utc(s):
    return datetime.fromisoformat(s.replace("Z", "")).replace(tzinfo=timezone.utc)


# ---------------------------------------------------------------- składanie
def crop_square(img, cx, cy, size):
    h, w = img.shape[:2]
    out = np.zeros((size, size, 3), img.dtype)
    x0, y0 = int(cx - size / 2), int(cy - size / 2)
    sx0, sy0, sx1, sy1 = max(x0, 0), max(y0, 0), min(x0 + size, w), min(y0 + size, h)
    if sx1 > sx0 and sy1 > sy0:
        out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = img[sy0:sy1, sx0:sx1]
    return out


def build(comp, warn):
    """Zwraca (podgląd BGR, lista kafelków, meta). Każdy kafelek ma pole "_crop" (osobny kadr BGR do opublikowania);
    sklejony podgląd służy tylko raportowi. `warn(msg)` zgłasza ostrzeżenia bez zatrzymywania."""
    src = Path(comp["source_dir"])
    size = int(comp.get("tile", 1300))
    gap = int(comp.get("gap", 8))
    items = comp["items"]
    cols = int(comp.get("columns") or math.ceil(math.sqrt(len(items))))
    rows = math.ceil(len(items) / cols)
    W, H = cols * size + (cols - 1) * gap, rows * size + (rows - 1) * gap
    canvas = np.full((H, W, 3), 22, np.uint8)
    tiles = []
    for n, it in enumerate(items):
        img = cv2.imread(str(src / it["file"]), cv2.IMREAD_COLOR)
        if img is None:
            raise SystemExit(f"BŁĄD: nie można odczytać {src / it['file']}")
        cx, cy = it.get("center") or comp["center"]
        r, c = divmod(n, cols)
        x, y = c * (size + gap), r * (size + gap)
        crop = crop_square(img, cx, cy, size)
        canvas[y:y + size, x:x + size] = crop
        t = {"x": round(x / W, 5), "y": round(y / H, 5), "w": round(size / W, 5), "h": round(size / H, 5),
             "label": it["label"], "file": it["file"], "_crop": crop}
        for k in ("frames", "exposure_s"):  # tylko jeśli podane w manifeście
            if it.get(k) is not None:
                t[k] = it[k]
        if it.get("utc"):
            t["utc"] = _parse_utc(it["utc"]).strftime("%Y-%m-%dT%H:%M:%SZ")
            t["date"] = t["utc"][:10]
            if comp.get("body") == "moon":
                k_, waxing = moon_phase(t["utc"][:-1])
                t["illumination"], t["waxing"] = int(round(k_)), bool(waxing)
        else:
            warn(f"{it['file']}: brak \"utc\" - bez daty i fazy Księżyca")
        tiles.append(t)
    return canvas, tiles, {"width": W, "height": H, "focal_mm": comp.get("focal_length_mm")}
