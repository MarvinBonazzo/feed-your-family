# Decisioni

Le richieste fatte a voce da Marvin durante il lavoro valgono più di `PROMPT.md`.

## Richieste di Marvin (27/12/2026)

- **Pubblicazione su GitHub**: a gioco finito e verificato lo carica Claude nel repository pubblico `wanna-kiss` (account MarvinBonazzo) e attiva GitHub Pages. Sostituisce, solo per GitHub, la regola di `PROMPT.md` che lasciava il passaggio a `PUBBLICA.bat`. `PUBBLICA.bat` va creato lo stesso.
- **README**: contiene il link per giocare, messo dopo aver controllato che funzioni online.
- **Fine partita**: un solo campo, il soprannome, e il pulsante "Carica". Niente account, niente altri dati, nessun passaggio in più. Il soprannome resta ricordato sul dispositivo e si può cambiare.
- **Classifica mondiale come in "Permesso!"**: niente Cloudflare, niente server, niente account. Ogni punteggio è firmato da una chiave nata sul dispositivo e copiato in più archivi pubblici della rete Nostr. Sostituisce in `PROMPT.md` Workers, D1, `wrangler` (sezioni 0.7, 2, 9, 14) e la parte Cloudflare di `PUBBLICA.bat`.
  - Il codice parte da quello di `permesso-gioco`, che è di Marvin; quel repository non viene toccato.
  - I controlli che faceva il server li fa chi legge: firma valida, punti plausibili, e la partita rigiocata dall'inizio con seme e comandi registrati. Per questo la simulazione è deterministica, a passo fisso, separata dalla grafica.
  - Cancellare i propri punteggi: la scheda viene sostituita con una vuota e si chiede la cancellazione agli archivi. Il gioco non la mostra più, ma un archivio pubblico può conservarne copia: va scritto in `CONSEGNA.md`.
  - Le prove usano solo un archivio finto locale: mai scrivere punteggi finti in quelli veri.

## Strumenti

- **Node 24 LTS dentro `.tools/node`**: sul PC è attivo Node 20 tramite nvm, usato da altri progetti; wrangler 4 richiede almeno la 22.19. Quello globale non viene toccato. I file `.bat` devono usare quello locale e, se manca, scaricarlo.
- **Identità git solo locale**: indirizzo noreply di GitHub impostato in questo repository, non in quello globale.
- **Tutto dentro la cartella**: configurazione ed estensioni di Blender (`BLENDER_USER_RESOURCES`), browser di Playwright e modelli vocali stanno in `.tools/` e `modelli_vocali/`, impostati da `strumenti/ambiente.sh`.

## Repository

- **Fuori dal repository**: `PROMPT.md`, `AVVIA.bat` e `avvia.ps1`. Sono istruzioni di lavoro, non servono a giocare né a ricostruire il gioco, e una volta pubblicate resterebbero nella cronologia.

## Gioco

- **Prova dei punteggi**: ogni partita nasce da un gettone legato alla chiave di chi gioca; insieme al punteggio si manda la lista dei comandi, e chi legge la classifica rigioca la partita con le regole congelate in `public/arbitri/1.js`. Se un giorno cambiano le regole dei punti si alza `MOTORE` in `src/arbitro/motore.ts` e si lancia `npm run arbitro`: i vecchi arbitri restano, perché giudicano le partite vecchie.
- **Chi preme a ritmo d'orologio viene rifiutato**: è la firma di un programma, non di una mano. Non ferma chi si impegna a imitarne una, e va detto.
- **Ogni strada generata è superabile**: lo dimostra una ricerca che usa gli stessi quattro comandi di chi gioca (`src/gioco/cerca.ts`), su 1.000 strade per livello.
- **Corsa infinita**: prende in prestito a turno i mondi già baciati. La persona amata corre davvero davanti; dopo 60 km ci si bacia.
- **Prezzi**: tarati con giocatori simulati (`alle prime armi` 6.000-10.000 punti a partita, `medio` 16.000-34.000, `bravo` 18.000-76.000). Il primo vestito costa 3.000: si compra dopo una partita.
- **`GIOCA.bat`** non accende nessuna classifica locale: quella mondiale non ha un server, il gioco sul PC usa la stessa di quello online.
- **`PUBBLICA.bat`** non parla con Cloudflare: non serve più.

## Grafica

- **WebGPU con ripiego su WebGL2**, scelto da Three.js. La grafica automatica parte dal tipo di dispositivo e scende da sola se il gioco rallenta.
- **Texture in WebP e non KTX2**: a parità di aspetto pesano un terzo da scaricare, e il limite che conta sul telefono è il primo caricamento. Gli oggetti di un livello finito si scaricano dalla memoria.
- **Persone**: MPFB in Blender, pelle e vestiti cotti in poche texture, movimenti da riprese CMU, cadute con fisica semplice.

## Voci

- **Chatterbox e non Kokoro**, sugli stessi 5 testi per voce: in italiano la melodia si muove di 5,1 semitoni contro 3,2 (uomo) e 3,9 contro 2,1 (donna), con pause più lunghe; Kokoro è più veloce ma legge. In inglese la differenza è minore. Licenze tutte e due libere (MIT, Apache 2.0).
- **Nessuna voce vera imitata**: a Chatterbox serve un campione da cui prendere il timbro, e il campione è una voce sintetica di Kokoro, alzata o abbassata. Quattro timbri per lingua: chi corre e chi aspetta, uomo e donna.
- **Controllo**: ogni file finito viene trascritto; se manca o cambia una parola si rigenera. L'esito è in `strumenti/voci/controllo.json`. I numeri detti a parole e trascritti in cifre valgono uguale.
