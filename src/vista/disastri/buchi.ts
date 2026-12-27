/**
 * Buchi nel foglio: la carta si strappa e sotto c'è la profondità vera. È una pezza piatta, ma ogni punto guarda dentro lungo la linea di vista: pareti, fondo e bordo di carta
 * strappata vengono da lì. Prima di aprirsi è solo una crepa disegnata.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luceIn, luci } from '../luci';
import { gira, piega, via } from '../via';
import { trama, tramaA } from './trama';
const { Fn, If, Loop, Break, abs, atan, attribute, cameraPosition, clamp, cos, dot, exp, float, floor, fract, int, length, max, min, mix, pow, sin, smoothstep, texture, time, uniform, varying, vec2, vec3, vec4 } = TSL as any;

/** cosa c'è sotto */
export type Fondo = 'roccia' | 'lava' | 'ghiaccio' | 'gorgo' | 'nero';
const MAX = 30, K = 12;
export class Buchi {
  readonly mesh: THREE.Mesh;
  private d = new Float32Array(MAX * K);
  private b = new THREE.InstancedInterleavedBuffer(this.d, K, 1);
  private g = new THREE.InstancedBufferGeometry();
  private n = 0;
  readonly quadro = uniform(0);
  constructor(readonly fondo: Fondo, roccia: THREE.Texture, passi: number) {
    const { g, b } = this; b.setUsage(THREE.DynamicDrawUsage);
    const pp: number[] = [], ii: number[] = [], NX = 6, NY = 16;
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) pp.push(x / NX, y / NY, 0);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const k = y * (NX + 1) + x; ii.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setIndex(ii);
    ['ba', 'bb', 'bc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const m = new THREE.MeshBasicNodeMaterial({ name: 'buchi', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
    const P = attribute('position', 'vec3') as any, A = attribute('ba', 'vec4') as any, B = attribute('bb', 'vec4') as any, C = attribute('bc', 'vec4') as any, L = varying(vec4(0)) as any, V = varying(vec3(0)) as any, Q = varying(vec4(0)) as any, R = varying(vec4(0)) as any, W = varying(vec3(0)) as any;
    // A: xa xb da db (senza margine) | B: apertura, disegno, seme, profondità | C: lampo dal fondo, giro, -, -
    m.positionNode = Fn(() => {
      const mg = float(1.1), x = mix(A.x.sub(mg), A.y.add(mg), P.x).toVar(), z = mix(A.z.sub(mg), A.w.add(mg), P.y).toVar(), q = piega(vec3(x, 0.03, z)).toVar(), c = cameraPosition.sub(q);
      L.assign(vec4(x.sub(A.x.add(A.y).mul(0.5)), z.sub(A.z.add(A.w).mul(0.5)), A.y.sub(A.x).mul(0.5), A.w.sub(A.z).mul(0.5)));
      V.assign(vec3(dot(gira(vec3(1, 0, 0), z), c), dot(gira(vec3(0, 1, 0), z), c), dot(gira(vec3(0, 0, 1), z), c)));
      Q.assign(B); R.assign(vec4(C.xy, x, z.add(via.s))); W.assign(luceIn(q));
      return q;
    })();
    // quanti passi si decide da fuori: se il numero è scritto nel programma, Windows lo srotola tutto e ci mette mezzo secondo a prepararlo
    const quanti = uniform(passi, 'int') as any;
    const tondo = fondo === 'gorgo' || fondo === 'nero', lato = 3.4;
    /** distanza dal bordo del buco: negativa dentro */
    const forma = (p: any, q: any, h: any, liv: any): any => {
      const n = tramaA(p.mul(0.085).add(q.z.mul(7)), liv).r.sub(0.5).mul(1.9).add(tramaA(p.mul(0.31).add(q.z.mul(3)), liv).b.sub(0.5).mul(tondo ? 0.2 : 0.75)) as any;
      if (tondo) { const r = min(h.x, h.y); return length(vec2(p.x.div(h.x.div(r)), p.y.div(h.y.div(r)))).sub(r.mul(q.x)).add(n.mul(0.16)); }
      // fessura: si allarga dal centro verso i lati, e alle punte si stringe
      const denti = abs(fract(p.x.mul(0.43).add(q.z.mul(9))).sub(0.5)).mul(1.5).add(abs(fract(p.x.mul(1.17).add(q.z.mul(4))).sub(0.5)).mul(0.6)), e = abs(p.y).add(n.mul(0.3)).add(denti).sub(0.35).div(h.y), punta = pow(clamp(e, 0, 1.2), 7), storta = n.mul(clamp(h.x.mul(0.5), 0.3, 0.85)).mul(smoothstep(0, 0.5, q.x));
      return abs(p.x.add(sin(p.y.mul(0.7).add(q.z.mul(20))).mul(0.35).mul(q.x.oneMinus()))).sub(h.x.mul(q.x).mul(punta.mul(0.6).oneMinus())).add(storta).add(smoothstep(0.96, 1.08, e).mul(2));
    };
    m.colorNode = Fn(() => {
      const h = L.zw, p0 = L.xy.toVar(), q = Q, giorno = luci.giorno as any, t = time as any;
      const s0 = forma(p0, q, h, 0).toVar(), dentro = smoothstep(0.03, -0.03, s0).mul(smoothstep(0.02, 0.1, q.x)).toVar();
      // --- il disegno prima dell'apertura: la crepa a pennarello, coi suoi rami
      const zig = p0.x.add(abs(fract(p0.y.mul(0.31).add(q.z)).sub(0.5)).sub(0.25).mul(1.5)).add(abs(fract(p0.y.mul(0.83).add(q.z.mul(3))).sub(0.5)).sub(0.25).mul(0.6)).add(sin(p0.y.mul(5).add(this.quadro.mul(2.1))).mul(0.03));
      const lungo = smoothstep(h.y.mul(q.y).add(0.3), h.y.mul(q.y), abs(p0.y)), ramo = min(abs(zig), abs(p0.x.sub(abs(p0.y.sub(h.y.mul(0.35))).mul(0.8)).sub(0.1)).add(smoothstep(h.x.mul(0.8), h.x, p0.x)).add(smoothstep(0.05, 0, p0.x)).add(smoothstep(h.y.mul(0.3), h.y.mul(0.5), p0.y.negate())));
      const riga = tondo ? smoothstep(0.1, 0.05, abs(fract(length(p0.div(h)).mul(2.2).sub(atan(p0.y, p0.x).div(6.283)).add(this.quadro.mul(0.13))).sub(0.5)).sub(0.42).abs()).mul(smoothstep(1, 0.92, length(p0.div(h)).div(max(q.y, 0.05)))) : smoothstep(0.1, 0.055, ramo).mul(lungo);
      const col = vec3(0.05, 0.045, 0.06).toVar(), alfa = riga.mul(smoothstep(0, 0.05, q.y)).mul(q.x.mul(5).oneMinus().clamp(0, 1)).toVar();
      If(dentro.greaterThan(0.01), () => {
        const prof = q.w, dir = V.negate().div(max(V.y, 0.05)).toVar(), y = float(0).toVar(), p = p0.toVar(), hit = float(-1).toVar(), passo = prof.div(float(quanti)), sp = s0.toVar(), yp = float(0).toVar();
        if (!tondo) Loop({ start: int(0), end: quanti, type: 'int', condition: '<' }, () => {
          yp.assign(y); y.addAssign(passo); p.assign(p0.add(dir.xz.mul(y)));
          const s = forma(p, q, h, 0).add(y.mul(0.07)).toVar();
          // le pareti hanno gradini di roccia
          s.addAssign(tramaA(vec2(p.y.mul(0.13), y.mul(0.3)).add(q.z), 0).r.sub(0.5).mul(0.55).mul(smoothstep(0, 0.6, y)));
          If(s.greaterThan(0), () => { const k = sp.negate().div(max(s.sub(sp), 1e-4)); y.assign(mix(yp, y, clamp(k, 0, 1))); p.assign(p0.add(dir.xz.mul(y))); hit.assign(1); Break(); });
          sp.assign(s);
        });
        const c = vec3(0).toVar(), giu = y.div(prof);
        if (fondo === 'roccia' || fondo === 'lava' || fondo === 'ghiaccio') {
          const uvp = vec2(R.w.add(p.y.sub(p0.y)).add(R.z.mul(0.3)).div(lato), y.div(lato)), r = texture(roccia, uvp).grad(TSL.dFdx(vec2(R.w, R.z)).div(lato), TSL.dFdy(vec2(R.w, R.z)).div(lato)) as any, sinistra = smoothstep(0.4, -0.4, p.x);
          const luce = mix(float(0.42), float(1.25), sinistra.oneMinus()).mul(exp(giu.mul(-3.1))).add(0.05);
          if (fondo === 'ghiaccio') {
            const n = trama(uvp.mul(0.7)).b as any; c.assign(mix(vec3(0.16, 0.52, 0.68), vec3(0.8, 0.95, 1), exp(giu.mul(-3.6)).mul(n.mul(0.6).add(0.5))).mul(luce.mul(0.7).add(0.35)));
            // in fondo l'acqua nera, che si muove
            const ond = trama(p.mul(0.12).add(vec2(t.mul(0.03), t.mul(0.021)))).r as any, ac = mix(vec3(0.006, 0.11, 0.19), vec3(0.42, 0.78, 0.88), pow(ond, 3.2)); c.assign(mix(ac, c, smoothstep(0.42, 0.3, giu)));
          } else {
            const gr = dot(r.rgb, vec3(0.3, 0.59, 0.11)), rb = mix(r.rgb, vec3(1.04, 0.95, 0.84).mul(gr), 0.72); c.assign(rb.mul(rb).mul(1.7).add(rb.mul(0.25)).mul(luce).mul(1.25));
            if (fondo === 'lava') {
              const n = trama(p.mul(0.11).add(vec2(t.mul(0.05), t.mul(-0.035)))).r.mul(0.65).add(trama(p.mul(0.29).sub(vec2(t.mul(0.07), 0))).b.mul(0.35)) as any, cal = pow(clamp(n.mul(1.5).sub(0.18), 0, 1), 1.6), lava = vec3(cal.mul(1.7).add(0.35), cal.mul(cal).mul(0.95).add(0.03), cal.mul(cal).mul(cal).mul(0.3));
              c.assign(mix(c.add(vec3(1.5, 0.34, 0.05).mul(pow(giu, 1.4)).mul(r.rgb.add(0.18)).mul(2.6)), lava.mul(1.25), smoothstep(0.86, 0.93, giu)));
            } else c.addAssign(vec3(0.02, 0.018, 0.02));
          }
          c.mulAssign(giorno.mul(0.85).add(0.15)); c.addAssign(W.mul(r.rgb).mul(exp(giu.mul(-3))).mul(1.4));
        } else if (fondo === 'gorgo') {
          // imbuto d'acqua: la spirale scende e accelera
          const rr = length(p0.div(h)).div(max(q.x, 0.1)).toVar(), an = atan(p0.y.div(h.y), p0.x.div(h.x)), sv = pow(max(rr, 0.03), -0.55), gi = an.div(6.283).add(sv.mul(0.42)).add(t.mul(0.42).mul(sv.mul(0.35).add(0.5)));
          const st = trama(vec2(gi.mul(3), rr.mul(0.55).sub(t.mul(0.09)))).rgb as any, sch = smoothstep(0.52, 0.82, st.r.mul(0.6).add(st.b.mul(0.5))), fo = exp(rr.mul(-3.4));
          c.assign(mix(vec3(0.005, 0.12, 0.24), vec3(0.05, 0.5, 0.62), rr).mul(st.g.mul(0.7).add(0.6))); c.assign(mix(c, vec3(0.93, 0.99, 1), sch.mul(smoothstep(0.08, 0.5, rr)).mul(0.62))); c.mulAssign(fo.mul(0.93).oneMinus());
          const lato2 = cos(an.add(0.9)).mul(0.3).add(0.85); c.mulAssign(lato2); c.assign(mix(c, vec3(0.96, 1, 1), smoothstep(0.9, 1.02, rr.add(st.r.mul(0.14))).mul(0.8))); c.mulAssign(giorno); c.addAssign(W.mul(0.3));
        } else {
          // buco nero: disco che gira, anello di luce, niente al centro
          const rr = length(p0.div(h)).div(max(q.x, 0.1)).toVar(), an = atan(p0.y.div(h.y), p0.x.div(h.x)), gi = an.div(6.283).add(pow(max(rr, 0.05), -1).mul(0.2)).add(t.mul(0.35).div(rr.add(0.35)));
          const st = trama(vec2(gi.mul(2), rr.mul(1.4))).rgb as any, disco = smoothstep(0.36, 0.47, rr).mul(smoothstep(1.02, 0.55, rr)), cal = disco.mul(st.r.mul(1.1).add(st.b.mul(0.7))).mul(cos(an.sub(0.6)).mul(0.45).add(1)).toVar();
          c.assign(vec3(pow(cal, 0.9).mul(1.5), pow(cal, 1.8).mul(0.85), pow(cal, 3).mul(0.7))); c.addAssign(vec3(1, 0.92, 0.8).mul(exp(pow(rr.sub(0.38).mul(26), 2).negate())).mul(1.3)); c.addAssign(vec3(0.02, 0.012, 0.05).mul(rr));
        }
        // orlo di carta strappata: bianco, sfilacciato, con l'ombra sotto
        const sf = tramaA(p0.mul(0.9).add(q.z), 0).a.mul(0.11).add(0.02) as any, orlo = smoothstep(sf.negate().sub(0.02), sf.negate(), s0), om = exp(s0.mul(5)).mul(0.55);
        c.mulAssign(om.oneMinus()); c.assign(mix(c, vec3(0.97, 0.96, 0.93).mul(giorno).add(W.mul(0.8)), orlo.mul(tondo && fondo === 'nero' ? 0 : 1)));
        col.assign(mix(col, c, dentro)); alfa.assign(max(alfa, dentro));
      });
      return vec4(clamp(col, 0, 1.2), alfa);
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -14;
  }
  inizia(quadro: number): void { this.n = 0; this.quadro.value = quadro; }
  /** `apre` 0..1 quanto è aperto, `segno` 0..1 quanto è lunga la crepa disegnata */
  metti(xa: number, xb: number, da: number, db: number, apre: number, segno: number, seme: number, prof: number): void {
    if (this.n >= MAX || db < -7 || segno <= 0) return;
    this.d.set([xa, xb, da, db, apre, segno, seme, prof, 0, 0, 0, 0], this.n++ * K);
  }
  fine(): void { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.b.needsUpdate = true; }
  libera(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
export { floor };
