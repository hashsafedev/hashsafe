// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {HashSafe} from "../src/HashSafe.sol";
import {HashSafeHarness} from "./utils/Harness.sol";
import {Wots} from "./utils/Wots.sol";

/// Cross-checks against signatures made outside Solidity:
/// - rust-vectors.json: printed by the Rust reference crate (program/wots), copied unchanged.
///   Its digests come from Solana messages, but the Winternitz part (secrets, chains, digits,
///   checksum, signature, pubkey hash) is the same scheme HashSafe verifies.
/// - ts-vectors.json: made by client/ (viem) for HashSafe at a fixed address on chain 99901.
contract VectorsTest is Test {
    uint256 constant RUST_CASES = 3;
    string constant RUST_TAG = "lastkey:sk:v1";

    function _hex(string memory json, string memory key) internal pure returns (bytes memory) {
        return vm.parseBytes(string.concat("0x", vm.parseJsonString(json, key)));
    }

    function _k(uint256 i, string memory field) internal pure returns (string memory) {
        return string.concat(".cases[", vm.toString(i), "].", field);
    }

    // ------------------------------------------------------------------ rust reference

    /// Rust-generated signatures verify through the contract's own assembly verifier.
    function test_rustSignatures_verifyThroughContract() public {
        HashSafeHarness h = new HashSafeHarness();
        string memory json = vm.readFile("test/fixtures/rust-vectors.json");
        string[2] memory parts = ["close", "splitSig"];
        uint256 verified;
        for (uint256 i = 0; i < RUST_CASES; i++) {
            bytes32 pk = bytes32(_hex(json, _k(i, "pubkeyHash")));
            for (uint256 p = 0; p < 2; p++) {
                bytes28 digest = bytes28(bytes32(_hex(json, _k(i, string.concat(parts[p], ".digest")))));
                bytes28[30] memory sig = Wots.unpack(_hex(json, _k(i, string.concat(parts[p], ".signature"))));
                assertEq(h.verifyDigest(digest, sig), pk, "rust signature verifies in HashSafe");
                assertTrue(h.verifyDigest(bytes28(uint224(digest) ^ 1), sig) != pk);
                verified++;
            }
        }
        assertEq(verified, 6);
    }

    /// The Solidity test signer reproduces the Rust crate byte for byte.
    function test_rustVectors_matchSoliditySigner() public view {
        string memory json = vm.readFile("test/fixtures/rust-vectors.json");
        for (uint256 i = 0; i < RUST_CASES; i++) {
            bytes32 seed = bytes32(_hex(json, _k(i, "seed")));
            bytes28[30] memory sk = Wots.secretsFromSeed(seed, RUST_TAG);
            assertEq(abi.encodePacked(sk[0]), _hex(json, _k(i, "secret0")));
            assertEq(abi.encodePacked(sk[29]), _hex(json, _k(i, "secret29")));
            assertEq(Wots.pubkeyHash(sk), bytes32(_hex(json, _k(i, "pubkeyHash"))));
            bytes28 digest = bytes28(bytes32(_hex(json, _k(i, "close.digest"))));
            uint8[30] memory d = Wots.digits(digest);
            bytes memory dg;
            for (uint256 j = 0; j < 30; j++) dg = bytes.concat(dg, bytes1(d[j]));
            assertEq(dg, _hex(json, _k(i, "close.digits")));
            assertEq(Wots.steps(digest), vm.parseJsonUint(json, _k(i, "close.steps")));
            assertEq(Wots.pack(Wots.sign(sk, digest)), _hex(json, _k(i, "close.signature")));
            bytes28 sd = bytes28(bytes32(_hex(json, _k(i, "splitSig.digest"))));
            assertEq(Wots.pack(Wots.sign(sk, sd)), _hex(json, _k(i, "splitSig.signature")));
        }
    }

    // ------------------------------------------------------------------ ts client

    function _deployAtFixture(string memory json) internal returns (HashSafe hs) {
        vm.chainId(vm.parseJsonUint(json, ".chainId"));
        address at = vm.parseJsonAddress(json, ".contract");
        deployCodeTo("HashSafe.sol:HashSafe", at);
        hs = HashSafe(at);
    }

    /// TS client signatures are accepted by the real contract; the Solidity signer matches them.
    function test_tsSignatures_closeAndSplitOnContract() public {
        string memory json = vm.readFile("test/fixtures/ts-vectors.json");
        HashSafe hs = _deployAtFixture(json);
        assertEq(vm.parseJsonUint(json, ".chainId"), 99901);
        uint256 n = vm.parseJsonUint(json, ".count");
        assertEq(n, 3);
        for (uint256 i = 0; i < n; i++) {
            bytes32 pk = vm.parseJsonBytes32(json, _k(i, "pubkeyHash"));
            bytes32 npk = vm.parseJsonBytes32(json, _k(i, "newPubkeyHash"));
            address payable to = payable(vm.parseJsonAddress(json, _k(i, "recipient")));
            uint256 amount = uint256(vm.parseJsonBytes32(json, _k(i, "amount")));
            bytes32 seed = vm.parseJsonBytes32(json, _k(i, "seed"));

            assertEq(hs.closeDigest(pk, to), vm.parseJsonBytes32(json, _k(i, "closeDigest")));
            assertEq(hs.splitDigest(pk, amount, npk, to), vm.parseJsonBytes32(json, _k(i, "splitDigest")));

            bytes28[30] memory sk = Wots.secretsFromSeed(seed, "hashsafe:sk:v1");
            assertEq(Wots.pack(sk), vm.parseJsonBytes(json, _k(i, "secrets")));
            assertEq(Wots.pubkeyHash(sk), pk);
            assertEq(
                Wots.pack(Wots.sign(sk, bytes28(hs.closeDigest(pk, to)))), vm.parseJsonBytes(json, _k(i, "closeSig"))
            );
            assertEq(
                Wots.pack(Wots.sign(sk, bytes28(hs.splitDigest(pk, amount, npk, to)))),
                vm.parseJsonBytes(json, _k(i, "splitSig"))
            );

            bytes28[30] memory closeSig = Wots.unpack(vm.parseJsonBytes(json, _k(i, "closeSig")));
            bytes28[30] memory splitSig = Wots.unpack(vm.parseJsonBytes(json, _k(i, "splitSig")));

            uint256 snap = vm.snapshotState();
            uint256 before = to.balance;
            hs.deposit{value: 2 ether}(pk);
            hs.close(pk, closeSig, to);
            assertEq(to.balance - before, 2 ether);
            assertTrue(hs.spent(pk));
            vm.revertToState(snap);

            before = to.balance;
            hs.deposit{value: 2 ether}(pk);
            hs.split(pk, splitSig, amount, npk, to);
            assertEq(to.balance - before, amount);
            assertEq(hs.balanceOf(npk), 2 ether - amount);
            assertTrue(hs.spent(pk));
            vm.revertToState(snap);
        }
    }
}
