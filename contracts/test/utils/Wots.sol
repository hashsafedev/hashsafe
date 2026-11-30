// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Plain-Solidity Winternitz signer and reference verifier for tests. No assembly, written
/// straight from the scheme so it is an independent check on HashSafe's assembly loop.
/// Proven byte-identical to the TS client (ts-vectors.json) and the Rust crate (rust-vectors.json).
library Wots {
    uint256 internal constant CHAINS = 30;
    uint256 internal constant MSG_DIGITS = 28;
    uint256 internal constant CHAIN_LEN = 256;

    function step(bytes28 x) internal pure returns (bytes28) {
        return bytes28(keccak256(abi.encodePacked(x)));
    }

    function chain(bytes28 x, uint256 n) internal pure returns (bytes28) {
        for (uint256 i = 0; i < n; i++) x = step(x);
        return x;
    }

    /// 28 message digits + checksum C = sum(255 - d_i) as two big-endian digits.
    function digits(bytes28 digest) internal pure returns (uint8[30] memory d) {
        uint256 c;
        for (uint256 i = 0; i < MSG_DIGITS; i++) {
            d[i] = uint8(digest[i]);
            c += 255 - d[i];
        }
        d[28] = uint8(c >> 8);
        d[29] = uint8(c & 0xff);
    }

    function steps(bytes28 digest) internal pure returns (uint256 s) {
        uint8[30] memory d = digits(digest);
        for (uint256 i = 0; i < CHAINS; i++) s += d[i];
    }

    function secretsFromSeed(bytes32 seed, string memory tag) internal pure returns (bytes28[30] memory sk) {
        for (uint256 i = 0; i < CHAINS; i++) sk[i] = bytes28(keccak256(abi.encodePacked(tag, seed, uint8(i))));
    }

    function pack(bytes28[30] memory a) internal pure returns (bytes memory out) {
        for (uint256 i = 0; i < CHAINS; i++) out = bytes.concat(out, a[i]);
    }

    function unpack(bytes memory b) internal pure returns (bytes28[30] memory a) {
        require(b.length == 840, "need 840 bytes");
        for (uint256 i = 0; i < CHAINS; i++) {
            bytes28 w;
            assembly {
                w := mload(add(add(b, 32), mul(i, 28)))
            }
            a[i] = w;
        }
    }

    function pubkeyHash(bytes28[30] memory sk) internal pure returns (bytes32) {
        bytes28[30] memory ends;
        for (uint256 i = 0; i < CHAINS; i++) ends[i] = chain(sk[i], CHAIN_LEN);
        return keccak256(pack(ends));
    }

    /// Signer releases H^(256 - d_i)(secret_i).
    function sign(bytes28[30] memory sk, bytes28 digest) internal pure returns (bytes28[30] memory sig) {
        uint8[30] memory d = digits(digest);
        for (uint256 i = 0; i < CHAINS; i++) sig[i] = chain(sk[i], CHAIN_LEN - d[i]);
    }

    /// Verifier hashes each element d_i more times, then keccak256 of the 30 ends.
    function recover(bytes28[30] memory sig, bytes28 digest) internal pure returns (bytes32) {
        uint8[30] memory d = digits(digest);
        bytes28[30] memory ends;
        for (uint256 i = 0; i < CHAINS; i++) ends[i] = chain(sig[i], d[i]);
        return keccak256(pack(ends));
    }
}
