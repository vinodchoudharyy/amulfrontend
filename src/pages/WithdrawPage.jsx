import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Withdraw.css';

export default function WithdrawPage() {
  const navigate = useNavigate();
const availRef = useRef(0);
const hasBankRef = useRef(false);

function renderBalance() {
  document.getElementById('wbBal').textContent = '₹' + Number(availRef.current).toFixed(2);
  document.getElementById('availPill').textContent = 'Available Points: ' + Math.floor(availRef.current);
  updateSummary();
}

async function loadPage() {
  try {
    const meRes = await apiFetch('/api/auth/me');
    if (meRes.status === 401) return;
    const bankRes = await apiFetch('/api/bank/me');
    if (bankRes.ok) {
      const bd = await bankRes.json();
      if (bd.bank) {
        hasBankRef.current = true;
        document.getElementById('bankStatus').textContent = bd.bank.realName + ' · ' + bd.bank.accountMasked + ' · ' + bd.bank.ifsc;
      }
    }
    const wRes = await apiFetch('/api/withdraw/mine');
    if (wRes.ok) {
      const wd = await wRes.json();
      availRef.current = Math.floor(Number(wd.walletBalance || 0));
      renderBalance();
      const list = wd.requests || [];
      if (list.length) {
        document.getElementById('reqCard').style.display = '';
        document.getElementById('reqList').innerHTML = list.map(q =>
          '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--line);"><span>₹' + q.amount + ' · ' + q.bankSnapshot.accountMasked + '</span><span style="font-weight:700;color:var(--red);text-transform:capitalize;">' + q.status + '</span></div>'
        ).join('');
      }
    }
  } catch (e) {}
}

function setPct(p, btn) {
  const v = Math.round((availRef.current * p) / 100);
  document.getElementById('pts').value = v;
  updateSummary();
  document.querySelectorAll('.pctbtn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
}

function clearPts() {
  document.getElementById('pts').value = 0;
  updateSummary();
  document.querySelectorAll('.pctbtn').forEach((b) => b.classList.remove('active'));
}

function updateSummary() {
  const v = Math.max(0, parseInt(document.getElementById('pts').value, 10) || 0);
  document.getElementById('s1').textContent = v;
  document.getElementById('s2').textContent = Math.max(0, availRef.current - v);
}

function showToast(msg) {
  showToastById('toast', msg, 2000);
}

async function submitRedeem() {
  const v = parseInt(document.getElementById('pts').value, 10) || 0;
  if (v <= 0) {
    showToast('Please enter points to redeem');
    return;
  }
  if (!hasBankRef.current) {
    showToast('Please add a bank account first');
    return;
  }
  if (v > availRef.current) {
    showToast('Insufficient balance');
    return;
  }
  const btn = document.querySelector('.submit-btn');
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Submitting...';
  try {
    const res = await apiFetch('/api/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: v })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { showToast('Please login first'); setTimeout(() => navigate('/login'), 800); return; }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    availRef.current = Math.floor(Number(data.walletBalance || 0));
    renderBalance();
    document.getElementById('pts').value = 0;
    updateSummary();
    showToast('Request submitted');
    loadPage();
  } catch (err) {
    showToast(err.message || 'Request failed');
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

  useEffect(() => {

updateSummary();
loadPage();

  }, []);

  return (
    <div className="page-withdraw">

  <div className="page">
    <div className="scroll-container">
      
      <header className="wh">
        <div className="wh-deco"></div>
        <div className="wh-deco-2"></div>
        <div className="wh-top">
          <button type="button" className="back" onClick={() => window.history.back()} aria-label="Go back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
<Link to="/invite" style={{position: "absolute", right: "0", top: "0", height: "36px", padding: "0 12px", borderRadius: "18px", background: "rgba(107,0,10,.3)", color: "#fff", display: "flex", alignItems: "center", fontWeight: "700", fontSize: "12px"}}>Invite</Link>
          <h1>Withdraw</h1>
        </div>
        <div className="bal-lbl">Withdrawable Balance</div>
        <div className="bal" id="wbBal">₹0.00</div>
        <div className="tabs">
          <Link to="/recharge" className="tab">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="3" />
              <path d="M12 10v5m0 0l-2-2m2 2l2-2" />
            </svg>
            <span>Recharge</span>
          </Link>
          <div className="tab active">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="3" />
              <path d="M12 15v-5m0 0l-2 2m2-2l2 2" />
            </svg>
            <span>Withdraw</span>
          </div>
        </div>
      </header>

      
      <section className="wcard">
        <div className="row">
          <div className="icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2.5" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <h3>Redemption Account</h3>
          <Link to="/bank" className="manage">Add</Link>
        </div>
        <p id="bankStatus">No redemption account configured yet.</p>
        <Link to="/bank" className="wbtn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Add bank account</span>
        </Link>
      </section>

      
      <section className="wcard">
        <div className="row" style={{justifyContent: "space-between"}}>
          <h3 style={{margin: "0"}}>Enter Points</h3>
          <span className="avail-pill" id="availPill">Available Points: 0</span>
        </div>
        <div className="field">
          <svg className="field-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v10M9.5 9.5h5M9.5 14.5h5" />
          </svg>
          <input type="number" id="pts" inputMode="numeric" value="0" placeholder="0" onInput={(e) => updateSummary()} />
          <button type="button" className="clear" onClick={(e) => clearPts()} aria-label="Clear points">✕</button>
        </div>
        <div className="hint-row">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>Select points available in your account.</span>
        </div>
        <div className="pctrow">
          <button type="button" className="pctbtn" onClick={(e) => setPct(25, e.currentTarget)}>25%</button>
          <button type="button" className="pctbtn" onClick={(e) => setPct(50, e.currentTarget)}>50%</button>
          <button type="button" className="pctbtn" onClick={(e) => setPct(75, e.currentTarget)}>75%</button>
          <button type="button" className="pctbtn" onClick={(e) => setPct(100, e.currentTarget)}>Max</button>
        </div>
        <div className="summary">
          <div className="sumrow">
            <span>Points selected</span>
            <span id="s1">0</span>
          </div>
          <div className="sumrow">
            <span>Eligible reward value</span>
            <span>Not calculated</span>
          </div>
          <div className="sumrow">
            <span>Points remaining</span>
            <span id="s2">0</span>
          </div>
        </div>
      </section>

      
      <div className="submit-wrap">
        <button type="button" className="submit-btn" onClick={(e) => submitRedeem()}>Submit Redemption Request</button>
      </div>

      
      <section className="instr">
        <h3>
          <span className="instr-ic">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </span>
          <span>Redemption Instructions</span>
        </h3>
        <div className="step">
          <div className="stepnum">1</div>
          <div className="steptext">Select the points you want to redeem.</div>
        </div>
        <div className="step">
          <div className="stepnum">2</div>
          <div className="steptext">Check the eligible non-cash rewards.</div>
        </div>
        <div className="step">
          <div className="stepnum">3</div>
          <div className="steptext">Review the selected reward details.</div>
        </div>
        <div className="step">
          <div className="stepnum">4</div>
          <div className="steptext">Submit your redemption request.</div>
        </div>
        <div className="step">
          <div className="stepnum">5</div>
          <div className="steptext">Check your profile for redemption status.</div>
        </div>
      </section>

      
      <section className="instr" id="reqCard" style={{display: "none"}}>
        <h3><span className="instr-ic">₹</span><span>My Requests</span></h3>
        <div id="reqList" style={{fontSize: "12.5px", color: "var(--muted)"}}>No requests yet.</div>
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
