<p align="center">
  <a href="https://marvinbonazzo.github.io/wanna-kiss/"><img src="public/anteprima.jpg" alt="Wanna Kiss" width="820"></a>
</p>

<h2 align="center"><a href="https://marvinbonazzo.github.io/wanna-kiss/">▶ GIOCA ORA · PLAY NOW</a></h2>
<p align="center">Dal browser, su PC e telefono, senza installare niente · In your browser, on PC and phone, nothing to install</p>

[Italiano](#italiano) · [English](#english)

## Italiano

Un omino disegnato a pennarello corre a baciare la persona che ama. In mezzo ci sono camerieri, traslocatori e pianoforti verissimi. A ogni errore perde un vestito: quando resta nudo, ha perso.

![Una corsa nell'aeroporto medievale](docs/corsa.webp)

| | PC | Telefono |
|---|---|---|
| Cambiare corsia | A e D, oppure ← → | dito a sinistra o a destra |
| Saltare | spazio | dito in su |
| Scivolare, o tornare giù al volo | S, oppure ↓ | dito in giù |

- **Sei mondi e un bacio diverso per ognuno**, più la corsa infinita, che si apre dopo il primo bacio.
- **Scegli chi sei e chi vuoi baciare.** Tutte le coppie hanno le stesse scene.
- **Combo con nome proprio**: più rischi e più cambi mossa, più punti fai.
- **L'armadio** si riempie con i punti fatti correndo. Niente soldi veri, niente pubblicità.
- **Classifica mondiale**: a fine corsa scrivi un nickname e premi "Carica". Nessuna registrazione.
- **In italiano e in inglese**, voci e sottotitoli compresi.

![Il bacio alla fine del primo livello](docs/bacio.webp)

![Il menu, una corsa e l'armadio sul telefono](docs/telefono.webp)

### Sul proprio PC (Windows)

Scarica il repository e fai doppio clic su `GIOCA.bat`. Per giocare dal telefono sulla stessa rete Wi-Fi: `GIOCA-DAL-TELEFONO.bat`.

### Classifica e privacy

I punteggi stanno in archivi pubblici della rete [Nostr](https://nostr.com): il gioco non ha un server suo. Si pubblicano solo nickname, punteggio, combo, vestiti rimasti e i comandi premuti durante la corsa, che servono a rigiocarla e a scartare i punteggi inventati. Niente email, niente nomi veri. Dalle impostazioni si possono cancellare i propri punteggi.

### Per chi programma

```
npm ci
npm run dev         # gioco in sviluppo
npm run build       # sito statico in dist/
npm run verifica    # tutti i controlli
```

Three.js (WebGPU, con ripiego su WebGL2), TypeScript, Vite. Persone e oggetti nascono in Blender, musica e rumori da programmi in `strumenti/audio`, voci sintetiche da `strumenti/voci`. Le scelte sono spiegate in [DECISIONI.md](DECISIONI.md).

Modelli, suoni, caratteri e movimenti di altri autori: [CREDITI.md](CREDITI.md).

## English

A stick figure drawn in marker runs to kiss the one they love. In the way: very real waiters, movers and grand pianos. Every mistake costs a piece of clothing. Lose the last one and it's over.

| | PC | Phone |
|---|---|---|
| Change lane | A and D, or ← → | swipe left or right |
| Jump | space | swipe up |
| Slide, or dive back down | S, or ↓ | swipe down |

- **Six worlds, each with its own kiss**, plus an endless run that opens after the first one.
- **Pick who you are and who you want to kiss.** Every couple gets the same scenes.
- **Named combos**: take risks and mix your moves to score more.
- **The wardrobe** fills up with the points you earn running. No real money, no ads.
- **Worldwide leaderboard**: type a nickname at the end of a run and hit "Upload". No sign-up.
- **In English and Italian**, voices and subtitles included.

Scores live on public [Nostr](https://nostr.com) relays; the game has no server of its own. Only your nickname, score, combo, remaining clothes and the moves you made are published, so that anyone can replay the run and reject made-up scores. You can delete your scores from the settings.

To run it yourself: `npm ci`, then `npm run dev`. Third-party assets and their licences are listed in [CREDITI.md](CREDITI.md) (in Italian).
