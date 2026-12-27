<p align="center">
  <a href="https://marvinbonazzo.github.io/feed-your-family/"><img src="public/anteprima.jpg" alt="Feed your Family" width="820"></a>
</p>

<h2 align="center"><a href="https://marvinbonazzo.github.io/feed-your-family/">▶ GIOCA ORA · PLAY NOW</a></h2>
<p align="center">Dal browser, su PC e telefono, senza installare niente · In your browser, on PC and phone, nothing to install</p>

[Italiano](#italiano) · [English](#english)

## Italiano

Un uccello disegnato con una V vola a casa con la cena nel becco. Il mondo è uno scarabocchio. I disastri no: nascono a pennarello e, quando ti arrivano addosso, sono veri.

![Un albero, un tricheco e una fontana di lava passano da scarabocchio a realtà](docs/trasformazione.webp)

| | PC | Telefono |
|---|---|---|
| Andare a sinistra o a destra | A e D, oppure ← → | dito a sinistra o a destra, senza mai staccarlo |

Non c'è altro da imparare. Vola da solo.

- **Sei mondi** (Terra, Mare, Vulcano, Ghiaccio, Cielo, Spazio), ognuno con la sua catastrofe finale e il suo nido, più il volo infinito.
- **24 calamità, 28 animali, 23 piante e rocce, 14 oggetti e 9 persone** molto serie, che non si fanno mai male.
- **Più schivi tardi, più vale.** 26 combo col loro nome e 12 acrobazie.
- **18 poteri** da scegliere in volo, tre gradi ciascuno, e 6 combinazioni da scoprire.
- **Tre piccoli da sfamare.** Se ti colpiscono perdi vermi: a casa mangia chi può.
- **81 accessori** da comprare con i punti. Niente soldi veri, niente pubblicità.
- **Classifica mondiale**: a fine volo scrivi un soprannome e premi "Carica". Nessuna registrazione.
- **In italiano e in inglese**, con una musica che cresce insieme alle combo.

![I sei mondi](docs/mondi.webp)

![Il nido alla fine del volo](docs/nido.webp)

![Il menu, un volo, la scelta di un potere e il negozio sul telefono](docs/telefono.webp)

### Sul proprio PC (Windows)

Scarica il repository e fai doppio clic su `GIOCA.bat`. Per giocare dal telefono sulla stessa rete Wi-Fi: `GIOCA-DAL-TELEFONO.bat`.

### Classifica e privacy

Si pubblicano solo soprannome, punti, vermi consegnati, combo più lunga e i comandi premuti durante il volo, che servono a rigiocarlo e a scartare i punteggi inventati. Niente email, niente nomi veri, niente indirizzi IP. I punteggi stanno negli archivi pubblici della rete [Nostr](https://nostr.com) e, se è acceso, in un piccolo server del gioco (`server/`). Dalla classifica si possono cancellare i propri punteggi.

### Per chi programma

```
npm ci
npm run dev         # gioco in sviluppo
npm run build       # sito statico in dist/
npm run verifica    # tutti i controlli
```

Three.js (WebGPU, con ripiego su WebGL2), TypeScript, Vite. Animali, persone e rocce passano da Blender (`strumenti/blender`), musica e rumori nascono da programmi (`strumenti/audio`). Le scelte sono spiegate in [DECISIONI.md](DECISIONI.md).

Modelli, suoni e caratteri di altri autori: [CREDITI.md](CREDITI.md).

## English

A bird drawn as a letter V is flying home with dinner in its beak. The world is a doodle. The disasters are not: they start out in marker pen and turn real just before they hit you.

| | PC | Phone |
|---|---|---|
| Move left or right | A and D, or ← → | slide your finger left or right, no need to lift it |

That's the whole manual. The bird does the flying.

- **Six worlds** (Earth, Sea, Volcano, Ice, Sky, Space), each with its own grand finale and its own nest, plus an endless flight.
- **24 disasters, 28 animals, 23 plants and rocks, 14 objects and 9 people**, all deadly serious and never hurt.
- **The later you dodge, the more it's worth.** 26 named combos and 12 stunts.
- **18 powers** to pick mid-flight, three levels each, and 6 fusions to find.
- **Three hungry chicks.** Every hit costs you worms, and at home there's only what you carried.
- **81 accessories** bought with points. No real money, no ads.
- **World leaderboard**: type a nickname after a flight and press "Upload". No sign-up.
- **In English and Italian**, with music that builds as your combo does.

### On your own PC (Windows)

Download the repository and double-click `GIOCA.bat`. To play on a phone on the same Wi-Fi, use `GIOCA-DAL-TELEFONO.bat`.

### Leaderboard and privacy

Only your nickname, score, worms delivered, longest combo and the keys pressed during the flight are published. The keys let the game replay each flight and throw out made-up scores. No email, no real names, no IP addresses. Scores live on public [Nostr](https://nostr.com) relays and, when it's switched on, on a small server of the game's own (`server/`). You can delete your scores from the leaderboard screen.

### For developers

`npm ci`, then `npm run dev`, `npm run build` or `npm run verifica` (every check). Built with Three.js (WebGPU, falling back to WebGL2), TypeScript and Vite. The notes in the repository are in Italian.

Models, sounds and fonts by other people: [CREDITI.md](CREDITI.md).
