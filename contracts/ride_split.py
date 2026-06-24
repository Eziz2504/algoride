"""
AlgoRide Split Contract — ARC4 / algopy
Atomically splits a fare: 95% to driver, 5% to platform fee wallet.
Deploy with AlgoKit: algokit deploy
"""

from algopy import ARC4Contract, GlobalState, Account, arc4, gtxn, Txn, Global, UInt64
import algopy


DRIVER_SHARE_BPS = UInt64(9500)   # 95.00%
FEE_SHARE_BPS = UInt64(500)       # 5.00%
BASIS_POINTS = UInt64(10000)


class RideSplitContract(ARC4Contract):
    """
    Verifies atomic ride fare splits and enforces fee routing.

    Payment flow:
      [0] Payment/transfer to driver  (>= 95% of total)
      [1] Payment/transfer to fee wallet (>= 5% of total)

    The fee wallet address is stored in global state and can only
    be set by the contract creator via set_fee_wallet().
    """

    def __init__(self) -> None:
        self.fee_wallet = GlobalState(Account, key=b"fee_wallet")

    # ------------------------------------------------------------------ #
    # Admin                                                                #
    # ------------------------------------------------------------------ #

    @arc4.abimethod
    def set_fee_wallet(self, wallet: arc4.Address) -> None:
        """Set the fee wallet address. Only callable by the contract creator."""
        assert Txn.sender == Global.creator_address, "Only creator can set fee wallet"
        self.fee_wallet.value = wallet.native

    @arc4.abimethod(readonly=True)
    def get_fee_wallet(self) -> arc4.Address:
        """Return the currently configured fee wallet address."""
        return arc4.Address(self.fee_wallet.value)

    # ------------------------------------------------------------------ #
    # Payment verification                                                 #
    # ------------------------------------------------------------------ #

    @arc4.abimethod
    def split_payment(
        self,
        driver_payment: gtxn.PaymentTransaction,
        fee_payment: gtxn.PaymentTransaction,
        ride_note: arc4.String,
    ) -> arc4.String:
        """
        Verify atomic ALGO payment split: 95% driver + 5% fee wallet.

        Asserts:
        - driver_payment.amount >= 95% of total
        - fee_payment.amount   >= 5%  of total
        - fee_payment.receiver == configured fee wallet
        - Both payments share the same sender (the rider)
        """
        total = driver_payment.amount + fee_payment.amount
        expected_driver = (total * DRIVER_SHARE_BPS) // BASIS_POINTS
        expected_fee = total - expected_driver

        assert driver_payment.amount >= expected_driver, "Driver payment below 95%"
        assert fee_payment.amount >= expected_fee, "Fee payment below 5%"
        assert driver_payment.sender == fee_payment.sender, "Sender mismatch"
        assert fee_payment.receiver == self.fee_wallet.value, \
            "Fee not sent to fee wallet"
        assert driver_payment.type == algopy.TransactionType.Payment, "Must be payment txn"
        assert fee_payment.type == algopy.TransactionType.Payment, "Must be payment txn"

        return arc4.String("ok:" + ride_note.native)

    @arc4.abimethod
    def split_usdc(
        self,
        driver_transfer: gtxn.AssetTransferTransaction,
        fee_transfer: gtxn.AssetTransferTransaction,
        asset_id: arc4.UInt64,
        ride_note: arc4.String,
    ) -> arc4.String:
        """
        Verify atomic USDC (ASA) split: 95% driver + 5% fee wallet.

        Asserts:
        - driver_transfer.asset_amount >= 95% of total
        - fee_transfer.asset_amount    >= 5%  of total
        - fee_transfer.asset_receiver  == configured fee wallet
        - Both transfers use the same asset and the same sender (the rider)
        """
        total = driver_transfer.asset_amount + fee_transfer.asset_amount
        expected_driver = (total * DRIVER_SHARE_BPS) // BASIS_POINTS
        expected_fee = total - expected_driver

        assert driver_transfer.asset_amount >= expected_driver, "Driver USDC below 95%"
        assert fee_transfer.asset_amount >= expected_fee, "Fee USDC below 5%"
        assert driver_transfer.xfer_asset.id == asset_id.native, "Wrong asset for driver transfer"
        assert fee_transfer.xfer_asset.id == asset_id.native, "Wrong asset for fee transfer"
        assert driver_transfer.sender == fee_transfer.sender, "Sender mismatch"
        assert fee_transfer.asset_receiver == self.fee_wallet.value, \
            "USDC fee not sent to fee wallet"

        return arc4.String("ok:" + ride_note.native)
