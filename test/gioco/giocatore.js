// Il giocatore finto: guarda la strada davanti, decide, e preme i tasti veri con un po' di ritardo a caso, come una mano. Gira dentro alla pagina.
// strappo = quante volte su cento si distrae e non fa niente
window.giocaDaSolo = async (strappo = 0) => {
  const { cerca } = await import('/src/gioco/cerca.ts');
  const app = window.app, TASTI = { sx: 'KeyA', dx: 'KeyD', su: 'Space', giu: 'KeyS' };
  let piano = null, ultima = null, i = 0, quando = 0;
  const premi = (a) => { for (const n of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(n, { code: TASTI[a], key: a, bubbles: true, cancelable: true })); };
  const giro = () => {
    window.fermati ? (window.fermati = false) : requestAnimationFrame(giro);
    const p = app.partita;
    if (app.stato !== 'corsa' || !p) { piano = null; return; }
    const c = p.corsa;
    if (p !== ultima) { ultima = p; piano = null; }
    if (!piano || i >= piano.length && c.s > piano.fino - 45) { const v = cerca(c, Math.min(c.p.lungo, c.s + 75), 30000); piano = v ?? []; piano.fino = c.s + 75; i = 0; quando = piano[0]?.[0] ?? 0; }
    if (i < piano.length && c.k >= quando - 2) {
      const a = piano[i][1];
      if (Math.random() * 100 >= strappo) premi(a);
      // dopo ogni mossa si riguarda la strada: il ritardo ha spostato tutto
      piano = null;
    }
  };
  giro();
};
