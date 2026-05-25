// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract GoldStar {
    struct Star {
        address from;
        address to;
        uint8 rating; // 1-5
        string reason;
        uint256 timestamp;
    }

    Star[] public stars;
    mapping(address => uint256) public totalReceived;
    mapping(address => uint256) public totalStars;
    mapping(address => uint256[]) private givenStars;
    mapping(address => uint256[]) private receivedStars;
    mapping(address => mapping(address => bool)) public hasRated;

    function give(address to, uint8 rating, string calldata reason) external {
        require(to != msg.sender, "Self rating");
        require(rating >= 1 && rating <= 5, "Rating 1-5");
        require(!hasRated[msg.sender][to], "Already rated");
        hasRated[msg.sender][to] = true;
        uint256 id = stars.length;
        stars.push(Star(msg.sender, to, rating, reason, block.timestamp));
        givenStars[msg.sender].push(id);
        receivedStars[to].push(id);
        totalReceived[to] += rating;
        totalStars[to]++;
    }

    function getAverage(address addr) external view returns (uint256 avg, uint256 count) {
        count = totalStars[addr];
        if (count == 0) return (0, 0);
        avg = totalReceived[addr] / count;
    }

    function getStar(uint256 id) external view returns (Star memory) { return stars[id]; }
    function getMyGiven() external view returns (uint256[] memory) { return givenStars[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return receivedStars[msg.sender]; }
    function getReceivedFor(address addr) external view returns (uint256[] memory) { return receivedStars[addr]; }
    function totalRatings() external view returns (uint256) { return stars.length; }
}
