import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Bank.css';

export default function BankPage() {
  const navigate = useNavigate();
function showToast(msg) {
  showToastById('toast', msg, 2200);
}

async function loadBank() {
  try {
    const res = await apiFetch('/api/bank/me');
    if (res.status === 401) { showToast('Please login first'); return; }
    if (!res.ok) return;
    const data = await res.json();
    if (data.bank) {
      document.getElementById('realName').value = data.bank.realName || '';
      document.getElementById('ifscCode').value = data.bank.ifsc || '';
      const acc = document.getElementById('accNum');
      acc.value = '';
      acc.placeholder = 'Saved: ' + data.bank.accountMasked;
      document.getElementById('bankNote').textContent = 'Saved account: ' + data.bank.accountMasked + ' — enter a new number only to change it.';
    }
  } catch (e) {}
}

async function saveBank(e) {
  e.preventDefault();
  const name = document.getElementById('realName').value.trim();
  const ifsc = document.getElementById('ifscCode').value.trim();
  const accInput = document.getElementById('accNum');
  const acc = accInput.value.trim();

  if (!name) {
    showToast('Please enter your real name');
    return;
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    showToast('Enter a valid 11-character IFSC code');
    return;
  }
  if (acc.length < 9) {
    showToast(accInput.placeholder.startsWith('Saved:') ? 'Bank details already saved' : 'Enter a valid account number');
    if (accInput.placeholder.startsWith('Saved:')) showToast('Bank details saved');
    return;
  }
  const btn = e.currentTarget.querySelector('.savebtn');
  if (btn) btn.disabled = true;
  try {
    const res = await apiFetch('/api/bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ realName: name, ifsc: ifsc, accountNumber: acc })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { showToast('Please login first'); setTimeout(() => navigate('/login'), 800); return; }
    if (!res.ok) throw new Error(data.error || 'Failed to save');
    showToast('Bank details saved');
    accInput.value = '';
    accInput.placeholder = 'Saved: ' + data.bank.accountMasked;
    document.getElementById('bankNote').textContent = 'Saved account: ' + data.bank.accountMasked;
    setTimeout(() => navigate('/withdraw'), 700);
  } catch (err) {
    showToast(err.message || 'Failed to save');
  } finally {
    if (btn) btn.disabled = false;
  }
}

  useEffect(() => {

loadBank();

  }, []);

  return (
    <div className="page-bank">

  <div className="page">
    <div className="scroll-container">
      
      <header className="bh">
        <div className="bh-deco"></div>
        <div className="bh-deco-2"></div>
        <div className="bh-top">
          <button type="button" className="back" onClick={() => window.history.back()} aria-label="Go back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1>Bank Account</h1>
        </div>
        <div className="sub-pill">Payout &amp; Withdrawal Settings</div>
      </header>

      
      <section className="bcard">
        <div className="top">
          <div className="icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18" />
              <path d="M3 10h18" />
              <path d="M5 6l7-3 7 3" />
              <path d="M4 10v11" />
              <path d="M20 10v11" />
              <path d="M8 14v3" />
              <path d="M12 14v3" />
              <path d="M16 14v3" />
            </svg>
          </div>
          <div>
            <h2>Update your details</h2>
            <div className="sub">Bank account for withdrawals</div>
          </div>
        </div>

        <form onSubmit={(e) => saveBank(e)}>
          <div className="field">
            <label htmlFor="realName">Real Name</label>
            <div className="input-wrap">
              <svg className="input-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <input type="text" id="realName" placeholder="Enter your real name" autoComplete="name" />
            </div>
          </div>

          <div className="field">
            <label htmlFor="ifscCode">IFSC Code</label>
            <div className="input-wrap">
              <svg className="input-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M7 8h10M7 12h6M7 16h8" />
              </svg>
              <input type="text" id="ifscCode" maxLength="11" placeholder="e.g. HDFC0001234" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="accNum">Account Number</label>
            <div className="input-wrap">
              <svg className="input-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              <input type="text" id="accNum" inputMode="numeric" maxLength="20" placeholder="Enter account number" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }} />
            </div>
          </div>

          <div className="info">
            <svg className="info-ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>You can update your withdrawal account anytime — as many times as you like. Just make sure the details
              are correct before saving.</span>
          </div>

          <button type="submit" className="savebtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Save Details</span>
          </button>
        </form>

        <div className="note" id="bankNote">Bank details are saved securely to your account.</div>
      </section>
    </div>

    <div className="toast" id="toast"></div>

    
    <nav className="footer">
      <Link to="/home" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M2 12.2039C2 9.91549 2 8.77128 2.5192 7.82274C3.0384 6.87421 3.98695 6.28551 5.88403 5.10813L7.88403 3.86687C9.88939 2.62229 10.8921 2 12 2C13.1079 2 14.1106 2.62229 16.116 3.86687L18.116 5.10812C20.0131 6.28551 20.9616 6.87421 21.4808 7.82274C22 8.77128 22 9.91549 22 12.2039V13.725C22 17.6258 22 19.5763 20.8284 20.7881C19.6569 22 17.7712 22 14 22H10C6.22876 22 4.34315 22 3.17157 20.7881C2 19.5763 2 17.6258 2 13.725V12.2039Z" opacity=".5" />
        </svg>
        <span>Home</span>
      </Link>
      <Link to="/income" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M4.8916 9.61431C4.8916 9.21193 5.21525 8.88574 5.61449 8.88574H9.46991C9.86916 8.88574 10.1928 9.21193 10.1928 9.61431C10.1928 10.0167 9.86916 10.3429 9.46991 10.3429H5.61449C5.21525 10.3429 4.8916 10.0167 4.8916 9.61431Z" opacity=".5" />
        </svg>
        <span>Income</span>
      </Link>
      <Link to="/task" className="nav-spin" aria-label="Lucky wheel">
        <span className="nav-spin__btn"><img src="https://i.postimg.cc/mZdkqZBn/IMG-6086.png" alt="" /></span>
        <span>Task</span>
      </Link>
      <Link to="/team" className="nav-item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="9.001" cy="6" r="4" fill="currentColor" />
        </svg>
        <span>Team</span>
      </Link>
      <Link to="/profile" className="nav-item">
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
