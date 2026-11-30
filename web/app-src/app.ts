// the Hashsafe app: open (make key, back it up, deposit HYPE) and withdraw (key file, recipient, one signature).
// the key is made and used in this browser only. reads go through our narrow proxy (/api/rpc); the wallet sends.
import {
  createPublicClient, createWalletClient, custom, http, defineChain, formatEther, parseEther, getAddress, isAddress,
  type Address, type Hex, type EIP1193Provider,
} from "viem";
import * as V from "../../contracts/client/src/index.ts";
import { lockFile, openFile, keyToFile, newKey, type SeedKey } from "./keylock.ts";

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const short = (a: string) => a.slice(0, 6) + "…" + a.slice(-4);
const hype = (wei: bigint) => Number(formatEther(wei)).toLocaleString("en-US", { maximumFractionDigits: 4 });
const MAX_HYPE = 100;
const CHAIN_ID = 99901;
const EXPLORER = "https://elysium.kinetiq.xyz";
const scan = (kind: "tx" | "address", id: string) => `${EXPLORER}/${kind}/${id}`;

const elysium = defineChain({
  id: CHAIN_ID, name: "Elysium", nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.elysium.kinetiq.xyz"] } },
  blockExplorers: { default: { name: "Elysium explorer", url: EXPLORER } },
});
const pub = createPublicClient({ chain: elysium, transport: http(`${location.origin}/api/rpc`) });

/* ---------- wallet: any injected EVM wallet (EIP-6963 first, then window.ethereum) ---------- */
let provider: EIP1193Provider | null = null;
const announced: EIP1193Provider[] = [];
addEventListener("eip6963:announceProvider", (e: any) => { if (e.detail?.provider) announced.push(e.detail.provider); });
dispatchEvent(new Event("eip6963:requestProvider"));
const findProvider = (): EIP1193Provider | null => announced[0] ?? (window as any).ethereum ?? null;

let wallet: Address | null = null;
async function ensureChain(p: EIP1193Provider) {
  const hex = "0x" + CHAIN_ID.toString(16);
  if ((await p.request({ method: "eth_chainId" })) === hex) return;
  try {
    await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (e: any) {
    if (e?.code !== 4902 && e?.data?.originalError?.code !== 4902) throw e;
    await p.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, chainName: "Elysium", nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: ["https://rpc.elysium.kinetiq.xyz"], blockExplorerUrls: [EXPLORER] }] });
  }
}
async function connect(): Promise<Address> {
  provider = findProvider();
  if (!provider) throw new Error("Open this page in a browser with an EVM wallet, like Rabby or MetaMask.");
  const [a] = (await provider.request({ method: "eth_requestAccounts" })) as Address[];
  await ensureChain(provider);
  wallet = getAddress(a);
  $$("[data-wallet]").forEach((n) => { n.textContent = short(wallet!); });
  $$("[data-connect]").forEach((b) => b.classList.add("done"));
  const rcp = $<HTMLInputElement>("#wd-to");
  if (rcp && !rcp.value) rcp.value = wallet;
  document.dispatchEvent(new Event("wallet"));
  return wallet;
}
$$("[data-connect]").forEach((b) => b.addEventListener("click", () => connect().catch((e) => note(b.closest(".step")!, e.shortMessage || e.message, true))));
const walletClient = () => createWalletClient({ account: wallet!, chain: elysium, transport: custom(provider!) });

async function confirm(hash: Hex) {
  const r = await pub.waitForTransactionReceipt({ hash, pollingInterval: 1200, timeout: 120_000 });
  if (r.status !== "success") throw new Error("The transaction didn't go through on chain.");
  return hash;
}

function note(step: Element, msg: string, bad = false) {
  const n = $(".note", step);
  if (!n) return;
  n.textContent = msg;
  n.classList.toggle("bad", bad);
}
const open = (step: string) => { const s = $(step); s.classList.add("open"); s.removeAttribute("aria-disabled"); };
const done = (step: string) => $(step).classList.add("done");
const download = (name: string, text: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const readFile = (input: HTMLInputElement) => new Promise<string>((ok, no) => {
  const f = input.files?.[0];
  if (!f) return no(new Error("No file chosen."));
  if (f.size > 8192) return no(new Error("That file is too big to be a Hashsafe key file."));
  f.text().then(ok, no);
});
function dropzone(zone: HTMLElement, onFile: (input: HTMLInputElement) => void) {
  const input = $<HTMLInputElement>("input[type=file]", zone);
  input.addEventListener("change", () => onFile(input));
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault(); zone.classList.remove("over");
    if (e.dataTransfer?.files?.length) { const dt = new DataTransfer(); dt.items.add(e.dataTransfer.files[0]); input.files = dt.files; onFile(input); }
  });
}
const errMsg = (e: any, fallback: string) => {
  const name = e?.cause?.data?.errorName || e?.data?.errorName;
  if (name === "VaultSpent") return "This vault has already been withdrawn. Make a new key for a new vault.";
  if (name === "InvalidSignature") return "The contract didn't accept this signature for that address.";
  if (e?.code === 4001 || /rejected|denied/i.test(e?.shortMessage || e?.message || "")) return "You cancelled it in your wallet.";
  return e?.shortMessage || e?.message || fallback;
};

/* ---------- tabs ---------- */
function tab(name: string) {
  $$("[data-tab]").forEach((t) => { const on = t.dataset.tab === name; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
  $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== name; });
}
$$("[data-tab]").forEach((t) => t.addEventListener("keydown", (e: KeyboardEvent) => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  e.preventDefault();
  const go = e.key === "Home" ? "open" : e.key === "End" ? "withdraw" : t.dataset.tab === "open" ? "withdraw" : "open";
  const el = document.querySelector(`[data-tab="${go}"]`) as HTMLElement | null;
  el?.click(); el?.focus();
}));
$$("[data-tab]").forEach((t) => t.addEventListener("click", () => { tab(t.dataset.tab!); history.replaceState(null, "", t.dataset.tab === "withdraw" ? "#withdraw" : "#open"); }));
tab(location.hash === "#withdraw" ? "withdraw" : "open");
addEventListener("hashchange", () => tab(location.hash === "#withdraw" ? "withdraw" : "open"));

/* ---------- boot: needs the contract ---------- */
fetch("/assets/brand.json").then((r) => r.json()).then((b: { contract?: string | null }) => {
  if (!b.contract || !isAddress(b.contract)) { $$("[data-panel]").forEach((p) => { p.hidden = true; }); $("#closed").hidden = false; return; }
  run(getAddress(b.contract));
});

function run(CONTRACT: Address) {
  const dom: V.Domain = { chainId: CHAIN_ID, contract: CONTRACT };
  const abi = V.hashSafeAbi;
  const read = <T>(functionName: string, args: unknown[]) => pub.readContract({ address: CONTRACT, abi, functionName, args } as any) as Promise<T>;

  /* ===== open ===== */
  let key: SeedKey | null = null;

  $("#mk-go").addEventListener("click", () => {
    key = newKey();
    $("#mk-out").innerHTML = `Your vault: <span class="mono" title="${key.pubkeyHash}">${short(key.pubkeyHash)}</span>`;
    $<HTMLButtonElement>("#mk-go").disabled = true;
    done("#s-make"); open("#s-back");
  });

  $("#bk-dl").addEventListener("click", async () => {
    if (!key) return;
    const pw = $<HTMLInputElement>("#bk-pw").value, pw2 = $<HTMLInputElement>("#bk-pw2").value;
    if (pw && pw.length < 8) return note($("#s-back"), "Use at least 8 characters, or leave the password empty.", true);
    if (pw !== pw2) return note($("#s-back"), "The two passwords don't match.", true);
    const plain = keyToFile(key, dom);
    download(`hashsafe-key-${key.pubkeyHash.slice(2, 8)}${pw ? "-locked" : ""}.json`, pw ? await lockFile(plain, pw) : plain);
    $("#bk-drop").classList.add("ready");
    note($("#s-back"), pw ? "Saved with a password only you know. Now drop the file back in." : "Saved? Now drop that file back in to prove it.");
  });

  dropzone($("#bk-drop"), async (input) => {
    try {
      const back = await openFile(await readFile(input), $<HTMLInputElement>("#bk-pw").value);
      if (!key || back.pubkeyHash.toLowerCase() !== key.pubkeyHash.toLowerCase()) throw new Error("That file is for a different vault.");
      note($("#s-back"), "Matches. Your key file is ready.");
      done("#s-back"); open("#s-lock");
    } catch (e: any) { note($("#s-back"), e.message || "That isn't the file we just made.", true); }
  });

  const amt = $<HTMLInputElement>("#lk-amt");
  $("#lk-go").addEventListener("click", async () => {
    const step = $("#s-lock");
    const n = Number(amt.value);
    if (!(n >= 0.01 && n <= MAX_HYPE)) return note(step, `Pick an amount from 0.01 to ${MAX_HYPE} HYPE.`, true);
    if (!key) return;
    const btn = $<HTMLButtonElement>("#lk-go"); btn.disabled = true;
    try {
      const from = wallet ?? (await connect());
      await ensureChain(provider!);
      const value = parseEther(String(n));
      const bal = await pub.getBalance({ address: from });
      if (bal < value + parseEther("0.001")) throw new Error("Not enough HYPE in this wallet for that amount plus gas.");
      if (await read<boolean>("spent", [key.pubkeyHash])) throw new Error("This vault has already been withdrawn. Make a new key for a new vault.");
      note(step, "Confirm it in your wallet…");
      const { request } = await pub.simulateContract({ address: CONTRACT, abi, functionName: "deposit", args: [key.pubkeyHash], value, account: from } as any);
      const hash = await confirm(await walletClient().writeContract(request as any));
      done("#s-lock");
      $("#lk-out").innerHTML = `<b>${n} HYPE is in your vault.</b> <a href="${scan("tx", hash)}" target="_blank" rel="noopener">See it on the explorer ↗</a>`;
      note(step, "");
      dispatchEvent(new Event("hashsafe:lock"));
    } catch (e: any) { note(step, errMsg(e, "That didn't go through."), true); btn.disabled = false; }
  });

  /* ===== withdraw ===== */
  let wkey: V.HashKey | null = null;
  let inside = 0n;
  const STORE = (pk: string) => `hashsafe:signed:${CHAIN_ID}:${CONTRACT}:${pk.toLowerCase()}`;
  type Saved = { recipient: Address; sig: Hex[] };

  dropzone($("#wd-drop"), async (input) => {
    const step = $("#w-key");
    try {
      wkey = await openFile(await readFile(input), $<HTMLInputElement>("#wd-pw").value);
      if (await read<boolean>("spent", [wkey.pubkeyHash])) throw new Error("This vault has already been withdrawn.");
      inside = await read<bigint>("balanceOf", [wkey.pubkeyHash]);
      if (inside === 0n) throw new Error("This vault is empty. Deposit to it from the Open tab first.");
      $("#wd-bal").innerHTML = `<span class="big">${hype(inside)}</span><small>HYPE inside</small> <span class="mono" title="${wkey.pubkeyHash}">${short(wkey.pubkeyHash)}</span>`;
      done("#w-key"); open("#w-to"); open("#w-go");
      const saved = localStorage.getItem(STORE(wkey.pubkeyHash));
      if (saved) {
        const s = JSON.parse(saved) as Saved;
        const to = $<HTMLInputElement>("#wd-to");
        to.value = s.recipient; to.readOnly = true;
        note($("#w-to"), "This key already signed its withdrawal to this address, so it goes here.");
      }
      note(step, "");
    } catch (e: any) { note(step, errMsg(e, "That isn't a Hashsafe key file."), true); }
  });

  $("#wd-go").addEventListener("click", async () => {
    const step = $("#w-go");
    if (!wkey) return;
    const raw = $<HTMLInputElement>("#wd-to").value.trim();
    if (!isAddress(raw, { strict: false })) return note($("#w-to"), "That isn't an Elysium address (0x…).", true);
    const to = getAddress(raw);
    if (to === CONTRACT || BigInt(to) === 0n) return note($("#w-to"), "Pick a wallet address to receive the HYPE.", true);
    const btn = $<HTMLButtonElement>("#wd-go"); btn.disabled = true;
    try {
      const from = wallet ?? (await connect());
      await ensureChain(provider!);
      const k = STORE(wkey.pubkeyHash);
      let sig: Hex[];
      const saved = localStorage.getItem(k);
      if (saved) {
        const s = JSON.parse(saved) as Saved;
        if (getAddress(s.recipient) !== to) throw new Error("This key already signed for a different address. It can only send there.");
        sig = s.sig;
      } else {
        // the address must be able to receive HYPE before the one-time key signs for it
        try { await pub.call({ account: CONTRACT, to, value: inside }); }
        catch { throw new Error("That address can't receive HYPE. Pick a regular wallet address."); }
        sig = V.signClose(wkey, dom, to).sig;
        localStorage.setItem(k, JSON.stringify({ recipient: to, sig } satisfies Saved));
      }
      note(step, "Confirm the gas in your wallet…");
      const { request } = await pub.simulateContract({ address: CONTRACT, abi, functionName: "close", args: [wkey.pubkeyHash, sig, to], account: from } as any);
      const hash = await confirm(await walletClient().writeContract(request as any));
      done("#w-go");
      $("#wd-out").innerHTML = `<b>${hype(inside)} HYPE sent to ${short(to)}.</b> <a href="${scan("tx", hash)}" target="_blank" rel="noopener">See it on the explorer ↗</a>`;
      note(step, "");
    } catch (e: any) { note(step, errMsg(e, "That didn't go through."), true); btn.disabled = false; }
  });
}
