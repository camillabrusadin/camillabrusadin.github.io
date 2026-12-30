# Portfolio di Camilla Brusadin

Sito statico HTML, CSS e JavaScript, utilizzabile anche con GitHub Pages.

## Struttura

- `projects.js` contiene titoli, descrizioni e informazioni dei progetti.
- `galleries.js` definisce ordine e raggruppamento dei contenuti nelle gallerie.
- `script.js` gestisce la navigazione della home e dell’indice.
- `project-page.js` costruisce le pagine dei progetti.
- `images/` conserva i file originali e `media/` contiene le versioni per il web.
- I file `*-manifest.js` collegano gli originali alle versioni ottimizzate.

## Aggiornare i contenuti

Modifica i dati in `projects.js` e l’ordine dei file in `galleries.js`. Per aggiungere o sostituire immagini e video, salva gli originali in `images/`, poi rigenera i file ottimizzati con Python 3, Pillow e `ffmpeg` disponibile nel `PATH`.

```sh
python3 -m pip install Pillow
python3 tools/optimize-media.py
```

Lo script riutilizza i file ottimizzati già aggiornati. I video sono esportati senza audio perché nelle gallerie vengono riprodotti in modalità silenziosa. Gli originali rimangono disponibili nel repository.

## Anteprima locale

```sh
python3 -m http.server 8000
```

Apri `http://localhost:8000`. Con la pubblicazione GitHub Pages basata su Jekyll, `_config.yml` esclude gli originali e gli strumenti dal sito pubblicato.
