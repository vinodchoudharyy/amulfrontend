import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Login.css';

export default function LoginPage() {
  const navigate = useNavigate();
const activeTabRef = useRef('login');

function showToast(msg) {
  showToastById('toast', msg, 2200);
}

function switchTab(tab) {
  window.switchTab = switchTab;
  activeTabRef.current = tab;
  const isLogin = tab === 'login';

  document.getElementById('tabLogin').classList.toggle('active', isLogin);
  document.getElementById('tabLogin').setAttribute('aria-selected', String(isLogin));
  document.getElementById('tabRegister').classList.toggle('active', !isLogin);
  document.getElementById('tabRegister').setAttribute('aria-selected', String(!isLogin));

  document.getElementById('submitLabel').textContent = isLogin ? 'Login Now' : 'Register Now';
  document.getElementById('footerSwitch').innerHTML = isLogin
    ? '<span class="square-dot" aria-hidden="true"></span><span>Don\'t have an account? <a href="#register" onclick="switchTab(\'register\'); return false;">Register</a></span><span class="square-dot" aria-hidden="true"></span>'
    : '<span class="square-dot" aria-hidden="true"></span><span>Already have an account? <a href="#login" onclick="switchTab(\'login\'); return false;">Login</a></span><span class="square-dot" aria-hidden="true"></span>';
}

function togglePasswordVisibility(btn) {
  const input = document.getElementById('passwordInput');
  const nextType = input.type === 'password' ? 'text' : 'password';
  input.type = nextType;
  btn.style.opacity = nextType === 'text' ? '1' : '0.75';
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('nameInput').value.trim();
  const phone = document.getElementById('phoneInput').value.replace(/\D/g, '');
  const password = document.getElementById('passwordInput').value;

  if (name.length < 2) {
    showToast('Please enter your name');
    return;
  }
  if (phone.length < 10) {
    showToast('Please enter a valid 10-digit phone number');
    return;
  }
  if (!password || password.length < 4) {
    showToast('Please enter your password');
    return;
  }
  if (activeTabRef.current !== 'login') {
    showToast('Please complete registration on Register page');
    setTimeout(function () { navigate('/registration'); }, 500);
    return;
  }
  try {
    const res = await fetch(API_BASE + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ fullName: name, mobileNumber: phone, password: password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Login failed');
    showToast('Login successful');
    setTimeout(function () { navigate('/home'); }, 600);
  } catch (err) {
    showToast(err.message || 'Login failed');
  }
}

  useEffect(() => {

window.switchTab = switchTab;

  }, []);

  return (
    <div className="page-login">

  
  <img src="/image/25d288937c243e1fc3a6.png" alt="Amul Pure and Healthy Ghee Countryside Theme" className="theme-bg-img" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = '/image/25d288937c243e1fc3a6.png'; } else { e.currentTarget.style.display = 'none'; } }} />
  <div className="theme-scrim" aria-hidden="true"></div>

  <main className="theme-screen">
    <div className="auth-shell">
      <section className="auth-card" aria-label="Login Form">
        <div className="tabs" role="tablist">
          <button type="button" className="tab-btn active" id="tabLogin" role="tab" aria-selected="true" onClick={(e) => switchTab('login')}>Login</button>
          <button type="button" className="tab-btn" id="tabRegister" role="tab" aria-selected="false" onClick={(e) => switchTab('register')}>Register</button>
        </div>

        <form id="loginForm" onSubmit={(e) => handleLoginSubmit(e)} noValidate>
          <div className="form-stack">
            <div className="pill-field">
              <span className="badge-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H5v-.5z" />
                </svg>
              </span>
              <input type="text" id="nameInput" placeholder="Enter Your Name" autoComplete="name" />
            </div>
            <div className="pill-field">
              <span className="badge-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H5v-.5z" />
                </svg>
              </span>
              <input type="text" id="phoneInput" inputMode="numeric" placeholder="Enter Phone Number" autoComplete="tel" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/[^\d+ ]/g, '') }} />
            </div>

            <div className="pill-field">
              <span className="badge-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="5" y="10" width="14" height="11" rx="2.5" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              </span>
              <input type="password" id="passwordInput" placeholder="Enter your password" autoComplete="current-password" />
              <button type="button" className="eye-btn" onClick={(e) => togglePasswordVisibility(e.currentTarget)} aria-label="Show or hide password">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <button type="submit" className="login-btn" id="submitBtn">
            <span className="login-label" id="submitLabel">Login Now</span>
            <span className="login-arrow" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="13 6 19 12 13 18" />
              </svg>
            </span>
          </button>

          <div className="footer-switch" id="footerSwitch">
            <span className="square-dot" aria-hidden="true"></span>
            <span>Don't have an account? <a href="#register" onClick={(e) => { e.preventDefault(); switchTab('register'); }}>Register</a></span>
            <span className="square-dot" aria-hidden="true"></span>
          </div>
        </form>
      </section>
    </div>
  </main>

  <div className="toast" id="toast" role="status" aria-live="polite"></div>

  

    </div>
  );
}
