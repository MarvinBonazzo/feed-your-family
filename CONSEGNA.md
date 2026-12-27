# Consegna di Feed your Family

## Come si gioca

- **Sul PC**: doppio clic su `GIOCA.bat`. Il browser si apre da solo; per spegnere si chiude la finestra nera.
- **Sul telefono, dalla rete di casa**: doppio clic su `GIOCA-DAL-TELEFONO.bat` e si inquadra il codice.
- **Online**: https://marvinbonazzo.github.io/feed-your-family/ . Il link è anche in cima al `README.md`.

| | PC | Telefono |
|---|---|---|
| Andare a sinistra o a destra | A e D, oppure le frecce | dito a sinistra o a destra, senza mai staccarlo |

Non c'è altro. L'uccello vola da solo, raccoglie i vermi passandoci sopra e li porta a casa. Ogni colpo toglie vita e fa cadere vermi. Quando il verme disegnato in alto si riempie si sceglie un potere, sempre con sinistra e destra. A fine volo si scrive un soprannome e si preme "Carica": nient'altro.

## Cosa è cambiato rispetto a prima

- **Tutto il gioco**: titolo, protagonista, storia, mondi, ostacoli, musica, negozio e classifiche sono nuovi. Del vecchio gioco restano solo il motore grafico, rifatto quasi tutto, e il modo di mandare i punteggi.
- **Un comando solo**: niente salto e niente scivolata.
- **Il percorso è vivo**: curva, scende, sale, si avvita e cambia larghezza, da tre a cinque corsie.
- **Niente voci**: i pensieri dell'uccello si leggono. La musica cresce con le combo e si svuota quando si prende un colpo.
- **I soldi già guadagnati non si perdono**: chi aveva un saldo o aveva comprato vestiti se li ritrova come monete da spendere nel negozio nuovo.
- **La versione di prima è al sicuro** nel punto del repository chiamato `versione-1`.

## Ultimo aggiornamento: partenza veloce e più difficile

- **Il blocco all'inizio non c'è più.** Dal tocco sul livello al volo passava mezzo minuto in Firefox (38 secondi) e quasi dieci in Edge (8,5). Adesso in tutti e due meno di un secondo, e il menu resta fluido.
- **Il doppio degli ostacoli dall'inizio.** Sulla Terra, nei primi 15 secondi, sono 15 invece di 7. Anche gli altri mondi e il volo infinito sono più fitti e più veloci.
- **Difficile, non impossibile.** Trenta voli simulati per livello, con riflessi umani: un esperto arriva sempre al nido, un giocatore medio 97 volte su 100 sulla Terra e fra 60 e 70 negli ultimi due mondi, un principiante 57 sulla Terra e quasi mai negli ultimi due.
- **La classifica riparte** con le regole nuove. Non c'era ancora nessun punteggio, quindi nessuno ha perso niente.

## Come si aggiorna il gioco online

Il gioco è già online, nel repository `feed-your-family`. Dopo una modifica: doppio clic su `PUBBLICA.bat`. Controlla gli accessi a GitHub e a Cloudflare (se sono scaduti li fa rifare), cerca password e dati personali nei file, prova il gioco, mostra che cosa diventa pubblico e chiede conferma.

- **Il vecchio link per giocare non funziona più.** Il repository ha cambiato nome; chi apre la vecchia pagina di GitHub viene portato su quella nuova.
- **Cloudflare si può saltare.** In quel caso i punteggi passano solo dagli archivi pubblici della rete Nostr, come in "Permesso!", e la classifica funziona lo stesso.
- **Rilanciato, aggiorna il gioco** e non tocca i punteggi.

Per ricontrollare tutto da capo: `npm run verifica` nella cartella del gioco.

## Cosa va saputo

- **I trucchi sono molto più difficili, non impossibili.** Un punteggio inventato, gonfiato o copiato non compare, perché ogni volo viene rigiocato dall'inizio. Un programma capace di giocare come una mano vera, invece, passerebbe.
- **"Cancella i miei punteggi" funziona dal dispositivo che li ha mandati.** Il gioco smette di mostrarli subito e chiede agli archivi di buttarli; un archivio pubblico può però conservarne una copia.
- **Per togliere un soprannome offensivo sfuggito al filtro** si aggiunge la chiave di chi l'ha scritto alla lista `ESCLUSI` in `src/classifica/indirizzo.ts` e si ripubblica.
- **Saldo, accessori e record restano sul dispositivo.** Chi cancella i dati del browser riparte da zero.
- **Fuori dalla cartella del gioco** sono rimaste tre cose che per giocare non servono: l'estensione MPFB dentro Blender, la cartella `.pkuseg` del vecchio programma delle voci, nella tua cartella personale di Windows, e `C:\prove`, creata per sbaglio da Blender, con dentro solo foto di animali. Si possono cancellare a mano.

## Limiti e cose che non ho potuto provare

- **Un telefono vero.** Ho usato un telefono emulato: dimensioni, tocchi e browser da telefono, con il processore rallentato quattro volte ma con la scheda grafica del PC. Nelle scene più pesanti va fra 75 e 93 fotogrammi al secondo (sul PC 144); su un telefono di fascia media è solo una stima. Se rallenta, il gioco abbassa la grafica da solo.
- **Un iPhone.** Non ho potuto provare né la fluidità né l'audio.
- **L'ascolto.** Nessuna persona ha sentito la musica e i rumori. Ho misurato volumi, tempo e strati, non se piacciono.
- **Il server su Cloudflare.** Non è acceso: la classifica passa dagli archivi pubblici. `PUBBLICA.bat` sa accenderlo, ma quella parte è stata provata solo con un Cloudflare finto.
- **La classifica vera.** L'invio è stato provato con un archivio finto, per non sporcare quella mondiale: il primo "Carica" vero sarà il tuo.
- **L'aspetto non è ancora a 8 su 10 dappertutto.** Un revisore ha guardato le immagini due volte: nel secondo giro lo sfondo comico ha preso 8,5, il nido e l'animazione dell'uccello 7,5, il resto fra 6 e 7. I difetti segnalati li ho corretti quasi tutti, ma nessuno ha ancora ridato i voti. Quelli noti che restano: in volo i gabbiani si vedono sottili e qualche ostacolo può toccarne un altro. I voti sono in `REVISIONE.md`.
- **Il giudizio di chi gioca.** Difficoltà, prezzi e comicità sono tarati con giocatori simulati e con le immagini, non con persone.
