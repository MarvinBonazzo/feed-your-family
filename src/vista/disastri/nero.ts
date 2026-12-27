/** Il buco nero del gran finale: un cerchio dove non c'è niente, l'anello di luce che gli gira attorno e il disco di plasma, che si vede anche sopra e sotto perché la luce si piega. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { luci } from '../luci';
import { gira, piega } from '../via';
import { trama } from './trama';
const { Fn, atan, attribute, cameraPosition, clamp, cross, exp, float, length, max, mix, normalize, pow, smoothstep, time, uniform, varying, vec2, vec3, vec4 } = TSL as any;
export class Nero {
  readonly mesh: THREE.Mesh;
  /** dove (lato, alto, metri davanti) e quanto è grande il cerchio nero */
  private dove = uniform(new THREE.Vector4(0, 18, 130, 0));
  private vita = uniform(0);
  private usato = false;
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2), m = new THREE.MeshBasicNodeMaterial({ name: 'nero', forceSinglePass: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }), P = attribute('position', 'vec3') as any, U = varying(vec2(0)) as any, D = this.dove as any, k = this.vita as any;
    m.positionNode = Fn(() => {
      const c = piega(D.xyz).toVar(), su = gira(vec3(0, 1, 0), D.z), qui = normalize(cameraPosition.sub(c)).toVar(), dx = normalize(cross(su, qui)).toVar(), alto = cross(qui, dx), R = D.w.mul(4.4);
      U.assign(P.xy.mul(4.4)); return c.add(dx.mul(P.x.mul(R))).add(alto.mul(P.y.mul(R)));
    })();
    m.colorNode = Fn(() => {
      const t = time as any, p0 = U.toVar(), a0 = float(0.2), p = vec2(p0.x.mul(TSL.cos(a0)).add(p0.y.mul(TSL.sin(a0))), p0.y.mul(TSL.cos(a0)).sub(p0.x.mul(TSL.sin(a0)))).toVar(), r = length(p).toVar();
      const lingue = (rr: any, an: any, sc: any): any => { const n = trama(vec2(an.div(6.2832).mul(3).add(t.mul(0.16).div(rr.mul(0.4).add(0.4))), rr.mul(0.31).add(sc))) as any, n2 = trama(vec2(an.div(6.2832).mul(7).add(t.mul(0.3).div(rr.mul(0.4).add(0.4))), rr.mul(0.83).add(sc))) as any; return n.r.mul(0.55).add(pow(n.b, 2).mul(0.5)).add(pow(n2.b, 3).mul(0.55)); };
      // il disco visto di taglio, davanti al buco
      const q = vec2(p.x, p.y.div(0.17)), rd = length(q), disco = smoothstep(1.15, 1.6, rd).mul(smoothstep(4.1, 1.9, rd)).mul(lingue(rd, atan(q.y, q.x), 0)).toVar(), dietro = smoothstep(0, 0.12, p.y).mul(smoothstep(1.06, 0.98, r));
      disco.mulAssign(dietro.oneMinus());
      // la parte dietro, che la gravità solleva sopra e sotto al cerchio
      const an = atan(p.y, p.x), arco = smoothstep(1.02, 1.12, r).mul(smoothstep(2.25, 1.16, r)).mul(mix(0.55, 1, smoothstep(-0.4, 0.7, p.y))).mul(lingue(r.mul(1.4), an, 0.4)), anello = exp(pow(r.sub(1.05).mul(24), 2).negate());
      const fianco = p.x.mul(-0.17).add(1), cal = max(disco.mul(1.35), arco.mul(1.05)).mul(clamp(fianco, 0.5, 1.6)).toVar();
      const luce = vec3(1).sub(exp(vec3(pow(cal, 0.8).mul(2.8), pow(cal, 1.6).mul(1.7), pow(cal, 2.8).mul(0.95)).mul(-1.4))).add(vec3(1, 0.9, 0.74).mul(anello));
      const nero = smoothstep(1.05, 0.99, r), alone = exp(max(r.sub(1), 0).mul(-1.5)).mul(0.72), forte = clamp(max(max(luce.r, luce.g), luce.b).mul(1.3), 0, 1), a = clamp(max(max(nero, alone), forte), 0, 1).mul(smoothstep(4.35, 3.2, length(vec2(p0.x, p0.y))));
      const c = mix(vec3(0.045, 0.02, 0.085).mul(alone.oneMinus()), vec3(0), nero).add(luce).add((luci.lampo as any).mul(0.2));
      return vec4(clamp(c, 0, 1.15), a.mul(smoothstep(0, 0.5, k)));
    })();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  inizia(): void { this.usato = false; }
  metti(x: number, y: number, d: number, raggio: number, vita: number): void { this.usato = vita > 0.01; (this.dove.value as THREE.Vector4).set(x, y, d, raggio * (0.35 + 0.65 * vita)); this.vita.value = vita; }
  fine(): void { this.mesh.visible = this.usato; }
  libera(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
