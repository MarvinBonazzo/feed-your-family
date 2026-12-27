// Il giocatore finto: guarda la strada davanti, decide, e usa gli stessi comandi di chi gioca, un po' in ritardo come una mano. Gira dentro alla pagina.
// strappo = quante volte su cento si distrae e non fa niente; come = 'tasti' (preme i tasti) o 'dito' (trascina un dito sempre appoggiato)
window.giocaDaSolo = async (strappo = 0, come = 'tasti') => {
  const cerca = window.Cerca?.cerca ?? (await import('/src/gioco/cerca.ts')).cerca;
  const app = window.app, TASTI = { sx: 'KeyA', dx: 'KeyD', su: 'Space', giu: 'KeyS' }, tela = document.getElementById('tela'), conto = (window.conto = { mosse: 0, alzate: 0 });
  const premi = (a) => { for (const n of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(n, { code: TASTI[a], key: a, bubbles: true, cancelable: true })); };
  const dito = { x: 0, y: 0, giu: false }, strappi = [];
  const tocca = (n) => { const t = new Touch({ identifier: 7, target: tela, clientX: dito.x, clientY: dito.y }); tela.dispatchEvent(new TouchEvent(n, { changedTouches: [t], touches: n === 'touchend' ? [] : [t], targetTouches: n === 'touchend' ? [] : [t], bubbles: true, cancelable: true })); };
  const trascina = (a) => { const d = { sx: [-1, 0], dx: [1, 0], su: [0, -1], giu: [0, 1] }[a], l = Math.max(24, Math.min(innerWidth, innerHeight) * 0.13); for (let i = 0; i < 3; i++) strappi.push([(d[0] * l) / 3 + d[1] * (i - 1) * 2, (d[1] * l) / 3 + d[0] * (i - 1) * 2]); for (let i = 0; i < 3; i++) strappi.push([d[0], d[1]]); };
  const muovi = () => {
    if (!dito.giu) { dito.x = innerWidth / 2; dito.y = innerHeight * 0.6; dito.giu = true; tocca('touchstart'); }
    for (let n = strappi.length > 6 ? 2 : 1; n--;) { const m = strappi.shift(); if (!m) return; const x = dito.x + m[0], y = dito.y + m[1]; if (x < 12 || x > innerWidth - 12 || y < 40 || y > innerHeight - 12) { tocca('touchend'); conto.alzate++; dito.x = innerWidth / 2; dito.y = innerHeight * 0.6; tocca('touchstart'); dito.x += m[0]; dito.y += m[1]; } else { dito.x = x; dito.y = y; } tocca('touchmove'); }
  };
  let piano = null, ultima = null, i = 0, quando = 0, prima = 0, passo = 2;
  const giro = () => {
    if (window.fermati) { window.fermati = false; return; }
    requestAnimationFrame(giro);
    const p = app.partita;
    if (app.stato !== 'corsa' || !p) { piano = null; if (dito.giu) { dito.giu = false; strappi.length = 0; tocca('touchend'); } return; }
    const c = p.corsa;
    // quanti passi di gioco fa un fotogramma: su un computer affaticato sono di più, e una mano anticipa invece di arrivare tardi
    if (c.k > prima) passo += (Math.min(12 * app.passoProve, c.k - prima) - passo) * 0.25; prima = c.k;
    if (come === 'dito') muovi();
    if (p !== ultima) { ultima = p; piano = null; }
    if (!piano || (i >= piano.length && c.s > piano.fino - 45)) { const v = cerca(c, Math.min(c.p.lungo, c.s + 75), 30000); piano = v ?? []; piano.fino = v ? c.s + 75 : c.s + 47; i = 0; quando = piano[0]?.[0] ?? 0; }
    // il dito ci mette un paio di fotogrammi a passare la soglia: parte prima
    if (i < piano.length && c.k >= quando - Math.max((come === 'dito' ? 6 : 2) * app.passoProve, passo * 0.6 + (come === 'dito' ? passo * 2 : 0))) {
      const a = piano[i][1];
      if (Math.random() * 100 >= strappo) { conto.mosse++; if (come === 'dito') trascina(a); else premi(a); }
      // dopo ogni mossa si riguarda la strada: il ritardo ha spostato tutto
      piano = null;
      if (come === 'dito') { piano = []; piano.fino = c.s + 45 + 0.09 * c.v * app.passoProve; }
    }
  };
  giro();
};
