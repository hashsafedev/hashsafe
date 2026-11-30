// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title HashSafe
/// @notice Native-coin vaults locked by one-time Winternitz hash keys.
///
/// A vault is named by `pubkeyHash = keccak256(end_0 || ... || end_29)`, the 30
/// public chain ends of a Winternitz key (w = 256, keccak256 truncated to 28
/// bytes per step). Anyone can deposit into a vault. The key signs exactly one
/// withdrawal (close or split); the vault is then spent forever.
///
/// Signing (off chain): digest = keccak256(message); digits = the first 28 bytes
/// of the digest plus the checksum C = sum(255 - d_i) as two big-endian bytes.
/// For each chain i the signer releases H^(256 - d_i)(secret_i). The verifier
/// hashes each element d_i more times, reaching H^256(secret_i) = end_i, and
/// compares keccak256 of the 30 ends with the vault's pubkeyHash.
///
/// The checksum stops forward-hash forgery: hashing a signature element forward
/// lowers a message digit, which raises C, which would need a checksum digit to
/// go up, and that needs a hash preimage.
contract HashSafe {
    // ---------------------------------------------------------------- types

    struct Vault {
        uint128 balance;
        bool spent;
    }

    // -------------------------------------------------------------- storage

    mapping(bytes32 => Vault) private _vaults;

    // ------------------------------------------------------------ constants

    /// @dev Bytes per chain element.
    uint256 internal constant N = 28;
    /// @dev Message digits + 2 checksum digits.
    uint256 internal constant CHAINS = 30;

    // --------------------------------------------------------------- events

    event Deposited(bytes32 indexed pubkeyHash, address indexed from, uint256 amount, uint256 balance);
    event Closed(bytes32 indexed pubkeyHash, address indexed recipient, uint256 amount);
    event Split(
        bytes32 indexed pubkeyHash,
        bytes32 indexed newPubkeyHash,
        address indexed recipient,
        uint256 amount,
        uint256 remainder
    );

    // --------------------------------------------------------------- errors

    error ZeroAmount();
    error ZeroPubkeyHash();
    error ZeroRecipient();
    error VaultSpent(bytes32 pubkeyHash);
    error EmptyVault(bytes32 pubkeyHash);
    error InvalidSignature();
    error SameVault();
    error AmountExceedsBalance(uint256 amount, uint256 balance);
    error BalanceOverflow();
    error TransferFailed();

    // ------------------------------------------------------------- deposits

    /// @notice Open or top up the vault `pubkeyHash`. Reverts for a spent vault.
    function deposit(bytes32 pubkeyHash) external payable {
        if (msg.value == 0) revert ZeroAmount();
        if (pubkeyHash == bytes32(0)) revert ZeroPubkeyHash();
        Vault storage v = _vaults[pubkeyHash];
        if (v.spent) revert VaultSpent(pubkeyHash);
        uint256 nb = uint256(v.balance) + msg.value;
        if (nb > type(uint128).max) revert BalanceOverflow();
        v.balance = uint128(nb);
        emit Deposited(pubkeyHash, msg.sender, msg.value, nb);
    }

    // ---------------------------------------------------------- withdrawals

    /// @notice Pay the whole vault to `recipient` and spend the key.
    function close(bytes32 pubkeyHash, bytes28[30] calldata sig, address payable recipient) external {
        if (recipient == address(0)) revert ZeroRecipient();
        Vault storage v = _vaults[pubkeyHash];
        if (v.spent) revert VaultSpent(pubkeyHash);
        uint256 bal = v.balance;
        if (bal == 0) revert EmptyVault(pubkeyHash);

        if (_verifyDigest(bytes28(closeDigest(pubkeyHash, recipient)), sig) != pubkeyHash) revert InvalidSignature();

        v.spent = true;
        v.balance = 0;
        emit Closed(pubkeyHash, recipient, bal);

        _send(recipient, bal);
    }

    /// @notice Pay `amount` to `recipient`, move the rest into the vault
    /// `newPubkeyHash`, and spend the key. The new vault must never have been
    /// spent; a balance already in it is kept and added to.
    function split(
        bytes32 pubkeyHash,
        bytes28[30] calldata sig,
        uint256 amount,
        bytes32 newPubkeyHash,
        address payable recipient
    ) external {
        if (recipient == address(0)) revert ZeroRecipient();
        if (newPubkeyHash == bytes32(0)) revert ZeroPubkeyHash();
        if (newPubkeyHash == pubkeyHash) revert SameVault();
        Vault storage v = _vaults[pubkeyHash];
        if (v.spent) revert VaultSpent(pubkeyHash);
        Vault storage nv = _vaults[newPubkeyHash];
        if (nv.spent) revert VaultSpent(newPubkeyHash);
        uint256 bal = v.balance;
        if (bal == 0) revert EmptyVault(pubkeyHash);
        if (amount > bal) revert AmountExceedsBalance(amount, bal);

        if (_verifyDigest(bytes28(splitDigest(pubkeyHash, amount, newPubkeyHash, recipient)), sig) != pubkeyHash) {
            revert InvalidSignature();
        }

        uint256 remainder;
        unchecked {
            remainder = bal - amount;
        }
        v.spent = true;
        v.balance = 0;
        // fits: remainder <= bal <= uint128 max and both balances are backed by this contract's holdings
        uint256 nb = uint256(nv.balance) + remainder;
        if (nb > type(uint128).max) revert BalanceOverflow();
        nv.balance = uint128(nb);
        emit Split(pubkeyHash, newPubkeyHash, recipient, amount, remainder);

        if (amount != 0) _send(recipient, amount);
    }

    // ---------------------------------------------------------------- views

    function balanceOf(bytes32 pubkeyHash) external view returns (uint256) {
        return _vaults[pubkeyHash].balance;
    }

    function spent(bytes32 pubkeyHash) external view returns (bool) {
        return _vaults[pubkeyHash].spent;
    }

    /// @notice The digest a close signature signs.
    function closeDigest(bytes32 pubkeyHash, address recipient) public view virtual returns (bytes32) {
        return keccak256(abi.encodePacked("hashsafe:close:v1", block.chainid, address(this), pubkeyHash, recipient));
    }

    /// @notice The digest a split signature signs.
    function splitDigest(bytes32 pubkeyHash, uint256 amount, bytes32 newPubkeyHash, address recipient)
        public
        view
        virtual
        returns (bytes32)
    {
        return keccak256(
            abi.encodePacked(
                "hashsafe:split:v1", block.chainid, address(this), pubkeyHash, amount, newPubkeyHash, recipient
            )
        );
    }

    // ------------------------------------------------------------- internal

    /// @dev Recover the pubkey hash a signature commits to for the 28 message digits
    /// `digest` (the first 28 bytes of the message hash). Chain i is hashed d_i times
    /// (d_0..d_27 = digest bytes, d_28 = C >> 8, d_29 = C & 0xff,
    /// C = sum(255 - d_i) over the 28 message digits).
    function _verifyDigest(bytes28 digest, bytes28[30] calldata sig) internal pure returns (bytes32 h) {
        assembly ("memory-safe") {
            // The chain value lives in scratch slot 0. keccak256(0, 28) reads only its top 28
            // bytes, so the low 4 bytes (calldata padding or the previous hash's tail) are never
            // hashed. Ends are packed at a 28-byte stride: each 32-byte mstore spills 4 bytes
            // that the next end overwrites, and the last spill lands past byte 840.
            let buf := mload(0x40)
            let c := 0
            for { let i := 0 } lt(i, 30) { i := add(i, 1) } {
                let d
                switch lt(i, 28)
                case 1 {
                    d := byte(i, digest)
                    c := add(c, sub(255, d))
                }
                default {
                    switch i
                    case 28 { d := shr(8, c) }
                    default { d := and(c, 0xff) }
                }
                mstore(0, calldataload(add(sig, shl(5, i))))
                for {} gt(d, 3) { d := sub(d, 4) } {
                    mstore(0, keccak256(0, 28))
                    mstore(0, keccak256(0, 28))
                    mstore(0, keccak256(0, 28))
                    mstore(0, keccak256(0, 28))
                }
                for {} d { d := sub(d, 1) } { mstore(0, keccak256(0, 28)) }
                mstore(add(buf, mul(i, 28)), mload(0))
            }
            h := keccak256(buf, 840)
        }
    }

    function _send(address payable to, uint256 value) private {
        (bool ok,) = to.call{value: value}("");
        if (!ok) revert TransferFailed();
    }
}
