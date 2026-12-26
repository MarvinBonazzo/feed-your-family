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
