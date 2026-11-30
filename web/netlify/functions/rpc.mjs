// POST /api/rpc[?net=testnet]: a narrow json-rpc proxy to the Elysium rpc. read methods only; transactions go
// out through the visitor's own wallet, never through here.
const ALLOW = new Set(["eth_chainId", "eth_blockNumber", "eth_getBalance", "eth_getTransactionCount", "eth_getCode", "eth_call",
  "eth_estimateGas", "eth_gasPrice", "eth_maxPriorityFeePerGas", "eth_feeHistory", "eth_getTransactionReceipt",
  "eth_getTransactionByHash", "eth_getBlockByNumber", "eth_getLogs", "net_version"]);
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const RPC = { mainnet: "https://rpc.elysium.kinetiq.xyz", testnet: "https://testnet-rpc.elysium.kinetiq.xyz" };
export const CHAIN_ID = { mainnet: 99901, testnet: 99801 };
export const rpcUrl = (net) => (net === "testnet" ? process.env.ELYSIUM_TESTNET_RPC_URL || RPC.testnet : process.env.ELYSIUM_RPC_URL || RPC.mainnet);

/** one json-rpc call ([method, params]) or a batch of them to Elysium; throws on a transport or rpc error. */
export async function rpc(net, calls) {
  const batch = Array.isArray(calls[0]);
  const list = batch ? calls : [calls];
  const body = list.map(([method, params], i) => ({ jsonrpc: "2.0", id: i + 1, method, params }));
  const r = await fetch(rpcUrl(net), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("rpc " + r.status);
  const out = (await r.json()).sort((a, b) => a.id - b.id);
  for (const x of out) if (x.error) throw new Error("rpc " + (x.error.message || "error"));
  return batch ? out.map((x) => x.result) : out[0].result;
}

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Post only." });
  const net = new URL(req.url).searchParams.get("net") === "testnet" ? "testnet" : "mainnet";
  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Bad JSON." }); }
  const calls = Array.isArray(body) ? body : [body];
  if (!calls.length || calls.length > 50) return json(400, { error: "Send 1 to 50 calls." });
  for (const c of calls) if (!ALLOW.has(c?.method)) return json(403, { error: `Method not allowed: ${c?.method}` });
  const r = await fetch(rpcUrl(net), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) })
    .catch(() => null);
  if (!r) return json(502, { error: "The Elysium RPC didn't answer." });
  return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
};

export const config = { path: "/api/rpc" };
