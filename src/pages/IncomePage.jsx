import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Income.css';

export default function IncomePage() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {

(async function loadSpinIncome() {
  try {
    const res = await apiFetch('/api/spin/mine');
    if (res.ok) {
      const data = await res.json();
      const el = document.getElementById('dailyIncomeVal');
      if (el) el.textContent = '₹' + Number(data.todayAmount || 0);
    }
    const meRes = await apiFetch('/api/auth/me');
    if (meRes.ok) {
      const me = await meRes.json();
      const w = document.getElementById('walletBalanceVal');
      if (w) w.textContent = '₹' + Number(me.walletBalance || 0).toFixed(2);
    }
  } catch (e) {}
})();

let totalSeconds = 5 * 3600 + 44 * 60 + 10;
const timerEl = document.getElementById("income-timer");
if (timerEl) {
  const timerId = setInterval(() => {
    if (totalSeconds <= 0) totalSeconds = 24 * 3600;
    totalSeconds--;
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const s = String(totalSeconds % 60).padStart(2, "0");
    timerEl.textContent = `${h}:${m}:${s}`;
  }, 1000);
  return () => clearInterval(timerId);
}

  }, []);

  useEffect(() => {
    let active = true;
    apiFetch('/api/payment/history')
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Unable to load transaction history.');
        if (active) setTransactions(data.items || []);
      })
      .catch(error => {
        if (active) setHistoryError(error.message || 'Unable to load transaction history.');
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-income">

  <div className="page">
    <div className="income-header">
      <h1>My Orders</h1>
      <div className="income-pill">
        <svg viewBox="0 0 24 24" fill="none">
          <path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z" />
        </svg>
        <span>Income Time <span id="income-timer">05:44:10</span></span>
      </div>
      <div className="income-deco"></div>
    </div>

    <div className="scroll-container">
      <div className="stats-card">
        <div className="stats-col">
          <div className="stats-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="6" width="20" height="13" rx="2.5" />
              <path d="M16 12.5h4v2h-4a1 1 0 0 1-1-1v0a1 1 0 0 1 1-1z" />
            </svg>
          </div>
          <div className="stats-val">₹0</div>
          <div className="stats-lbl">Total invested</div>
        </div>

        <div className="stats-col">
          <div className="stats-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="7" y1="18" x2="7" y2="11" />
              <line x1="12" y1="18" x2="12" y2="6" />
              <line x1="17" y1="18" x2="17" y2="13" />
            </svg>
          </div>
          <div className="stats-val" id="dailyIncomeVal">₹0</div>
          <div className="stats-lbl">Daily income</div>
        </div>

        <div className="stats-col">
          <div className="stats-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
          <div className="stats-val">0</div>
          <div className="stats-lbl">Active plans</div>
        </div>

        <div className="stats-col">
          <div className="stats-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="6" width="16" height="13" rx="2.5" />
              <path d="M16 12.5h4v2h-4a1 1 0 0 1-1-1v0a1 1 0 0 1 1-1z" />
            </svg>
          </div>
          <div className="stats-val" id="walletBalanceVal">₹0</div>
          <div className="stats-lbl">Wallet Balance</div>
        </div>
      </div>

      
      <div className="ghee-mini-card">

        <div className="ghee-info">
          <span className="ghee-tag">Featured Plan</span>
          <div className="ghee-title">Amul Pure &amp; Healthy Ghee</div>
          <div className="ghee-sub">Goodness of Amul, in Every Spoon</div>
        </div>
        <Link to="/home" className="ghee-link">View</Link>
      </div>

      <div className="empty-card">
        <div className="empty-icon-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <circle cx="12" cy="12" r="3.5" />
          </svg>
        </div>
        <div className="empty-title">No plans yet</div>
        <div className="empty-desc">You haven't purchased any plan yet.</div>
        <div className="empty-desc">Explore the plans and start earning daily.</div>
        <Link to="/home" className="p-buy">Explore plans →</Link>
      </div>

      <section className="transaction-history-card" aria-label="Transaction history">
        <h2>Transaction history</h2>
        {historyError && <p className="transaction-history-error" role="alert">{historyError}</p>}
        {!historyError && transactions.length === 0 && (
          <p className="transaction-history-empty">Your payments and recharges will appear here.</p>
        )}
        {transactions.map(transaction => {
          const transactionId = transaction.razorpayPaymentId || transaction.razorpayOrderId || transaction.receipt;
          return (
            <Link
              className="transaction-history-item"
              key={transaction._id}
              to={`/payment-result?orderId=${encodeURIComponent(transaction.razorpayOrderId || '')}`}
            >
              <span className="transaction-history-main">
                <strong>{transaction.productName}</strong>
                <small title={transactionId}>ID: {transactionId}</small>
                <small>{new Date(transaction.paidAt || transaction.createdAt).toLocaleString('en-IN')}</small>
              </span>
              <span className="transaction-history-side">
                <strong>₹{Number(transaction.amount || 0).toLocaleString('en-IN')}</strong>
                <small className={`transaction-history-status transaction-history-status--${transaction.status}`}>
                  {transaction.status}
                </small>
              </span>
            </Link>
          );
        })}
      </section>
    </div>

    <nav className="footer">
      <Link to="/home" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M2 12.2039C2 9.91549 2 8.77128 2.5192 7.82274C3.0384 6.87421 3.98695 6.28551 5.88403 5.10813L7.88403 3.86687C9.88939 2.62229 10.8921 2 12 2C13.1079 2 14.1106 2.62229 16.116 3.86687L18.116 5.10812C20.0131 6.28551 20.9616 6.87421 21.4808 7.82274C22 8.77128 22 9.91549 22 12.2039V13.725C22 17.6258 22 19.5763 20.8284 20.7881C19.6569 22 17.7712 22 14 22H10C6.22876 22 4.34315 22 3.17157 20.7881C2 19.5763 2 17.6258 2 13.725V12.2039Z" opacity=".5" />
        </svg>
        <span>Home</span>
      </Link>
      <Link to="/income" className="nav-item active">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M4.8916 9.61431C4.8916 9.21193 5.21525 8.88574 5.61449 8.88574H9.46991C9.86916 8.88574 10.1928 9.21193 10.1928 9.61431C10.1928 10.0167 9.86916 10.3429 9.46991 10.3429H5.61449C5.21525 10.3429 4.8916 10.0167 4.8916 9.61431Z" opacity=".5" />
        </svg>
        <span>Income</span>
      </Link>
      <Link to="/home" className="nav-spin" aria-label="Lucky wheel">
        <span className="nav-spin__btn"><img src="https://i.postimg.cc/mZdkqZBn/IMG-6086.png" alt="" /></span>
        <span>Task</span>
      </Link>
      <Link to="/home" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="9.001" cy="6" r="4" fill="currentColor" />
        </svg>
        <span>Team</span>
      </Link>
      <Link to="/home" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" opacity=".5" />
        </svg>
        <span>Profile</span>
      </Link>
    </nav>
  </div>

  
  

    </div>
  );
}
