// key files: plain json, or locked with an optional password (pbkdf2-sha256 600k + aes-256-gcm, webcrypto). never leaves the page.
import * as V from "../../contracts/client/src/index.ts";
export const FORMAT = "hashsafe-key";
export const LOCKED = "hashsafe-key-locked";
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** a fresh key: a random 32-byte seed, 30 chains derived from it (keccak256("hashsafe:sk:v1" || seed || i)[..28]) */
export type SeedKey = V.HashKey & { seed: Uint8Array };
export function newKey(): SeedKey {
  const seed = crypto.getRandomValues(new Uint8Array(32));
  return { ...V.keyFromSeed(seed), seed };
}
export function keyToFile(key: SeedKey, dom: V.Domain): string {
  return JSON.stringify({
    format: FORMAT, version: 1, chainId: Number(dom.chainId), contract: dom.contract, vault: key.pubkeyHash,
    seed: V.toHex(key.seed),
    note: "Your Hashsafe key. It signs one withdrawal of this vault. Keep it offline.",
  }, null, 2);
}
export function keyFromFile(text: string): SeedKey {
  let j: any;
  try { j = JSON.parse(text); } catch { throw new Error("That isn't a Hashsafe key file."); }
  if (j?.format !== FORMAT || typeof j.seed !== "string") throw new Error("That isn't a Hashsafe key file.");
  const seed = V.fromHex(j.seed);
  if (seed.length !== 32) throw new Error("That isn't a Hashsafe key file.");
  const key = { ...V.keyFromSeed(seed), seed };
  if (j.vault && String(j.vault).toLowerCase() !== key.pubkeyHash.toLowerCase()) throw new Error("This key file doesn't match its vault.");
  return key;
}

async function aesKey(pw: string, salt: Uint8Array, iter: number) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function lockFile(plain: string, pw: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600_000;
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(pw, salt, iter), new TextEncoder().encode(plain)));
  return JSON.stringify({ format: LOCKED, version: 1, kdf: "pbkdf2-sha256", iterations: iter, cipher: "aes-256-gcm", salt: b64(salt), iv: b64(iv), data: b64(ct),
    note: "Your Hashsafe key, locked with your password. You'll need the password to withdraw." }, null, 2);
}
export const isLocked = (text: string) => { try { return JSON.parse(text)?.format === LOCKED; } catch { return false; } };
export async function openFile(text: string, pw: string): Promise<SeedKey> {
  if (!isLocked(text)) return keyFromFile(text);
  if (!pw) throw new Error("This key file has a password. Type it in the password box, then drop the file again.");
  const j = JSON.parse(text);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(j.iv) }, await aesKey(pw, unb64(j.salt), Number(j.iterations)), unb64(j.data));
    return keyFromFile(new TextDecoder().decode(pt));
  } catch (e: any) {
    if (e?.name === "OperationError") throw new Error("Wrong password for this key file.");
    throw e;
  }
}
