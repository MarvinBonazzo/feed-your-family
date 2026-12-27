/** una terna: posizione, destra, su, avanti (12 numeri) */
export type Terna = Float32Array;
/** da mondo a chi vola: scrive in `out` la terna `t` vista dalla terna `da` (x a destra, y in alto, z indietro) */
export function relativa(da: Terna, t: Terna, out: Terna, o = 0, i = 0): void {
  const px = t[i] - da[0], py = t[i + 1] - da[1], pz = t[i + 2] - da[2];
  const D = (x: number, y: number, z: number, k: number): void => { out[k] = x * da[3] + y * da[4] + z * da[5]; out[k + 1] = x * da[6] + y * da[7] + z * da[8]; out[k + 2] = -(x * da[9] + y * da[10] + z * da[11]); };
  D(px, py, pz, o); D(t[i + 3], t[i + 4], t[i + 5], o + 3); D(t[i + 6], t[i + 7], t[i + 8], o + 6); D(t[i + 9], t[i + 10], t[i + 11], o + 9);
}
