// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, Vm, console} from "forge-std/Test.sol";
import {HashSafe} from "../src/HashSafe.sol";
import {HashSafeForcedDigest} from "./utils/Harness.sol";
import {Wots} from "./utils/Wots.sol";

/// Gas for close and split end to end at chosen digests, via a harness that forces the message
/// digest after computing the real one (so the message hash is still paid for).
/// Steps = sum of the 30 digits: all 0xff -> 7,140 (worst), all 0x00 -> 255 (best).
/// Run with `forge test --match-contract GasTest -vv --isolate`: every call is then its own
/// transaction, so storage is cold the way it is on chain. Recipients are fresh accounts.
contract GasTest is Test {
    bytes32 constant WORST = bytes32(type(uint256).max);
    bytes32 constant BEST = bytes32(0);
    bytes28[30] sk;
    bytes32 pk;
    bytes32 npk = keccak256("next vault");
    uint256 nonce;

    function setUp() public {
        sk = Wots.secretsFromSeed(keccak256("gas key"), "hashsafe:sk:v1");
        pk = Wots.pubkeyHash(sk);
        vm.deal(address(this), 1000 ether);
    }

    function _fresh() internal returns (address payable) {
        return payable(address(uint160(uint256(keccak256(abi.encode("fresh recipient", nonce++))))));
    }

    function _used() internal view returns (uint256) {
        Vm.Gas memory g = vm.lastCallGas();
        return g.gasTotalUsed;
    }

    function _close(bytes32 forced) internal returns (uint256 used, uint256 steps) {
        HashSafe hs = new HashSafeForcedDigest(forced);
        hs.deposit{value: 1 ether}(pk);
        bytes28[30] memory sig = Wots.sign(sk, bytes28(forced));
        steps = Wots.steps(bytes28(forced));
        hs.close(pk, sig, _fresh());
        used = _used();
    }

    function _split(bytes32 forced) internal returns (uint256 used, uint256 steps) {
        HashSafe hs = new HashSafeForcedDigest(forced);
        hs.deposit{value: 1 ether}(pk);
        bytes28[30] memory sig = Wots.sign(sk, bytes28(forced));
        steps = Wots.steps(bytes28(forced));
        hs.split(pk, sig, 0.4 ether, npk, _fresh());
        used = _used();
    }

    function test_gas_close_worst() public {
        (uint256 used, uint256 steps) = _close(WORST);
        assertEq(steps, 7140);
        console.log("close worst: steps", steps, "gas", used);
        assertLt(used, 1_000_000);
    }

    function test_gas_split_worst() public {
        (uint256 used, uint256 steps) = _split(WORST);
        assertEq(steps, 7140);
        console.log("split worst: steps", steps, "gas", used);
        assertLt(used, 1_000_000);
    }

    function test_gas_close_best() public {
        (uint256 used, uint256 steps) = _close(BEST);
        console.log("close best: steps", steps, "gas", used);
    }

    function test_gas_split_best() public {
        (uint256 used, uint256 steps) = _split(BEST);
        console.log("split best: steps", steps, "gas", used);
    }

    function test_gas_average() public {
        uint256 n = 16;
        uint256 c;
        uint256 s;
        uint256 st;
        for (uint256 i = 0; i < n; i++) {
            bytes32 d = keccak256(abi.encode("avg", i));
            (uint256 cu, uint256 steps) = _close(d);
            (uint256 su,) = _split(d);
            c += cu;
            s += su;
            st += steps;
        }
        console.log("avg steps", st / n);
        console.log("close avg gas", c / n);
        console.log("split avg gas", s / n);
    }

    function test_gas_deposit() public {
        HashSafe hs = new HashSafe();
        hs.deposit{value: 1 ether}(pk);
        console.log("deposit (opens vault) gas", _used());
        hs.deposit{value: 1 ether}(pk);
        console.log("deposit (top-up) gas", _used());
    }

    function test_gas_deploy() public {
        uint256 g = gasleft();
        new HashSafe();
        console.log("deploy CREATE gas (excl. 21k base + initcode calldata)", g - gasleft());
    }
}
