import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Recharge.css';

export default function RechargePage() {
  const navigate = useNavigate();
function formatINR(val) {
  const num = Number(val);
  if (!val || isNaN(num) || num <= 0) return '0';
  return num.toLocaleString('en-IN');
}

function syncAmt(v) {
  document.getElementById('dispAmt').textContent = '₹' + formatINR(v);
  document.querySelectorAll('.amtbtn').forEach((btn) => {
    const btnVal = Number(btn.textContent.replace(/[₹,]/g, ''));
    btn.classList.toggle('active', btnVal === Number(v) && Number(v) > 0);
  });
}

function pickAmt(v, btn) {
  document.getElementById('amtInput').value = v;
  syncAmt(v);
  document.querySelectorAll('.amtbtn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
}

function clearAmt() {
  document.getElementById('amtInput').value = '';
  syncAmt(0);
  document.querySelectorAll('.amtbtn').forEach((b) => b.classList.remove('active'));
}

function pickChannel(el) {
  document.querySelectorAll('.channel-item').forEach((c) => c.classList.remove('active'));
  el.classList.add('active');
}

function showToast(msg) {
  showToastById('toast', msg, 2000);
}

async function submitRecharge() {
  const val = Number(document.getElementById('amtInput').value);
  if (!Number.isInteger(val) || val < 150 || val > 50000) {
    showToast('Recharge amount must be between ₹150 and ₹50,000');
    return;
  }
  const btn = document.querySelector('.submit-btn');
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Creating payment...';
  let gatewayOrderId;
  let checkoutOpened = false;
  let paymentHandled = false;
  try {
    const res = await apiFetch('/api/payment/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'recharge', amount: val })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { showToast('Please login first'); setTimeout(() => navigate('/login'), 800); return; }
    if (!res.ok) throw new Error(data.error || 'Failed to create payment');
    gatewayOrderId = data.razorpayOrderId;
    await loadRazorpay();
    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency || 'INR',
      order_id: data.razorpayOrderId,
      name: 'Amul Ghee',
      description: 'Wallet recharge',
      method: { upi: true, card: true, netbanking: true, wallet: true },
      theme: { color: '#E60012' },
      handler: async function (response) {
        paymentHandled = true;
        btn.textContent = 'Verifying payment...';
        try {
          const vRes = await apiFetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response)
          });
          if (!vRes.ok && vRes.status !== 202) {
            const vData = await vRes.json().catch(() => ({}));
            throw new Error(vData.error || 'Payment verification failed');
          }
        } catch (err) {
          showToast(err.message || 'Checking payment status…');
        }
        navigate(`/payment-result?orderId=${encodeURIComponent(gatewayOrderId)}`);
      },
      modal: {
        ondismiss: async function () {
          if (!paymentHandled) {
            await apiFetch(`/api/payment/cancel/${encodeURIComponent(gatewayOrderId)}`, { method: 'POST' }).catch(() => {});
            showToast('Payment cancelled. You can try again.');
          }
          btn.disabled = false;
          btn.textContent = orig;
        }
      }
    });
    rzp.on('payment.failed', function (resp) {
      const reason = resp && resp.error && resp.error.description ? resp.error.description : 'Payment failed';
      showToast(reason);
      navigate(`/payment-result?orderId=${encodeURIComponent(gatewayOrderId)}`);
    });
    checkoutOpened = true;
    rzp.open();
  } catch (err) {
    checkoutOpened = false;
    showToast(err.message || 'Payment failed');
    if (gatewayOrderId) {
      await apiFetch(`/api/payment/cancel/${encodeURIComponent(gatewayOrderId)}`, { method: 'POST' }).catch(() => {});
    }
  } finally {
    if (!checkoutOpened) {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }
}

  useEffect(() => {


  }, []);

  return (
    <div className="page-recharge">

  <div className="page">
    <div className="scroll-container">
      
      <header className="rh">
        <div className="rh-deco"></div>
        <div className="rh-deco-2"></div>
        <div className="rh-top">
          <Link to="/home" className="back" aria-label="Go back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </Link>
          <h1>Recharge</h1>
        </div>
        <div className="amt" id="dispAmt">₹0</div>
        <div className="demo">SECURE RAZORPAY CHECKOUT</div>
      </header>

      
      <section className="rcard">
        <h2>Enter Amount</h2>
        <p>Select or enter your preferred recharge amount.</p>
        <div className="amtfield">
          <span className="cur">₹</span>
          <input type="number" id="amtInput" inputMode="numeric" min="150" max="50000" step="1" placeholder="0" onInput={(e) => syncAmt(e.currentTarget.value)} />
          <button type="button" className="clear" onClick={(e) => clearAmt()} aria-label="Clear amount">✕</button>
        </div>
        <div className="amtgrid">
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(285, e.currentTarget)}>₹285</button>
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(520, e.currentTarget)}>₹520</button>
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(720, e.currentTarget)}>₹720</button>
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(1000, e.currentTarget)}>₹1,000</button>
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(2000, e.currentTarget)}>₹2,000</button>
          <button type="button" className="amtbtn" onClick={(e) => pickAmt(4785, e.currentTarget)}>₹4,785</button>
        </div>
      </section>

      
      <section className="channel-card">
        <div className="sec-title">Payment Channel</div>
        <div className="channel-list">
          <button type="button" className="channel-item active" onClick={(e) => pickChannel(e.currentTarget)}>
            <div className="channel-ic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
            <div className="channel-info">
              <div className="channel-name">UPI Intent &amp; QR</div>
              <div className="channel-sub">UPI apps open on supported phones; desktop uses QR</div>
            </div>
            <div className="channel-radio"></div>
          </button>

          <button type="button" className="channel-item" onClick={(e) => pickChannel(e.currentTarget)}>
            <div className="channel-ic">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="channel-info">
              <div className="channel-name">Other payment methods</div>
              <div className="channel-sub">Cards, net banking &amp; wallets via Razorpay</div>
            </div>
            <div className="channel-radio"></div>
          </button>
        </div>
      </section>

      
      <div className="submit-wrap">
        <button type="button" className="submit-btn" onClick={(e) => submitRecharge()}>Proceed to Recharge</button>
      </div>

      
      <section className="rules-card">
        <h3>Recharge Instructions</h3>
        <ul className="rules-list">
          <li>Minimum single recharge amount is ₹150.</li>
          <li>Do not save old UPI IDs or QR codes for repeat payments.</li>
          <li>If balance does not update within 5 minutes, contact Support with your UTR number.</li>
        </ul>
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
