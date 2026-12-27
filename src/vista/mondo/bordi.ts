/** Quello che dà la velocità: cosette piantate lungo il cordolo, una per ogni mondo, e tratti di matita nell'aria che si infittiscono quando si corre forte. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Penna, NERO, type P } from '../penna';
import type { CorsaId } from '../../gioco/livelli';
import { CORSIE, LARGA } from '../../gioco/regole';
const { Fn, attribute, texture, uniform, varying, vec2, vec3, vec4, fract, floor, mod, sin, smoothstep, abs, mix, length, positionWorld, cameraPosition } = TSL as any;

const PASSO = 3.5, QUANTI = 16, ALTO = 0.78, LATO = 128;
/** disegnate su un foglietto da 128 punti, coi piedi in basso */
const COSE: Record<CorsaId, (p: Penna, t: CanvasRenderingContext2D) => void> = {
  // un'alzatina con la candela accesa
  matrimonio: (p) => { p.forma([[52, 40], [76, 40], [76, 96], [52, 96]], '#fff3dc', { piatto: true, w: 5 }); p.forma([[64, 8], [73, 24], [64, 36], [55, 24]], '#ffcf3d', { morbido: true, piatto: true, w: 4 }); p.linea([[34, 98], [94, 98]], { w: 7 }).linea([[64, 100], [64, 122]], { w: 6 }).linea([[46, 123], [82, 123]], { w: 6 }); },
  // un'alga con gli occhi
  ufficio: (p) => { p.forma([[56, 124], [44, 96], [58, 74], [44, 50], [58, 26], [66, 8], [74, 30], [62, 54], [78, 78], [64, 98], [72, 124]], '#7cc6a0', { morbido: true, piatto: true, w: 5 }); p.pieno(p.giro(58, 40, 4), NERO); p.pieno(p.giro(70, 40, 4), NERO); },
  // la bandierina di chi è arrivato prima
  supermercato: (p) => { p.linea([[50, 14], [50, 122]], { w: 7 }); p.forma([[52, 16], [100, 24], [88, 38], [100, 52], [52, 52]], '#ffd94f', { piatto: true, w: 5 }); p.tondo(50, 122, 24, 5, { w: 5, c: '#8d8896' }); },
  // un sasso che fuma
  condominio: (p) => { p.forma([[28, 122], [36, 92], [56, 78], [82, 84], [102, 122]], '#a98d92', { piatto: true, w: 6 }); p.morbida([[60, 72], [50, 56], [68, 42], [56, 22]], { w: 5, c: '#8d8896' }); p.morbida([[78, 74], [88, 58], [76, 46]], { w: 4, c: '#8d8896' }); },
  // il paletto della staccionata, con la lucina della festa
  fattoria: (p) => { p.forma([[50, 124], [50, 40], [64, 26], [78, 40], [78, 124]], '#c9a27a', { piatto: true, w: 5 }); p.linea([[8, 70], [50, 74]], { w: 6, c: '#8a6a4c' }).linea([[78, 74], [122, 70]], { w: 6, c: '#8a6a4c' }); p.forma(p.giro(64, 16, 9).slice(0, -1) as P[], '#ff9ac1', { piatto: true, w: 4 }); },
  // la torcia del castello
  aeroporto: (p) => { p.forma([[54, 124], [48, 58], [80, 58], [74, 124]], '#a8825c', { piatto: true, w: 5 }); p.linea([[42, 58], [86, 58]], { w: 8 }); p.forma([[64, 4], [80, 30], [78, 52], [50, 52], [46, 32]], '#ffb63d', { morbido: true, piatto: true, w: 5 }); },
  infinita: (p) => { p.forma([[64, 116], [26, 74], [30, 40], [52, 34], [64, 52], [76, 34], [98, 40], [102, 74]], '#f0415f', { morbido: true, piatto: true, w: 6 }); },
};

export class Bordi {
  readonly gruppo = new THREE.Group();
  private pos = new Float32Array(QUANTI * 2 * 12);
  private geo = new THREE.BufferGeometry();
  private foglio: THREE.CanvasTexture;
  private quadro = uniform(0);
  private strada = uniform(0);
  private volte = 0;
  private forza = uniform(0);
  private aria: THREE.Mesh;
  private paletti: THREE.Mesh;
  constructor(id: CorsaId, private lontano: number, private larghezza: (m: number) => readonly [number, number], tratti: number) {
    const c = document.createElement('canvas'); c.width = LATO * 2; c.height = LATO;
    const t = c.getContext('2d')!;
    for (const q of [0, 1]) { t.save(); t.beginPath(); t.rect(q * LATO + 1, 1, LATO - 2, LATO - 2); t.clip(); t.translate(q * LATO, 0); COSE[id](new Penna(t, 5 + q * 7, 5, NERO, 1.8), t); t.restore(); }
    const f = (this.foglio = new THREE.CanvasTexture(c)); f.colorSpace = THREE.SRGBColorSpace; f.anisotropy = 4;
    const n = QUANTI * 2, uv = new Float32Array(n * 8), idx: number[] = [];
    for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); }
    const pa = new THREE.BufferAttribute(this.pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', pa); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), Q = this.quadro;
    m.fragmentNode = Fn(() => {
      const u = attribute('uv', 'vec2'), k = texture(f, vec2(u.x.add(mod(floor(Q), 2)).mul(0.5), u.y)), d = length(positionWorld.xz.sub(cameraPosition.xz));
      return vec4(k.rgb, k.a.mul(smoothstep(lontano * 0.8, lontano * 0.5, d)).mul(smoothstep(1.4, 2.6, d)).mul(0.96));
    })();
    this.paletti = new THREE.Mesh(this.geo, m); this.paletti.frustumCulled = false; this.paletti.renderOrder = -5;
    // ---- tratti di matita nell'aria: strisce lunghe e sottili che vengono incontro, più in fretta del terreno
    const g = new THREE.BufferGeometry(), p2 = new Float32Array(tratti * 12), a = new Float32Array(tratti * 16), ix: number[] = [];
    for (let i = 0; i < tratti; i++) {
      const r = (k: number): number => { const v = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
      const l = i % 2 ? 1 : -1, x = l * (5.2 + r(1) * 4.2), y = 0.35 + r(2) * 5.4, largo = 0.034 + r(3) * 0.055, q = Math.hypot(x, y - 2.4), nx = -(y - 2.4) / q, ny = x / q, lungo = 2.2 + r(4) * 3;
      for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, z = k < 2 ? 0 : 1; p2.set([x + nx * largo * s, y + ny * largo * s, z * lungo], (i * 4 + k) * 3); a.set([r(5), i / tratti, z, s], (i * 4 + k) * 4); }
      ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g.setAttribute('dato', new THREE.BufferAttribute(a, 4)); g.setIndex(ix);
    const ma = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), S = this.strada, F = this.forza, d = attribute('dato', 'vec4');
    ma.positionNode = Fn(() => { const p = attribute('position', 'vec3'), z = fract(d.x.add(S.div(46))).mul(46).sub(42); return vec3(p.x, p.y.add(sin(p.z.mul(1.7).add(d.x.mul(40))).mul(0.02)), z.add(p.z)); })();
    const vd = varying(d), vz = varying(fract(d.x.add(S.div(46))));
    ma.fragmentNode = Fn(() => { const punta = smoothstep(0, 0.3, vd.z).mul(smoothstep(1, 0.75, vd.z)), acceso = smoothstep(vd.y.mul(0.8), vd.y.mul(0.8).add(0.2), F), bordo = smoothstep(1, 0.5, abs(vd.w)); return vec4(mix(vec3(0.09, 0.08, 0.1), vec3(0.36, 0.34, 0.42), vd.y), punta.mul(acceso).mul(bordo).mul(smoothstep(0.46, 0.76, vz)).mul(0.62)); })();
    this.aria = new THREE.Mesh(g, ma); this.aria.frustumCulled = false; this.aria.renderOrder = 5;
    this.gruppo.add(this.paletti, this.aria);
  }
  /** `s` di chi corre, `origine` = metri tolti alle coordinate, `forza` 0..1 quanto si sente il vento */
  aggiorna(s: number, origine: number, quadro: number, forza: number): void {
    this.quadro.value = quadro;
    this.strada.value = (s * 1.7) % 46;
    this.forza.value = forza;
    // le prime volte si disegna comunque, anche se non si vede: la scheda video si prepara durante il caricamento
    this.aria.visible = forza > 0.01 || this.volte++ < 4;
    this.aria.position.set(0, 0, -(s - origine));
    const primo = Math.floor((s - 4) / PASSO), { pos } = this;
    for (let i = 0; i < QUANTI; i++) {
      // dal più lontano al più vicino
      const m = (primo + QUANTI - 1 - i) * PASSO, [a, b] = this.larghezza(m), z = -(m - origine), nasce = Math.min(1, (this.lontano - (m - s)) / 8);
      for (const l of [0, 1]) {
        const x = l ? (b + 1 - CORSIE / 2) * LARGA + 0.62 : (a - CORSIE / 2) * LARGA - 0.62, w = ALTO / 2, h = ALTO * Math.max(0.01, nasce), j = (i * 2 + l) * 12;
        pos[j] = x - w; pos[j + 1] = 0; pos[j + 3] = x + w; pos[j + 4] = 0; pos[j + 6] = x - w; pos[j + 7] = h; pos[j + 9] = x + w; pos[j + 10] = h;
        pos[j + 2] = pos[j + 5] = pos[j + 8] = pos[j + 11] = z;
      }
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
  libera(): void { this.foglio.dispose(); for (const m of [this.paletti, this.aria]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
