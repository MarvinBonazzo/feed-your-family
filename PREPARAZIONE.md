# Preparazione

Prove fatte il 27 dicembre 2026 su questo PC (Ryzen 5 3600, 32 GB, RTX 2060 SUPER 8 GB, Windows 11).

| # | Cosa | Esito | Come è stato provato |
|---|---|---|---|
| 1 | Programmi | Bene | Git 2.56, Python 3.12, FFmpeg 9.1, GitHub CLI 2.108. Sul PC c'è Node 20, usato da altri progetti: qui c'è Node 24.24 in `.tools/node`, con impronta verificata. |
| 1 | Repository | Bene | In locale, con l'indirizzo noreply di GitHub solo per questa cartella. |
| 2 | Blender 5.3.1 | Bene | Render con scheda video, simulazioni di fuoco, fumo, polvere e spruzzi, esportazione da riga di comando. |
| 3 | MPFB 2.0.18 | Bene | Persone adulte vestite, con scheletro e movimenti ripresi dal vero. |
| 4 | Three.js, Vite, Playwright | Bene | Gioco aperto e fotografato in formato PC, telefono in piedi e telefono sdraiato, con WebGPU e con WebGL2, sulla scheda video. |
| 5 | Classifica | Bene | Lo stesso codice del server gira in locale con un database SQLite: scrive, rilegge, rifiuta i falsi, cancella. Per Cloudflare è provata la preparazione (`wrangler deploy --dry-run`), non l'accensione: quella la fa `PUBBLICA.bat`. |
| 6 | Spazio libero | Bene | Oltre 600 GB. |

Asset: Poly Haven e pacchetti MakeHuman (CC0), OpenGameArt (CC0), movimenti CMU (uso libero), animali da Sketchfab (CC BY). Tutto in `CREDITI.md`.
