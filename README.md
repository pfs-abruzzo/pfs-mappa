# Mappa PFS

Città: Pescara, Montesilvano, Chieti, Teramo e Francavilla.

Mappa web per i tecnici in campo: trova un PFS per codice e raggiungilo con Google Maps.

- **Cerca** un PFS anche con un codice parziale (`08e12`, `pe02 01w14`).
- **Filtra** per città o per gruppo.
- **Naviga**: apre il percorso in Google Maps, con il GPS del telefono.
- **Street View**: mostra la facciata o il palo prima di arrivare.
- **Strade / Satellite**: due sfondi a scelta.
- **Dove sono**: ordina i PFS dal più vicino.

Sul telefono: apri il link e scegli **Aggiungi a schermata Home**. Il sito comparirà come un'app.

## Da dove arrivano i dati

La fonte dei dati sono le mappe **Google My Maps** elencate in `mappe.json`.
Ogni notte GitHub scarica le mappe, rigenera i file in `data/` e aggiorna il sito da solo.

- Per **aggiornare subito**: vai su *Actions* → *Aggiorna dati da My Maps* → *Run workflow*.
- Per **aggiungere una città**: aggiungi una riga in `mappe.json` con il nome della città e l'id della mappa, cioè la parte dopo `mid=` nel link.
- Le mappe devono restare condivise come *chiunque abbia il link può visualizzare*.

## Struttura

| File | A cosa serve |
|---|---|
| `index.html` | La pagina, cioè la mappa, la ricerca e l'elenco |
| `data/punti.geojson` | I PFS: codice, città, stato, modello, fornitore, data |
| `data/aree.geojson` | Le aree di copertura, collegate ai PFS tramite il codice |
| `data/info.json` | Data dell'ultimo aggiornamento |
| `mappe.json` | Le mappe My Maps da cui leggere i dati |
| `strumenti/aggiorna_dati.py` | Lo script che scarica e converte le mappe |
| `.github/workflows/aggiorna-dati.yml` | L'aggiornamento automatico notturno |

I file GeoJSON si aprono direttamente anche in **QGIS**: trascinali nella finestra.

## Crediti

Sfondi: © OpenStreetMap, immagini satellitari © Esri. Libreria mappe: Leaflet.

## Conferme appuntamenti (`conferme/`)

Pagina separata dalla mappa: legge nel browser la schermata degli appuntamenti e prepara i messaggi WhatsApp.
Le foto e i dati dei clienti non vengono inviati né salvati in questo repository. La lettura usa Tesseract.js (licenza Apache 2.0), in `conferme/ocr/`.
