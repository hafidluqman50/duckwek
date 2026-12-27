// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

library SignatureLib {
    function isSignedBy(address signer, bytes32 digest, bytes calldata signature) internal pure returns (bool) {
        // slither-disable-next-line unused-return
        (address recovered, ECDSA.RecoverError recoverError,) = ECDSA.tryRecover(digest, signature);

        return recoverError == ECDSA.RecoverError.NoError && recovered == signer;
    }
}
