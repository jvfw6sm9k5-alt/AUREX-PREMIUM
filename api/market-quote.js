export default async function handler(req, res) {
  const symbol = String(req.query?.symbol || "").toUpperCase();
  const allowed = new Set(["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","AVGO","BRK-B","JPM","LLY","V","WMT","NFLX","AMD","COST","ORCL","CRM","PLTR","COIN","DIS","UBER","INTC","QQQ","SPY"]);
  if (!allowed.has(symbol)) return res.status(400).json({ error: "Unsupported symbol" });
  try {
    const response = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(symbol) + "?range=1d&interval=1m", {
      headers: { "User-Agent": "Mozilla/5.0 AUREX-PaperTrading/1.0" }
    });
    if (!response.ok) return res.status(502).json({ error: "Quote provider unavailable" });
    const payload = await response.json();
    const result = payload?.chart?.result?.[0];
    const price = result?.meta?.regularMarketPrice ?? result?.indicators?.quote?.[0]?.close?.filter(Number.isFinite).at(-1);
    if (!Number.isFinite(price)) return res.status(404).json({ error: "No quote available" });
    res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=30");
    return res.status(200).json({ symbol, price, currency: result.meta.currency || "USD", marketState: result.meta.marketState || "UNKNOWN", timestamp: result.meta.regularMarketTime || null });
  } catch (error) {
    return res.status(502).json({ error: "Unable to retrieve quote" });
  }
}