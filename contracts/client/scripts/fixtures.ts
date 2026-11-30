// Writes ../test/fixtures/ts-vectors.json: signatures made by this client for HashSafe at a
// fixed address on chain 99901. The Foundry suite replays them against the real contract and
// checks its own Solidity signer produces byte-identical output.
import { writeFileSync } from "node:fs";
import type { Address, Hex } from "viem";
import * as h from "../src/index.ts";

export const CONTRACT = "0x5afe00000000000000000000000000000000cafe" as Address;
export const CHAIN_ID = 99901n;
const dom = { chainId: CHAIN_ID, contract: CONTRACT };
const recipients: Address[] = [
  "0x1111111111111111111111111111111111111111",
  "0x00000000000000000000000000000000000000a1",
  "0xffffffffffffffffffffffffffffffffffffffff",
];
const cases = [];
for (let i = 0; i < 3; i++) {
  const seed = new Uint8Array(32).map((_, j) => (j * 7 + i * 31 + 1) & 0xff);
  const key = h.keyFromSeed(seed);
  const next = h.keyFromSeed(seed.map((b) => b ^ 0x5a));
  const amount = [0n, 123456789n, 10n ** 18n][i];
  const c = h.signClose(key, dom, recipients[i]);
  const s = h.signSplit(key, dom, { amount, newPubkeyHash: next.pubkeyHash, recipient: recipients[i] });
  cases.push({
    seed: h.toHex(seed),
    secrets: h.toHex(h.concat(...key.secrets)),
    pubkeyHash: key.pubkeyHash,
    newPubkeyHash: next.pubkeyHash,
    recipient: recipients[i],
    amount: "0x" + amount.toString(16).padStart(64, "0"),
    closeDigest: c.digest,
    closeDigits: h.toHex(c.digits),
    closeSig: h.toHex(c.sigPacked),
    splitDigest: s.digest,
    splitDigits: h.toHex(s.digits),
    splitSig: h.toHex(s.sigPacked),
  });
}
const out = { contract: CONTRACT, chainId: Number(CHAIN_ID), secretTag: h.SECRET_TAG, count: cases.length, cases };
writeFileSync(new URL("../../test/fixtures/ts-vectors.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`wrote ${cases.length} cases`);
