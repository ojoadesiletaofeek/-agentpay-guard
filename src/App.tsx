import {
  Horizon,
  TransactionBuilder,
  Operation,
  Asset,
  BASE_FEE,
  Networks
} from "@stellar/stellar-sdk";
import { useEffect, useState } from "react";
import {
  isConnected,
  requestAccess,
  signTransaction
} from "@stellar/varial-sdk"
import "./App.css";
type TransactionRecord = {
  id: string;
  recipient: string;
  amount: string;
  riskLevel: string;
  status: string;
  hash: string;
  date: string;
};
function App() {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [prepared, setPrepared] = useState(false);
  const [error, setError] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
const [walletMessage, setWalletMessage] = useState("");
const [sending, setSending] = useState(false);
const [transactionHash, setTransactionHash] = useState("");
const [transactionMessage, setTransactionMessage] = useState("");
const [riskScore, setRiskScore] = useState(0);
const [riskLevel, setRiskLevel] = useState("");
const [riskWarnings, setRiskWarnings] = useState<string[]>([]);
const [paymentBlocked, setPaymentBlocked] = useState(false);
const [riskChecks, setRiskChecks] = useState<
  { name: string; status: "passed" | "warning" | "failed"; details: string }[]
>([]);
const [transactionHistory, setTransactionHistory] = useState<TransactionRecord[]>(() => {
  try {
    return JSON.parse(localStorage.getItem("agentpay-history") || "[]");
  } catch {
    return [];
  }
});

useEffect(() => {
  localStorage.setItem(
    "agentpay-history",
    JSON.stringify(transactionHistory)
  );
}, [transactionHistory]);

async function connectWallet() {
  try {
    setWalletMessage("Connecting to Varial...");

    const installed = await isConnected();

    if (!installed.isConnected) {
      setWalletMessage("Varial wallet extension not detected. Check that it is enabled in Chrome.");
      return;
    }

    const result = await requestAccess();

    if (result.error) {
      setWalletMessage(result.error.message);
      return;
    }

    setWalletAddress(result.address);
    setWalletMessage("Wallet connected successfully!");
  } catch (err) {
    setWalletMessage(
      err instanceof Error ? err.message : "Wallet connection failed."
    );
  }
}

  const validAddress = /^G[A-Z2-7]{55}$/.test(recipient.trim());
  const validAmount = Number(amount) > 0 && Number.isFinite(Number(amount));

  async function preparePayment(e: React.FormEvent) {
    e.preventDefault();
    console.log("Run payment checks clicked");
    setError("");
    setPrepared(false);

    if (!validAddress) {
      setError("Enter a valid Stellar public address (starts with G).");
      return;
    }

    if (!validAmount) {
      setError("Enter an amount greater than zero.");
      return;
    }
  await assessPaymentRisk();
setPrepared(true);
  }
 
async function assessPaymentRisk(): Promise<boolean> {
  let score = 0;
  let blocked = false
  const warnings: string[] = [];
const checks: {
  name: string;
  status: "passed" | "warning" | "failed";
  details: string;
}[] = [];

 if (!walletAddress) {
  score += 40;
  warnings.push("Wallet is not connected.");

  checks.push({
    name: "Wallet connection",
    status: "failed",
    details: "Connect your Stellar wallet before sending."
  });
} else {
  checks.push({
    name: "Wallet connection",
    status: "passed",
    details: "Your Stellar wallet is connected."
  });
}
  console.log("Connected wallet:", walletAddress);
console.log("Recipient:", recipient.trim());
console.log(
  "Same wallet:",
  recipient.trim() === walletAddress.trim()
);

 if (
  walletAddress &&
  recipient.trim().toUpperCase() === walletAddress.trim().toUpperCase()
) {
  score += 50;
  blocked = true;
  warnings.push("You are sending to your own wallet.");

  checks.push({
    name: "Recipient verification",
    status: "failed",
    details: "The recipient is your own connected wallet."
  });
} else {
  checks.push({
    name: "Recipient verification",
    status: "passed",
    details: "The recipient is different from your wallet."
  });
}
 if (!/^G[A-Z2-7]{55}$/.test(recipient.trim())) {
  score += 50;
  blocked = true;
  warnings.push("Recipient address format is invalid.");

  checks.push({
    name: "Address format",
    status: "failed",
    details: "The recipient address is not a valid Stellar public address."
  });
} else {
  checks.push({
    name: "Address format",
    status: "passed",
    details: "The recipient address has a valid Stellar format."
  });

  try {
    const server = new Horizon.Server(
      "https://horizon-testnet.stellar.org"
    );

    await server.loadAccount(recipient.trim());

    warnings.push("Recipient account exists on Stellar Testnet.");

    checks.push({
      name: "Account existence",
      status: "passed",
      details: "The recipient account exists on Stellar Testnet."
    });
  } catch {
    score += 40;
    blocked = true;
    warnings.push(
      "Recipient account was not found on Stellar Testnet."
    );

    checks.push({
      name: "Account existence",
      status: "failed",
      details: "The recipient account could not be found on Stellar Testnet."
    });
  }
}
 if (Number(amount) > 100) {
  score += 25;
  blocked = true;
  warnings.push("Payment exceeds the 100 XLM demo limit.");

  checks.push({
    name: "Payment amount",
    status: "failed",
    details: "The payment exceeds the 100 XLM demo limit."
  });
} else if (Number(amount) > 10) {
  score += 10;
  warnings.push("Payment amount is relatively high.");

  checks.push({
    name: "Payment amount",
    status: "warning",
    details: "The amount is above 10 XLM. Review it before approving."
  });
} else {
  checks.push({
    name: "Payment amount",
    status: "passed",
    details: "The amount is within the normal demo range."
  });
}

  if (walletAddress && Number(amount) > 0) {
    try {
      const server = new Horizon.Server(
        "https://horizon-testnet.stellar.org"
      );

      const sourceAccount = await server.loadAccount(walletAddress);

      const nativeBalance = sourceAccount.balances.find(
        (balance) => balance.asset_type === "native"
      );

      const availableXLM = Number(nativeBalance?.balance ?? 0);
      const feeXLM = Number(BASE_FEE) / 10000000;
      const requiredXLM = Number(amount) + feeXLM;

      if (availableXLM < requiredXLM) {
  score += 50;
  blocked = true;
  warnings.push(
    `Insufficient XLM. Available: ${availableXLM} XLM. Required: ${requiredXLM} XLM.`
  );

  checks.push({
    name: "Wallet balance",
    status: "failed",
    details: `Insufficient balance. Available: ${availableXLM.toFixed(4)} XLM.`
  });
} else {
  warnings.push(
    `Sufficient balance: ${availableXLM.toFixed(4)} XLM available.`
  );

  checks.push({
    name: "Wallet balance",
    status: "passed",
    details: `${availableXLM.toFixed(4)} XLM available for this payment.`
  });
}
    } catch {
      score += 20;
      warnings.push(
        "Unable to verify the sending wallet balance."
      );
    }
  }

  score = Math.min(score, 100);
  setRiskChecks(checks);
  setPaymentBlocked(blocked);
  setRiskScore(score);
  setRiskWarnings(warnings);

  if (score >= 50) {
    setRiskLevel("High Risk");
  } else if (score >= 20) {
    setRiskLevel("Medium Risk");
  } else {
    setRiskLevel("Low Risk");
  }
  return blocked
}

async function sendPayment() {
  if (!walletAddress || !prepared || sending || paymentBlocked) return;

  setSending(true);
  setTransactionMessage("Checking recipient and preparing transaction...");
  setTransactionHash("");

  try {
    if (recipient.trim() === walletAddress) {
      throw new Error("You cannot send a payment to your own address.");
    }

    if (Number(amount) > 100) {
      throw new Error("For this demo, payments are limited to 100 XLM.");
    }

    const server = new Horizon.Server("https://horizon-testnet.stellar.org");

    const sourceAccount = await server.loadAccount(walletAddress);

    await server.loadAccount(recipient.trim());

    const transaction = new TransactionBuilder(sourceAccount, {
      fee: BASE_FEE,
      networkPassphrase: Networks.TESTNET
    })
      .addOperation(
        Operation.payment({
          destination: recipient.trim(),
          asset: Asset.native(),
          amount: String(amount)
        })
      )
      .setTimeout(180)
      .build();

    setTransactionMessage("Waiting for wallet approval...");

    const signed = await signTransaction(transaction.toXDR(), {
  networkPassphrase: Networks.TESTNET,
  address: walletAddress
});

    if (signed.error) {
      throw new Error(signed.error.message);
    }

    const signedTransaction = TransactionBuilder.fromXDR(
      signed.signedTxXdr,
      Networks.TESTNET
    );

    setTransactionMessage("Submitting payment to Stellar...");

    const response = await server.submitTransaction(
      signedTransaction
    );

    setTransactionHash(response.hash);
setTransactionMessage("Payment successfully confirmed!");

setTransactionHistory((previous) => [
  {
    id: response.hash,
    recipient: recipient.trim(),
    amount: amount,
    riskLevel: riskLevel,
    status: "Confirmed",
    hash: response.hash,
    date: new Date().toISOString()
  },
  ...previous
]);
  } catch (err) {
    setTransactionMessage(
      err instanceof Error ? err.message : "Payment failed."
    );
  } finally {
    setSending(false);
  }
}
  return (
    <main className="app">
      <nav className="navbar">
        <div className="brand">
          <div className="brand-icon">A</div>
          <span>AgentPay <b>Guard</b></span>
        </div>
        <div className="nav-actions">
  <div className="network"><span /> Stellar Testnet</div>
  <button className="connect-button" onClick={connectWallet}>
    {walletAddress
      ? `${walletAddress.slice(0, 5)}...${walletAddress.slice(-5)}`
      : "Connect Wallet"}
  </button>
</div>
      </nav>
      {walletMessage && (
  <div className="wallet-message">{walletMessage}</div>
)}

      <section className="hero">
        <div className="eyebrow">SMART PAYMENT PROTECTION</div>
        <h1>Payments with an<br /><span>extra layer of trust.</span></h1>
        <p>
          Prepare, inspect and approve Stellar payments with transparent
          checks before anything reaches the blockchain.
        </p>
      </section>

      <section className="dashboard">
        <div className="panel payment-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">PAYMENT WORKSPACE</div>
              <h2>Prepare a payment</h2>
            </div>
            <div className="step-tag">STEP 01 / 03</div>
          </div>

          <form onSubmit={preparePayment}>
            <label>Recipient Stellar address</label>
            <input
              value={recipient}
              onChange={(e) => {
                setRecipient(e.target.value);
                setPrepared(false);
              }}
              placeholder="G... recipient public address"
              spellCheck={false}
            />

            <div className="field-row">
              <div>
                <label>Amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.0000001"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setPrepared(false);
                  }}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label>Asset</label>
                <div className="asset-field">
                  <span className="xlm-icon">✦</span> XLM
                  <span className="test-label">TESTNET</span>
                </div>
              </div>
            </div>

            <label>Payment note <span className="optional">OPTIONAL</span></label>
            <input
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="What is this payment for?"
              maxLength={28}
            />

            {error && <div className="error">{error}</div>}

            <button className="primary-button" type="submit">
              Run payment checks <span>→</span>
            </button>
          </form>

          {prepared && (
            <div className="preview">
              <div className="preview-title">Payment prepared</div>
              <div className="risk-panel">
  <h3>Payment Risk Assessment</h3>

  <div className={`risk-summary ${riskLevel.toLowerCase().replace(" ", "-")}`}>
  <div className="risk-summary-top">
    <div>
      <small>OVERALL PAYMENT RISK</small>
      <h3>{riskLevel}</h3>
    </div>

    <div className="risk-score-circle">
      <strong>{riskScore}</strong>
      <small>/100</small>
    </div>
  </div>

  <p>
    {paymentBlocked
      ? "This payment has been blocked because one or more security checks failed."
      : riskScore >= 20
      ? "Review the warnings carefully before approving this payment."
      : "No major risk indicators were detected by the current security checks."}
  </p>

  <div className="risk-progress">
    <div style={{ width: `${riskScore}%` }} />
  </div>
</div>
<div className="risk-breakdown">
  <h4>Security Check Breakdown</h4>

  {riskChecks.map((check, index) => (
    <div className="risk-check-item" key={index}>
      <div className="risk-check-header">
        <b>{check.name}</b>
        <span className={`risk-check-status ${check.status}`}>
          {check.status === "passed"
            ? "PASSED"
            : check.status === "warning"
            ? "WARNING"
            : "FAILED"}
        </span>
      </div>

      <p>{check.details}</p>
    </div>
  ))}
</div>
  {riskWarnings.length > 0 ? (
    <ul>
      {riskWarnings.map((warning, index) => (
        <li key={index}>{warning}</li>
      ))}
    </ul>
  ) : (
    <p>✓ No basic risk indicators detected.</p>
  )}
</div>
              <div className="success-line">✓ Recipient address format valid</div>
              <div className="success-line">✓ Amount is greater than zero</div>
              <div className="success-line">✓ Testnet asset selected</div>
              <div className="preview-amount">{amount} XLM</div>
              <p>To: {recipient.slice(0, 8)}...{recipient.slice(-6)}</p>
              {memo && <p>Note: {memo}</p>}
              <button
  className="primary-button"
  onClick={sendPayment}
  disabled={!walletAddress || sending || paymentBlocked}
>
  {sending ? "Processing payment..." : "Approve & Send Payment"}
</button>

{transactionMessage && (
  <div className="pending-note">
    {transactionMessage}
  </div>
)}

{transactionHash && (
  <div className="success-line">
    Transaction confirmed!
    <br />
    <a
      href={`https://stellar.expert/explorer/testnet/tx/${transactionHash}`}
      target="_blank"
      rel="noreferrer"
    >
      View transaction on Stellar Explorer →
    </a>
  </div>
)}
            </div>
          )}
        </div>

        <aside className="side-column">
          <div className="panel status-panel">
            <div className="eyebrow">SECURITY STATUS</div>
            <h2>Protection overview</h2>
            <div className="status-row">
              <span className="status-dot grey" />
              <div><b>Wallet connection</b><small>{walletAddress ? "Connected" : "Not connected"}</small></div>
            </div>
            <div className="status-row">
              <span className="status-dot green" />
              <div><b>Network mode</b><small>Stellar Testnet</small></div>
            </div>
            <div className="status-row">
              <span className="status-dot grey" />
              <div><b>Transaction review</b><small>Waiting for payment details</small></div>
            </div>
          </div>

          <div className="panel info-panel">
            <div className="shield">⬡</div>
            <h3>Nothing moves without approval.</h3>
            <p>AgentPay Guard checks payment details and gives the user control before wallet signing.</p>
          </div>
        </aside>
      </section>
<section className="panel history-panel">
  <div className="panel-heading">
    <div>
      <div className="eyebrow">PAYMENT RECORDS</div>
      <h2>Transaction History</h2>
    </div>
    <div className="step-tag">{transactionHistory.length} RECORDS</div>
  </div>

  {transactionHistory.length === 0 ? (
    <p className="history-empty">
      No transactions yet. Your confirmed payments will appear here.
    </p>
  ) : (
    <div className="history-list">
      {transactionHistory.map((transaction) => (
        <div className="history-item" key={transaction.id}>
          <div className="history-details">
            <b>{transaction.amount} XLM</b>
            <small>
              To: {transaction.recipient.slice(0, 8)}...
              {transaction.recipient.slice(-6)}
            </small>
            <small>
              {new Date(transaction.date).toLocaleString()}
            </small>
          </div>

          <div className="history-status">
            <span className="success-line">{transaction.status}</span>
            <small>{transaction.riskLevel}</small>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${transaction.hash}`}
              target="_blank"
              rel="noreferrer"
            >
              View transaction →
            </a>
          </div>
        </div>
      ))}
    </div>
  )}
</section>
      <footer>
        <span>AGENTPAY GUARD</span>
        <span>Built for Stellar Hacks: Full Orbit · 2026</span>
      </footer>
    </main>
  );
}

export default App;
