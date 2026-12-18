#!/usr/bin/env python3
"""Scarica le mappe Google My Maps elencate in mappe.json e rigenera i dati del sito.

Uso:  python3 strumenti/aggiorna_dati.py
Scrive data/punti.geojson, data/aree.geojson e data/info.json.
Usa solo la libreria standard di Python. Le mappe devono essere condivise
almeno come "chiunque abbia il link può visualizzare".
"""
import json
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
KML_URL = "https://www.google.com/maps/d/kml?mid={mid}&forcekml=1"
NS = {"k": "http://www.opengis.net/kml/2.2"}

# campi del layer punti -> nomi leggibili nel sito
CAMPI_PUNTI = {
    "constructi": "stato",
    "modello": "modello",
    "fornitore": "fornitore",
    "data_passa": "data_passaggio",
}


def scarica(mid):
    req = urllib.request.Request(KML_URL.format(mid=mid), headers={"User-Agent": "pfs-mappa/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def dati_estesi(pm):
    out = {}
    for d in pm.findall(".//k:ExtendedData/k:Data", NS):
        v = d.find("k:value", NS)
        out[d.get("name")] = (v.text or "").strip() if v is not None else ""
    return out


def coordinate(el):
    testo = el.find(".//k:coordinates", NS).text.strip().split()
    return [[round(float(c.split(",")[0]), 6), round(float(c.split(",")[1]), 6)] for c in testo]


def data_iso(s):
    # "2023/02/01" -> "2023-02-01"; le date segnaposto (1970, 2016/01/01) vengono scartate
    if not s or s.startswith("1970") or s == "2016/01/01":
        return ""
    return s.replace("/", "-")


def leggi_mappa(citta, kml):
    root = ET.fromstring(kml)
    punti, aree = [], []
    for pm in root.iter("{%s}Placemark" % NS["k"]):
        ext = dati_estesi(pm)
        nome = (pm.findtext("k:name", default="", namespaces=NS) or "").strip()
        if pm.find(".//k:Point", NS) is not None:
            lon, lat = coordinate(pm)[0]
            props = {"codice": nome, "citta": citta}
            for k, v in CAMPI_PUNTI.items():
                props[v] = data_iso(ext.get(k, "")) if v == "data_passaggio" else ext.get(k, "")
            punti.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]}, "properties": props})
        elif pm.find(".//k:Polygon", NS) is not None:
            anello = coordinate(pm.find(".//k:Polygon/k:outerBoundaryIs", NS))
            codice = ext.get("ebw_nome") or nome
            aree.append({"type": "Feature", "geometry": {"type": "Polygon", "coordinates": [anello]},
                         "properties": {"codice": codice, "citta": citta, "stato_area": ext.get("stato_prev", "")}})
    return punti, aree


def scrivi(nome, feats):
    (RADICE / "data" / nome).write_text(
        json.dumps({"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8")


def main():
    conf = json.loads((RADICE / "mappe.json").read_text(encoding="utf-8"))
    tutti_p, tutte_a, riepilogo = [], [], []
    for m in conf["mappe"]:
        p, a = leggi_mappa(m["citta"], scarica(m["mid"]))
        print(f"{m['citta']}: {len(p)} PFS, {len(a)} aree")
        if not p:
            sys.exit(f"ERRORE: nessun PFS letto da {m['citta']}. La mappa è condivisa con il link? Dati non modificati.")
        tutti_p += p
        tutte_a += a
        riepilogo.append({"citta": m["citta"], "pfs": len(p), "aree": len(a)})
    tutti_p.sort(key=lambda f: f["properties"]["codice"])
    scrivi("punti.geojson", tutti_p)
    scrivi("aree.geojson", tutte_a)
    (RADICE / "data" / "info.json").write_text(json.dumps({
        "aggiornato": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "mappe": riepilogo}, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
