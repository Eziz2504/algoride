# AlgoRide — Decentralized Ride-Hailing on Algorand

Set in Taichung, Taiwan. Inspired by Uber. Powered by Algorand.

## Quick Start

```bash
npm install
cp .env.example .env
# Edit .env and set your fee wallet address
npm run dev
```

Open http://localhost:5173

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_ALGORAND_NETWORK` | `testnet` or `mainnet` |
| `VITE_FEE_WALLET_ADDRESS` | Platform fee wallet (receives 5%) |
| `VITE_USDC_ASSET_ID_TESTNET` | USDC ASA ID on Testnet (10458941) |
| `VITE_USDC_ASSET_ID_MAINNET` | USDC ASA ID on Mainnet (31566704) |
| `VITE_ALGO_USDC_RATE` | Display rate only (0.20) |

## Pera Wallet Setup (Testnet)

1. Download [Pera Wallet](https://perawallet.app/) on your mobile device
2. Create a new account or import existing
3. Switch to **Testnet**: Settings → Developer Settings → Node → Testnet
4. Fund your wallet: [Testnet Faucet](https://bank.testnet.algorand.network/)
5. For USDC testing: opt into ASA `10458941` via Pera Wallet → Discover → search USDC

## Payment Guards

Before a ride is requested, the app checks:

1. **USDC opt-in** — if paying in USDC, verifies the rider's wallet holds the USDC ASA
2. **Balance** — verifies sufficient funds (fare amount + 0.002 ALGO network fee)
3. **Network mismatch** — warns if Pera Wallet is on the wrong network

## Ride Flow

```
IDLE → REQUESTED → DRIVER_ACCEPTED → IN_PROGRESS → COMPLETED
```

1. **Rider** connects Pera Wallet → selects pickup & destination → clicks "Request Ride"
2. **Driver** connects Pera Wallet → clicks "Accept Ride"
3. Driver clicks "Start Ride" when at pickup
4. Driver's screen shows a QR code. Rider scans with Pera Wallet → pays
5. App confirms on-chain (polls Algorand Indexer every 3s, 60s timeout)
6. Rider rates the driver (1–5 stars, optional note — stored on-chain)

## Payment Split

Every fare is split atomically in a 2-transaction group:
- 95% → Driver wallet
- 5% → Platform fee wallet (`VITE_FEE_WALLET_ADDRESS`)
- ~0.002 ALGO → Algorand network fee (separate, paid by rider)

## Deploying the Smart Contract (AlgoKit)

```bash
pip install algokit
algokit init
algokit compile py contracts/ride_split.py
DEPLOYER_MNEMONIC="your 25 word mnemonic" python contracts/deploy.py testnet
```

## Fare Calculation

```
subtotal = BASE_FEE + (PRICE_PER_KM × distanceKm) + (PRICE_PER_MIN × durationMin)
total    = max(subtotal × surgeMultiplier, MINIMUM_FARE)
```

| Rate | ALGO | USDC |
|---|---|---|
| Base fee | 0.5 | $0.10 |
| Per km | 0.2 | $0.04 |
| Per min | 0.05 | $0.01 |
| Minimum | 1.0 | $0.20 |
| Cancellation | 0.2 | $0.04 |

## Surge Pricing

Recalculates every 30 seconds:
- `< 1.5` ratio → 1× (normal)
- `1.5–2.5` → 1.25× Busy (yellow)
- `2.5–4.0` → 1.5× Very Busy (orange)
- `> 4.0` → 2× Surge Pricing (red pulsing)

## Locations

6 hardcoded Taichung landmarks — no geocoding API needed:

- Tunghai University
- Taichung Train Station
- Fengjia Night Market
- National Taichung Theater
- Taichung Park
- Miyahara Ice Cream

## Tech Stack

- React 19 + Vite + TypeScript
- Algorand Testnet/Mainnet via AlgoNode (free, no key)
- algosdk v3
- @perawallet/connect v1.5
- react-leaflet v5 + OpenStreetMap (no API key)
- Tailwind CSS v4
- html5-qrcode for QR scanning
- qrcode for QR generation
- localStorage for ride history + ratings (capped at 100 records)
