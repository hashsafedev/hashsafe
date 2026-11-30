// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {HashSafe} from "../../src/HashSafe.sol";

/// Test-only: exposes the internal verifier.
contract HashSafeHarness is HashSafe {
    function verifyDigest(bytes28 digest, bytes28[30] calldata sig) external pure returns (bytes32) {
        return _verifyDigest(digest, sig);
    }
}

/// Test-only: every message hashes to a fixed digest, so close/split can be run end to end
/// on digests no real message reaches (all 0xff = worst case 7,140 keccak steps).
contract HashSafeForcedDigest is HashSafe {
    bytes32 private immutable FORCED;

    constructor(bytes32 forced) {
        FORCED = forced;
    }

    // the real digest is still computed (so its gas is counted), then replaced
    function closeDigest(bytes32 pk, address to) public view override returns (bytes32) {
        bytes32 real = super.closeDigest(pk, to);
        return real == bytes32(0) ? real : FORCED;
    }

    function splitDigest(bytes32 pk, uint256 amount, bytes32 npk, address to) public view override returns (bytes32) {
        bytes32 real = super.splitDigest(pk, amount, npk, to);
        return real == bytes32(0) ? real : FORCED;
    }
}
