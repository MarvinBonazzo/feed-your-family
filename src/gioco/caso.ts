/** Numeri a caso ripetibili: dallo stesso seme nasce sempre la stessa corsa, su ogni dispositivo. */
export class Caso {
  private a: number;
  /** a che punto si è: rimettendolo si rifà lo stesso pezzo di sorte */
  get punto(): number { return this.a; }
  set punto(a: number) { this.a = a; }
  constructor(seme: number) { this.a = seme >>> 0; }
  /** fra 0 (compreso) e 1 (escluso) */
  n(): number {
    let t = (this.a = (this.a + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  fra(a: number, b: number): number { return a + (b - a) * this.n(); }
  /** intero fra a e b, compresi */
  int(a: number, b: number): number { return a + Math.floor(this.n() * (b - a + 1)); }
  si(p: number): boolean { return this.n() < p; }
  uno<T>(v: readonly T[]): T { return v[Math.floor(this.n() * v.length)]; }
  /** uno a caso, ma chi pesa di più esce più spesso */
  pesato<T>(v: readonly T[], peso: (x: T) => number): T {
    let tot = 0;
    for (const x of v) tot += peso(x);
    let r = this.n() * tot;
    for (const x of v) if ((r -= peso(x)) < 0) return x;
    return v[v.length - 1];
  }
}
