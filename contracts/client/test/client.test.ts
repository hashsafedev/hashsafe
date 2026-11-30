// Client-side behaviour: sign/verify round trips, guards, domain separation.
import * as h from "../src/index.ts";
import type { Address } from "viem";

let fails = 0, checks = 0;
const ok = (name: string, cond: boolean) => { checks++; if (!cond) { fails++; console.log("FAIL", name); } };
const throws = (name: string, f: () => unknown) => { let t = false; try { f(); } catch { t = true; } ok(name, t); };

const dom = { chainId: 99901n, contract: "0x5afe00000000000000000000000000000000cafe" as Address };
const to = "0x1111111111111111111111111111111111111111" as Address;
const key = h.generateKey();
const other = h.generateKey();

const c = h.signClose(key, dom, to);
ok("close sig has 30 words", c.sig.length === 30 && c.sig.every((w) => w.length === 2 + 56));
ok("close recovers", h.toHex(h.recoverPubkeyHash(c.sigPacked, c.digits)) === key.pubkeyHash);
ok("steps = sum digits", c.steps === [...c.digits].reduce((a, b) => a + b, 0));
const d2 = h.digits(h.closeDigest(dom, key.pubkeyHash, "0x2222222222222222222222222222222222222222"));
ok("other recipient does not recover", h.toHex(h.recoverPubkeyHash(c.sigPacked, d2)) !== key.pubkeyHash);
const d3 = h.digits(h.closeDigest({ ...dom, chainId: 1n }, key.pubkeyHash, to));
ok("other chain does not recover", h.toHex(h.recoverPubkeyHash(c.sigPacked, d3)) !== key.pubkeyHash);

const s = h.signSplit(key, dom, { amount: 5n, newPubkeyHash: other.pubkeyHash, recipient: to });
ok("split recovers", h.toHex(h.recoverPubkeyHash(s.sigPacked, s.digits)) === key.pubkeyHash);
ok("close and split digests differ", h.closeDigest(dom, key.pubkeyHash, to) !== h.splitDigest(dom, key.pubkeyHash, 0n, other.pubkeyHash, to));

throws("recipient = contract refused", () => h.signClose(key, dom, dom.contract));
throws("recipient = zero refused", () => h.signClose(key, dom, "0x0000000000000000000000000000000000000000"));
throws("split into same vault refused", () => h.signSplit(key, dom, { amount: 1n, newPubkeyHash: key.pubkeyHash, recipient: to }));
throws("split into zero vault refused", () => h.signSplit(key, dom, { amount: 1n, newPubkeyHash: ("0x" + "00".repeat(32)) as `0x${string}`, recipient: to }));
throws("negative amount refused", () => h.signSplit(key, dom, { amount: -1n, newPubkeyHash: other.pubkeyHash, recipient: to }));

// checksum bounds (same as the rust crate's checksum_bounds)
const z = h.digits(new Uint8Array(32));
ok("all-zero checksum", z[28] === (7140 >> 8) && z[29] === (7140 & 0xff));
const f = h.digits(new Uint8Array(32).fill(255));
ok("all-ff checksum", f[28] === 0 && f[29] === 0 && h.verifySteps(f) === 7140);

console.log(fails === 0 ? `client OK (${checks} checks)` : `${fails} FAILURES`);
process.exit(fails ? 1 : 0);
