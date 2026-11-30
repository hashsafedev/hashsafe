// every address, amount and live read shown in the film, in one place.
import { D } from "./data";

// 0x9A18…E6F0
const short = (a: string) => a.slice(0, 6) + "…" + a.slice(-4);

export const F = {
  // the wallet checker: a live read of Elysium mainnet, 2026-11-30 15:51:38 utc (21:21 ist): an EOA (eth_getCode 0x) with nonce 2181,
  // so its public key is on chain; balance 359.56622088544316 HYPE x HYPE 64.5055 (hyperliquid allMids) = $23,193.99.
  // found as the richest sender in the last 3,000 blocks (explorer /api/v2 sits behind a vercel checkpoint). formatted like web/src/js/landing.js
  check: {
    address: "0x989bb1f17c62256af690b517658a0a00d9ef2bd0",
    usd: "$23,194",
    hype: "359.5662",
    when: "live read, Nov 30",
  },
  // the mainnet canary vault (contracts/canary): its pubkeyHash is the vault id, and D.sig is its real close signature
  vault: D.vault,
  vaultShort: short(D.vault),
  file: `hashsafe-key-${D.vault.slice(2, 8)}.json`,
  // the deploy wallet: it paid for the canary deposit and received the close
  you: "0x9A18d3cA21dEF8A8C1473834443aCF76ED21E6F0",
  // the copied signature was sent with this recipient instead and reverted
  them: "0x000000000000000000000000000000000000dEaD",
  log: "reverted: InvalidSignature",
  // canary amount: 0.01 HYPE deposited, 0.01 HYPE withdrawn
  lock: "0.01",
  inside: "0.01",
  site: "hashsafe.fun",
  // the project's x account, drawn next to the real x logo on the end card, no @
  xHandle: "tryhashsafe",
  // the real mainnet runs (not on screen; for the record)
  tx: {
    contract: "0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6",
    deposit: "0x4443c932bc5eee75a4b155252a44173bb0b1ee8bc85b410f3b800f6e323e4220",
    copiedRejected: "0x9314fff4b078f368084c340eefb0da5bdcb5cf0501472322af775b1dd5fdde36",
    withdraw: "0x93382ba06d7b58935e23441ec28f2fa13409d5fd39e32651e97f67ba0382fc5b",
  },
  short,
};
