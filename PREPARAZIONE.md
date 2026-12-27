# Preparazione

Prove fatte il 27 dicembre 2026 su questo PC (Ryzen 5 3600, 32 GB, RTX 2060 SUPER 8 GB, Windows 11).

| # | Cosa | Esito | Come è stato provato |
|---|---|---|---|
| 1 | Programmi | Bene | Git 2.56, Python 3.12, FFmpeg 9.1, GitHub CLI 2.108. Sul PC è attivo Node 20, usato da altri progetti: qui c'è Node 24.24 in `.tools/node`, con impronta verificata. |
| 1 | Repository | Bene | Creato in locale con l'indirizzo noreply di GitHub, solo per questa cartella. Primo commit controllato. |
| 2 | Blender 5.3.1 | Bene | Render con scheda video ed esportazione GLB da riga di comando. |
| 3 | MPFB 2.0.18 | Bene, con una correzione | Uomo in completo con scheletro di 53 ossa, esportato e riaperto nel browser. La prima esportazione portava con sé le geometrie di servizio e il corpo sotto i vestiti: ora vengono cancellati davvero (da 7,7 a 2,3 MB). |
| 3 | Movimenti | Bene | Quattro riprese CMU trasferite sulla persona: salto, passaggio basso, scarto laterale, camminata (`strumenti/blender/mocap.py`). |
| 4 | Voci | Bene | PyTorch 2.6 con scheda video. Una frase in italiano e una in inglese con Kokoro (4 voci, circa 2 s l'una) e con Chatterbox Multilingual (5-15 s l'una, 3,4 GB di memoria video). Licenze: Apache 2.0 e MIT. |
| 5 | Trascrizione | Bene | faster-whisper large-v3-turbo: 5 frasi su 6 identiche al testo. Nella sesta ha trovato un errore vero, parole aggiunte in coda da Chatterbox: quel file andrebbe rigenerato, come previsto. |
| 6 | Three.js, Vite, Playwright | Bene | Scena con ombre a 90-105 fps su PC, telefono verticale e orizzontale, con WebGPU e con WebGL2, sulla RTX 2060. Anche in WebKit, il motore di Safari. |
| 7 | Classifica | Bene, in altro modo | Niente `wrangler` e D1: si usa il sistema di "Permesso!", senza server (vedi `DECISIONI.md`). Su un archivio finto locale: punteggio scritto, riletto, falso rifiutato, cancellato. I cinque archivi pubblici veri rispondono in 0,2-0,3 secondi; provati solo in lettura. |
| 8 | Siti di asset | Bene | Scaricati davvero: Poly Haven (modello e HDRI, CC0), ambientCG (CC0), 21 pacchetti MakeHuman (solo quelli CC0: circa 100 capi, 36 capigliature, 59 pelli), movimenti CMU (uso libero). |
| 9 | Spazio libero | Bene | Oltre 600 GB. |

## Limiti di GitHub Pages controllati oggi

Sito pubblicato fino a 1 GB, traffico indicativo 100 GB al mese, pubblicazione entro 10 minuti.
