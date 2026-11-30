// The raw Winternitz part of this client must match the Rust reference (program/wots),
// using the vectors that crate printed (copied to ../test/fixtures/rust-vectors.json).
// Those vectors use the reference secret tag "lastkey:sk:v1"; the chain hashing, digits,
// checksum, signing and pubkey hash are the same scheme HashSafe.sol verifies.
import { readFileSync } from "node:fs";
import * as h from "../src/index.ts";

const vec = JSON.parse(readFileSync(new URL("../../test/fixtures/rust-vectors.json", import.meta.url), "utf8"));
const REF_TAG = "lastkey:sk:v1";
let fails = 0, checks = 0;
const check = (name: string, a: string, b: string) => {
  checks++;
  const x = a.replace(/^0x/, "").toLowerCase(), y = b.replace(/^0x/, "").toLowerCase();
  if (x !== y) { fails++; console.log("FAIL", name, x.slice(0, 40), "!=", y.slice(0, 40)); }
};
for (const [i, c] of vec.cases.entries()) {
  const seed = h.fromHex(c.seed);
  const sk = h.secretsFromSeed(seed, REF_TAG);
  check(`c${i} secret0`, h.toHex(sk[0]), c.secret0);
  check(`c${i} secret29`, h.toHex(sk[29]), c.secret29);
  const key = h.keyFromSecrets(sk);
  check(`c${i} pubkeyHash`, key.pubkeyHash, c.pubkeyHash);
  for (const [label, s] of [["close", c.close], ["split", c.splitSig]] as const) {
    const d = h.digits(h.fromHex(s.digest));
    check(`c${i} ${label} digits`, h.toHex(d), s.digits);
    if (s.steps !== undefined) check(`c${i} ${label} steps`, String(h.verifySteps(d)), String(s.steps));
    check(`c${i} ${label} sig`, h.toHex(h.signDigits(key.secrets, d)), s.signature);
    check(`c${i} ${label} recover`, h.toHex(h.recoverPubkeyHash(h.fromHex(s.signature), d)), c.pubkeyHash);
  }
}
console.log(fails === 0 ? `rust vectors OK (${vec.cases.length} cases, ${checks} checks)` : `${fails} FAILURES`);
process.exit(fails ? 1 : 0);
