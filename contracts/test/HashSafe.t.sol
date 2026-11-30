// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {HashSafe} from "../src/HashSafe.sol";
import {HashSafeHarness} from "./utils/Harness.sol";
import {Wots} from "./utils/Wots.sol";
import {RevertingRecipient, ReentrantRecipient} from "./utils/Actors.sol";

contract HashSafeTest is Test {
    uint256 constant ELYSIUM = 99901;
    string constant TAG = "hashsafe:sk:v1";

    HashSafeHarness hs;
    bytes28[30] skA;
    bytes28[30] skB;
    bytes32 pkA;
    bytes32 pkB;
    address payable alice = payable(address(0xA11CE));
    address payable bob = payable(address(0xB0B));

    event Deposited(bytes32 indexed pubkeyHash, address indexed from, uint256 amount, uint256 balance);
    event Closed(bytes32 indexed pubkeyHash, address indexed recipient, uint256 amount);
    event Split(
        bytes32 indexed pubkeyHash, bytes32 indexed newPubkeyHash, address indexed recipient, uint256 amount, uint256 remainder
    );

    function setUp() public {
        vm.chainId(ELYSIUM);
        hs = new HashSafeHarness();
        skA = Wots.secretsFromSeed(keccak256("seed A"), TAG);
        skB = Wots.secretsFromSeed(keccak256("seed B"), TAG);
        pkA = Wots.pubkeyHash(skA);
        pkB = Wots.pubkeyHash(skB);
        vm.deal(address(this), type(uint128).max);
    }

    // ------------------------------------------------------------------ helpers

    function _signClose(HashSafe safe, bytes28[30] memory sk, bytes32 pk, address to)
        internal
        view
        returns (bytes28[30] memory)
    {
        return Wots.sign(sk, bytes28(safe.closeDigest(pk, to)));
    }

    function _signSplit(HashSafe safe, bytes28[30] memory sk, bytes32 pk, uint256 amt, bytes32 npk, address to)
        internal
        view
        returns (bytes28[30] memory)
    {
        return Wots.sign(sk, bytes28(safe.splitDigest(pk, amt, npk, to)));
    }

    /// memory arrays alias on assignment; copy before tampering
    function _copy(bytes28[30] memory a) internal pure returns (bytes28[30] memory b) {
        for (uint256 i = 0; i < 30; i++) b[i] = a[i];
    }

    function _key(uint256 salt) internal pure returns (bytes28[30] memory sk, bytes32 pk) {
        sk = Wots.secretsFromSeed(keccak256(abi.encode("fuzz key", salt)), TAG);
        pk = Wots.pubkeyHash(sk);
    }

    // ------------------------------------------------------------------ happy paths

    function test_deposit_opensAndTopsUp() public {
        vm.expectEmit(address(hs));
        emit Deposited(pkA, address(this), 1 ether, 1 ether);
        hs.deposit{value: 1 ether}(pkA);
        hs.deposit{value: 2 ether}(pkA);
        assertEq(hs.balanceOf(pkA), 3 ether);
        assertFalse(hs.spent(pkA));
        assertEq(address(hs).balance, 3 ether);
    }

    function test_close_paysEverythingAndSpends() public {
        hs.deposit{value: 3 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        vm.expectEmit(address(hs));
        emit Closed(pkA, alice, 3 ether);
        vm.prank(bob); // anyone can relay the signed close
        hs.close(pkA, sig, alice);
        assertEq(alice.balance, 3 ether);
        assertEq(hs.balanceOf(pkA), 0);
        assertTrue(hs.spent(pkA));
        assertEq(address(hs).balance, 0);
    }

    function test_split_paysAmountMovesRemainder() public {
        hs.deposit{value: 10 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 4 ether, pkB, alice);
        vm.expectEmit(address(hs));
        emit Split(pkA, pkB, alice, 4 ether, 6 ether);
        hs.split(pkA, sig, 4 ether, pkB, alice);
        assertEq(alice.balance, 4 ether);
        assertEq(hs.balanceOf(pkA), 0);
        assertTrue(hs.spent(pkA));
        assertEq(hs.balanceOf(pkB), 6 ether);
        assertFalse(hs.spent(pkB));
        // the new vault is fully usable
        hs.close(pkB, _signClose(hs, skB, pkB, bob), bob);
        assertEq(bob.balance, 6 ether);
        assertEq(address(hs).balance, 0);
    }

    function test_split_zeroAmount_movesEverything() public {
        hs.deposit{value: 5 ether}(pkA);
        hs.split(pkA, _signSplit(hs, skA, pkA, 0, pkB, alice), 0, pkB, alice);
        assertEq(alice.balance, 0);
        assertEq(hs.balanceOf(pkB), 5 ether);
        assertTrue(hs.spent(pkA));
    }

    function test_split_fullAmount_zeroRemainder() public {
        hs.deposit{value: 5 ether}(pkA);
        hs.split(pkA, _signSplit(hs, skA, pkA, 5 ether, pkB, alice), 5 ether, pkB, alice);
        assertEq(alice.balance, 5 ether);
        assertEq(hs.balanceOf(pkB), 0);
        assertFalse(hs.spent(pkB));
        hs.deposit{value: 1}(pkB); // new vault still open for deposits
    }

    /// Spec 1: a griefer deposits 1 wei into the split target before the signed split lands.
    /// The split must still go through and credit the remainder on top.
    function test_split_frontRunDepositIntoTarget_stillLands() public {
        hs.deposit{value: 10 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 3 ether, pkB, alice);
        vm.deal(address(0xBAD), 1);
        vm.prank(address(0xBAD));
        hs.deposit{value: 1}(pkB);
        hs.split(pkA, sig, 3 ether, pkB, alice);
        assertEq(alice.balance, 3 ether);
        assertEq(hs.balanceOf(pkB), 7 ether + 1);
    }

    // ------------------------------------------------------------------ zero / bad inputs

    function test_deposit_zeroValue_reverts() public {
        vm.expectRevert(HashSafe.ZeroAmount.selector);
        hs.deposit{value: 0}(pkA);
    }

    function test_deposit_zeroHash_reverts() public {
        vm.expectRevert(HashSafe.ZeroPubkeyHash.selector);
        hs.deposit{value: 1}(bytes32(0));
    }

    function test_directTransfer_reverts() public {
        (bool ok,) = address(hs).call{value: 1}("");
        assertFalse(ok);
    }

    function test_close_emptyVault_reverts() public {
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.EmptyVault.selector, pkA));
        hs.close(pkA, sig, alice);
    }

    function test_close_zeroRecipient_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, address(0));
        vm.expectRevert(HashSafe.ZeroRecipient.selector);
        hs.close(pkA, sig, payable(address(0)));
    }

    function test_split_zeroNewHash_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1, bytes32(0), alice);
        vm.expectRevert(HashSafe.ZeroPubkeyHash.selector);
        hs.split(pkA, sig, 1, bytes32(0), alice);
    }

    // ------------------------------------------------------------------ spent / replay

    function test_depositAfterClose_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        hs.close(pkA, _signClose(hs, skA, pkA, alice), alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA));
        hs.deposit{value: 1}(pkA);
    }

    function test_depositAfterSplit_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        hs.split(pkA, _signSplit(hs, skA, pkA, 1, pkB, alice), 1, pkB, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA));
        hs.deposit{value: 1}(pkA);
    }

    /// reference negative N6: replay of a used close signature.
    function test_closeReplay_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        hs.close(pkA, sig, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA));
        hs.close(pkA, sig, alice);
    }

    /// reference negative N9: replay of a used split signature.
    function test_splitReplay_reverts() public {
        hs.deposit{value: 2 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, alice);
        hs.split(pkA, sig, 1 ether, pkB, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA));
        hs.split(pkA, sig, 1 ether, pkB, alice);
    }

    function test_split_intoSameHash_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1, pkA, alice);
        vm.expectRevert(HashSafe.SameVault.selector);
        hs.split(pkA, sig, 1, pkA, alice);
    }

    function test_split_intoSpentHash_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        hs.deposit{value: 1 ether}(pkB);
        hs.close(pkB, _signClose(hs, skB, pkB, bob), bob);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1, pkB, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkB));
        hs.split(pkA, sig, 1, pkB, alice);
    }

    /// reference negative N8: a validly signed split for more than the balance.
    function test_split_amountAboveBalance_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether + 1, pkB, alice);
        vm.expectRevert(abi.encodeWithSelector(HashSafe.AmountExceedsBalance.selector, 1 ether + 1, 1 ether));
        hs.split(pkA, sig, 1 ether + 1, pkB, alice);
        assertEq(hs.balanceOf(pkA), 1 ether);
        assertFalse(hs.spent(pkA));
    }

    // ------------------------------------------------------------------ message binding

    /// reference negative N1: same signature, other recipient.
    function test_close_wrongRecipient_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sig, bob);
        assertFalse(hs.spent(pkA));
    }

    function test_split_wrongRecipient_reverts() public {
        hs.deposit{value: 2 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 1 ether, pkB, bob);
    }

    /// reference negative N7: tampered amount.
    function test_split_wrongAmount_reverts() public {
        hs.deposit{value: 2 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 1 ether + 1, pkB, alice);
    }

    function test_split_wrongNewHash_reverts() public {
        hs.deposit{value: 2 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 1 ether, keccak256("attacker vault"), alice);
    }

    /// reference negative N3 / wrong vault: a signature for vault A used on vault B (both funded).
    function test_close_wrongVault_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        hs.deposit{value: 1 ether}(pkB);
        bytes28[30] memory sigA = _signClose(hs, skA, pkA, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkB, sigA, alice);
        // and a key signing a message bound to another vault's hash
        bytes28[30] memory sigBforA = Wots.sign(skB, bytes28(hs.closeDigest(pkA, alice)));
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sigBforA, alice);
    }

    function test_close_wrongChainId_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        vm.chainId(1);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        vm.chainId(ELYSIUM);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sig, alice);
    }

    function test_split_wrongChainId_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        vm.chainId(998);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1, pkB, alice);
        vm.chainId(ELYSIUM);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 1, pkB, alice);
    }

    function test_close_wrongContract_reverts() public {
        HashSafeHarness other = new HashSafeHarness();
        hs.deposit{value: 1 ether}(pkA);
        other.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sigOther = _signClose(other, skA, pkA, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sigOther, alice);
        other.close(pkA, sigOther, alice); // valid where it was signed
        assertEq(alice.balance, 1 ether);
    }

    /// reference negative N4: a close signature replayed as a split (domain tags differ).
    function test_closeSigAsSplit_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 0, pkB, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.split(pkA, sig, 1 ether, pkB, alice);
    }

    function test_splitSigAsClose_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, alice);
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sig, alice);
    }

    function test_garbageSignature_reverts() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig;
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, sig, alice);
    }

    // ------------------------------------------------------------------ forward-hash forgery

    /// reference negative N2 / advance one chain (the upstream forgery move). The message
    /// chains still line up for the lowered digit, but the checksum rose, so it fails.
    function test_forwardHashForgery_singleDigit_rejected() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28 digest = bytes28(hs.closeDigest(pkA, alice));
        bytes28[30] memory sig = Wots.sign(skA, digest);
        uint8[30] memory d = Wots.digits(digest);
        uint256 i;
        while (d[i] == 0) i++;

        bytes28[30] memory forged = _copy(sig);
        forged[i] = Wots.step(sig[i]);
        bytes28 lowered = bytes28(uint224(uint224(digest) - uint224(uint256(1) << (8 * (27 - i)))));
        uint8[30] memory fd = Wots.digits(lowered);
        // the 28 message chains of the forgery reach the same public ends (upstream weakness)
        for (uint256 j = 0; j < 28; j++) {
            assertEq(Wots.chain(forged[j], fd[j]), Wots.chain(sig[j], d[j]));
        }
        // but the checksum went up
        assertGt(uint256(fd[28]) << 8 | fd[29], uint256(d[28]) << 8 | d[29]);
        assertTrue(hs.verifyDigest(lowered, forged) != pkA);
        // and the advanced signature fails on the real message too
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pkA, forged, alice);
    }

    /// Advancing every chain by k steps (including the checksum chains) also fails.
    function test_forwardHashForgery_allChains_rejected() public {
        hs.deposit{value: 1 ether}(pkA);
        bytes28 digest = bytes28(hs.closeDigest(pkA, alice));
        bytes28[30] memory sig = Wots.sign(skA, digest);
        for (uint256 k = 1; k <= 3; k++) {
            bytes28[30] memory forged;
            for (uint256 j = 0; j < 30; j++) forged[j] = Wots.chain(sig[j], k);
            vm.expectRevert(HashSafe.InvalidSignature.selector);
            hs.close(pkA, forged, alice);
            vm.expectRevert(HashSafe.InvalidSignature.selector);
            hs.close(pkA, forged, bob);
        }
    }

    /// Without a checksum (upstream model) the single-digit forgery verifies; with it, it does not.
    function test_forgery_worksWithoutChecksum_failsWithIt() public view {
        bytes28 digest = bytes28(hs.closeDigest(pkA, alice));
        bytes28[30] memory sig = Wots.sign(skA, digest);
        uint8[30] memory d = Wots.digits(digest);
        uint256 i;
        while (d[i] == 0) i++;
        bytes28[30] memory forged = _copy(sig);
        forged[i] = Wots.step(sig[i]);
        bytes28 lowered = bytes28(uint224(uint224(digest) - uint224(uint256(1) << (8 * (27 - i)))));
        uint8[30] memory fd = Wots.digits(lowered);
        bytes memory endsReal;
        bytes memory endsForged;
        for (uint256 j = 0; j < 28; j++) {
            endsReal = bytes.concat(endsReal, Wots.chain(sig[j], d[j]));
            endsForged = bytes.concat(endsForged, Wots.chain(forged[j], fd[j]));
        }
        assertEq(keccak256(endsForged), keccak256(endsReal), "no-checksum scheme accepts the forgery");
        assertTrue(hs.verifyDigest(lowered, forged) != pkA, "checksum scheme rejects it");
    }

    // ------------------------------------------------------------------ hostile recipients

    function test_close_revertingRecipient_revertsAndKeepsVault() public {
        RevertingRecipient r = new RevertingRecipient();
        hs.deposit{value: 1 ether}(pkA);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, address(r));
        vm.expectRevert(HashSafe.TransferFailed.selector);
        hs.close(pkA, sig, payable(address(r)));
        assertFalse(hs.spent(pkA));
        assertEq(hs.balanceOf(pkA), 1 ether);
    }

    function test_split_revertingRecipient_revertsAndKeepsVault() public {
        RevertingRecipient r = new RevertingRecipient();
        hs.deposit{value: 2 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 1 ether, pkB, address(r));
        vm.expectRevert(HashSafe.TransferFailed.selector);
        hs.split(pkA, sig, 1 ether, pkB, payable(address(r)));
        assertFalse(hs.spent(pkA));
        assertEq(hs.balanceOf(pkA), 2 ether);
        assertEq(hs.balanceOf(pkB), 0);
    }

    function test_split_zeroAmount_toRevertingRecipient_succeeds() public {
        // no send happens for a zero amount, so a hostile recipient can't block a key rotation
        RevertingRecipient r = new RevertingRecipient();
        hs.deposit{value: 2 ether}(pkA);
        hs.split(pkA, _signSplit(hs, skA, pkA, 0, pkB, address(r)), 0, pkB, payable(address(r)));
        assertEq(hs.balanceOf(pkB), 2 ether);
    }

    function test_close_reentrancy_blocked() public {
        ReentrantRecipient r = new ReentrantRecipient(hs);
        hs.deposit{value: 5 ether}(pkA);
        hs.deposit{value: 7 ether}(pkB);
        bytes28[30] memory sig = _signClose(hs, skA, pkA, address(r));
        r.arm(pkA, sig, false, 0, pkB);
        hs.close(pkA, sig, payable(address(r)));
        assertTrue(r.attacked());
        bytes memory spentErr = abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA);
        assertEq(r.closeErr(), spentErr);
        assertEq(r.splitErr(), spentErr);
        assertEq(r.depositErr(), spentErr);
        assertEq(address(r).balance, 5 ether);
        assertEq(hs.balanceOf(pkB), 7 ether);
        assertEq(address(hs).balance, 7 ether);
    }

    function test_split_reentrancy_blocked() public {
        ReentrantRecipient r = new ReentrantRecipient(hs);
        hs.deposit{value: 5 ether}(pkA);
        bytes28[30] memory sig = _signSplit(hs, skA, pkA, 2 ether, pkB, address(r));
        r.arm(pkA, sig, true, 2 ether, pkB);
        hs.split(pkA, sig, 2 ether, pkB, payable(address(r)));
        bytes memory spentErr = abi.encodeWithSelector(HashSafe.VaultSpent.selector, pkA);
        assertEq(r.closeErr(), spentErr);
        assertEq(r.splitErr(), spentErr);
        assertEq(r.depositErr(), spentErr);
        assertEq(address(r).balance, 2 ether);
        assertEq(hs.balanceOf(pkB), 3 ether);
        assertEq(address(hs).balance, 3 ether);
    }

    // ------------------------------------------------------------------ fuzz

    /// The assembly verifier equals the plain-Solidity reference on arbitrary input.
    function testFuzz_verifyDigest_matchesReference(bytes28 digest, bytes32 r) public view {
        bytes28[30] memory sig;
        for (uint256 i = 0; i < 30; i++) sig[i] = bytes28(keccak256(abi.encode(r, i)));
        assertEq(hs.verifyDigest(digest, sig), Wots.recover(sig, digest));
    }

    /// Random close: the right signature pays out, a one-word tweak or other recipient fails.
    function testFuzz_close(uint256 salt, address to, uint96 value, uint8 word, uint224 flip) public {
        vm.assume(to.code.length == 0 && uint160(to) > 0x100 && to != address(hs));
        vm.assume(to != address(vm) && to != CONSOLE && to != address(this) && to.balance == 0);
        value = uint96(bound(value, 1, type(uint96).max));
        (bytes28[30] memory sk, bytes32 pk) = _key(salt);
        hs.deposit{value: value}(pk);
        bytes28[30] memory sig = _signClose(hs, sk, pk, to);

        bytes28[30] memory bad = _copy(sig);
        bad[word % 30] = bytes28(uint224(bad[word % 30]) ^ uint224(bound(flip, 1, type(uint224).max)));
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pk, bad, payable(to));
        vm.expectRevert(HashSafe.InvalidSignature.selector);
        hs.close(pk, sig, payable(address(uint160(to) ^ 1)));

        hs.close(pk, sig, payable(to));
        assertEq(to.balance, value);
        assertTrue(hs.spent(pk));
    }

    /// Random split: amounts, recipients and new vaults; tampered amount always fails.
    function testFuzz_split(uint256 salt, address to, uint96 value, uint96 amount, bytes32 npk, uint96 prior) public {
        vm.assume(to.code.length == 0 && uint160(to) > 0x100 && to != address(hs));
        vm.assume(to != address(vm) && to != CONSOLE && to != address(this) && to.balance == 0);
        value = uint96(bound(value, 1, type(uint96).max));
        amount = uint96(bound(amount, 0, value));
        (bytes28[30] memory sk, bytes32 pk) = _key(salt);
        vm.assume(npk != pk && npk != bytes32(0));
        hs.deposit{value: value}(pk);
        if (prior > 0) hs.deposit{value: prior}(npk);
        bytes28[30] memory sig = _signSplit(hs, sk, pk, amount, npk, to);

        vm.expectRevert(); // InvalidSignature, or AmountExceedsBalance when amount + 1 > value
        hs.split(pk, sig, uint256(amount) + 1, npk, payable(to));

        hs.split(pk, sig, amount, npk, payable(to));
        assertEq(to.balance, amount);
        assertEq(hs.balanceOf(npk), uint256(prior) + value - amount);
        assertTrue(hs.spent(pk));
        assertEq(address(hs).balance, uint256(prior) + value - amount);
    }

    /// Spec 3: for two distinct 28-byte digests, the second's 30 digits (message + checksum)
    /// can never all be <= the first's, so no signature element set derived by forward hashing
    /// from a signature on the first can sign the second.
    function testFuzz_checksumPreventsDomination(bytes28 a, bytes28 b) public pure {
        vm.assume(a != b);
        uint8[30] memory da = Wots.digits(a);
        uint8[30] memory db = Wots.digits(b);
        bool dominated = true;
        for (uint256 i = 0; i < 30; i++) {
            if (db[i] > da[i]) {
                dominated = false;
                break;
            }
        }
        assertFalse(dominated);
    }

    /// Same property, adversarial: start from `a`, lower a random subset of its message digits
    /// (the only edits forward hashing allows), build the forward-hashed signature on every
    /// chain where that is possible, and check it never verifies for the lowered digest.
    function testFuzz_forwardHashForgery_neverVerifies(bytes28 a, uint256 lowerMask, uint256 seed) public view {
        uint224 x = uint224(a);
        uint224 lowered = x;
        for (uint256 i = 0; i < 28; i++) {
            if ((lowerMask >> i) & 1 == 0) continue;
            uint256 shift = 8 * (27 - i);
            uint256 di = (x >> shift) & 0xff;
            if (di == 0) continue;
            uint256 by = 1 + (uint256(keccak256(abi.encode(seed, i))) % di);
            lowered -= uint224(by << shift);
        }
        vm.assume(lowered != x);
        bytes28 b = bytes28(lowered);
        bytes28[30] memory sig = Wots.sign(skA, a);
        uint8[30] memory da = Wots.digits(a);
        uint8[30] memory db = Wots.digits(b);
        bytes28[30] memory forged;
        bool someChainUnreachable;
        for (uint256 i = 0; i < 30; i++) {
            if (db[i] <= da[i]) {
                forged[i] = Wots.chain(sig[i], da[i] - db[i]);
            } else {
                forged[i] = sig[i]; // would need a preimage
                someChainUnreachable = true;
            }
        }
        assertTrue(someChainUnreachable, "checksum must force at least one chain backwards");
        assertTrue(hs.verifyDigest(b, forged) != pkA);
    }
}
