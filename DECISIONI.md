# Decisioni

Vale `PROMPT.md`. Qui c'è quello che ho scelto io quando mancava un dettaglio, e perché.

## Richieste di Marvin a voce

- **Fine partita**: un solo campo, il soprannome, e "Carica". Niente account, niente altri dati, nessun passaggio in più.
- **Classifica mondiale come in "Permesso!"**, senza registrazioni e senza server da mantenere. `PROMPT.md` chiede anche un server su Cloudflare: ci sono tutti e due. Se `PUBBLICA.bat` trova l'accesso a Cloudflare accende il server e scrive il suo indirizzo in `src/classifica/indirizzo.ts`; se si salta, i punteggi passano da cinque archivi pubblici della rete Nostr; se non risponde nessuno, restano sul dispositivo e partono dopo.

## Strumenti

- **Node 24 dentro `.tools/node`**: sul PC c'è Node 20, usato da altri progetti, e non viene toccato. I file `.bat` usano quello di questa cartella.
- **Tutto dentro la cartella**: impostazioni di Blender, browser delle prove, librerie Python. Li prepara `strumenti/ambiente.sh`.
- **Fuori dal repository**: `PROMPT.md`, `AVVIA.bat`, `avvia.ps1` e i segnaposto del lavoro. Non servono a giocare né a ricostruire il gioco.
- **Identità git solo locale**, con l'indirizzo noreply di GitHub.

## Regole del volo

- **Passo fisso, 120 al secondo, e un seme**: lo stesso volo con gli stessi comandi dà sempre lo stesso risultato. Serve alla classifica, che rigioca ogni punteggio.
- **Tutto è funzione della strada fatta, mai dell'orologio**: un ostacolo che si muove arriva nel punto deciso anche se il telefono rallenta.
- **Il percorso si controlla da solo mentre nasce** (`src/gioco/tracciato.ts`): dopo ogni pezzo guarda se ogni pericolo si vede almeno due secondi prima, con lo schermo largo e con il telefono in piedi. Se una curva o un dosso lo nasconde, rifà gli ultimi due pezzi più dolci. Le regole non sanno niente delle curve: per loro la strada è dritta.
- **Chi vola resta sempre in un punto comodo dello schermo**: nelle picchiate e nelle salite l'obiettivo si china, così sotto resta il posto per i pensieri e, sul telefono, per il dito.
- **Cinque o sei colpi** per perdere, tutti di forza simile: con danni molto diversi la barra della vita non si capiva.
- **Ogni livello contiene tutte le famiglie di pericoli**: calamità, animali, natura, oggetti, persone. Da metà strada chi non si è ancora visto passa davanti.
- **Le combo moltiplicano al massimo per 8**, e nessun volo onesto supera 700 punti al metro: oltre quel limite la classifica non accetta.
- **Attraversare un pericolo mentre si è invulnerabili non è una schivata.**
- **Le carte aiutano ad arrivare alle fusioni**: un potere già iniziato esce più spesso, e ancora di più se il suo compagno è al massimo.
- **Durante la scelta il tempo quasi si ferma** e dopo quattro secondi si conferma da sola: nessuno resta bloccato.

## Aspetto

- **Disegnato e vero sono due mondi**: sfondo, uccello, vermi e famiglia sono a pennarello, generati da `Penna` con una mano che trema; i pericoli nascono con lo stesso pennarello e diventano veri davanti agli occhi (`src/vista/trasforma.ts`). Il disegno nasce dal profilo del modello, così combacia.
- **Le calamità hanno ognuna la sua regia**: pochi motori (fiamme, fumo, polvere e spruzzi simulati in Blender; liquidi; crepe; massi; fulmini; vortici) usati in modi diversi.
- **Modelli in un formato proprio** (`.cosa`): geometria compressa e movimenti cotti in una texture, così venti animali animati pesano meno di una fotografia grande.
- **Animali CC BY o CC0** presi da Sketchfab, licenza ricontrollata una per una sulla pagina originale. Scartati quelli presi da altri giochi e quelli con licenze che vietano l'uso o la modifica.
- **Mai più di tre lampi forti al secondo**, uno solo con "meno lampi". Li conta un unico punto del codice, che dice di no al quarto.
- **Due fogli per cambiare ambiente** nel volo infinito: quello nuovo entra mentre il vecchio si allontana, senza caricamenti.
- **La grafica scende da sola** se il gioco rallenta. Fra realismo e fluidità vince la fluidità.

## Suoni

- **Nessuna voce.** I pensieri si leggono, e compaiono solo se davanti c'è strada facile per tutto il tempo che serve a leggerli.
- **Un brano per ambiente in otto strati** lunghi uguali, che partono insieme e cambiano solo di volume: basso e batteria sempre, arpeggio e tema con le combo, battito e vuoto con poca vita. Li compone `strumenti/audio/componi.py`.

## Chi giocava prima

- Il saldo resta, e quello che era stato comprato viene rimborsato: gli accessori non sono più gli stessi.
- Le classifiche ripartono. Le vecchie restano dove sono, non si mostrano e non si cancellano.
