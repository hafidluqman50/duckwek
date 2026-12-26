// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {DuckWekBase} from "./DuckWekBase.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {TrackNFT} from "../src/TrackNFT.sol";
import {PartNFT} from "../src/PartNFT.sol";
import {DuckWekVault} from "../src/DuckWekVault.sol";
import {DuckWekRace} from "../src/DuckWekRace.sol";

contract GasBurningUSDC is MockUSDC {
    address public immutable burner;

    constructor(address owner_, address burner_) MockUSDC(owner_) {
        burner = burner_;
    }

    function permit(address owner_, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)
        public
        override
    {
        if (owner_ == burner) {
            assembly {
                invalid()
            }
        }

        super.permit(owner_, spender, value, deadline, v, r, s);
    }
}

contract AuditFixesTest is DuckWekBase {
    address newTreasury = address(0x77);

    function _open() internal returns (uint256 roomId) {
        DuckWekVault.Permit memory permit = _permit(hostKey, CAP, block.timestamp + 1 days);
        vm.prank(operator);
        roomId = race.createRoom(_order(host, 1, 1, ROOM, ONE, 1), permit);
    }

    function _joinOrders(uint256 playerCount)
        internal
        view
        returns (DuckWekVault.Order[] memory orders, DuckWekVault.Permit[] memory permits)
    {
        orders = new DuckWekVault.Order[](playerCount);
        permits = new DuckWekVault.Permit[](playerCount);
        for (uint256 playerIndex; playerIndex < playerCount; ++playerIndex) {
            uint256 playerKey = 0x1000 + playerIndex;
            orders[playerIndex] = _order(vm.addr(playerKey), 2, 0, ROOM, TICKET, playerIndex);
            permits[playerIndex] = _permit(playerKey, CAP, block.timestamp + 1 days);
        }
    }

    function _creatorPart(uint96 price) internal returns (uint256) {
        vm.prank(operator);
        return parts.createCreatorPart(creator, "Creator Wings", price, 0, 0, _keys(), _vals(1, 0, 0));
    }

    // ─── Race ───

    function test_finalize_titleKeepsRoomKey() public {
        uint256 roomId = _open();
        vm.startPrank(operator);
        race.start(roomId, 20, 0, 0);
        race.finalize(roomId, 0, [host, address(0), address(0)]);
        vm.stopPrank();
        (bytes32 roomKey,,,,) = badge.titles(1);
        assertEq(roomKey, ROOM, "title must store the room key");
    }

    function test_start_keepsPaidPlayerCount() public {
        uint256 roomId = _open();
        vm.prank(operator);
        race.start(roomId, 20, 0, 0);
        (,,,, uint16 players,,) = race.rooms(roomId);
        assertEq(players, 1, "bots must not count as paid players");
    }

    function test_start_fieldSmallerThanPaidPlayers_reverts() public {
        uint256 roomId = _open();
        vm.expectRevert(abi.encodeWithSelector(DuckWekRace.WrongPlayerCount.selector, 1, 0));
        vm.prank(operator);
        race.start(roomId, 0, 0, 0);
    }

    function test_start_minPlayersIgnoresBots() public {
        vm.prank(owner);
        vault.setWelcomeEnabled(true);
        assertEq(race.minPlayers(), 1, "default must be 1");
        vm.prank(owner);
        race.setMinPlayers(2);
        uint256 roomId = _open();
        vm.expectRevert(abi.encodeWithSelector(DuckWekRace.TooFewPlayers.selector, 1));
        vm.prank(operator);
        race.start(roomId, 20, 0, 0);

        (DuckWekVault.Order[] memory orders, DuckWekVault.Permit[] memory permits) = _joinOrders(1);
        vm.startPrank(operator);
        race.joinBatch(roomId, orders, permits, JOIN_GAS);
        race.start(roomId, 20, 0, 0);
        vm.stopPrank();
    }

    function test_setMinPlayers_onlyOwner_zeroReverts() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, operator));
        vm.prank(operator);
        race.setMinPlayers(2);
        vm.expectRevert(DuckWekRace.InvalidMinPlayers.selector);
        vm.prank(owner);
        race.setMinPlayers(0);
    }

    function test_joinBatch_gasBurnerDoesNotStopOthers() public {
        vm.prank(owner);
        vault.setWelcomeEnabled(true);
        uint256 roomId = _open();
        (DuckWekVault.Order[] memory orders, DuckWekVault.Permit[] memory permits) = _joinOrders(20);
        vm.etch(address(usdc), address(new GasBurningUSDC(owner, orders[0].payer)).code);
        vm.prank(operator);
        race.joinBatch{gas: 12_000_000}(roomId, orders, permits, JOIN_GAS);
        (,,,, uint16 players,,) = race.rooms(roomId);
        assertEq(players, 20, "host and 19 honest players must be in the room");
        assertFalse(vault.joined(ROOM, orders[0].payer), "the gas burner must stay out");
    }

    function test_joinBatch_tooLittleGas_reverts() public {
        uint256 roomId = _open();
        (DuckWekVault.Order[] memory orders, DuckWekVault.Permit[] memory permits) = _joinOrders(1);
        vm.expectRevert(DuckWekRace.NotEnoughGas.selector);
        vm.prank(operator);
        race.joinBatch{gas: 400_000}(roomId, orders, permits, JOIN_GAS);
    }

    // ─── Vault ───

    function test_split_platformIncomeFollowsNewTreasury() public {
        vm.prank(owner);
        vault.setTreasury(newTreasury);
        _payFirst(hostKey, 3, 0, 0, ONE, 1);
        _pay(host, 1, 1, ROOM, ONE, 2);
        _payFirst(aliceKey, 2, 0, ROOM, TICKET, 3);
        assertEq(vault.available(treasury), 0, "old treasury must earn nothing");
        assertEq(vault.available(newTreasury), 2 * uint256(ONE) + TICKET, "new treasury must earn everything");
    }

    function test_checkLoadout_licenseWorksOncePerRoom() public {
        _payFirst(hostKey, 3, 0, 0, ONE, 1);
        DuckWekVault.Order memory hostOrder = _order(host, 1, 1, ROOM, ONE, 2);
        hostOrder.loadout = _equip(0, 0);
        _spend(hostOrder);
        uint256 licenseId = parts.licenseOf(host, 0);
        vm.prank(host);
        parts.transferFrom(host, alice, licenseId);

        DuckWekVault.Order memory aliceOrder = _order(alice, 2, 0, ROOM, TICKET, 3);
        aliceOrder.loadout = _equip(0, 0);
        DuckWekVault.Permit memory permit = _permit(aliceKey, CAP, block.timestamp + 1 days);
        vm.expectRevert(abi.encodeWithSelector(DuckWekVault.LicenseInUse.selector, licenseId));
        vm.prank(operator);
        vault.permitAndSpend(aliceOrder, permit);

        DuckWekVault.Order memory otherRoom = _order(alice, 1, 1, keccak256("WEK-OTHER"), ONE, 4);
        otherRoom.loadout = _equip(0, 0);
        _permitAndSpend(otherRoom, permit);
    }

    function test_permitAndSpend_unusedPermitDoesNotReopenSession() public {
        DuckWekVault.Permit memory usedPermit = _permit(aliceKey, CAP, block.timestamp + 1 hours);
        DuckWekVault.Permit memory unusedPermit = _permit(aliceKey, CAP, block.timestamp + 30 days);
        _permitAndSpend(_order(alice, 3, 0, 0, ONE, 1), usedPermit);
        vm.warp(block.timestamp + 2 hours);
        vm.expectRevert(DuckWekVault.SessionExpired.selector);
        vm.prank(operator);
        vault.permitAndSpend(_order(alice, 3, 1, 0, ONE, 2), unusedPermit);
    }

    function test_withdrawWithSig_belowMinimum_reverts() public {
        DuckWekVault.Withdrawal memory withdrawal =
            DuckWekVault.Withdrawal(alice, alice, 0, 1, block.timestamp + 1 hours);
        vm.startPrank(operator);
        vm.expectRevert(DuckWekVault.WithdrawalTooSmall.selector);
        vault.withdrawWithSig(withdrawal, "");
        withdrawal.amount = vault.MIN_GASLESS_WITHDRAWAL() - 1;
        vm.expectRevert(DuckWekVault.WithdrawalTooSmall.selector);
        vault.withdrawWithSig(withdrawal, "");
        withdrawal.amount += 1;
        vm.expectRevert(DuckWekVault.BadSignature.selector);
        vault.withdrawWithSig(withdrawal, "");
        vm.stopPrank();
    }

    function test_withdraw_belowGaslessMinimum_passes() public {
        _payFirst(aliceKey, 3, 0, 0, ONE, 1);
        vm.prank(treasury);
        vault.withdraw(1);
        assertEq(usdc.balanceOf(treasury), 1, "own withdrawal must have no minimum");
    }

    // ─── Tracks and parts ───

    function test_setActive_ownerBlockHoldsForTrack() public {
        uint256 trackId = _creatorTrack("Creator Track", KALI, 1, ONE, 1);
        vm.prank(owner);
        tracks.setActive(trackId, false);
        vm.expectRevert(abi.encodeWithSelector(TrackNFT.Blocked.selector, trackId));
        vm.prank(creator);
        tracks.setActive(trackId, true);

        vm.prank(owner);
        tracks.setActive(trackId, true);
        vm.startPrank(creator);
        tracks.setActive(trackId, false);
        tracks.setActive(trackId, true);
        vm.stopPrank();
        assertTrue(tracks.track(trackId).active, "holder must control an unblocked track");
    }

    function test_setActive_ownerBlockHoldsForPart() public {
        uint256 typeId = _creatorPart(ONE);
        vm.prank(owner);
        parts.setActive(typeId, false);
        vm.expectRevert(abi.encodeWithSelector(PartNFT.Blocked.selector, typeId));
        vm.prank(creator);
        parts.setActive(typeId, true);

        vm.prank(owner);
        parts.setActive(typeId, true);
        vm.startPrank(creator);
        parts.setActive(typeId, false);
        parts.setActive(typeId, true);
        vm.stopPrank();
        assertTrue(parts.partType(typeId).active, "creator must control an unblocked part");
    }

    function test_createCreatorPart_priceRange() public {
        uint96 minimum = parts.minPartPrice();
        uint96 maximum = parts.maxPartPrice();
        _creatorPart(minimum);
        _creatorPart(maximum);
        vm.expectRevert(abi.encodeWithSelector(PartNFT.PriceOutOfRange.selector, minimum - 1));
        _creatorPart(minimum - 1);
        vm.expectRevert(abi.encodeWithSelector(PartNFT.PriceOutOfRange.selector, maximum + 1));
        _creatorPart(maximum + 1);
        vm.prank(owner);
        parts.setPartPriceRange(minimum, 1_000 * ONE);
        _creatorPart(1_000 * ONE);
    }

    function test_setPartPriceRange_onlyOwner_invalidReverts() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, operator));
        vm.prank(operator);
        parts.setPartPriceRange(1, 2);
        vm.startPrank(owner);
        vm.expectRevert(PartNFT.InvalidPriceRange.selector);
        parts.setPartPriceRange(0, 2);
        vm.expectRevert(PartNFT.InvalidPriceRange.selector);
        parts.setPartPriceRange(3, 2);
        vm.stopPrank();
    }

    function test_rent_belowMinimum_reverts() public {
        uint96 minimum = tracks.minRent();
        uint256 trackId = _creatorTrack("Creator Track", KALI, 1, minimum, 1);
        vm.expectRevert(abi.encodeWithSelector(TrackNFT.RentTooLow.selector, minimum));
        this.createTrackWithRent(minimum - 1);
        vm.startPrank(creator);
        vm.expectRevert(abi.encodeWithSelector(TrackNFT.RentTooLow.selector, minimum));
        tracks.setRent(trackId, minimum - 1);
        tracks.setRent(trackId, minimum);
        vm.stopPrank();
    }

    function createTrackWithRent(uint96 rent) external {
        _creatorTrack("Cheap Track", KALI, 1, rent, 2);
    }

    function test_setMinRent_onlyOwner() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, operator));
        vm.prank(operator);
        tracks.setMinRent(1);
        vm.prank(owner);
        tracks.setMinRent(ONE);
        assertEq(tracks.minRent(), ONE);
    }

    function test_names_onlyPrintableText() public {
        vm.startPrank(owner);
        vm.expectRevert(TrackNFT.BadName.selector);
        tracks.createPlatformTrack(owner, string(hex"41efbfbe"), KALI, 1);
        vm.expectRevert(TrackNFT.BadName.selector);
        tracks.createPlatformTrack(owner, string(hex"f09fa686"), KALI, 1);
        vm.expectRevert(PartNFT.BadName.selector);
        parts.createPlatformPart(owner, string(abi.encodePacked(hex"41ff")), ONE, 0, 0, _keys(), _vals(1, 0, 0));
        vm.stopPrank();
    }
}
