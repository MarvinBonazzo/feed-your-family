/** Il foglio su cui si corre: carta da quaderno, strada pennarellata, bordi che tremano. Un piano solo, che resta sotto a chi corre. */
import * as THREE from 'three/webgpu';
import { Fn, float, fwidth, mix, positionWorld, sin, smoothstep, texture, uniform, vec2, vec3, vec4, abs, min, max, floor, fract, step } from 'three/tsl';
import { Penna, CARTA } from '../penna';
import { CORSIE, LARGA } from '../../gioco/regole';
import type { Tema } from '../temi/tipi';

/** ogni quanto si riparte da zero, perché i numeri non diventino enormi: multiplo dei disegni che si ripetono */
export const TRATTO = 960;
const PASSO_CARTA = 8, PASSO_STRADA = 12;

function foglioCarta(tipo: Tema['carta']): HTMLCanvasElement {
  const n = 1024, c = document.createElement('canvas');
  c.width = c.height = n;
  const t = c.getContext('2d')!, p = new Penna(t, 5, 2, '#b9d3ea', 0.6), az = '#bcd5ec', ro = '#efb4b8';
  t.fillStyle = CARTA;
  t.fillRect(0, 0, n, n);
  const riga = (y: number, c2 = az, w = 2.4): void => { p.linea([[0, y], [n, y]], { c: c2, w, trema: 0.5 }); };
  if (tipo === 'quadretti' || tipo === 'millimetrata') {
    const k = tipo === 'quadretti' ? 10 : 20;
    for (let i = 0; i < k; i++) { const u = ((i + 0.5) * n) / k, w = tipo === 'quadretti' ? 2.6 : i % 5 ? 1.3 : 3; riga(u, tipo === 'quadretti' ? az : '#f0c3a8', w); p.linea([[u, 0], [u, n]], { c: tipo === 'quadretti' ? az : '#f0c3a8', w, trema: 0.5 }); }
  } else if (tipo === 'righe') { for (let i = 0; i < 8; i++) riga((i + 0.5) * 128, az, 3); p.linea([[150, 0], [150, n]], { c: ro, w: 3, trema: 0.5 }); }
  else if (tipo === 'punti') { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) p.pieno(p.giro((i + 0.5) * 64, (j + 0.5) * 64, 3.4), '#aebfd0'); }
  else if (tipo === 'pentagramma') { for (let b = 0; b < 2; b++) for (let i = 0; i < 5; i++) riga(100 + b * 512 + i * 44, '#c5bfca', 2.6); }
  return c;
}
function foglioStrada(tema: Tema): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 1536;
  const t = c.getContext('2d')!;
  t.fillStyle = CARTA;
  t.fillRect(0, 0, c.width, c.height);
  // disegnata tre volte, una sopra l'altra: così i bordi della figura combaciano
  tema.strada(new Penna(t, 11, 7), c.width, c.height);
  return c;
}

export class Terra {
  readonly mesh: THREE.Mesh;
  readonly ombra: THREE.Mesh;
  readonly quadro = uniform(0);
  private prima = uniform(new THREE.Vector2(1, 3));
  private dopo = uniform(new THREE.Vector2(1, 3));
  private cambio = uniform(1e6);
  private testi: THREE.Texture[] = [];
  constructor(tema: Tema, nebbia: (c: any) => any, anisotropia: number, ombre: boolean) {
    const tex = (c: HTMLCanvasElement): THREE.CanvasTexture => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = anisotropia; this.testi.push(x); return x; };
    const carta = tex(foglioCarta(tema.carta)), strada = tex(foglioStrada(tema)), { quadro, prima, dopo, cambio } = this;
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, depthWrite: false });
    m.colorNode = Fn(() => {
      const s = positionWorld.z.negate(), x = positionWorld.x;
      const onda = sin(s.mul(1.31).add(quadro.mul(2.1))).mul(0.022).add(sin(s.mul(3.3).add(quadro.mul(4.7))).mul(0.012)), lat = x.add(onda).toVar();
      const base = texture(carta, vec2(x, s).div(PASSO_CARTA)).rgb;
      // le corsie nuove si aprono in quattro metri
      const u = smoothstep(cambio.sub(4), cambio, s), a = mix(prima.x, dopo.x, u).sub(CORSIE / 2).mul(LARGA).toVar(), b = mix(prima.y, dopo.y, u).add(1).sub(CORSIE / 2).mul(LARGA).toVar();
      const aa = fwidth(lat).mul(0.75).add(0.002), dentro = smoothstep(a.sub(aa), a.add(aa), lat).mul(smoothstep(b.add(aa), b.sub(aa), lat));
      const via = texture(strada, vec2(lat.div(CORSIE * LARGA).add(0.5), s.div(PASSO_STRADA))).rgb;
      const d = min(abs(lat.sub(a)), abs(lat.sub(b))), w = float(0.062).mul(sin(s.mul(2.3).add(quadro.mul(1.7))).mul(0.22).add(1)), riga = smoothstep(w.add(aa), w.sub(aa), d);
      // cordolo a strisce fuori dai bordi: passando dà il ritmo, e più si corre più sfreccia
      const oltre = max(a.sub(lat), lat.sub(b)), largo = float(0.3), cord = smoothstep(float(0), aa, oltre).mul(smoothstep(largo.add(aa), largo.sub(aa), oltre)), passoC = s.div(2.4).add(oltre.mul(0.22)), fc = fwidth(passoC).mul(0.75).add(0.002), t1 = abs(fract(passoC).sub(0.5)), scuro = smoothstep(float(0.25).sub(fc), float(0.25).add(fc), t1);
      const lontana = smoothstep(0.05, 0.4, fc), tinta = mix(vec3(0.985, 0.975, 0.945), vec3(0.34, 0.31, 0.42), mix(scuro, float(0.5), lontana).mul(0.72)), orlo = smoothstep(float(0.035).add(aa), float(0.035).sub(aa), abs(oltre.sub(largo)));
      // colpi di pennarello lunghi e sottili, nel senso di marcia: scorrono sotto ai piedi e fanno sentire quanto si va
      const col = lat.div(0.47).add(40), colonna = floor(col), caso = fract(sin(colonna.mul(12.9898)).mul(43758.5453)), passoT = s.div(caso.mul(2.4).add(4.2)).add(caso.mul(7)), giro = floor(passoT), caso2 = fract(sin(colonna.mul(78.233).add(giro.mul(37.719))).mul(24634.6345));
      const lungo = abs(fract(passoT).sub(0.5)).div(caso2.mul(0.13).add(0.07)), fc2 = fwidth(col).mul(0.8).add(0.002), centro = abs(fract(col).sub(caso.mul(0.4).add(0.3)).add(sin(s.mul(0.9).add(caso.mul(20))).mul(0.03))), grosso = float(0.055).mul(smoothstep(1.05, 0.55, lungo)), tratto = smoothstep(grosso.add(fc2), grosso.sub(fc2).max(0), centro).mul(step(lungo, 1.05)).mul(step(0.42, caso2)).mul(smoothstep(0.3, 0.08, fc2)).mul(dentro), via2 = mix(via, via.mul(0.5), tratto.mul(0.8));
      const c = mix(mix(mix(mix(base, via2, dentro), tinta, cord), vec3(0.055, 0.05, 0.07), orlo.mul(0.5)), vec3(0.055, 0.05, 0.07), riga.mul(0.86));
      return vec4(nebbia(c), 1);
    })();
    const g = new THREE.PlaneGeometry(220, 260);
    g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.renderOrder = -20;
    this.mesh.frustumCulled = false;
    const om = new THREE.ShadowNodeMaterial({ transparent: true, opacity: 0.42, depthWrite: false, fog: false });
    const go = new THREE.PlaneGeometry(26, 60);
    go.rotateX(-Math.PI / 2);
    this.ombra = new THREE.Mesh(go, om);
    this.ombra.receiveShadow = true;
    this.ombra.visible = ombre;
    this.ombra.renderOrder = -8;
    this.ombra.frustumCulled = false;
  }
  /** `z` di chi corre, corsie aperte qui e più avanti, e a che punto cambiano */
  aggiorna(x: number, z: number, quadro: number, a: readonly [number, number], b: readonly [number, number], zCambio: number): void {
    this.mesh.position.set(x, 0, z - 110);
    this.ombra.position.set(0, 0.012, z - 22);
    this.quadro.value = quadro;
    this.prima.value.set(a[0], a[1]);
    this.dopo.value.set(b[0], b[1]);
    this.cambio.value = -zCambio;
  }
  libera(): void { for (const t of this.testi) t.dispose(); for (const m of [this.mesh, this.ombra]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
