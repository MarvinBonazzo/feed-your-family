# Progressi

**Da leggere per primo se il lavoro riparte**, insieme a `PIANO-V2.md` e `DECISIONI.md`. Comanda `PROMPT.md`.

## Fasi
- [x] 1. Piano, pulizia, prove nuove.
- [x] 2. Prototipo: uccello, due comandi, percorso, vermi, vita, nido.
- [x] 3. Livello campione Vulcano.
- [x] 4. Terra, Mare, Ghiaccio, Cielo, Spazio.
- [x] 5. Poteri, volo infinito, negozio, classifica, tutorial, menu.
- [ ] 6. Rifinitura, prestazioni, telefono, revisione con i voti, consegna. Fatto: verifica completa passata, gioco online, blocco alla partenza tolto, ostacoli raddoppiati (regole 2, classifica 2). Manca: terzo giro di voti (foto con `prove/v2/schiera.mjs`, `serie.mjs`, `gag.mjs`), poi `FINITO.md`.

## Come si riprende
```bash
source strumenti/ambiente.sh   # Node, Blender, browser e Python di questa cartella
npm run dev                    # gioco in sviluppo
npm test                       # prove delle regole
npm run verifica               # tutti i controlli, sul gioco compilato (una ventina di minuti)
```

| Per rifare | Comando |
|---|---|
| un modello | Blender con `strumenti/blender/cuoci.py`, poi `python strumenti/pelli.py nome`, poi `node strumenti/disegni.mjs nome` (serve `npm run dev -- --port 5199`) |
| fuoco, fumo, polvere, spruzzi | Blender con `strumenti/blender/fluidi.py`, poi `python strumenti/fluidi_atlante.py` |
| musica e rumori | `python strumenti/audio/componi.py`, `python strumenti/audio/effetti.py` |
| crediti | `python strumenti/crediti.py` |
| l'arbitro, se cambiano regole, livelli o generatore | alzare `MOTORE` in `src/arbitro/motore.ts`, poi `node strumenti/arbitro.mjs` |
| icona e anteprima | `node strumenti/copertina.mjs` |
| le immagini del README | `node strumenti/immagini.mjs` |

I file di partenza pesanti stanno in `sorgenti_pesanti/`, le foto di prova in `prove/`: tutti e due fuori dal repository.
