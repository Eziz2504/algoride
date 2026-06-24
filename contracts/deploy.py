"""
AlgoRide deploy script — AlgoKit
Usage:
  algokit bootstrap
  algokit compile py contracts/ride_split.py
  algokit deploy --network testnet   (or mainnet)

Required env vars:
  DEPLOYER_MNEMONIC     — 25-word mnemonic of the deployer account
  FEE_WALLET_ADDRESS    — Algorand address that receives the platform base fee
"""

import os
import sys
from pathlib import Path

from algokit_utils import ApplicationClient, ApplicationSpecification
from algosdk.v2client import algod


def get_algod_client(network: str) -> algod.AlgodClient:
    if network == "mainnet":
        return algod.AlgodClient("", "https://mainnet-api.algonode.cloud")
    return algod.AlgodClient("", "https://testnet-api.algonode.cloud")


def deploy(network: str = "testnet") -> None:
    client = get_algod_client(network)

    spec_path = Path(__file__).parent / "artifacts" / "RideSplitContract.json"
    if not spec_path.exists():
        raise FileNotFoundError(
            f"ABI spec not found at {spec_path}. "
            "Run: algokit compile py contracts/ride_split.py"
        )

    spec = ApplicationSpecification.from_json(spec_path.read_text())

    deployer_mnemonic = os.environ["DEPLOYER_MNEMONIC"]
    fee_wallet_address = os.environ.get(
        "FEE_WALLET_ADDRESS",
        "O2NM4M255MRQGYKP7RSAYUKSDTV7NQ45YYLXFH4DICZHFSB5Q2TDXSWFII",
    )

    from algosdk import mnemonic as mnemo
    private_key = mnemo.to_private_key(deployer_mnemonic)

    app_client = ApplicationClient(
        algod_client=client,
        app_spec=spec,
        signer=private_key,
    )

    app_client.create()
    print(f"Deployed RideSplitContract to {network}")
    print(f"  App ID:      {app_client.app_id}")
    print(f"  App address: {app_client.app_address}")

    # Store the fee wallet address in contract global state
    app_client.call(
        call_abi_method="set_fee_wallet",
        wallet=fee_wallet_address,
    )
    print(f"  Fee wallet:  {fee_wallet_address}")

    # Verify the stored address matches what we set
    result = app_client.call(call_abi_method="get_fee_wallet")
    stored = result.return_value
    assert stored == fee_wallet_address, (
        f"Fee wallet mismatch after deploy: got {stored}, expected {fee_wallet_address}"
    )
    print("Fee wallet verified on-chain.")


def verify_fee_wallet(app_client: "ApplicationClient") -> None:
    """
    Confirm the on-chain fee wallet matches FEE_WALLET_ADDRESS env var.

    Call this at backend startup before processing any rides to catch
    misconfiguration early.

    Raises RuntimeError if the addresses do not match.
    """
    expected = os.environ.get(
        "FEE_WALLET_ADDRESS",
        "O2NM4M255MRQGYKP7RSAYUKSDTV7NQ45YYLXFH4DICZHFSB5Q2TDXSWFII",
    )
    result = app_client.call(call_abi_method="get_fee_wallet")
    stored = result.return_value
    if stored != expected:
        raise RuntimeError(
            f"Fee wallet mismatch: contract has {stored!r}, "
            f"env expects {expected!r}. "
            "Re-run set_fee_wallet() or update FEE_WALLET_ADDRESS."
        )
    print(f"Fee wallet verified: {stored}")


if __name__ == "__main__":
    net = sys.argv[1] if len(sys.argv) > 1 else "testnet"
    deploy(net)
