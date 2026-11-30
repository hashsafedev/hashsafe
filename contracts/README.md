# HashSafe contracts

HashSafe holds native HYPE on Elysium (chain id 99901) in vaults that are locked by one-time hash keys (Winternitz signatures), not by an ECDSA wallet key.

## How it works

- A key is 30 random 28-byte secrets. Each secret is hashed 256 times with keccak256, with every step cut to 28 bytes, to give 30 public ends. The vault id is `pubkeyHash = keccak256(end_0 || ... || end_29)`.
- Anyone can `deposit(pubkeyHash)` to open or top up a vault.
- The key signs exactly one withdrawal:
  - `close(pubkeyHash, sig, recipient)` sends the whole vault to `recipient`.
  - `split(pubkeyHash, sig, amount, newPubkeyHash, recipient)` sends `amount` to `recipient` and moves the rest into the vault `newPubkeyHash`.
- After a withdrawal the vault is spent forever. Deposits to it and second withdrawals revert.
- Anyone can relay a signed withdrawal and pay its gas. The signature fixes where the money goes.

### Signed messages

```
close: keccak256(abi.encodePacked("hashsafe:close:v1", block.chainid, address(this), pubkeyHash, recipient))
split: keccak256(abi.encodePacked("hashsafe:split:v1", block.chainid, address(this), pubkeyHash, amount, newPubkeyHash, recipient))
```

The first 28 bytes of the digest are the 28 message digits `d_i`. The checksum is `C = sum(255 - d_i)`, written as two big-endian digits. The signer releases `H^(256 - d_i)(secret_i)` for each of the 30 chains. The contract hashes each element `d_i` more times and checks that the 30 ends hash to `pubkeyHash`.

Hashing an element forward can only lower a digit. Lowering any message digit raises the checksum, and raising a checksum digit would take a hash preimage. So a published signature can't be turned into a signature for another recipient, amount or vault.

A split's target vault only has to be unspent and different from the source. If the target already holds a balance, the remainder is added on top. So a 1-wei deposit can't block a signed split.

### Interface

```solidity
function deposit(bytes32 pubkeyHash) external payable;
function close(bytes32 pubkeyHash, bytes28[30] calldata sig, address payable recipient) external;
function split(bytes32 pubkeyHash, bytes28[30] calldata sig, uint256 amount, bytes32 newPubkeyHash, address payable recipient) external;
function balanceOf(bytes32 pubkeyHash) external view returns (uint256);
function spent(bytes32 pubkeyHash) external view returns (bool);
function closeDigest(bytes32 pubkeyHash, address recipient) external view returns (bytes32);
function splitDigest(bytes32 pubkeyHash, uint256 amount, bytes32 newPubkeyHash, address recipient) external view returns (bytes32);
```

Events: `Deposited`, `Closed`, `Split`. The contract has no owner, no admin, no upgrade path and no fees.

## Layout

- `src/HashSafe.sol`: the contract.
- `client/`: the TypeScript client (viem). It does key generation (`generateKey`, `keyFromSeed`), digests, `signClose` / `signSplit` and exports the ABI.
- `test/`: the Foundry tests.
  - `test/utils/Wots.sol` is a plain-Solidity signer and reference verifier.
  - `test/fixtures/rust-vectors.json` holds the vectors from the Rust reference implementation.
  - `test/fixtures/ts-vectors.json` holds signatures made by the TS client.
- `script/GasReceipts.s.sol`: local-only receipt gas check against an anvil node (refuses any other chain).
- `GAS.md`: gas numbers.
- `lib/forge-std`: forge-std 1.17.0, installed with `forge install foundry-rs/forge-std --no-git`.

## Run the tests

Foundry (forge 1.10+) and Node 20+ are required.

```sh
# contract tests: unit, negatives, reentrancy, fuzz, cross-checks, gas
forge test
forge test --match-contract GasTest -vv --isolate   # prints the gas numbers

# client tests: Rust vector match + client checks
cd client && npm install && npm test

# regenerate the TS fixture the Foundry suite replays
cd client && npm run fixtures
```

The fixtures are committed, so `forge test` runs without Node.
