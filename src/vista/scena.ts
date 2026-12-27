/** Il palco: renderer (WebGPU, altrimenti WebGL2), qualità, sfocatura ai bordi quando si corre forte. */
import * as THREE from 'three/webgpu';
import { Fn, float, interleavedGradientNoise, mix, pass, screenCoordinate, screenUV, smoothstep, time, uniform, vec2, vec4 } from 'three/tsl';
import { tramaA } from './disastri/trama';

export type Livello = 'bassa' | 'media' | 'alta';
export interface Qualita {
  id: Livello;
  /** punti veri per punto CSS, al massimo */
  dpr: number;
  ombre: number;
  sfoca: boolean;
  /** fin dove si vedono le cose, in metri */
  lontano: number;
  campioni: number;
  /** lato delle figure sul foglio dello sfondo */
  gag: number;
  anisotropia: number;
}
export const QUALITA: Record<Livello, Qualita> = {
  bassa: { id: 'bassa', dpr: 1.35, ombre: 0, sfoca: false, lontano: 130, campioni: 0, gag: 288, anisotropia: 2 },
  media: { id: 'media', dpr: 1.9, ombre: 1024, sfoca: false, lontano: 165, campioni: 4, gag: 384, anisotropia: 4 },
  alta: { id: 'alta', dpr: 2, ombre: 2048, sfoca: true, lontano: 210, campioni: 4, gag: 512, anisotropia: 8 },
};
export const telefono = (): boolean => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
/** Senza provare non si sa: si parte prudenti e poi si misura. */
export function qualitaIniziale(): Livello {
  const m = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, n = navigator.hardwareConcurrency || 4;
  if (telefono()) return m <= 3 || n <= 4 ? 'bassa' : 'media';
  return m <= 4 || n <= 4 ? 'media' : 'alta';
}

/** l'immagine ora è nella scheda video: la copia aperta in memoria, quattro mega l'una, non serve più */
function spoglia(t: THREE.Texture): void { const i = t.image as unknown; if (typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap) { const { width, height } = i; (t as { image: unknown }).image = { width, height }; i.close(); } }

export class Palco {
  readonly scena = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.15, 420);
  /** quanto sfocano i bordi, 0..1 */
  readonly corsa = uniform(0);
  /** quale dei disegni alternati si vede adesso */
  tremito = 0;
  /** velo rosso-inchiostro dopo un colpo */
  readonly botta = uniform(0);
  /** quanto l'aria trema per il caldo, 0..1 (solo con la qualità alta) */
  readonly calore = uniform(0);
  largo = 1;
  alto = 1;
  /** scala in più, cambiata al volo se non si sta nei tempi */
  scala = 1;
  private catena: THREE.RenderPipeline | null = null;
  private passata: { renderTarget: THREE.RenderTarget } | null = null;
  private lenti = 0;
  private bravi = 0;
  private media = 16;
  private constructor(readonly renderer: THREE.WebGPURenderer, readonly tela: HTMLCanvasElement, public q: Qualita) {}

  static async crea(tela: HTMLCanvasElement, livello: Livello): Promise<Palco> {
    const q = QUALITA[livello], gl = new URLSearchParams(location.search).has('gl');
    const fai = async (forza: boolean): Promise<THREE.WebGPURenderer> => {
      const r = new THREE.WebGPURenderer({ canvas: tela, antialias: q.campioni > 0, forceWebGL: forza, powerPreference: 'high-performance', alpha: false });
      await r.init();
      return r;
    };
    let r: THREE.WebGPURenderer;
    try { r = await fai(gl); } catch { r = await fai(true); }
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0xffffff, 1);
    r.shadowMap.enabled = q.ombre > 0;
    r.shadowMap.type = THREE.PCFShadowMap;
    const p = new Palco(r, tela, q);
    if (q.sfoca) p.monta();
    p.misura();
    return p;
  }
  get webgpu(): boolean { return !!(this.renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend; }

  /** sfocatura che parte dal punto di fuga: al centro niente, ai bordi tanta */
  private monta(): void {
    const p = pass(this.scena, this.camera, { samples: this.q.campioni }), t = p.getTextureNode();
    const { corsa, botta, calore } = this;
    this.passata = p as unknown as { renderTarget: THREE.RenderTarget };
    this.catena = new THREE.RenderPipeline(this.renderer);
    this.catena.outputNode = Fn(() => {
      // l'aria calda tremola sopra al fuoco e alla lava; attorno a chi vola resta ferma, sennò non si capisce dov'è
      const q = screenUV, ferma = smoothstep(0.1, 0.34, q.sub(vec2(0.5, 0.86)).mul(vec2(1.4, 1)).length()), r1 = tramaA(vec2(q.x.mul(5), q.y.mul(3.2).add(time.mul(0.55))), 0).r, r2 = tramaA(vec2(q.x.mul(13).add(3.3), q.y.mul(7).add(time.mul(1.1))), 0).g;
      const uv = q.add(vec2(r1.sub(0.5).mul(0.014).add(r2.sub(0.5).mul(0.006)), r2.sub(0.5).mul(0.006)).mul(calore).mul(ferma)).toVar(), centro = vec2(0.5, 0.4), d = uv.sub(centro), r = d.mul(vec2(1.15, 1)).length();
      const forza = smoothstep(0.34, 0.82, r).mul(corsa).mul(smoothstep(0.16, 0.5, q.sub(vec2(0.5, 0.74)).mul(vec2(0.72, 1)).length())), n = interleavedGradientNoise(screenCoordinate);
      const c = vec4(0).toVar();
      for (let i = 0; i < 8; i++) c.addAssign(t.sample(uv.sub(d.mul(forza).mul(0.062).mul(float(i).add(n).div(8)))));
      const v = c.div(8).toVar();
      return vec4(mix(v.rgb, v.rgb.mul(vec2(1, 0.72).xyy), botta.mul(smoothstep(0.3, 0.75, r))), 1);
    })();
  }
  misura(): void {
    const w = Math.max(1, this.tela.clientWidth || innerWidth), h = Math.max(1, this.tela.clientHeight || innerHeight);
    this.largo = w;
    this.alto = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.dpr) * this.scala);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** vero quando davanti c'è il foglio del caricamento: nessuno vede gli scatti, quindi si fa tutto subito */
  fretta = true;
  private coda: Promise<void> = Promise.resolve();
  /** I lavori pesanti si mettono in fila, uno per fotogramma, così il menu e il volo restano fluidi. */
  turno(): Promise<void> {
    if (this.fretta) return Promise.resolve();
    return (this.coda = this.coda.then(() => (this.fretta ? undefined : new Promise<void>((o) => requestAnimationFrame(() => o())))));
  }
  private salite = new WeakSet<THREE.Texture>();
  /** porta le immagini alla scheda video, una per volta: tutte insieme fermerebbero il gioco per un secondo */
  async sali(tt: readonly (THREE.Texture | null)[]): Promise<void> { for (const t of tt) if (t && !this.salite.has(t)) { this.salite.add(t); await this.turno(); this.renderer.initTexture(t); spoglia(t); } }
  /** aspetta che la scheda video abbia finito quello che le si è chiesto */
  async finito(): Promise<void> { const d = (this.renderer.backend as { device?: GPUDevice }).device; if (d) await d.queue.onSubmittedWorkDone(); }
  /** Fa preparare alla scheda video i programmi di una cosa nuova, un poco per fotogramma, mentre si continua a volare: quando comparirà sarà pronta. */
  async compila(o: THREE.Object3D, immagini: readonly (THREE.Texture | null)[] = []): Promise<void> {
    await this.sali(immagini);
    await this.turno();
    const r = this.renderer as unknown as { _callDepth: number; getRenderTarget(): THREE.RenderTarget | null; setRenderTarget(t: THREE.RenderTarget | null): void; compileAsync(o: THREE.Object3D, c: THREE.Camera, s: THREE.Scene): Promise<void> }, giu = r.getRenderTarget(), vede = o.visible;
    // le stesse condizioni del disegno vero, altrimenti il programma pronto sarebbe un altro
    if (this.passata) { r.setRenderTarget(this.passata.renderTarget); r._callDepth++; }
    o.visible = true;
    let p: Promise<void>;
    try { p = r.compileAsync(o, this.camera, this.scena); } finally { o.visible = vede; if (this.passata) { r.setRenderTarget(giu); r._callDepth--; } }
    await p;
  }
  disegna(): void { if (this.catena) this.catena.render(); else this.renderer.render(this.scena, this.camera); }

  /** Tiene d'occhio i tempi: se il telefono arranca toglie punti, se avanza tempo li rimette. */
  ritmo(ms: number): void {
    if (ms > 120) return;
    this.media += (ms - this.media) * 0.05;
    if (this.media > 21.5) { this.bravi = 0; if (++this.lenti > 50 && this.scala > 0.56) { this.scala = Math.max(0.55, this.scala - 0.12); this.lenti = 0; this.misura(); } }
    else if (this.media < 17.4) { this.lenti = 0; if (++this.bravi > 900 && this.scala < 1) { this.scala = Math.min(1, this.scala + 0.08); this.bravi = 0; this.misura(); } }
  }
}
