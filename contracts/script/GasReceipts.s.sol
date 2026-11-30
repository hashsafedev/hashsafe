// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {HashSafe} from "../src/HashSafe.sol";
import {HashSafeForcedDigest} from "../test/utils/Harness.sol";
import {Wots} from "../test/utils/Wots.sol";

/// Local-only gas measurement: run against a local anvil node to read real receipt gasUsed
/// (base + calldata + execution, cold storage, fresh recipients). Never point it at a real chain.
contract GasReceipts is Script {
    function run() external {
        require(block.chainid == 31337, "local anvil only");
        bytes28[30] memory sk = Wots.secretsFromSeed(keccak256("gas key"), "hashsafe:sk:v1");
        bytes32 pk = Wots.pubkeyHash(sk);
        bytes32 worst = bytes32(type(uint256).max);
        bytes28[30] memory sig = Wots.sign(sk, bytes28(worst));
        bytes32 avgD = keccak256(abi.encode("avg", uint256(0)));
        bytes28[30] memory sigAvg = Wots.sign(sk, bytes28(avgD));

        vm.startBroadcast();
        new HashSafe(); // 1 deploy
        HashSafe a = new HashSafeForcedDigest(worst);
        a.deposit{value: 1 ether}(pk); // 3 deposit opens
        a.deposit{value: 1 ether}(pk); // 4 deposit top-up
        a.close(pk, sig, payable(address(0xFEED01))); // 5 close worst, fresh recipient
        HashSafe b = new HashSafeForcedDigest(worst);
        b.deposit{value: 1 ether}(pk);
        b.split(pk, sig, 0.4 ether, keccak256("next"), payable(address(0xFEED02))); // 8 split worst, fresh
        HashSafe c = new HashSafeForcedDigest(avgD);
        c.deposit{value: 1 ether}(pk);
        c.close(pk, sigAvg, payable(address(0xFEED03))); // 11 close, a random digest
        vm.stopBroadcast();
    }
}
