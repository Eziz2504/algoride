"""
pytest suite for RideSplitContract — targets AlgoKit localnet.

Prerequisites:
  algokit localnet start
  algokit compile py contracts/ride_split.py   # produces artifacts/
  pip install pytest algokit-utils algosdk

Run:
  pytest contracts/tests/test_ride_split.py -v
"""

import pytest
from pathlib import Path

from algosdk import account, transaction, mnemonic
from algosdk.v2client import algod, kmd
from contracts.deploy import verify_fee_wallet
from algosdk.atomic_transaction_composer import (
    AtomicTransactionComposer,
    AccountTransactionSigner,
    TransactionWithSigner,
)
from algokit_utils import ApplicationClient, ApplicationSpecification

# ------------------------------------------------------------------ #
# Localnet connection constants                                         #
# ------------------------------------------------------------------ #

ALGOD_URL = "http://localhost:4001"
ALGOD_TOKEN = "a" * 64
KMD_URL = "http://localhost:4002"
KMD_TOKEN = "a" * 64
KMD_WALLET_NAME = "unencrypted-default-wallet"
KMD_WALLET_PASSWORD = ""

SPEC_PATH = Path(__file__).parent.parent / "artifacts" / "RideSplitContract.json"

TOTAL_FARE = 2_000_000       # 2 ALGO in microAlgo
DRIVER_AMOUNT = 1_900_000    # 95%
FEE_AMOUNT = 100_000         # 5%


# ------------------------------------------------------------------ #
# Helpers                                                              #
# ------------------------------------------------------------------ #

def get_algod() -> algod.AlgodClient:
    return algod.AlgodClient(ALGOD_TOKEN, ALGOD_URL)


def get_dispenser_key() -> str:
    """Return the private key of the localnet KMD dispenser account."""
    kmd_client = kmd.KMDClient(KMD_TOKEN, KMD_URL)
    wallets = kmd_client.list_wallets()
    wallet_id = next(w["id"] for w in wallets if w["name"] == KMD_WALLET_NAME)
    handle = kmd_client.init_wallet_handle(wallet_id, KMD_WALLET_PASSWORD)
    keys = kmd_client.list_keys(handle)
    # Export the first key (genesis dispenser)
    return kmd_client.export_key(handle, KMD_WALLET_PASSWORD, keys[0])


def fund(algod_client: algod.AlgodClient, from_key: str, to_addr: str, amount: int) -> None:
    from_addr = account.address_from_private_key(from_key)
    sp = algod_client.suggested_params()
    txn = transaction.PaymentTxn(from_addr, sp, to_addr, amount)
    signed = txn.sign(from_key)
    txid = algod_client.send_transaction(signed)
    transaction.wait_for_confirmation(algod_client, txid, 4)


def deploy_contract(algod_client: algod.AlgodClient, deployer_key: str, fee_addr: str) -> ApplicationClient:
    """Deploy RideSplitContract and set the fee wallet. Returns a ready ApplicationClient."""
    if not SPEC_PATH.exists():
        pytest.skip(f"ABI spec not found at {SPEC_PATH} — run: algokit compile py contracts/ride_split.py")

    spec = ApplicationSpecification.from_json(SPEC_PATH.read_text())
    app_client = ApplicationClient(
        algod_client=algod_client,
        app_spec=spec,
        signer=deployer_key,
    )
    app_client.create()
    app_client.call(call_abi_method="set_fee_wallet", wallet=fee_addr)
    return app_client


def make_split_call(
    algod_client: algod.AlgodClient,
    app_client: ApplicationClient,
    rider_key: str,
    rider_addr: str,
    driver_addr: str,
    fee_addr: str,
    driver_amount: int,
    fee_amount: int,
    ride_note: str = "test_ride_001",
):
    """
    Build and submit a split_payment ABI call as an atomic group.
    Returns the ABI return value string.
    """
    sp = algod_client.suggested_params()
    sp.flat_fee = True
    sp.fee = 1_000

    signer = AccountTransactionSigner(rider_key)

    driver_txn = TransactionWithSigner(
        transaction.PaymentTxn(rider_addr, sp, driver_addr, driver_amount),
        signer,
    )
    fee_txn = TransactionWithSigner(
        transaction.PaymentTxn(rider_addr, sp, fee_addr, fee_amount),
        signer,
    )

    result = app_client.call(
        call_abi_method="split_payment",
        driver_payment=driver_txn,
        fee_payment=fee_txn,
        ride_note=ride_note,
        transaction_parameters={"signer": signer},
    )
    return result.return_value


# ------------------------------------------------------------------ #
# Fixtures                                                             #
# ------------------------------------------------------------------ #

@pytest.fixture(scope="module")
def algod_client():
    return get_algod()


@pytest.fixture(scope="module")
def dispenser_key(algod_client):
    try:
        return get_dispenser_key()
    except Exception as exc:
        pytest.skip(f"Localnet KMD not reachable: {exc}")


@pytest.fixture(scope="module")
def test_accounts(algod_client, dispenser_key):
    """Generate and fund five fresh accounts for the test module."""
    keys_addrs = [account.generate_account() for _ in range(5)]
    for _, addr in keys_addrs:
        fund(algod_client, dispenser_key, addr, 10_000_000)  # 10 ALGO each

    deployer_key, deployer_addr = keys_addrs[0]
    rider_key,    rider_addr    = keys_addrs[1]
    _,            driver_addr   = keys_addrs[2]
    _,            fee_addr      = keys_addrs[3]
    _,            wrong_addr    = keys_addrs[4]

    return {
        "deployer_key": deployer_key,
        "rider_key": rider_key,
        "rider_addr": rider_addr,
        "driver_addr": driver_addr,
        "fee_addr": fee_addr,
        "wrong_addr": wrong_addr,
    }


@pytest.fixture(scope="module")
def app_client(algod_client, test_accounts):
    """Deploy once for the whole module; each test uses this shared client."""
    return deploy_contract(
        algod_client,
        test_accounts["deployer_key"],
        test_accounts["fee_addr"],
    )


# ------------------------------------------------------------------ #
# Tests                                                                #
# ------------------------------------------------------------------ #

class TestGetFeeWallet:
    def test_fee_wallet_stored_correctly(self, app_client, test_accounts):
        """Test D — get_fee_wallet() returns the address that was registered."""
        result = app_client.call(call_abi_method="get_fee_wallet")
        assert result.return_value == test_accounts["fee_addr"], (
            "get_fee_wallet() returned an address different from what was set"
        )

    def test_verify_fee_wallet_passes_when_env_matches(self, app_client, test_accounts, monkeypatch):
        """verify_fee_wallet() should pass silently when env var matches on-chain state."""
        monkeypatch.setenv("FEE_WALLET_ADDRESS", test_accounts["fee_addr"])
        verify_fee_wallet(app_client)  # must not raise

    def test_verify_fee_wallet_raises_on_mismatch(self, app_client, monkeypatch):
        """verify_fee_wallet() must raise RuntimeError when env var differs from on-chain state."""
        monkeypatch.setenv("FEE_WALLET_ADDRESS", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ")
        with pytest.raises(RuntimeError, match="Fee wallet mismatch"):
            verify_fee_wallet(app_client)


class TestValidSplit:
    def test_correct_split_returns_ok(self, algod_client, app_client, test_accounts):
        """95% to driver, 5% to fee wallet — should succeed and return 'ok:...'"""
        ret = make_split_call(
            algod_client,
            app_client,
            test_accounts["rider_key"],
            test_accounts["rider_addr"],
            test_accounts["driver_addr"],
            test_accounts["fee_addr"],
            driver_amount=DRIVER_AMOUNT,
            fee_amount=FEE_AMOUNT,
            ride_note="ride_valid_001",
        )
        assert ret.startswith("ok:"), f"Expected 'ok:...', got: {ret}"

    def test_return_value_contains_ride_note(self, algod_client, app_client, test_accounts):
        """Return value must echo the ride note."""
        note = "ride_abc_xyz"
        ret = make_split_call(
            algod_client,
            app_client,
            test_accounts["rider_key"],
            test_accounts["rider_addr"],
            test_accounts["driver_addr"],
            test_accounts["fee_addr"],
            driver_amount=DRIVER_AMOUNT,
            fee_amount=FEE_AMOUNT,
            ride_note=note,
        )
        assert ret == f"ok:{note}"


class TestWrongFeeReceiver:
    def test_fee_to_wrong_address_fails(self, algod_client, app_client, test_accounts):
        """
        Fee payment sent to an address other than the configured fee wallet
        must be rejected with an assertion error.
        """
        with pytest.raises(Exception, match="(?i)fee not sent to fee wallet|assert"):
            make_split_call(
                algod_client,
                app_client,
                test_accounts["rider_key"],
                test_accounts["rider_addr"],
                test_accounts["driver_addr"],
                test_accounts["wrong_addr"],   # <-- wrong receiver
                driver_amount=DRIVER_AMOUNT,
                fee_amount=FEE_AMOUNT,
                ride_note="ride_wrong_receiver",
            )

    def test_fee_to_driver_address_fails(self, algod_client, app_client, test_accounts):
        """
        Both payments going to the driver (fee wallet bypassed entirely)
        must also be rejected.
        """
        with pytest.raises(Exception, match="(?i)fee not sent to fee wallet|assert"):
            make_split_call(
                algod_client,
                app_client,
                test_accounts["rider_key"],
                test_accounts["rider_addr"],
                test_accounts["driver_addr"],
                test_accounts["driver_addr"],  # <-- driver addr used as fee receiver
                driver_amount=DRIVER_AMOUNT,
                fee_amount=FEE_AMOUNT,
                ride_note="ride_fee_to_driver",
            )


class TestFeeBelowMinimum:
    def test_fee_below_5_percent_fails(self, algod_client, app_client, test_accounts):
        """
        Fee amount below the required 5% must be rejected.
        e.g. only 1% sent to the fee wallet.
        """
        one_percent = TOTAL_FARE // 100            # 1%
        ninety_nine_percent = TOTAL_FARE - one_percent

        with pytest.raises(Exception, match="(?i)fee payment below 5%|assert"):
            make_split_call(
                algod_client,
                app_client,
                test_accounts["rider_key"],
                test_accounts["rider_addr"],
                test_accounts["driver_addr"],
                test_accounts["fee_addr"],
                driver_amount=ninety_nine_percent,
                fee_amount=one_percent,            # <-- only 1%, not 5%
                ride_note="ride_low_fee",
            )

    def test_zero_fee_fails(self, algod_client, app_client, test_accounts):
        """Zero fee amount must be rejected."""
        with pytest.raises(Exception, match="(?i)fee payment below 5%|assert"):
            make_split_call(
                algod_client,
                app_client,
                test_accounts["rider_key"],
                test_accounts["rider_addr"],
                test_accounts["driver_addr"],
                test_accounts["fee_addr"],
                driver_amount=TOTAL_FARE,
                fee_amount=0.,                      # <-- zero fee
                ride_note="ride_zero_fee",
            )


class TestAdminAccess:
    def test_non_creator_cannot_set_fee_wallet(self, algod_client, app_client, test_accounts):
        """
        A non-creator account calling set_fee_wallet must be rejected.
        """
        rider_key = test_accounts["rider_key"]
        rider_addr = test_accounts["rider_addr"]

        # Create a client that signs as the rider (not the deployer/creator)
        spec = app_client.app_spec
        rider_client = ApplicationClient(
            algod_client=algod_client,
            app_spec=spec,
            signer=rider_key,
            app_id=app_client.app_id,
        )

        with pytest.raises(Exception, match="(?i)only creator|assert"):
            rider_client.call(
                call_abi_method="set_fee_wallet",
                wallet=rider_addr,
            )
