// mainnet canary: a fresh hash key, its close signature paying the deployer. the key is spent by the canary close.
import { writeFileSync } from "fs";
import { generateKey, signClose, toHex } from "../src/index.ts";
const contract = "0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6";
const deployer = "0x9A18d3cA21dEF8A8C1473834443aCF76ED21E6F0";
const key = generateKey();
const s = signClose(key, { chainId: 99901, contract }, deployer);
writeFileSync("../canary/canary-key.json", JSON.stringify({ chainId: 99901, contract, pubkeyHash: key.pubkeyHash, secrets: key.secrets.map(toHex), ends: key.ends.map(toHex) }, null, 1));
writeFileSync("../canary/canary-sig.json", JSON.stringify({ chainId: 99901, contract, pubkeyHash: key.pubkeyHash, recipient: deployer, decoyRecipient: "0x000000000000000000000000000000000000dEaD", digest: s.digest, steps: s.steps, sig: s.sig }, null, 1));
console.log(key.pubkeyHash, s.steps);
