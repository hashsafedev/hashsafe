// run: node ../../contracts/client/node_modules/tsx/dist/cli.mjs gen-data.ts remotion/src/data.ts
// trailer data: a demo key's 30 hash chains (fixed seed, burst visual only) + the mainnet canary's vault id and real 840-byte close signature.
import * as V from "../../contracts/client/src/index.ts";
import { keccak256 } from "../../contracts/client/node_modules/viem/_esm/index.js";
import { readFileSync, writeFileSync } from "node:fs";
const seed = V.fromHex(keccak256(new TextEncoder().encode("hashsafe trailer seed")));
const sk = V.secretsFromSeed(seed);
const chains = sk.map((s) => { const out: string[] = []; let v = s; for (let i = 0; i < 14; i++) { out.push(V.toHex(v).slice(2)); v = V.chain(v, 1); } return out; });
const c = JSON.parse(readFileSync("../../contracts/canary/canary-sig.json", "utf8"));
const sig = (c.sig as string[]).map((w) => w.slice(2)).join("");
if (sig.length !== 1680) throw new Error("sig not 840 bytes");
const data = { vault: c.pubkeyHash, chains, sig };
writeFileSync(process.argv[2], "export const D = " + JSON.stringify(data) + ";\n");
console.log(data.vault, sig.length / 2, chains.length, chains[0][0]);
