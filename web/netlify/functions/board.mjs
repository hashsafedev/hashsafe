// GET /api/board[?net=testnet]: the public board, read straight from the chain. HYPE held = the contract's balance;
// open vaults = every pubkeyHash that got a deposit (or a split remainder), minus the ones closed or split. cached 60 s.
// the contract comes from HASHSAFE_CONTRACT (or brand.json); until it is set the board answers "no vaults yet".
import brand from "../../assets/brand.json" with { type: "json" };
import { rpc } from "./rpc.mjs";
import { hypePrice } from "../lib/price.mjs";
const T = {
  deposited: "0x2dcdaad87b561ba5a69835009b4c53ef9d3c41ca6cc9574049187659d6c6a715", // Deposited(bytes32,address,uint256,uint256)
  closed: "0x609707de829d80bde55b06589fddf18eeacf35fe1e3716346fcfba0824a62c81", // Closed(bytes32,address,uint256)
  split: "0x3dc6f555a1203ac65ed0b7b7bdec08cf9f7e7dcae094ce7a4708ebc4f7306bd9", // Split(bytes32,bytes32,address,uint256,uint256)
};
const json = (status, body, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } });
const hex = (n) => "0x" + BigInt(n).toString(16);

/** count open vaults and the HYPE held, from the contract's own events. fromBlock = the deploy block. */
export async function board(net, contract, fromBlock = 0, step = 2_000_000) {
  const head = Number(BigInt(await rpc(net, ["eth_blockNumber", []])));
  const logs = [];
  for (let a = fromBlock; a <= head; a += step) {
    const b = Math.min(head, a + step - 1);
    logs.push(...await rpc(net, ["eth_getLogs", [{ address: contract, fromBlock: hex(a), toBlock: hex(b), topics: [[T.deposited, T.closed, T.split]] }]]));
  }
  const live = new Set(), spent = new Set();
  for (const l of logs) {
    const [t, h1, h2] = l.topics;
    if (t === T.deposited) live.add(h1);
    else if (t === T.closed) spent.add(h1);
    else if (t === T.split) { spent.add(h1); live.add(h2); }
  }
  for (const h of spent) live.delete(h);
  const hype = Number(BigInt(await rpc(net, ["eth_getBalance", [contract, "latest"]]))) / 1e18;
  return { open: live.size, ever: new Set([...live, ...spent]).size, hype_total: hype, events: logs.length, head };
}

export default async (req) => {
  const net = new URL(req.url).searchParams.get("net") === "testnet" ? "testnet" : "mainnet";
  const contract = net === "testnet" ? process.env.HASHSAFE_TESTNET_CONTRACT || brand.testnet_contract : process.env.HASHSAFE_CONTRACT || brand.contract;
  if (!contract) return json(200, { net, contract: null, open: 0, ever: 0, hype_total: 0, usd_total: 0, empty: true, note: "No vaults yet." }, "public, max-age=60");
  const from = Number(process.env.HASHSAFE_FROM_BLOCK || (net === "mainnet" ? brand.contract_block : 0) || 0);
  try {
    const [b, price] = await Promise.all([board(net, contract.toLowerCase(), from), hypePrice()]);
    return json(200, { net, contract, ...b, empty: b.ever === 0, usd_total: price == null ? null : Math.round(b.hype_total * price), at: new Date().toISOString() }, "public, max-age=60");
  } catch {
    return json(502, { error: "The Elysium RPC didn't answer." });
  }
};

export const config = { path: "/api/board" };
