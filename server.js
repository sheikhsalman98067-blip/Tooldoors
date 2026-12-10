const express = require('express'), path = require('path'), { run } = require('./signals');
const app = express();
const HOST = { spot: 'https://api.binance.com/api/v3', futures: 'https://fapi.binance.com/fapi/v1' };
const TF = ['1s','1m','3m','5m','15m','30m','1h','2h','4h','6h','8h','12h','1d','3d','1w','1M','1Y'];

// Subscription check (Whop goes here later). Return next() only for paying users.
const requireAccess = (req, res, next) => next();

const cache = new Map();
function cached(key, ttl, fn) {
  const h = cache.get(key); if (h && Date.now() - h.t < ttl) return h.p;
  const p = fn(); cache.set(key, { t: Date.now(), p }); p.catch(() => cache.delete(key)); return p;
}
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Binance ' + r.status); return r.json(); };
const row = k => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], vol: +k[5], closed: k[6] < Date.now() });

function yearly(k) { // 1Y candles built from monthly candles
  const g = new Map();
  for (const x of k) {
    const d = new Date(x.time * 1000), y = d.getUTCFullYear(), done = x.closed && d.getUTCMonth() === 11, a = g.get(y);
    if (!a) g.set(y, { ...x, time: Date.UTC(y, 0, 1) / 1000, closed: done });
    else { a.high = Math.max(a.high, x.high); a.low = Math.min(a.low, x.low); a.close = x.close; a.vol += x.vol; a.closed = done; }
  }
  return [...g.values()];
}

app.get('/api/symbols', requireAccess, async (req, res) => {
  try {
    res.json(await cached('sym', 36e5, async () => {
      const out = [];
      for (const m of ['spot', 'futures']) {
        const j = await get(HOST[m] + '/exchangeInfo');
        for (const s of j.symbols)
          if (s.quoteAsset === 'USDT' && s.status === 'TRADING' && (m === 'spot' || s.contractType === 'PERPETUAL'))
            out.push({ s: s.symbol, m, b: s.baseAsset });
      }
      return out;
    }));
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/candles', requireAccess, async (req, res) => {
  try {
    const { symbol = '', market = 'spot', tf = '1h', tail } = req.query;
    if (!TF.includes(tf) || !/^[A-Z0-9]{3,20}$/.test(symbol) || !HOST[market]) return res.status(400).json({ error: 'Bad request' });
    if (tf === '1s' && market === 'futures') return res.status(400).json({ error: '1s is available on spot pairs only' });
    const iv = tf === '1Y' ? '1M' : tf;
    let k = await cached(`k:${market}:${symbol}:${iv}`, 1000, async () =>
      (await get(`${HOST[market]}/klines?symbol=${symbol}&interval=${iv}&limit=1000`)).map(row));
    if (tf === '1Y') k = yearly(k);
    const sig = run(k.filter(x => x.closed));
    const n = Math.min(+tail || k.length, k.length), from = k[k.length - n].time;
    res.json({ candles: k.slice(-n), signals: sig.filter(s => s.time >= from) });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.use('/lib', express.static(path.join(__dirname, 'node_modules/lightweight-charts/dist')));
app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('TOOLDOORS BUY&SELL running'));
