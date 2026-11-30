// HYPE in dollars, from Hyperliquid's public info api (mid price). null when it can't be read.
export async function hypePrice() {
  try {
    const r = await fetch("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "allMids" }), signal: AbortSignal.timeout(6000) });
    const p = Number((await r.json())?.HYPE);
    return p > 0 ? p : null;
  } catch { return null; }
}
