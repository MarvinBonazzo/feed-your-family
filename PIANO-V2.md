# Piano della versione 2: Feed your Family

`PROMPT.md` comanda. Qui c'è come si fa. Il gioco com'era prima è nel tag `versione-1`, che non si tocca.

## Cosa si tiene
| Dalla versione 1 | Come si riusa |
|---|---|
| Three.js `webgpu` + TSL, Vite, TypeScript, `Palco` | uguale: WebGPU con ripiego WebGL2, qualità automatica |
| Simulazione a passo fisso, seme, registrazione dei comandi | stessa idea, regole nuove (`src/gioco`) |
| `Penna` e `Foglio` | disegnano sfondi, uccello, vermi, negozio, logo |
| Classifica: chiavi, nickname, filtro, arbitro che rigioca la partita | classifiche nuove; quelle vecchie restano dove sono e non si mostrano |
| Persone e oggetti realistici | trascinati dalle calamità, solo i migliori |
| Menu, HUD, stile, salvataggi, `.bat`, prove | riscritti sopra la stessa struttura |

## Cosa si elimina
Stickman, bacio, scelta del sesso, vestiti, nudità, salto, scivolata, voci e strumenti vocali, i sei mondi vecchi, tutorial e testi vecchi, asset non usati.

## Come funziona
- **Spazio del percorso**: tutto vive in tre numeri: `x` di lato, `y` in alto, `s` lungo il percorso. La simulazione conosce solo questi. Il percorso (`src/gioco/tracciato.ts`) è una linea nello spazio con una terna di assi a ogni metro: curva, scende, sale, si avvita.
- **Il mondo gira attorno all'uccello**: a ogni fotogramma i prossimi 250 metri si scrivono in una piccola texture nel riferimento dell'uccello, e la scheda video ci piega sopra terreno, vermi ed effetti (`src/vista/via.ts`). Animali e oggetti prendono da lì posizione e rotazione. Luce e gravità restano ferme, i numeri non diventano mai grandi.
- **Il cielo** insegue l'orientamento con ritardo: curve, picchiate e avvitamenti si vedono.
- **Ostacoli**: tutto è funzione di `s`, mai del tempo: l'incontro avviene sempre nel punto deciso. Famiglie: calamità, animali, natura, persone, oggetti. Modi: fisso, attraversa, carica, a tempo, gruppo con varco.
- **Dal disegno alla realtà** (`src/vista/trasforma.ts`): `vita` da 0 a 1 in funzione di `s`. Un cartoncino disegnato a mano dal profilo del modello; il modello schiacciato dietro con lo stesso disegno proiettato sopra; si gonfia, trema, le linee si strappano e sotto c'è la materia vera. Finisce almeno 0,9 secondi prima dell'impatto. Ogni calamità ha il suo modo.
- **Calamità**: pochi motori usati in tanti modi: sequenze di simulazioni (fuoco, cenere, polvere, neve, spruzzi), liquidi, vortici, crepe, massi, fulmini, getti.
- **Poteri**: dentro la simulazione, così la partita si può rigiocare per la classifica.
- **Classifica**: Cloudflare Workers con D1 come chiede `PROMPT.md`, un solo file di configurazione. Finché l'indirizzo del server manca o non risponde si usa la classifica mondiale senza server che Marvin ha chiesto a voce (rete Nostr, solo nickname), poi quella sul dispositivo.

## Animali scelti
Modelli animati CC BY o CC0 presi da Objaverse (specchio pubblico di Sketchfab), licenza ricontrollata sulla pagina originale. Scartati quelli presi da altri giochi. Bozza: bisonte, cervo, muflone, cinghiale, orso, rinoceronte, megattera, squalo, tonni volanti, polpo, tartaruga, pipistrello, lucertola, corvo, orso polare, foca/tricheco, pinguino, lupo, mucca, aquila, gabbiano, civetta, gatto, balenottera, manta.

## Fasi
1. [ ] Piano, pulizia, nuovi test.
2. [ ] Prototipo: uccello, due comandi, percorso, vermi, vita, nido.
3. [ ] Livello campione Vulcano.
4. [ ] Terra, Mare, Ghiaccio, Cielo, Spazio.
5. [ ] Poteri, infinita, negozio, classifica, tutorial, menu.
6. [ ] Rifinitura, prestazioni, telefono, revisione, consegna.
