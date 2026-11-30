# Hashsafe

A vault for your HYPE on Elysium, locked by a key made of hashes instead of a curve key.

- Site: https://hashsafe.fun
- Contract on Elysium mainnet (chain 99901): [0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6](https://elysium.kinetiq.xyz/address/0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6), source verified on the explorer and an [exact match on Sourcify](https://repo.sourcify.dev/99901/0xc243df27eca9b5b9c8fdf0f2dbbd95614e7ee6a6)
- X: https://x.com/tryhashsafe

## How it works

1. Your browser makes a one-time Winternitz key: 30 chains of Keccak-256 hashes (each step cut to 28 bytes), from a 32-byte random seed. Nothing leaves your machine.
2. You save the key file and load it back, so the app knows you have it.
3. Your wallet deposits HYPE into the vault named by the key's 30 public chain ends.
4. To withdraw, the key signs one message that names the chain, the contract, the vault and the recipient. The contract hashes each revealed link forward and checks the ends add up to your vault. The vault pays out in the same transaction.

Two of the 30 chains are a checksum, so a published signature can't be pushed forward into a signature for a different address.

The contract has no owner, no admin, no upgrade path and no fee.

## What's here

- `contracts/`: `HashSafe.sol`, its Foundry tests (including Rust reference vectors and forgery fuzzing) and the TypeScript client in `contracts/client/`. Details in [contracts/README.md](contracts/README.md).
- `contracts/canary/`: the signed mainnet canary run (deposit, a copied signature rejected, the withdrawal, a replay rejected).
- `web/`: the site and the app at hashsafe.fun.
- `marketing/`: the launch trailer source and the X post cards.

## Run the tests

```sh
cd contracts
forge install foundry-rs/forge-std --no-git
forge test
cd client && npm install && npm test
```

## Mainnet runs

- Deposit: [0x4443c932…4220](https://elysium.kinetiq.xyz/tx/0x4443c932bc5eee75a4b155252a44173bb0b1ee8bc85b410f3b800f6e323e4220)
- The same signature sent to a different address, rejected: [0x9314fff4…de36](https://elysium.kinetiq.xyz/tx/0x9314fff4b078f368084c340eefb0da5bdcb5cf0501472322af775b1dd5fdde36)
- Withdrawal signed with hashes: [0x93382ba0…fc5b](https://elysium.kinetiq.xyz/tx/0x93382ba06d7b58935e23441ec28f2fa13409d5fd39e32651e97f67ba0382fc5b)
- The same withdrawal sent twice, rejected: [0x069e2783…84f8](https://elysium.kinetiq.xyz/tx/0x069e2783aa88945128c55038a769d413b48018891acb65961d011d9c371a84f8)

## License

MIT
