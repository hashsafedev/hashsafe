// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {HashSafe} from "../../src/HashSafe.sol";

/// Recipient that refuses every payment.
contract RevertingRecipient {
    receive() external payable {
        revert("no thanks");
    }
}

/// Recipient that tries to re-enter HashSafe from receive() with the signature that paid it.
contract ReentrantRecipient {
    HashSafe public immutable hs;
    bytes32 public pk;
    bytes28[30] internal sig;
    bytes32 public newPk;
    uint256 public amount;
    bool public useSplit;
    bool public attacked;
    bytes public closeErr;
    bytes public splitErr;
    bytes public depositErr;

    constructor(HashSafe _hs) {
        hs = _hs;
    }

    function arm(bytes32 _pk, bytes28[30] calldata _sig, bool _useSplit, uint256 _amount, bytes32 _newPk) external {
        pk = _pk;
        sig = _sig;
        useSplit = _useSplit;
        amount = _amount;
        newPk = _newPk;
    }

    receive() external payable {
        if (attacked) return;
        attacked = true;
        try hs.close(pk, sig, payable(address(this))) {} catch (bytes memory e) { closeErr = e; }
        try hs.split(pk, sig, amount, newPk, payable(address(this))) {} catch (bytes memory e) { splitErr = e; }
        try hs.deposit{value: 1}(pk) {} catch (bytes memory e) { depositErr = e; }
    }
}
