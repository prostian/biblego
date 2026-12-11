#!/usr/bin/env bash
# Erzeugt die Kartendateien (FR-10, ADR 0001) im Ordner <ziel>.
#
#   scripts/karten.sh <stand> <ziel>
#
# <stand> ist die Protomaps-Tagesversion, z. B. 20261211. Alle Dateinamen enthalten
# den Stand, damit ein neuer Stand nie eine gespeicherte Datei überschreibt (ADR 0001, S-02).
# Läuft im Workflow .github/workflows/karten.yml unter Linux und braucht:
#   pmtiles   – protomaps/go-pmtiles
#   tile-join – felt/tippecanoe, weil pmtiles keine Ebenen filtern kann (#15)
#   GDAL      – gdal_translate, gdaladdo, ogr2ogr
# Quellen und Lizenzen: data/sources.json.
set -euo pipefail

stand=$1
ziel=$2
# West, Süd, Ost, Nord: Portugal bis Ostiran, Jemen bis zu den Alpen (ADR 0001, S-01)
west=-10 south=12 east=64 north=48
arbeit=$(mktemp -d)
mkdir -p "$ziel"

laden() { # <url> <datei> <sha256>
  curl -fsSL -o "$2" "$1"
  echo "$3  $2" | sha256sum -c -
}

# Basiskarte: OpenStreetMap über Protomaps, nur Land und Wasser, Zoom bis 9 (S-01).
pmtiles extract "https://build.protomaps.com/$stand.pmtiles" "$arbeit/voll.pmtiles" \
  --bbox="$west,$south,$east,$north" --maxzoom=9
tile-join --no-tile-size-limit -l earth -l water \
  -o "$ziel/basiskarte-$stand.pmtiles" "$arbeit/voll.pmtiles"

# Relief: Natural Earth Shaded Relief Basic 2.0.0, Auflösung bis Zoom 7.
# Gespeichert als Schwarz mit Deckkraft 255 − Grauwert: So wirkt die normale Überblendung
# mit der Deckkraft der Ebene wie die multiplikative Schummerung aus docs/design.md.
laden https://naciscdn.org/naturalearth/10m/raster/SR_HR.zip "$arbeit/sr.zip" \
  b2619fff2fc73c17152983c066adfaa25c4b626916b822bad2fae8bcd9be41a5
gdal_translate -projwin "$west" "$north" "$east" "$south" -b 1 -b 1 \
  -scale_1 0 255 0 0 -scale_2 0 255 255 0 -colorinterp gray,alpha \
  "/vsizip/$arbeit/sr.zip/SR_HR.tif" "$arbeit/relief.tif"
gdal_translate -of MBTILES -co TILE_FORMAT=WEBP -co ZOOM_LEVEL_STRATEGY=UPPER \
  "$arbeit/relief.tif" "$arbeit/relief.mbtiles"
gdaladdo -r average "$arbeit/relief.mbtiles"
pmtiles convert "$arbeit/relief.mbtiles" "$ziel/relief-$stand.pmtiles"

# Heutige Staatsgrenzen (ohne Küsten) und Ländernamen: Eurostat GISCO Countries 2024, 1:3 Mio. (FR-17).
gisco=https://gisco-services.ec.europa.eu/distribution/v2/countries/geojson
laden "$gisco/CNTR_BN_03M_2024_4326_INLAND.geojson" "$arbeit/grenzen.geojson" \
  afec9f7ad90536ba4684ca8d46aab3dfe78de974856ffe79e5e9b9f695ea8c89
laden "$gisco/CNTR_LB_2024_4326.geojson" "$arbeit/laender.geojson" \
  bc1a0f0964d3e4e7815e78ce052b50ed79c5e19b6ceb4e8cebadda18f6aacf61
ogr2ogr -clipsrc "$west" "$south" "$east" "$north" -lco COORDINATE_PRECISION=4 \
  "$ziel/grenzen-$stand.geojson" "$arbeit/grenzen.geojson"
# Nur der deutsche Name, nie der lokale (FR-17)
ogr2ogr -spat "$west" "$south" "$east" "$north" -select CNTR_ID,NAME_GERM \
  "$ziel/laender-$stand.geojson" "$arbeit/laender.geojson"

rm -r "$arbeit"
(cd "$ziel" && sha256sum -- * && ls -l)
