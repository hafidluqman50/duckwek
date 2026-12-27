// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {DuckWekBase} from "./DuckWekBase.sol";
import {DuckWekRoles} from "../src/DuckWekRoles.sol";
import {DuckWekVault} from "../src/DuckWekVault.sol";
import {PartNFT} from "../src/PartNFT.sol";
import {TrackNFT} from "../src/TrackNFT.sol";

contract BurningWallet {
    fallback() external {
        while (gasleft() > 0) {}
    }
}

contract MarketTest is DuckWekBase {
    bytes32 constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

    function _publish(uint8 slot, bytes memory drawing) internal returns (uint256) {
        vm.prank(operator);
        return parts.createCreatorPart(creator, "Sambal Tail", ONE, slot, 0xF25F5C, _keys(), _vals(2, -1, -1), drawing);
    }

    function _digest(string memory name, address verifier, bytes32 structHash) internal view returns (bytes32) {
        bytes32 domain =
            keccak256(abi.encode(DOMAIN_TYPEHASH, keccak256(bytes(name)), keccak256("1"), block.chainid, verifier));
        return keccak256(abi.encodePacked("\x19\x01", domain, structHash));
    }

    function _signPart(uint256 key, address signer, uint256 typeId, bool active, uint256 nonce, uint256 deadline)
        internal
        view
        returns (bytes memory)
    {
        bytes32 structHash = keccak256(abi.encode(parts.ACTIVE_TYPEHASH(), signer, typeId, active, nonce, deadline));
        return _sign(key, _digest("DuckWekPart", address(parts), structHash));
    }

    function _signTrack(uint256 key, address signer, uint256 trackId, bool active, uint256 nonce, uint256 deadline)
        internal
        view
        returns (bytes memory)
    {
        bytes32 structHash = keccak256(abi.encode(tracks.ACTIVE_TYPEHASH(), signer, trackId, active, nonce, deadline));
        return _sign(key, _digest("DuckWekTrack", address(tracks), structHash));
    }

    function _signRent(uint256 key, address signer, uint256 trackId, uint96 rent, uint256 nonce, uint256 deadline)
        internal
        view
        returns (bytes memory)
    {
        bytes32 structHash = keccak256(abi.encode(tracks.RENT_TYPEHASH(), signer, trackId, rent, nonce, deadline));
        return _sign(key, _digest("DuckWekTrack", address(tracks), structHash));
    }

    function _signApproval(uint256 key, address holder, uint256 tokenId, address market, uint256 nonce)
        internal
        view
        returns (bytes memory)
    {
        bytes32 structHash =
            keccak256(abi.encode(parts.APPROVE_TYPEHASH(), holder, tokenId, market, nonce, block.timestamp + 1 hours));
        return _sign(key, _digest("DuckWekPart", address(parts), structHash));
    }

    // ─── Publish ───

    function test_createCreatorPart_creatorHoldsFirstLicenceAndBuyerTheNext() public {
        uint256 typeId = _publish(1, _drawing());
        assertEq(parts.drawingOf(typeId), _drawing(), "the drawing must be stored as sent");
        assertEq(parts.licenseOf(creator, typeId), 1, "the creator must hold licence one");
        assertEq(vault.available(creator), 0, "the free licence must not count as a sale");
        _payFirst(aliceKey, 3, typeId, bytes32(0), ONE, 1);
        assertEq(parts.licenseOf(alice, typeId), 2, "the buyer must hold licence two");
        assertEq(vault.available(creator), 850_000, "the creator must get 85 percent");
    }

    function test_createCreatorPart_creatorCanRaceWithOwnPart() public {
        uint256 typeId = _publish(1, _drawing());
        DuckWekVault.Order memory join = DuckWekVault.Order(creator, 2, 0, ROOM, _equip(1, uint16(typeId)), TICKET, 1);
        vm.prank(owner);
        usdc.mint(creator, ONE);
        _payFirst(hostKey, 1, 1, ROOM, ONE, 1);
        DuckWekVault.Permit memory permit = _permit(creatorKey, CAP, block.timestamp + 1 days);
        _permitAndSpend(join, permit);
        assertTrue(vault.joined(ROOM, creator), "the creator must join wearing the part");
    }

    function test_createCreatorPart_badDrawings_revert() public {
        bytes[7] memory drawings = [
            bytes(""),
            hex"ffc93c",
            hex"ffc93c00",
            hex"ffc93c0010",
            hex"ffc93c021010",
            abi.encodePacked(hex"ffc93c0d", new bytes(26)),
            abi.encodePacked(hex"ffc93c01", new bytes(28))
        ];
        for (uint256 index; index < drawings.length; ++index) {
            vm.prank(operator);
            vm.expectRevert(PartNFT.BadDrawing.selector);
            parts.createCreatorPart(creator, "Broken", ONE, 0, 0, _keys(), _vals(0, 0, 0), drawings[index]);
        }
    }

    function test_createCreatorPart_largestDrawing() public {
        bytes memory drawing = abi.encodePacked(hex"ffc93c0c", new bytes(48));
        assertEq(parts.drawingOf(_publish(0, drawing)).length, 52, "12 dots per layer must fit");
    }

    // ─── Stop and restart a part ───

    function test_partSetActiveWithSig_stopsAndRestarts() public {
        uint256 typeId = _publish(1, _drawing());
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory stop = _signPart(creatorKey, creator, typeId, false, 1, deadline);
        vm.prank(operator);
        parts.setActiveWithSig(creator, typeId, false, 1, deadline, stop);
        assertFalse(parts.partType(typeId).active, "the sale must stop");

        vm.prank(operator);
        vm.expectRevert(PartNFT.NonceUsed.selector);
        parts.setActiveWithSig(creator, typeId, false, 1, deadline, stop);

        bytes memory restart = _signPart(creatorKey, creator, typeId, true, 2, deadline);
        vm.prank(operator);
        parts.setActiveWithSig(creator, typeId, true, 2, deadline, restart);
        assertTrue(parts.partType(typeId).active, "the sale must restart");
    }

    function test_partSetActiveWithSig_refusals() public {
        uint256 typeId = _publish(1, _drawing());
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory valid = _signPart(creatorKey, creator, typeId, false, 1, deadline);
        bytes memory forged = _signPart(aliceKey, creator, typeId, false, 1, deadline);
        bytes memory foreign = _signPart(aliceKey, alice, typeId, false, 1, deadline);

        vm.prank(alice);
        vm.expectRevert(DuckWekRoles.NotOperator.selector);
        parts.setActiveWithSig(creator, typeId, false, 1, deadline, valid);
        vm.startPrank(operator);
        vm.expectRevert(PartNFT.BadSignature.selector);
        parts.setActiveWithSig(creator, typeId, false, 1, deadline, forged);
        vm.expectRevert(PartNFT.BadSignature.selector);
        parts.setActiveWithSig(creator, typeId, true, 1, deadline, valid);
        vm.expectRevert(PartNFT.NotAllowed.selector);
        parts.setActiveWithSig(alice, typeId, false, 1, deadline, foreign);
        vm.warp(deadline + 1);
        vm.expectRevert(PartNFT.Expired.selector);
        parts.setActiveWithSig(creator, typeId, false, 1, deadline, valid);
        vm.stopPrank();
    }

    function test_partSetActiveWithSig_ownerStopStays() public {
        uint256 typeId = _publish(1, _drawing());
        vm.prank(owner);
        parts.setActive(typeId, false);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory restart = _signPart(creatorKey, creator, typeId, true, 1, deadline);
        vm.prank(operator);
        vm.expectRevert(abi.encodeWithSelector(PartNFT.Blocked.selector, typeId));
        parts.setActiveWithSig(creator, typeId, true, 1, deadline, restart);
    }

    // ─── Stop, restart and reprice a circuit ───

    function test_trackSignatures_stopRestartAndRent() public {
        uint256 trackId = _creatorTrack("Angkringan Loop", KALI, 1, ONE, 1);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory stop = _signTrack(creatorKey, creator, trackId, false, 10, deadline);
        bytes memory restart = _signTrack(creatorKey, creator, trackId, true, 11, deadline);
        bytes memory rent = _signRent(creatorKey, creator, trackId, 2_500_000, 12, deadline);
        vm.startPrank(operator);
        tracks.setActiveWithSig(creator, trackId, false, 10, deadline, stop);
        assertFalse(tracks.track(trackId).active, "renting must stop");
        vm.expectRevert(TrackNFT.NonceUsed.selector);
        tracks.setActiveWithSig(creator, trackId, false, 10, deadline, stop);
        tracks.setActiveWithSig(creator, trackId, true, 11, deadline, restart);
        assertTrue(tracks.track(trackId).active, "renting must restart");
        tracks.setRentWithSig(creator, trackId, 2_500_000, 12, deadline, rent);
        assertEq(tracks.rentOf(trackId), 2_500_000, "the rent must change");
        vm.stopPrank();
    }

    function test_trackSignatures_refusals() public {
        uint256 trackId = _creatorTrack("Angkringan Loop", KALI, 1, ONE, 1);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory forged = _signTrack(aliceKey, creator, trackId, false, 10, deadline);
        bytes memory rent = _signRent(creatorKey, creator, trackId, 2_500_000, 11, deadline);
        bytes memory tooLow = _signRent(creatorKey, creator, trackId, 99_999, 12, deadline);
        bytes memory stop = _signTrack(creatorKey, creator, trackId, false, 13, deadline);
        vm.prank(alice);
        vm.expectRevert(DuckWekRoles.NotOperator.selector);
        tracks.setRentWithSig(creator, trackId, 2_500_000, 11, deadline, rent);
        vm.startPrank(operator);
        vm.expectRevert(TrackNFT.BadSignature.selector);
        tracks.setActiveWithSig(creator, trackId, false, 10, deadline, forged);
        vm.expectRevert(TrackNFT.BadSignature.selector);
        tracks.setRentWithSig(creator, trackId, 5_000_000, 11, deadline, rent);
        vm.expectRevert(abi.encodeWithSelector(TrackNFT.RentTooLow.selector, 100_000));
        tracks.setRentWithSig(creator, trackId, 99_999, 12, deadline, tooLow);
        vm.stopPrank();

        vm.prank(creator);
        tracks.transferFrom(creator, alice, trackId);
        vm.startPrank(operator);
        vm.expectRevert(TrackNFT.NotHolder.selector);
        tracks.setRentWithSig(creator, trackId, 2_500_000, 11, deadline, rent);
        vm.expectRevert(TrackNFT.NotAllowed.selector);
        tracks.setActiveWithSig(creator, trackId, false, 13, deadline, stop);
        vm.warp(deadline + 1);
        vm.expectRevert(TrackNFT.Expired.selector);
        tracks.setRentWithSig(creator, trackId, 2_500_000, 11, deadline, rent);
        vm.stopPrank();
    }

    function test_trackSetActiveWithSig_ownerStopStays() public {
        uint256 trackId = _creatorTrack("Angkringan Loop", KALI, 1, ONE, 1);
        vm.prank(owner);
        tracks.setActive(trackId, false);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory restart = _signTrack(creatorKey, creator, trackId, true, 10, deadline);
        vm.prank(operator);
        vm.expectRevert(abi.encodeWithSelector(TrackNFT.Blocked.selector, trackId));
        tracks.setActiveWithSig(creator, trackId, true, 10, deadline, restart);
    }

    // ─── Market only ───

    function test_licence_cannotLeaveTheMarket() public {
        uint256 typeId = _publish(1, _drawing());
        uint256 freeLicence = parts.licenseOf(creator, typeId);
        vm.startPrank(creator);
        vm.expectRevert(PartNFT.MarketOnly.selector);
        parts.transferFrom(creator, alice, freeLicence);
        vm.expectRevert(PartNFT.MarketOnly.selector);
        parts.safeTransferFrom(creator, alice, freeLicence);
        parts.setApprovalForAll(host, true);
        vm.stopPrank();
        vm.prank(host);
        vm.expectRevert(PartNFT.MarketOnly.selector);
        parts.transferFrom(creator, alice, freeLicence);
        _payFirst(aliceKey, 3, typeId, bytes32(0), ONE, 1);
        assertEq(parts.ownerOf(parts.licenseOf(alice, typeId)), alice, "buying in the Market must still work");
    }

    function test_setMarket_onlyOwner() public {
        vm.prank(operator);
        vm.expectRevert();
        parts.setMarket(resale);
    }

    function test_approveMarketWithSig_resaleNeedsHolderSignature() public {
        _payFirst(aliceKey, 3, 1, bytes32(0), ONE, 1);
        uint256 licence = parts.licenseOf(alice, 1);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory signature = _signApproval(aliceKey, alice, licence, resale, 1);
        vm.prank(operator);
        vm.expectRevert(PartNFT.MarketOnly.selector);
        parts.approveMarketWithSig(alice, licence, 1, deadline, signature);

        vm.prank(owner);
        parts.setMarket(resale);
        vm.prank(resale);
        vm.expectRevert();
        parts.transferFrom(alice, creator, licence);

        bytes memory forged = _signApproval(hostKey, alice, licence, resale, 1);
        bytes memory foreign = _signApproval(hostKey, host, licence, resale, 1);
        bytes memory otherMarket = _signApproval(aliceKey, alice, licence, address(0xBAD), 1);
        vm.startPrank(operator);
        vm.expectRevert(PartNFT.BadSignature.selector);
        parts.approveMarketWithSig(alice, licence, 1, deadline, forged);
        vm.expectRevert(PartNFT.BadSignature.selector);
        parts.approveMarketWithSig(alice, licence, 1, deadline, otherMarket);
        vm.expectRevert();
        parts.approveMarketWithSig(host, licence, 1, deadline, foreign);
        parts.approveMarketWithSig(alice, licence, 1, deadline, signature);
        vm.expectRevert(PartNFT.NonceUsed.selector);
        parts.approveMarketWithSig(alice, licence, 1, deadline, signature);
        vm.stopPrank();

        vm.prank(resale);
        parts.transferFrom(alice, host, licence);
        assertEq(parts.licenseOf(alice, 1), 0, "the seller must lose the licence");
        DuckWekVault.Order memory create = _order(host, 1, 1, ROOM, ONE, 2);
        create.loadout = _equip(1, 1);
        _permitAndSpend(create, _permit(hostKey, CAP, block.timestamp + 1 days));
        assertTrue(vault.joined(ROOM, host), "the new holder must race with it");

        vm.warp(deadline + 1);
        vm.prank(operator);
        vm.expectRevert(PartNFT.Expired.selector);
        parts.approveMarketWithSig(host, licence, 2, deadline, foreign);
    }

    // ─── Wallets with code ───

    function _assertCheap(address target, bytes memory callData, bool shouldSucceed) internal {
        vm.prank(operator);
        uint256 gasBefore = gasleft();
        (bool succeeded,) = target.call{gas: 5_000_000}(callData);
        uint256 used = gasBefore - gasleft();
        assertEq(succeeded, shouldSucceed, "unexpected outcome");
        assertLt(used, 400_000, "the wallet code must never run");
    }

    function test_signatures_walletCodeNeverRuns() public {
        uint256 typeId = _publish(1, _drawing());
        uint256 trackId = _creatorTrack("Angkringan Loop", KALI, 1, ONE, 1);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory stopPart = _signPart(creatorKey, creator, typeId, false, 1, deadline);
        bytes memory stopTrack = _signTrack(creatorKey, creator, trackId, false, 2, deadline);
        bytes memory rent = _signRent(creatorKey, creator, trackId, 2_500_000, 3, deadline);
        vm.etch(creator, address(new BurningWallet()).code);

        _assertCheap(
            address(parts), abi.encodeCall(parts.setActiveWithSig, (creator, typeId, false, 1, deadline, "")), false
        );
        _assertCheap(
            address(parts),
            abi.encodeCall(parts.setActiveWithSig, (creator, typeId, false, 1, deadline, stopPart)),
            true
        );
        _assertCheap(
            address(tracks), abi.encodeCall(tracks.setActiveWithSig, (creator, trackId, false, 2, deadline, "")), false
        );
        _assertCheap(
            address(tracks),
            abi.encodeCall(tracks.setActiveWithSig, (creator, trackId, false, 2, deadline, stopTrack)),
            true
        );
        _assertCheap(
            address(tracks),
            abi.encodeCall(tracks.setRentWithSig, (creator, trackId, 2_500_000, 3, deadline, "")),
            false
        );
        _assertCheap(
            address(tracks),
            abi.encodeCall(tracks.setRentWithSig, (creator, trackId, 2_500_000, 3, deadline, rent)),
            true
        );
        _assertCheap(
            address(tracks),
            abi.encodeCall(tracks.createCreatorTrack, (creator, "Loop", KALI, 1, ONE, 4, deadline, "")),
            false
        );
        _assertCheap(
            address(vault),
            abi.encodeCall(vault.withdrawWithSig, (DuckWekVault.Withdrawal(creator, creator, ONE, 5, deadline), "")),
            false
        );
    }

    // ─── Changes that change nothing ───

    function test_signedChanges_sameValueReverts() public {
        uint256 typeId = _publish(1, _drawing());
        uint256 trackId = _creatorTrack("Angkringan Loop", KALI, 1, ONE, 1);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory part = _signPart(creatorKey, creator, typeId, true, 1, deadline);
        bytes memory unknown = _signPart(creatorKey, creator, 99, true, 1, deadline);
        bytes memory track = _signTrack(creatorKey, creator, trackId, true, 2, deadline);
        bytes memory rent = _signRent(creatorKey, creator, trackId, ONE, 3, deadline);
        vm.startPrank(operator);
        vm.expectRevert(PartNFT.Unchanged.selector);
        parts.setActiveWithSig(creator, typeId, true, 1, deadline, part);
        vm.expectRevert(PartNFT.UnknownPart.selector);
        parts.setActiveWithSig(creator, 99, true, 1, deadline, unknown);
        vm.expectRevert(TrackNFT.Unchanged.selector);
        tracks.setActiveWithSig(creator, trackId, true, 2, deadline, track);
        vm.expectRevert(TrackNFT.Unchanged.selector);
        tracks.setRentWithSig(creator, trackId, ONE, 3, deadline, rent);
        vm.stopPrank();
    }

    function test_ownerBlocksPartAlreadyStopped() public {
        uint256 typeId = _publish(1, _drawing());
        vm.prank(creator);
        parts.setActive(typeId, false);
        vm.prank(owner);
        parts.setActive(typeId, false);
        assertTrue(parts.blocked(typeId), "the owner must still block it");
    }

    // ─── Names ───

    function test_names_refusedInBothContracts() public {
        string[9] memory names = ["<><>", "A<", "A>", "A&B", "A\"B", "A'B", "A\\B", "   ", "!!!"];
        for (uint256 index; index < names.length; ++index) {
            vm.prank(operator);
            vm.expectRevert(PartNFT.BadName.selector);
            parts.createCreatorPart(creator, names[index], ONE, 1, 0, _keys(), _vals(0, 0, 0), _drawing());
            vm.prank(owner);
            vm.expectRevert(TrackNFT.BadName.selector);
            tracks.createPlatformTrack(treasury, names[index], KALI, 1);
        }

        vm.prank(operator);
        parts.createCreatorPart(creator, "Wing 2.0!", ONE, 1, 0, _keys(), _vals(0, 0, 0), _drawing());
    }

    // ─── Permit ───

    function test_permitAndSpend_permitGasIsLimited() public {
        DuckWekVault.Permit memory permit = _permit(hostKey, CAP, block.timestamp + 1 days);
        vm.mockFunction(address(usdc), address(new BurningWallet()), abi.encodeWithSelector(usdc.permit.selector));
        _assertCheap(
            address(vault),
            abi.encodeCall(vault.permitAndSpend, (_order(host, 3, 0, bytes32(0), ONE, 1), permit)),
            false
        );
    }
}
