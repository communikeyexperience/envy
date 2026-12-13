# ENVY

Apri `index.html` in Chrome per vedere il sito in locale. Tieni accanto le cartelle `assets`, `css` e `js`. La preview funziona anche aprendo il file direttamente, senza un server locale.

## Dove intervenire

- `data/catalogo.json` contiene palloni, prezzi di esempio, schede, foto, storie e crediti di Envy Times, prossimi pezzi, accessori e FAQ. La homepage mostra gli accessori con `featured: true`.
- `index.html` contiene la struttura della homepage, le sezioni, i dialoghi e i testi statici. I blocchi delimitati da `catalogo:…` vengono aggiornati dal build.
- `css/` contiene gli stili della pagina, dell’apertura 3D e delle sezioni editoriali.
- `js/` contiene il selettore dell’apertura, il configuratore, le interazioni degli accessori, le schede, il carrello demo e la scena WebGL. La richiesta di render e la lista d’attesa sono simulazioni locali. `js/textures.js` è generato dal build.
- `assets/` contiene le immagini usate nella pagina e nelle schede.

## Aggiornare il catalogo

Modifica `data/catalogo.json`, poi esegui dalla cartella del progetto con Node.js 22 o successivo.

```sh
node scripts/build.mjs
node scripts/build.mjs --check
```

Il primo comando aggiorna le parti dell’HTML provenienti dal catalogo e rigenera le texture dai WebP locali. Il secondo verifica che HTML e texture corrispondano al catalogo. Dopo il build, ricarica `index.html`.

Per sostituire l’immagine di un pallone in apertura, aggiorna `hero.image` e, se il ritaglio è diverso, `hero.projection`. Per sostituire le foto nella scheda, aggiorna `gallery`. I prezzi dei palloni sono di esempio. Fatti storici, didascalie e crediti di Envy Times restano da verificare prima della pubblicazione.
