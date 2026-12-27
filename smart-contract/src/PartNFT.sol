// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {DuckWekRoles} from "./DuckWekRoles.sol";
import {SignatureLib} from "./SignatureLib.sol";
import {SvgLib} from "./render/SvgLib.sol";
import {IPartRenderer, IRender} from "./render/IRender.sol";

contract PartNFT is ERC721, ERC2981, EIP712, DuckWekRoles {
    struct PartType {
        string name;
        address creator;
        uint96 price;
        uint8 slot;
        uint24 color;
        bool platform;
        bool active;
    }

    uint96 public constant ROYALTY_BPS = 500;
    int8 public constant MAX_STAT = 2;
    int8 public constant MAX_SUM = 0;
    uint8 public constant SLOTS = 3;
    uint256 public constant MAX_NAME = 32;
    uint256 public constant MAX_DOTS = 12;
    uint256 internal constant DRAWING_HEADER = 4;

    bytes32 public constant ACTIVE_TYPEHASH =
        keccak256("SetPartActive(address creator,uint256 typeId,bool active,uint256 nonce,uint256 deadline)");
    bytes32 public constant APPROVE_TYPEHASH =
        keccak256("ApproveMarket(address holder,uint256 tokenId,address market,uint256 nonce,uint256 deadline)");

    PartType[] internal _types;
    bytes32[] public statKeys;
    mapping(bytes32 => bool) public isStat;
    mapping(uint256 typeId => mapping(bytes32 key => int8)) internal _stat;
    mapping(uint256 tokenId => uint256 typeId) public typeOf;
    mapping(address holder => mapping(uint256 typeId => uint256 tokenId)) public licenseOf;
    mapping(uint256 typeId => bool) public blocked;
    mapping(uint256 typeId => bytes) public drawingOf;
    mapping(address creator => mapping(uint256 nonce => bool)) public usedNonce;
    uint256 public nextId = 1;
    uint96 public minPartPrice = 1_000_000;
    uint96 public maxPartPrice = 100_000_000;
    address public minter;
    address public market;
    IPartRenderer public renderer;
    bool public rendererLocked;

    event PartTypeCreated(uint256 indexed typeId, address indexed creator, bool platform, uint96 price, uint8 slot);
    event PartLicensed(address indexed to, uint256 indexed tokenId, uint256 indexed typeId);
    event PartActive(uint256 indexed typeId, bool active);
    event PartPriceRangeSet(uint96 min, uint96 max);
    event StatAdded(bytes32 indexed key);
    event MinterSet(address minter);
    event MarketSet(address market);
    event RendererSet(address renderer);
    event RendererLockedSet();

    error NotMinter();
    error UnknownPart();
    error MinterAlreadySet();
    error BadSlot();
    error BadName();
    error BadStats();
    error BadDrawing();
    error UnknownStat(bytes32 key);
    error AlreadyLicensed(address holder, uint256 typeId);
    error NotAllowed();
    error RendererIsLocked();
    error NoRenderer();
    error Blocked(uint256 typeId);
    error PriceOutOfRange(uint96 price);
    error InvalidPriceRange();
    error ZeroAddress();
    error Expired();
    error NonceUsed();
    error BadSignature();
    error MarketOnly();
    error Unchanged();

    constructor(address owner_)
        ERC721("DuckWek Part License", "WEKPART")
        EIP712("DuckWekPart", "1")
        DuckWekRoles(owner_)
    {
        _addStat("speed");
        _addStat("weight");
        _addStat("boost");
    }

    // ─── Admin ───

    function setMinter(address minter_) external onlyOwner {
        if (minter_ == address(0)) revert ZeroAddress();

        if (minter != address(0)) revert MinterAlreadySet();

        minter = minter_;
        emit MinterSet(minter_);
    }

    function setMarket(address market_) external onlyOwner {
        market = market_;
        emit MarketSet(market_);
    }

    function addStat(bytes32 key) external onlyOwner {
        _addStat(key);
    }

    function setRenderer(address renderer_) external onlyOwner {
        if (rendererLocked) revert RendererIsLocked();

        renderer = IPartRenderer(renderer_);
        emit RendererSet(renderer_);
    }

    function lockRenderer() external onlyOwner {
        rendererLocked = true;
        emit RendererLockedSet();
    }

    function _addStat(bytes32 key) internal {
        require(key != bytes32(0) && !isStat[key], "bad stat key");
        isStat[key] = true;
        statKeys.push(key);
        emit StatAdded(key);
    }

    function setPartPriceRange(uint96 min_, uint96 max_) external onlyOwner {
        if (min_ == 0 || min_ > max_) revert InvalidPriceRange();

        minPartPrice = min_;
        maxPartPrice = max_;
        emit PartPriceRangeSet(min_, max_);
    }

    // ─── Catalog ───

    function typeCount() external view returns (uint256) {
        return _types.length;
    }

    function statCount() external view returns (uint256) {
        return statKeys.length;
    }

    function partType(uint256 typeId) external view returns (PartType memory) {
        if (typeId >= _types.length) revert UnknownPart();

        return _types[typeId];
    }

    function statOf(uint256 typeId, bytes32 key) external view returns (int8) {
        if (typeId >= _types.length) revert UnknownPart();

        return _stat[typeId][key];
    }

    function createPlatformPart(
        address creator,
        string calldata name,
        uint96 price,
        uint8 slot,
        uint24 color,
        bytes32[] calldata keys,
        int8[] calldata values
    ) external onlyOwner returns (uint256) {
        return _createType(creator, name, price, slot, color, keys, values, true);
    }

    function createCreatorPart(
        address creator,
        string calldata name,
        uint96 price,
        uint8 slot,
        uint24 color,
        bytes32[] calldata keys,
        int8[] calldata values,
        bytes calldata drawing
    ) external onlyOperator whenNotPaused returns (uint256 typeId) {
        _checkDrawing(drawing);
        typeId = _createType(creator, name, price, slot, color, keys, values, false);
        drawingOf[typeId] = drawing;
        _license(creator, typeId);
    }

    function _checkDrawing(bytes calldata drawing) internal pure {
        if (drawing.length < DRAWING_HEADER || drawing.length % 2 != 0) revert BadDrawing();

        uint256 dotCount = (drawing.length - DRAWING_HEADER) / 2;
        uint256 shapeCount = uint8(drawing[3]);
        if (shapeCount == 0 || shapeCount > MAX_DOTS || shapeCount > dotCount) revert BadDrawing();

        if (dotCount - shapeCount > MAX_DOTS) revert BadDrawing();
    }

    function _createType(
        address creator,
        string calldata name,
        uint96 price,
        uint8 slot,
        uint24 color,
        bytes32[] calldata keys,
        int8[] calldata values,
        bool platform
    ) internal returns (uint256 typeId) {
        if (slot >= SLOTS) revert BadSlot();

        if (bytes(name).length == 0 || bytes(name).length > MAX_NAME) revert BadName();

        if (!SvgLib.isName(name)) revert BadName();

        if (price < minPartPrice || price > maxPartPrice) revert PriceOutOfRange(price);

        if (keys.length != values.length || keys.length == 0) revert BadStats();

        typeId = _types.length;
        int256 sum = 0;
        for (uint256 keyIndex; keyIndex < keys.length; ++keyIndex) {
            if (!isStat[keys[keyIndex]]) revert UnknownStat(keys[keyIndex]);

            for (uint256 earlierKeyIndex; earlierKeyIndex < keyIndex; ++earlierKeyIndex) {
                if (keys[earlierKeyIndex] == keys[keyIndex]) revert BadStats();
            }

            if (values[keyIndex] > MAX_STAT || values[keyIndex] < -MAX_STAT) revert BadStats();

            sum += values[keyIndex];
            _stat[typeId][keys[keyIndex]] = values[keyIndex];
        }

        if (sum > MAX_SUM) revert BadStats();

        _types.push(PartType(name, creator, price, slot, color, platform, true));
        emit PartTypeCreated(typeId, creator, platform, price, slot);
    }

    function setActive(uint256 typeId, bool active) external {
        _setActive(typeId, active, msg.sender);
    }

    function setActiveWithSig(
        address creator,
        uint256 typeId,
        bool active,
        uint256 nonce,
        uint256 deadline,
        bytes calldata signature
    ) external onlyOperator {
        _useSignature(
            creator,
            nonce,
            deadline,
            keccak256(abi.encode(ACTIVE_TYPEHASH, creator, typeId, active, nonce, deadline)),
            signature
        );
        if (typeId >= _types.length) revert UnknownPart();

        if (_types[typeId].active == active) revert Unchanged();

        _setActive(typeId, active, creator);
    }

    // slither-disable-start timestamp
    function _useSignature(
        address signer,
        uint256 nonce,
        uint256 deadline,
        bytes32 structHash,
        bytes calldata signature
    ) internal {
        if (block.timestamp > deadline) revert Expired();

        if (usedNonce[signer][nonce]) revert NonceUsed();

        if (!SignatureLib.isSignedBy(signer, _hashTypedDataV4(structHash), signature)) revert BadSignature();

        usedNonce[signer][nonce] = true;
    }
    // slither-disable-end timestamp

    function _setActive(uint256 typeId, bool active, address actor) internal {
        if (typeId >= _types.length) revert UnknownPart();

        PartType storage part = _types[typeId];
        bool allowed = actor == owner() || (!part.platform && actor == part.creator);
        if (!allowed) revert NotAllowed();

        if (actor == owner()) blocked[typeId] = !active;
        else if (active && blocked[typeId]) revert Blocked(typeId);

        part.active = active;
        emit PartActive(typeId, active);
    }

    // ─── Licences ───

    function mintLicense(address to, uint256 typeId) external returns (uint256 tokenId) {
        if (msg.sender != minter) revert NotMinter();

        if (typeId >= _types.length || !_types[typeId].active) revert UnknownPart();

        tokenId = _license(to, typeId);
    }

    function approveMarketWithSig(
        address holder,
        uint256 tokenId,
        uint256 nonce,
        uint256 deadline,
        bytes calldata signature
    ) external onlyOperator {
        if (market == address(0)) revert MarketOnly();

        _useSignature(
            holder,
            nonce,
            deadline,
            keccak256(abi.encode(APPROVE_TYPEHASH, holder, tokenId, market, nonce, deadline)),
            signature
        );
        _approve(market, tokenId, holder);
    }

    function _license(address to, uint256 typeId) internal returns (uint256 tokenId) {
        tokenId = nextId++;
        typeOf[tokenId] = typeId;
        _mint(to, tokenId);
        _setTokenRoyalty(tokenId, _types[typeId].creator, ROYALTY_BPS);
        emit PartLicensed(to, tokenId, typeId);
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address from) {
        if (_ownerOf(tokenId) != address(0) && msg.sender != market) revert MarketOnly();

        uint256 typeId = typeOf[tokenId];
        if (to != address(0)) {
            if (licenseOf[to][typeId] != 0) revert AlreadyLicensed(to, typeId);
        }

        from = super._update(to, tokenId, auth);
        if (from != address(0)) licenseOf[from][typeId] = 0;

        if (to != address(0)) licenseOf[to][typeId] = tokenId;
    }

    // ─── Art ───

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (address(renderer) == address(0)) revert NoRenderer();

        uint256 typeId = typeOf[tokenId];
        PartType memory part = _types[typeId];
        uint256 keyCount = statKeys.length;
        int8[] memory values = new int8[](keyCount);
        for (uint256 keyIndex; keyIndex < keyCount; ++keyIndex) {
            values[keyIndex] = _stat[typeId][statKeys[keyIndex]];
        }

        return renderer.partURI(
            tokenId, IRender.PartView(part.name, part.slot, part.color, statKeys, values, drawingOf[typeId])
        );
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
