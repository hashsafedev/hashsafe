// HashSafe client: Winternitz one-time keys (w = 256, keccak256 truncated to 28 bytes,
// 28 message digits + 2-digit checksum, 30 chains) and the EVM messages HashSafe.sol signs.
// Browser-safe: viem for hashing and encoding, crypto.getRandomValues for randomness.
import { encodePacked, getAddress, isAddress, keccak256, type Address, type Hex } from "viem";

// ---------- scheme constants (must match src/HashSafe.sol) ----------
export const N = 28; // bytes per chain element
export const MSG_DIGITS = 28;
export const CHAINS = 30; // 28 message digits + 2 checksum digits
export const SIG_LEN = CHAINS * N; // 840
export const CHAIN_LEN = 256;
export const CLOSE_TAG = "hashsafe:close:v1";
export const SPLIT_TAG = "hashsafe:split:v1";
export const SECRET_TAG = "hashsafe:sk:v1";

const enc = new TextEncoder();

// ---------- byte helpers ----------
export function toHex(b: Uint8Array): Hex {
  let s = "0x";
  for (const x of b) s += x.toString(16).padStart(2, "0");
  return s as Hex;
}
export function fromHex(h: string): Uint8Array {
  const s = h.startsWith("0x") ? h.slice(2) : h;
  if (s.length % 2 !== 0 || /[^0-9a-f]/i.test(s)) throw new Error("bad hex");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}
export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const kec = (b: Uint8Array): Uint8Array => keccak256(b, "bytes");

// ---------- winternitz core ----------
/** Hash `x` forward `times` steps, truncating every step to 28 bytes. */
export function chain(x: Uint8Array, times: number): Uint8Array {
  let v = x;
  for (let i = 0; i < times; i++) v = kec(v).subarray(0, N);
  return v;
}

/** 28 message digits + checksum C = sum(255 - d_i) as two big-endian digits. */
export function digits(digest: Uint8Array | Hex): Uint8Array {
  const d = typeof digest === "string" ? fromHex(digest) : digest;
  if (d.length !== 32) throw new Error("digest must be 32 bytes");
  const out = new Uint8Array(CHAINS);
  out.set(d.subarray(0, MSG_DIGITS));
  let c = 0;
  for (let i = 0; i < MSG_DIGITS; i++) c += 255 - d[i];
  out[MSG_DIGITS] = c >> 8;
  out[MSG_DIGITS + 1] = c & 0xff;
  return out;
}

/** Keccak steps the contract runs to verify these digits (drives gas). */
export function verifySteps(d: Uint8Array): number {
  let s = 0;
  for (const x of d) s += x;
  return s;
}

/** Signer releases H^(256 - d_i)(secret_i) for each chain. */
export function signDigits(secrets: Uint8Array[], d: Uint8Array): Uint8Array {
  if (secrets.length !== CHAINS) throw new Error("need 30 secrets");
  return concat(...secrets.map((s, i) => chain(s, CHAIN_LEN - d[i])));
}

/** Verifier hashes each element d_i more times and hashes the 30 ends. */
export function recoverPubkeyHash(sig: Uint8Array, d: Uint8Array): Uint8Array {
  if (sig.length !== SIG_LEN) throw new Error("bad signature length");
  const ends: Uint8Array[] = [];
  for (let i = 0; i < CHAINS; i++) ends.push(chain(sig.subarray(i * N, (i + 1) * N), d[i]));
  return kec(concat(...ends));
}

// ---------- keys ----------
export interface HashKey {
  /** 30 secret chain starts, 28 bytes each. Whoever holds them can sign once. */
  secrets: Uint8Array[];
  /** 30 public chain ends, H^256(secret_i). */
  ends: Uint8Array[];
  /** keccak256(end_0 || ... || end_29): the vault id on chain. */
  pubkeyHash: Hex;
}

export function keyFromSecrets(secrets: Uint8Array[]): HashKey {
  if (secrets.length !== CHAINS || secrets.some((s) => s.length !== N)) throw new Error("need 30 secrets of 28 bytes");
  const sk = secrets.map((s) => Uint8Array.from(s));
  const ends = sk.map((s) => chain(s, CHAIN_LEN));
  return { secrets: sk, ends, pubkeyHash: toHex(kec(concat(...ends))) };
}

/** A fresh key from 30 random 28-byte secrets. */
export function generateKey(): HashKey {
  const secrets: Uint8Array[] = [];
  for (let i = 0; i < CHAINS; i++) {
    const s = new Uint8Array(N);
    globalThis.crypto.getRandomValues(s);
    secrets.push(s);
  }
  return keyFromSecrets(secrets);
}

/** Deterministic secrets from a 32-byte seed: keccak256(tag || seed || i)[..28]. */
export function secretsFromSeed(seed: Uint8Array, tag: string = SECRET_TAG): Uint8Array[] {
  if (seed.length !== 32) throw new Error("seed must be 32 bytes");
  const t = enc.encode(tag);
  const out: Uint8Array[] = [];
  for (let i = 0; i < CHAINS; i++) out.push(kec(concat(t, seed, Uint8Array.of(i))).subarray(0, N));
  return out;
}

export function keyFromSeed(seed: Uint8Array, tag: string = SECRET_TAG): HashKey {
  return keyFromSecrets(secretsFromSeed(seed, tag));
}

// ---------- messages (must match HashSafe.closeDigest / splitDigest) ----------
export interface Domain {
  chainId: bigint | number;
  contract: Address;
}

export function closeDigest(dom: Domain, pubkeyHash: Hex, recipient: Address): Hex {
  return keccak256(
    encodePacked(
      ["string", "uint256", "address", "bytes32", "address"],
      [CLOSE_TAG, BigInt(dom.chainId), dom.contract, pubkeyHash, recipient],
    ),
  );
}

export function splitDigest(dom: Domain, pubkeyHash: Hex, amount: bigint, newPubkeyHash: Hex, recipient: Address): Hex {
  return keccak256(
    encodePacked(
      ["string", "uint256", "address", "bytes32", "uint256", "bytes32", "address"],
      [SPLIT_TAG, BigInt(dom.chainId), dom.contract, pubkeyHash, amount, newPubkeyHash, recipient],
    ),
  );
}

// ---------- signing ----------
export interface Signed {
  digest: Hex;
  digits: Uint8Array;
  /** bytes28[30] as hex, ready for the contract call */
  sig: Hex[];
  /** the same 840 bytes packed */
  sigPacked: Uint8Array;
  /** keccak steps the contract will run */
  steps: number;
}

function sigToWords(sig: Uint8Array): Hex[] {
  const out: Hex[] = [];
  for (let i = 0; i < CHAINS; i++) out.push(toHex(sig.subarray(i * N, (i + 1) * N)));
  return out;
}

function checkAddr(a: Address, what: string) {
  if (!isAddress(a, { strict: false })) throw new Error(`bad ${what} address`);
  if (BigInt(a) === 0n) throw new Error(`${what} cannot be the zero address`);
}

function signDigest(key: HashKey, digest: Hex): Signed {
  const d = digits(digest);
  const sigPacked = signDigits(key.secrets, d);
  if (toHex(recoverPubkeyHash(sigPacked, d)) !== key.pubkeyHash) throw new Error("self-check failed");
  return { digest, digits: d, sig: sigToWords(sigPacked), sigPacked, steps: verifySteps(d) };
}

/**
 * Sign the one withdrawal this key will ever make: the whole vault to `recipient`.
 * Store the result and only resend it. Never sign a second message with the same key.
 */
export function signClose(key: HashKey, dom: Domain, recipient: Address): Signed {
  checkAddr(dom.contract, "contract");
  checkAddr(recipient, "recipient");
  // a send to the vault contract always reverts, and a second signature would weaken the key
  if (getAddress(recipient) === getAddress(dom.contract)) throw new Error("recipient cannot be the vault contract");
  return signDigest(key, closeDigest(dom, key.pubkeyHash, recipient));
}

/** Send `amount` to `recipient` and move the rest into `newPubkeyHash`. Same one-time rule. */
export function signSplit(
  key: HashKey,
  dom: Domain,
  args: { amount: bigint; newPubkeyHash: Hex; recipient: Address },
): Signed {
  checkAddr(dom.contract, "contract");
  checkAddr(args.recipient, "recipient");
  if (getAddress(args.recipient) === getAddress(dom.contract)) throw new Error("recipient cannot be the vault contract");
  if (args.amount < 0n || args.amount >= 1n << 256n) throw new Error("amount out of range");
  if (BigInt(args.newPubkeyHash) === 0n) throw new Error("new vault cannot be zero");
  if (args.newPubkeyHash.toLowerCase() === key.pubkeyHash.toLowerCase()) throw new Error("new vault must differ");
  return signDigest(key, splitDigest(dom, key.pubkeyHash, args.amount, args.newPubkeyHash, args.recipient));
}

// ---------- contract abi (the parts a client calls) ----------
export const hashSafeAbi = [
  { type: "function", name: "deposit", stateMutability: "payable", inputs: [{ name: "pubkeyHash", type: "bytes32" }], outputs: [] },
  {
    type: "function",
    name: "close",
    stateMutability: "nonpayable",
    inputs: [
      { name: "pubkeyHash", type: "bytes32" },
      { name: "sig", type: "bytes28[30]" },
      { name: "recipient", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "split",
    stateMutability: "nonpayable",
    inputs: [
      { name: "pubkeyHash", type: "bytes32" },
      { name: "sig", type: "bytes28[30]" },
      { name: "amount", type: "uint256" },
      { name: "newPubkeyHash", type: "bytes32" },
      { name: "recipient", type: "address" },
    ],
    outputs: [],
  },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "pubkeyHash", type: "bytes32" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "spent", stateMutability: "view", inputs: [{ name: "pubkeyHash", type: "bytes32" }], outputs: [{ type: "bool" }] },
] as const;
