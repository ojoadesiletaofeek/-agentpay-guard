# AgentPay Guard

**A payment protection layer for Stellar transactions.**

AgentPay Guard helps users identify potentially risky Stellar payments before approving and sending them.

## The Problem

Sending cryptocurrency to the wrong address, an invalid account, or an unintended recipient can result in lost funds. Users need a way to review payment details and identify common risks before signing transactions.

## Our Solution

AgentPay Guard adds a risk-assessment step before a Stellar payment is approved.

### Key Features

- **Stellar wallet connection:** Connect a wallet using the Varial wallet SDK.
- **Payment validation:** Check recipient addresses and payment amounts.
- **Risk assessment:** Evaluate transactions using predefined safety rules.
- **Risk warnings:** Highlight suspicious or potentially unsafe payment conditions.
- **Payment blocking:** Prevent transactions that fail configured safety checks.
- **Testnet transactions:** Sign and submit payments on Stellar Testnet.
- **Transaction confirmation:** Display successful transaction details.

## How It Works

1. Connect your Stellar wallet.
2. Enter the recipient's Stellar public address.
3. Enter the amount of XLM to send.
4. Run payment checks.
5. Review the risk score and warnings.
6. Approve and sign the transaction if it passes the checks.
7. View the transaction confirmation.

## Technology Stack

- React
- TypeScript
- Vite
- Stellar JavaScript SDK
- Varial Wallet SDK
- Stellar Testnet

## Getting Started

Clone the repository:

```bash
git clone [YOUR_GITHUB_REPOSITORY_URL](https://github.com/ojoadesiletaofeek/-agentpay-guard.git)
cd agentpay-guard
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Network

This project currently uses **Stellar Testnet** for development and demonstration. No real funds are required.

## Disclaimer

AgentPay Guard uses rule-based risk checks. It is an experimental payment-safety prototype, not a guarantee against fraud, malicious activity, or transaction loss.

## Hackathon Project

Built for the Stellar hackathon.

## Stellar Testnet Transaction Proof

AgentPay Guard has successfully processed a payment on Stellar Testnet.

**Verified transaction:**  
[View successful Stellar Testnet transaction](https://stellar.expert/explorer/testnet/tx/1d81a3ca6c54ea310fe4cb2bccf9f7633efafdeff4f4471d24b03fd680348866)

**Network:** Stellar Testnet  
**Transaction status:** Submitted successfully
