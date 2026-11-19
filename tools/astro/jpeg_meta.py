"""Bezstratne czyszczenie danych o położeniu z oryginalnych JPG przed publikacją kopii obok plików WebP.

Piksele (strumień JPEG), rozmiar pliku i pozostałe metadane (model, ekspozycja, czas...) zostają bez zmian. Czyszczone są:
  * blok GPS w EXIF (szerokość/długość/wysokość...): IFD GPS zostaje pusty, a wartości poza IFD są wyzerowane,
  * pole "lon_lat" w JSON-ie z Seestara (CameraOwnerName), jeśli występuje.
Nie wymaga Pillow.
"""
import re
import struct

_SIZE = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8}
_LONLAT = re.compile(rb'"lon_lat"\s*:\s*\[[^\]]*\]')


def _exif_segments(data):
    """(początek TIFF, koniec segmentu) dla segmentów APP1 z EXIF."""
    out, i = [], 2
    while i + 4 <= len(data) and data[i] == 0xFF:
        marker = data[i + 1]
        if marker == 0xDA or marker == 0xD9:  # początek danych obrazu
            break
        (ln,) = struct.unpack(">H", data[i + 2:i + 4])
        if marker == 0xE1 and data[i + 4:i + 10] == b"Exif\x00\x00":
            out.append((i + 10, i + 2 + ln))
        i += 2 + ln
    return out


def _gps_ifd(data, t0, end):
    """(endian, offset wpisu GPS w IFD0, offset IFD GPS) albo None."""
    e = "<" if data[t0:t0 + 2] == b"II" else ">"
    (ifd0,) = struct.unpack(e + "I", data[t0 + 4:t0 + 8])
    (n,) = struct.unpack(e + "H", data[t0 + ifd0:t0 + ifd0 + 2])
    for k in range(n):
        o = t0 + ifd0 + 2 + k * 12
        (tag,) = struct.unpack(e + "H", data[o:o + 2])
        if tag == 0x8825:
            (g,) = struct.unpack(e + "I", data[o + 8:o + 12])
            if t0 + g + 2 <= end:
                return e, o, g
    return None


def has_location(data):
    """True, jeśli plik zawiera współrzędne obserwatora (GPS lub lon_lat)."""
    for m in _LONLAT.finditer(data):  # wyzerowane [0,0] / [] nie jest lokalizacją
        if any(float(v) != 0 for v in re.findall(rb"-?\d+(?:\.\d+)?", m.group(0).split(b":", 1)[1])):
            return True
    for t0, end in _exif_segments(data):
        r = _gps_ifd(data, t0, end)
        if not r:
            continue
        e, _, g = r
        (n,) = struct.unpack(e + "H", data[t0 + g:t0 + g + 2])
        for k in range(n):
            (tag,) = struct.unpack(e + "H", data[t0 + g + 2 + k * 12:t0 + g + 4 + k * 12])
            if tag in (2, 4, 6):  # szerokość, długość, wysokość
                return True
    return False


def strip_location(data):
    """Zwraca kopię bez danych o położeniu (ta sama długość)."""
    b = bytearray(data)
    for t0, end in _exif_segments(b):
        r = _gps_ifd(b, t0, end)
        if not r:
            continue
        e, _, g = r
        (n,) = struct.unpack(e + "H", b[t0 + g:t0 + g + 2])
        for k in range(n):
            o = t0 + g + 2 + k * 12
            typ, cnt = struct.unpack(e + "HI", b[o + 2:o + 8])
            size = _SIZE.get(typ, 1) * cnt
            if size > 4:  # wartość poza IFD: wyzeruj
                (vo,) = struct.unpack(e + "I", b[o + 8:o + 12])
                if t0 + vo + size <= end:
                    b[t0 + vo:t0 + vo + size] = bytes(size)
            b[o:o + 12] = bytes(12)
        b[t0 + g:t0 + g + 2] = struct.pack(e + "H", 0)  # pusty IFD GPS
    m_all = list(_LONLAT.finditer(bytes(b)))
    for m in m_all:  # lon_lat -> [0,0] tej samej długości
        n_ = m.end() - m.start()
        rep = (b'"lon_lat":[0,0]' if n_ >= 15 else b'"lon_lat":[]').ljust(n_, b" ")
        assert len(rep) == n_
        b[m.start():m.end()] = rep
    return bytes(b)
