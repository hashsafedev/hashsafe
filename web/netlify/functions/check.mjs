// GET /api/check?address=0x…: what one Elysium address holds and whether its curve key is already public. read only.
// a wallet's public key goes on chain with its first sent transaction, so a nonce above 0 means anyone can read it.
import { rpc } from "./rpc.mjs";
import { hypePrice } from "../lib/price.mjs";
const ADDR = /^0x[0-9a-fA-F]{40}$/;
const json = (status, body, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } });

export default async (req) => {
  const raw = (new URL(req.url).searchParams.get("address") || "").trim();
  if (!ADDR.test(raw)) return json(400, { error: "Not an Elysium address." });
  const address = raw.toLowerCase();
  try {
    const [[code, bal, nonce], price] = await Promise.all([
      rpc("mainnet", [["eth_getCode", [address, "latest"]], ["eth_getBalance", [address, "latest"]], ["eth_getTransactionCount", [address, "latest"]]]),
      hypePrice(),
    ]);
    const hype = Number(BigInt(bal)) / 1e18;
    const n = Number(BigInt(nonce));
    // code first, since contracts have a nonce too. 0xef0100… is a wallet that points at code (eip-7702): still a curve key.
    const kind = code && code !== "0x" ? (code.toLowerCase().startsWith("0xef0100") ? "delegated" : "contract") : "wallet";
    return json(200, {
      address, kind, hype, nonce: n,
      key_public: kind === "contract" ? null : kind === "delegated" || n > 0,
      hype_usd: price, usd_total: price == null ? null : Math.round(hype * price * 100) / 100,
    }, "public, max-age=15");
  } catch {
    return json(502, { error: "The Elysium RPC didn't answer." });
  }
};

export const config = { path: "/api/check" };
