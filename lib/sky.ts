// The living seafront: turns a time of day in Brighton into a sky.
// Self-contained on purpose: it is also inlined (via toString) so the right sky is there before first paint.
export function applySky(el: HTMLElement, minutes: number, doy: number, offset: number) {
  const rad = Math.PI / 180;
  const dec = -23.44 * Math.cos(((360 / 365) * (doy + 10)) * rad) * rad;
  const lat = 50.82 * rad;
  const ha = ((minutes - offset) / 4 - 180) * rad; // hour angle: 0 at solar noon
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha)) / rad;
  // altitude, sky top, sky middle, horizon, far sea, near sea
  const K: [number, string, string, string, string, string][] = [
    [-15, '050d2a', '0a1a45', '1b3470', '0f2454', '050e2b'],
    [-9, '0a184a', '1f357f', '6b5b9e', '2a3372', '0a1740'],
    [-3, '16297a', '7d3f7d', 'ff9d5c', '7a4f7f', '1b2a66'],
    [3, '124f9f', '9c4d6e', 'ffc978', '7d7ba0', '174a8c'],
    [9, '0c58b0', '2a72bd', 'ffe3b0', '4b93c6', '0f56a6'],
    [18, '0a57b4', '1f74cc', 'bfe4fb', '2f8bcf', '0057b8'],
  ];
  let i = 0;
  while (i < K.length - 2 && alt > K[i + 1][0]) i++;
  const f = Math.max(0, Math.min(1, (alt - K[i][0]) / (K[i + 1][0] - K[i][0])));
  const mix = (a: string, b: string) =>
    'rgb(' + [0, 2, 4].map((n) => Math.round(parseInt(a.slice(n, n + 2), 16) * (1 - f) + parseInt(b.slice(n, n + 2), 16) * f)).join(' ') + ')';
  const s = el.style;
  ['--s1', '--s2', '--s3', '--w1', '--w2'].forEach((v, n) => s.setProperty(v, mix(K[i][n + 1] as string, K[i + 1][n + 1] as string)));
  const c = (x: number) => String(Math.max(0, Math.min(1, x)).toFixed(3));
  const h = ((ha / rad + 540) % 360) - 180; // -180..180, west positive
  s.setProperty('--lit', c((5 - alt) / 8));
  s.setProperty('--stars', c((-5 - alt) / 8));
  s.setProperty('--day', c((alt + 2) / 10));
  s.setProperty('--sunx', (900 + h * 2.6).toFixed(1) + 'px');
  s.setProperty('--alt', alt.toFixed(2));
  s.setProperty('--glow', c(1 - Math.abs(alt - 1) / 9));
  s.setProperty('--birds', c(1.25 - Math.abs(alt - 0.5) / 8));
  return alt;
}
