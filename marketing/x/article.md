# Rumors say AI cracked RSA. Here's a safe made of hashes.

![](article-cover-1-title.png)

On Nov 29, Elon Musk replied that he'd heard "from a few people" that a frontier AI lab may have cracked 2048-bit RSA. Polymarket posted it as breaking news. Millions of people saw it in a day.

I didn't laugh this one off. The question I kept asking myself was simple: if it's true, what about my wallet?

Every wallet on Elysium is one curve key. It's the same kind of key Bitcoin, Ethereum and Solana use. RSA and curve keys fall to the same kind of math, so if one can go, the other could be next.

So I built the protection I wanted for myself. Hashsafe is a vault for your HYPE on Elysium with no curve key in it at all. Just a key made of hashes that only you hold. It's open source, MIT.

> Your wallet is one curve key. A Hashsafe vault has none, just a key made of hashes.

## Why a rumor about RSA touches your wallet

A wallet address on Elysium is the hash of a public key, and that public key comes from a curve. The first time your wallet sends a transaction, the public key goes on chain for anyone to read. From then on, the only thing between that key and your funds is the hard math of the curve.

Quantum computers change that math. Shor's algorithm, published in 1994, breaks curve keys once the hardware is big enough. Nobody can say when that day comes. Your public key stays on chain either way.

Hash-based signatures don't use a curve. Their strength comes from one thing: you can't run a hash backwards. Quantum computers speed that up only a little, which is why hash signatures are the most trusted quantum-resistant design there is.

![](posts/gif-versus.png)

## What Hashsafe is

Hashsafe is a smart contract on Elysium mainnet that holds HYPE in vaults. Each vault is locked by a Winternitz one-time key: a key built from 30 chains of Keccak-256 hashes, made in your browser.

- **Your key never leaves your machine.** The browser makes it and you save it as a file.
- **Your wallet only pays.** It sends the HYPE in. It has no say in getting it out.
- **To get your HYPE out, the key file signs.** The contract checks the hashes and sends everything to the address you named.

## How to use it

### Open a vault

1. Go to hashsafe.fun and open the app.
2. Click "Make my key". Your browser builds 30 hash chains and gives you your vault.
3. Download the key file, then drop it back in so the app knows you have it.
4. Connect your wallet and send the HYPE you want to keep in the vault.

![](posts/gif-how.png)

### Withdraw

1. Open the app's Withdraw tab and drop in your key file.
2. Paste the address that should get the HYPE.
3. Click "Withdraw everything". The key signs once, the contract checks it, and the HYPE lands at that address.

## How the money moves

- **In:** your wallet sends HYPE straight to the Hashsafe contract, credited to your vault.
- **Out:** the contract sends the vault's full balance to the address in your signed message, in the same transaction.
- **Nothing in between.** The contract has no admin, no fee and no upgrade. Nobody can move a vault's HYPE without its key file, me included.

## The key, in plain words

### What's in it

Your key is 30 random secrets. Each secret is hashed 256 times in a row to make a chain, and the last link of every chain goes into your vault's ID.

### How it signs

A withdrawal is a short message: "send this vault to this address, on this chain, through this contract". The message is hashed into 30 numbers, one per chain. For each chain, the key reveals the link that matches its number.

The contract takes each revealed link, hashes it the rest of the way, and checks that the ends add up to your vault. If they do, the HYPE moves.

![](posts/gif-chains.png)

### Why one key signs once

Each signature shows part of every chain. That's why a Hashsafe key signs exactly one withdrawal, and why that withdrawal takes the whole vault. Two of the 30 chains are a checksum, so a signature can't be pushed forward into a signature for a different address.

## The coin

$HASH is the coin for this idea, kept apart from the vaults on purpose. The contract doesn't know it exists, and using a vault is free whether you hold it or not.

- **$HASH trades on Montra, paired with HYPE, with a 3% fee on trades.** That fee pays for running Hashsafe: the RPC behind the checker and the app, hosting, and ongoing development.
- **The vaults take nothing.** Opening and withdrawing cost only normal Elysium gas.

Holding the coin gives you nothing inside the app. Buy it because you like the idea.

## Check it yourself

- **The contract on Elysium mainnet:** [0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6](https://elysium.kinetiq.xyz/address/0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6)
- **Verified source:** the code on the explorer matches what's on chain, and Sourcify confirms an [exact match](https://repo.sourcify.dev/99901/0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6).
- **The code is open source, MIT:** [github.com/hashsafedev/hashsafe](https://github.com/hashsafedev/hashsafe). Don't trust me, read it.
- **No admin, no upgrade, no fee:** read the contract. There's no owner and no function that moves a vault's HYPE without its key.
- **A real mainnet deposit:** [see it on the explorer](https://elysium.kinetiq.xyz/tx/0x4443c932bc5eee75a4b155252a44173bb0b1ee8bc85b410f3b800f6e323e4220)
- **A real mainnet withdrawal, signed with hashes:** [see it on the explorer](https://elysium.kinetiq.xyz/tx/0x93382ba06d7b58935e23441ec28f2fa13409d5fd39e32651e97f67ba0382fc5b)
- **The same signature sent to a different address, rejected:** [see it on the explorer](https://elysium.kinetiq.xyz/tx/0x9314fff4b078f368084c340eefb0da5bdcb5cf0501472322af775b1dd5fdde36)
- **The same withdrawal sent twice, rejected:** [see it on the explorer](https://elysium.kinetiq.xyz/tx/0x069e2783aa88945128c55038a769d413b48018891acb65961d011d9c371a84f8)

## Try it

Paste any Elysium address on hashsafe.fun to see what one curve key is guarding, no wallet needed. Then, if you want what I wanted, put your HYPE behind hashes.

[hashsafe.fun](https://hashsafe.fun)

Hashsafe is not affiliated with Hyperliquid, Elysium, Montra or anyone named here.
