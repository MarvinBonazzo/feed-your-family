# Progressi

**Da leggere per primo se il lavoro riparte**, insieme a `DECISIONI.md`.

## Fatto
- [x] Preparazione (`PREPARAZIONE.md`, `PRONTO.md`).
- [x] Regole, simulazione a passo fisso, strade sempre superabili (`src/gioco`).
- [x] Omino a pennarello, vestiti, mondi di carta, persone e oggetti realistici (`src/vista`).
- [x] Schermate, armadio, sei livelli più corsa infinita, sei baci e la sconfitta.
- [x] Musica, rumori e voci nelle due lingue (`strumenti/audio`, `strumenti/voci`).
- [x] Classifica mondiale senza server (`src/classifica`, `src/arbitro`).
- [x] Prove delle regole (`test/unita`) e del gioco compilato (`test/gioco`), `npm run verifica`.
- [x] Avvio con doppio clic, pubblicazione, `README.md`, `CONSEGNA.md`, `CREDITI.md`.

## Come si riprende
```bash
source strumenti/ambiente.sh   # Node, Blender, Playwright e Python di questa cartella
npm run dev                    # gioco in sviluppo
npm run verifica               # tutti i controlli
```

| Per rifare | Comando |
|---|---|
| le persone | `strumenti/persone.sh`, poi `node strumenti/impacca_persone.mjs` |
| gli oggetti | `strumenti/oggetti.sh`, poi `node strumenti/impacca_cose.mjs` |
| le voci | `node strumenti/voci/testi.mjs`, `python strumenti/voci/genera.py tutto`, `python strumenti/voci/impacca.py` |
| la musica e i rumori | `python strumenti/audio/componi.py public/audio/musica`, `python strumenti/audio/effetti.py public/audio` |
| i crediti | `python strumenti/crediti.py` |
| l'arbitro, se cambiano le regole dei punti | `npm run arbitro` |
| le immagini | `node strumenti/immagini/scatta.mjs` |

I file di partenza pesanti stanno in `sorgenti_pesanti/`, fuori dal repository.
