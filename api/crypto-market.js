export default async function handler(req, res) {
  const mode = String(req.query?.mode || "prices").toLowerCase();
  const symbol = String(req.query?.symbol || "BTCUSDT").toUpperCase();
  const allowed = new Set(["BTCUSDT","ETHUSDT","BNBUSDT","SOLUSDT","XRPUSDT","ADAUSDT","DOGEUSDT","TRXUSDT","AVAXUSDT","LINKUSDT","DOTUSDT","LTCUSDT","BCHUSDT","TONUSDT","SHIBUSDT","SUIUSDT","NEARUSDT","APTUSDT","UNIUSDT","AAVEUSDT","ETCUSDT","XLMUSDT","ATOMUSDT","FILUSDT","ICPUSDT","HBARUSDT","PEPEUSDT","RENDERUSDT","INJUSDT","OPUSDT","ARBUSDT"]);
  const base = "https://data-api.binance.vision/api/v3/";
  try {
    let path;
    if (mode === "prices") path = "ticker/price";
    else if (mode === "klines" && allowed.has(symbol)) {
      const interval = ["1m","5m","15m","1h","4h","1d"].includes(String(req.query?.interval)) ? String(req.query.interval) : "1m";
      path = "klines?symbol=" + encodeURIComponent(symbol) + "&interval=" + interval + "&limit=240";
    } else if (mode === "aggTrades" && allowed.has(symbol)) {
      path = "aggTrades?symbol=" + encodeURIComponent(symbol) + "&limit=1000";
    } else if (mode === "exchangeInfo") path = "exchangeInfo";
    else return res.status(400).json({ error: "Unsupported market request" });
    const upstream = await fetch(base + path, { headers: { "User-Agent": "AUREX-PaperTrading/1.0" } });
    if (!upstream.ok) return res.status(502).json({ error: "Binance market data unavailable", upstreamStatus: upstream.status });
    const data = await upstream.json();
    res.setHeader("Cache-Control", mode === "klines" || mode === "aggTrades" ? "s-maxage=3, stale-while-revalidate=5" : "s-maxage=2, stale-while-revalidate=3");
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({ error: "Unable to retrieve Binance market data" });
  }
}