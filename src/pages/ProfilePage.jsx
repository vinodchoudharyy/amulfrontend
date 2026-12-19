import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Profile.css';

export default function ProfilePage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

async function loadProfile() {
  try {
    let res = await apiFetch('/api/auth/me');
    if (!res.ok) return;
    const u = await res.json();
    setWalletBalance(Number(u.walletBalance) || 0);
    const mob = u.mobileNumber || '';
    if (mob) {
      document.getElementById('profMobile').textContent = mob.slice(0, 3) + '***' + mob.slice(-4);
      const initials = (u.fullName || '').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
      document.getElementById('avatarBrand').textContent = initials || 'Amul';
      document.getElementById('avatarSub').textContent = mob.slice(-2);
      const rc = document.getElementById('myRefCode');
      if (rc) rc.textContent = u.referralCode || '-';
    }
    try {
      const r2 = await apiFetch('/api/auth/referral-stats');
      if (r2.ok) {
        const s = await r2.json();
        const rc2 = document.getElementById('myRefCode');
        if (rc2 && s.referralCode) rc2.textContent = s.referralCode;
      }
    } catch (e2) {}
  } catch (e) {}
}

async function copyRef() {
  let code = document.getElementById('myRefCode').textContent.trim();
  if (!code || code === '-') {
    try {
      const r = await apiFetch('/api/auth/me');
      if (r.ok) { const u = await r.json(); code = u.referralCode || '-'; document.getElementById('myRefCode').textContent = code; }
    } catch (e) {}
  }
  if (navigator.clipboard) await navigator.clipboard.writeText(code);
  alert('Copied: ' + code);
}

async function doLogout(e) {
  e.preventDefault();
  try { await fetch(API_BASE + '/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch (err) {}
  navigate('/registration');
}

  useEffect(() => {

loadProfile();
apiFetch('/api/payment/history')
  .then(async response => {
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      setOrders((data.items || []).filter(item => item.type === 'product').slice(0, 5));
    }
  })
  .catch(() => {});

  }, []);

  return (
    <div className="page-profile">

  <div className="page">
    <div className="scroll-container">
      <div className="prof-header">
        <div className="prof-header__bg"></div>
        <div className="prof-watermark">Amul Ghee</div>
        <h1>Profile</h1>
        <button type="button" className="settings" aria-label="Settings">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm7.43-1.03c.04-.32.07-.64.07-.97s-.03-.66-.07-1l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.03 7.03 0 0 0-1.69-.98l-.38-2.65A.49.49 0 0 0 14 1h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.24-1.17.56-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.5.5 0 0 0 .12.64L4.57 11c-.04.34-.07.67-.07 1.03s.03.68.07 1.03l-2.11 1.65a.5.5 0 0 0-.12.64l2 3.46a.5.5 0 0 0 .61.22l2.49-1c.52.42 1.08.74 1.69.98l.38 2.65c.05.24.26.42.5.42h4c.23 0 .44-.18.49-.42l.38-2.65c.61-.24 1.17-.56 1.69-.98l2.49 1a.5.5 0 0 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65z" />
          </svg>
        </button>
      </div>

      <div className="prof-card">
        <div className="prof-id">
          <div className="prof-avatar-wrap">
            <div className="prof-avatar">
              <span className="prof-avatar__brand" id="avatarBrand">Amul</span>
              <span className="prof-avatar__sub" id="avatarSub">GHEE</span>
            </div>
            <div className="badge">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </div>
          </div>
          <div className="prof-info">
            <div className="prof-num">
              <span id="profMobile">702***7469</span>
              <svg className="prof-num__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span className="prof-num__tag"></span>
            </div>
            <span className="prof-vip">VIP0</span>
            <div style={{marginTop: "6px", fontSize: "12px"}}>Referral Code: <b id="myRefCode">-</b> <button type="button" onClick={(e) => copyRef()} style={{marginLeft: "6px", padding: "4px 12px", borderRadius: "999px", border: "0", background: "#E60012", color: "#fff", fontWeight: "700", fontSize: "11px", cursor: "pointer", boxShadow: "0 4px 10px -4px rgba(230,0,18,.7)"}}>Copy</button></div>
          </div>
        </div>

        <div className="prof-balance">
          <div className="col">
            <div className="amt">{formatINR(walletBalance)}</div>
            <div className="lbl">Available Balance</div>
          </div>
          <div className="col">
            <div className="amt">₹0</div>
            <div className="lbl">Recharge Balance</div>
          </div>
          <div className="col">
            <div className="amt">₹0</div>
            <div className="lbl">Total Income</div>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <Link to="/home" className="qa">
          <div className="qa-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="3" />
              <path d="M12 10v5m0 0l-2-2m2 2l2-2" />
            </svg>
          </div>
          <div className="qa-lbl">Recharge</div>
        </Link>

        <Link to="/home" className="qa">
          <div className="qa-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="3" />
              <path d="M12 15v-5m0 0l-2 2m2-2l2 2" />
            </svg>
          </div>
          <div className="qa-lbl">Withdraw</div>
        </Link>

        <a href="/downloads/amul-ghee.apk" className="qa" download="Amul-Ghee.apk">
          <div className="qa-ic dark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V4m0 0l-4 4m4-4l4 4" />
              <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
          </div>
          <div className="qa-lbl">APK</div>
        </a>

        <Link to="/home" className="qa">
          <div className="qa-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2.5" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <div className="qa-lbl">Bank Card</div>
        </Link>
      </div>

      <div className="services-card">
        <h2>More services</h2>
        <div className="uline"></div>

        <Link to="/team" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Team Activity Reward <span className="svc-badge">NEW</span></div>
            <div className="svc-sub">Earn up to ₹40,000 bonus</div>
          </div>
          <div className="svc-chev">›</div>
        </Link>

        <Link to="/home" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <circle cx="8" cy="12" r="2" />
              <path d="M14 10h4M14 14h4" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Personal Information</div>
          </div>
          <div className="svc-chev">›</div>
        </Link>

        <Link to="/income" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Balance Details</div>
          </div>
          <div className="svc-chev">›</div>
        </Link>

        <Link to="/income" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Withdrawal Details</div>
          </div>
          <div className="svc-chev">›</div>
        </Link>

        {orders.length > 0 && (
          <div className="profile-order-history">
            <div className="profile-order-history__head">
              <div className="svc-title">My Orders</div>
              <Link to="/income" className="profile-order-history__view">View all</Link>
            </div>
            {orders.map(order => (
              <Link
                key={order._id}
                to={`/payment-result?orderId=${encodeURIComponent(order.razorpayOrderId || '')}`}
                className="profile-order-history__item"
              >
                <div>
                  <div className="profile-order-history__name">{order.productName}</div>
                  <div className="profile-order-history__meta">
                    {order.receipt || order.razorpayPaymentId || order.razorpayOrderId}
                  </div>
                </div>
                <div className="profile-order-history__amount">
                  <b>₹{Number(order.amount || 0).toLocaleString('en-IN')}</b>
                  <span className={`profile-order-history__status profile-order-history__status--${order.status}`}>
                    {order.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <Link to="/home" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Notification Center</div>
          </div>
          <div className="svc-chev">›</div>
        </Link>

        <a href="https://t.me/amulGhee" target="_blank" rel="noopener" className="svc-row">
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          </div>
          <div className="svc-info">
            <div className="svc-title">Customer Support</div>
            <div className="svc-sub">Chat with us on Telegram</div>
          </div>
          <div className="svc-chev">›</div>
        </a>

        <a href="#" className="svc-row" onClick={(e) => doLogout(e)}>
          <div className="svc-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </div>
          <div className="svc-info"><div className="svc-title">Logout</div></div>
          <div className="svc-chev">›</div>
        </a>
      </div>
    </div>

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
      <Link to="/profile" className="nav-item active">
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
