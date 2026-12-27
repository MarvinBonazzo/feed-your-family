# Consegna di Wanna Kiss

## Come si gioca

- **Online**: il link è in cima al `README.md`.
- **Sul PC**: doppio clic su `GIOCA.bat`. Si apre il browser da solo; per spegnere si chiude la finestra nera.
- **Sul telefono, dalla rete di casa**: doppio clic su `GIOCA-DAL-TELEFONO.bat` e si inquadra il codice.

La prima volta si sceglie chi sei e chi vuoi baciare, poi parte una corsa che insegna i comandi.

| | PC | Telefono |
|---|---|---|
| Cambiare corsia | A e D, oppure le frecce | dito a sinistra o a destra |
| Saltare | barra spaziatrice | dito in su |
| Scivolare, o tornare giù al volo | S, oppure freccia giù | dito in giù |

Il dito può restare sempre appoggiato. A fine corsa si scrive un nickname e si preme "Carica": nient'altro.

## Come si pubblica

Doppio clic su `PUBBLICA.bat`. Controlla l'accesso a GitHub (se è scaduto apre il browser per rifarlo), cerca password e dati personali nei file, prova il gioco, mostra che cosa diventa pubblico e chiede conferma. Rilanciato, aggiorna il gioco: i punteggi non si toccano, perché stanno altrove.

Per ricontrollare tutto da capo: `npm run verifica` nella cartella del gioco, circa un quarto d'ora.

## Cosa va saputo

- **La classifica non ha un server.** I punteggi stanno in cinque archivi pubblici della rete Nostr, come in "Permesso!". Se ne spegne uno ci sono gli altri; se si spegnessero tutti bisognerebbe metterne di nuovi in `src/classifica/archivio.ts`.
- **I trucchi sono molto più difficili, non impossibili.** Un punteggio inventato, gonfiato o copiato non compare, perché ogni partita viene rigiocata dall'inizio. Un programma capace di giocare come una mano vera, invece, passerebbe.
- **"Cancella i miei punteggi" funziona dal dispositivo che li ha mandati.** Il gioco smette di mostrarli subito e chiede agli archivi di buttarli; un archivio pubblico può però conservarne una copia.
- **Per togliere un nickname offensivo sfuggito al filtro** si aggiunge la chiave di chi l'ha scritto alla lista `ESCLUSI` in `src/classifica/archivio.ts` e si ripubblica.
- **Saldo, vestiti e record restano sul dispositivo.** Chi cancella i dati del browser riparte da zero.

## Limiti e cose che non ho potuto provare

- **Un telefono vero.** Ho usato un telefono emulato: dimensioni, tocchi e browser da telefono, ma con la scheda grafica del PC. La fluidità su un telefono di fascia media è una stima; il gioco abbassa la grafica da solo se rallenta.
- **Un iPhone vero.** Il gioco parte e corre sul motore di Safari (WebKit) con le misure di un iPhone, ma quella versione di prova non ha l'audio: suoni e voci su iPhone non li ho potuti controllare. Le altre prove girano su Chromium.
- **L'ascolto.** Nessuna persona ha sentito le voci, la musica e i rumori. Ho misurato volumi, melodia e parole (trascritte da un programma); se una battuta suona strana si rifà da sola con `strumenti/voci/genera.py`.
- **L'aspetto non arriva a 8 in tutto.** Un giudice che guardava solo le immagini ha dato 8 allo sfondo e ai vestiti, 7 o 7,5 al resto, dopo i cinque giri previsti. Voti e limiti sono in `REVISIONE.md`.
- **Il giudizio di chi gioca.** Difficoltà e prezzi sono tarati con giocatori simulati.
