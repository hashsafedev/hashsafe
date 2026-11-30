# Gas

Build: solc 0.8.28, optimizer on, 200 runs, `evm_version = "cancun"`, no via-ir (pinned in `foundry.toml`).
Tools: Foundry 1.10.1, forge-std 1.17.0.

All figures are **full transaction gas** (receipt `gasUsed`: the 21,000 base, calldata and execution). Storage is cold and every withdrawal pays a brand-new recipient account (+25,000). That is the most expensive realistic case.

Two sources agree to within about 200 gas:
- `forge test --match-contract GasTest -vv --isolate`, which reads `vm.lastCallGas()`.
- Real receipts from a local in-memory anvil node via `script/GasReceipts.s.sol` (local only; it refuses any chain id other than 31337).

Verification cost depends on the digest. Steps = the sum of the 30 digits (28 message digits + 2 checksum digits):
255 minimum (all-zero digest), 7,140 maximum (all-0xff digest), about 3,650 for a random message.
Each step costs about 61 gas (one 28-byte keccak256 and one mstore in a 4x unrolled loop).
The worst and best rows use a test harness that still computes the real message digest (so its gas counts) and then replaces it with a fixed one. That runs the full close/split path at digit sums no real message can be ground to.

## Per transaction

| Call | Steps | Transaction gas |
|---|---|---|
| **close, worst (all digits max)** | 7,140 | **521,412** |
| close, average (16 random digests) | ~3,650 | 308,340 |
| close, best | 255 | 100,821 |
| **split, worst (all digits max)** | 7,140 | **545,520** |
| split, average (16 random digests) | ~3,650 | 332,448 |
| split, best | 255 | 124,929 |
| deposit, first (opens the vault) | n/a | 46,520 |
| deposit, top-up | n/a | 29,420 |

Calldata: close is 1,028 bytes (14,624 gas) and split is 1,092 bytes (15,336 gas). Both are included above. Paying a recipient account that already exists costs 25,000 less.

## Deploy

| | |
|---|---|
| Runtime size | 2,505 bytes |
| Initcode size | 2,533 bytes |
| **Deploy transaction gas** | **594,923** |

## Block gas check

The most any vault can ever cost to settle is a worst-case split at 545,520 gas (close: 521,412). A chain whose per-transaction or per-block gas limit is at least about 550k can always settle every vault. A 2M or 30M limit leaves wide headroom.
