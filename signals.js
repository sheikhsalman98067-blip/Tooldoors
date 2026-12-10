// PRIVATE SIGNAL ENGINE: port of the "Tooldoors" Pine Script. Runs on the server only.
// Never place this file inside /public. Signals use CLOSED candles only, so they never repaint.
const P = { fast: 9, slow: 20, rsi: 14, buy: 55, sell: 45 };

function ema(v, n) { // Pine ta.ema: seeded with the first value
  const a = 2 / (n + 1), o = []; let e;
  for (let i = 0; i < v.length; i++) { e = i === 0 ? v[0] : a * v[i] + (1 - a) * e; o.push(e); }
  return o;
}
function rma(v, n) { // Pine ta.rma: seeded with the SMA of the first n valid values (v[0] is NaN)
  const o = new Array(v.length).fill(NaN); let s = 0;
  for (let i = 1; i < v.length; i++) {
    if (i < n) s += v[i];
    else if (i === n) { s += v[i]; o[i] = s / n; }
    else o[i] = (o[i - 1] * (n - 1) + v[i]) / n;
  }
  return o;
}
function rsi(c, n) { // Pine ta.rsi
  const up = [NaN], dn = [NaN];
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; up.push(Math.max(d, 0)); dn.push(Math.max(-d, 0)); }
  const u = rma(up, n), d = rma(dn, n);
  return c.map((_, i) => isNaN(u[i]) ? NaN : d[i] === 0 ? 100 : u[i] === 0 ? 0 : 100 - 100 / (1 + u[i] / d[i]));
}
function run(k) { // k: closed candles, oldest first
  const c = k.map(x => x.close), f = ema(c, P.fast), s = ema(c, P.slow), r = rsi(c, P.rsi), out = [];
  let wb = false, ws = false;
  for (let i = 1; i < k.length; i++) {
    if (f[i] > s[i] && f[i - 1] <= s[i - 1]) { wb = true; ws = false; }   // ta.crossover
    if (f[i] < s[i] && f[i - 1] >= s[i - 1]) { ws = true; wb = false; }   // ta.crossunder
    if (wb && r[i] >= P.buy) { out.push({ time: k[i].time, side: 'BUY', price: c[i] }); wb = false; }
    if (ws && r[i] <= P.sell) { out.push({ time: k[i].time, side: 'SELL', price: c[i] }); ws = false; }
  }
  return out;
}
module.exports = { run };
