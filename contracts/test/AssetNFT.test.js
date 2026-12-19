const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AssetNFT", function () {
  let nft;
  let deployer;
  let seller;
  let buyer;

  const uri1 = "ipfs://QmFirstAsset";
  const uri2 = "ipfs://QmSecondAsset";

  beforeEach(async function () {
    [deployer, seller, buyer] = await ethers.getSigners();

    const AssetNFT = await ethers.getContractFactory("AssetNFT");

    nft = await AssetNFT.deploy();
    await nft.waitForDeployment();
  });

  it("initializes the token name and symbol", async function () {
    expect(await nft.name()).to.equal("TrustBid Asset");
    expect(await nft.symbol()).to.equal("TBID");
  });

  it("supports ERC721 and metadata interfaces", async function () {
    expect(await nft.supportsInterface("0x80ac58cd")).to.equal(true);
    expect(await nft.supportsInterface("0x5b5e139f")).to.equal(true);
  });

  it("mints an NFT with the correct owner and metadata", async function () {
    await nft.connect(seller).mintAsset(seller.address, uri1);

    expect(await nft.ownerOf(1)).to.equal(seller.address);
    expect(await nft.tokenURI(1)).to.equal(uri1);
    expect(await nft.balanceOf(seller.address)).to.equal(1);
  });

  it("emits AssetMinted with the correct arguments", async function () {
    await expect(
      nft.connect(seller).mintAsset(seller.address, uri1)
    )
      .to.emit(nft, "AssetMinted")
      .withArgs(1, seller.address, uri1);
  });

  it("assigns unique sequential token IDs", async function () {
    await nft.connect(seller).mintAsset(seller.address, uri1);
    await nft.connect(buyer).mintAsset(buyer.address, uri2);

    expect(await nft.ownerOf(1)).to.equal(seller.address);
    expect(await nft.ownerOf(2)).to.equal(buyer.address);
  });

  it("preserves independent metadata for multiple NFTs", async function () {
    await nft.mintAsset(seller.address, uri1);
    await nft.mintAsset(seller.address, uri2);

    expect(await nft.tokenURI(1)).to.equal(uri1);
    expect(await nft.tokenURI(2)).to.equal(uri2);
    expect(await nft.balanceOf(seller.address)).to.equal(2);
  });

  it("allows non-admin users to mint for another recipient", async function () {
    expect(seller.address).not.to.equal(await nft.owner());

    await nft.connect(seller).mintAsset(buyer.address, uri1);

    expect(await nft.ownerOf(1)).to.equal(buyer.address);
  });

  it("rejects the zero address", async function () {
    await expect(
      nft.mintAsset(ethers.ZeroAddress, uri1)
    ).to.be.revertedWith("Invalid recipient");
  });

  it("rejects an empty metadata URI", async function () {
    await expect(
      nft.mintAsset(seller.address, "")
    ).to.be.revertedWith("Empty metadataURI");
  });

  it("does not consume token IDs after invalid mint attempts", async function () {
    await expect(
      nft.mintAsset(seller.address, "")
    ).to.be.revertedWith("Empty metadataURI");

    await expect(nft.mintAsset(seller.address, uri1))
      .to.emit(nft, "AssetMinted")
      .withArgs(1, seller.address, uri1);
  });

  it("returns the next token ID", async function () {
    expect(
      await nft.mintAsset.staticCall(seller.address, uri1)
    ).to.equal(1);

    await nft.mintAsset(seller.address, uri1);

    expect(
      await nft.mintAsset.staticCall(buyer.address, uri2)
    ).to.equal(2);
  });

  it("preserves metadata after transferring ownership", async function () {
    await nft.mintAsset(seller.address, uri1);

    await nft.connect(seller).transferFrom(
      seller.address,
      buyer.address,
      1
    );

    expect(await nft.ownerOf(1)).to.equal(buyer.address);
    expect(await nft.tokenURI(1)).to.equal(uri1);
  });
});
