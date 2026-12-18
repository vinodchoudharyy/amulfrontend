import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Registration.css';

export default function RegistrationPage() {
  const navigate = useNavigate();
const currentModeRef = useRef('register');

function showToast(msg) {
  showToastById('toast', msg, 2200);
}

function switchMode(mode) {
  window.switchMode = switchMode;
  currentModeRef.current = mode;
  const isRegister = mode === 'register';

  document.getElementById('tabRegister').classList.toggle('active', isRegister);
  document.getElementById('tabRegister').setAttribute('aria-selected', String(isRegister));
  document.getElementById('tabLogin').classList.toggle('active', !isRegister);
  document.getElementById('tabLogin').setAttribute('aria-selected', String(!isRegister));

  document.getElementById('nameFieldGroup').style.display = isRegister ? 'flex' : 'none';
  document.getElementById('confirmFieldGroup').style.display = isRegister ? 'flex' : 'none';
  document.getElementById('refFieldGroup').style.display = isRegister ? 'flex' : 'none';

  document.getElementById('password').placeholder = isRegister ? 'Create New Password' : 'Enter Password';
  document.getElementById('submitLabel').textContent = isRegister ? 'Register Now' : 'Login Now';

  const bottomSwitch = document.getElementById('bottomSwitch');
  if (isRegister) {
    bottomSwitch.innerHTML = '<span class="dash-acc"></span><span>Already have an account? <a href="#login" onclick="switchMode(\'login\'); return false;">Login</a></span><span class="dash-acc"></span>';
  } else {
    bottomSwitch.innerHTML = '<span class="dash-acc"></span><span>New to Amul Ghee? <a href="#register" onclick="switchMode(\'register\'); return false;">Register</a></span><span class="dash-acc"></span>';
  }
}

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  const nextType = input.type === 'password' ? 'text' : 'password';
  input.type = nextType;
  btn.style.opacity = nextType === 'text' ? '1' : '0.75';
}

function clearRefCode() {
  const input = document.getElementById('refCode');
  input.value = '';
  input.focus();
}

function openTerms(e) {
  e.preventDefault();
  showToast('Amul Pure & Healthy Ghee — Terms & Conditions');
}

async function handleSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  const label = document.getElementById('submitLabel');
  const orig = label.textContent;
  btn.disabled = true;
  label.textContent = 'Please wait...';
  const name = document.getElementById('fullName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const refCode = document.getElementById('refCode') ? document.getElementById('refCode').value.trim() : '';
  const agreed = document.getElementById('agreeTerms').checked;

  if (currentModeRef.current === 'register' && name.length < 2) {
    showToast('Please enter your name');
    btn.disabled = false; label.textContent = orig; return;
  }
  if (!/^\d{10}$/.test(phone)) {
    showToast('Please enter a valid 10-digit phone number');
    btn.disabled = false; label.textContent = orig; return;
  }
  if (password.length < 8) {
    showToast('Password must be at least 8 characters');
    btn.disabled = false; label.textContent = orig; return;
  }
  if (currentModeRef.current === 'register' && password !== confirmPassword) {
    showToast('Passwords do not match');
    btn.disabled = false; label.textContent = orig; return;
  }
  if (!agreed) {
    showToast('Please accept Terms & Conditions');
    btn.disabled = false; label.textContent = orig; return;
  }
  try {
    let res, data;
    if (currentModeRef.current === 'register') {
      res = await fetch(API_BASE + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ fullName: name, mobileNumber: phone, password: password, confirmPassword: confirmPassword, acceptTerms: agreed, referralCode: refCode })
      });
    } else {
      res = await fetch(API_BASE + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ mobileNumber: phone, password: password })
      });
    }
    data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    showToast('Success');
    setTimeout(function () { navigate('/login'); }, 600);
  } catch (err) {
    showToast(err.message || 'Server error');
    btn.disabled = false; label.textContent = orig;
  }
}

  useEffect(() => {

window.switchMode = switchMode;

  }, []);

  return (
    <div className="page-registration">

  
  <img src="/image/25d288937c243e1fc3a6.png" alt="Amul Pure and Healthy Ghee Theme" className="theme-bg-img" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = '/image/25d288937c243e1fc3a6.png'; } else { e.currentTarget.style.display = 'none'; } }} />
  <div className="theme-scrim" aria-hidden="true"></div>

  <main className="theme-screen">
    <div className="auth-shell">
      <div className="top-seal">
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Amul Seal">
          <defs>
            <linearGradient id="sealGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF099" />
              <stop offset="50%" stopColor="#FFC719" />
              <stop offset="100%" stopColor="#CC7A00" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="45" fill="url(#sealGold)" stroke="#FFF8CC" strokeWidth="3" />
          <circle cx="50" cy="50" r="39" fill="none" stroke="#9C5600" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="50" y="57" textAnchor="middle" fill="#E60012" fontFamily="Playfair Display, Georgia, serif" fontStyle="italic" fontWeight="900" fontSize="23">Amul</text>
        </svg>
      </div>

      <section className="auth-card" aria-label="Registration Form">
        <div className="tabs" role="tablist">
          <button type="button" className="tab-btn" id="tabLogin" role="tab" aria-selected="false" onClick={(e) => switchMode('login')}>Login</button>
          <button type="button" className="tab-btn active" id="tabRegister" role="tab" aria-selected="true" onClick={(e) => switchMode('register')}>Register</button>
        </div>

        <form id="authForm" onSubmit={(e) => handleSubmit(e)} noValidate>
          <div className="form-stack">
            <div className="pill-field" id="nameFieldGroup">
              <span className="field-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#F2B818">
                  <circle cx="12" cy="8" r="4.2" />
                  <path d="M4.5 19.5c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6v1H4.5v-1z" />
                </svg>
              </span>
              <input type="text" id="fullName" placeholder="Enter Your Name" autoComplete="name" />
            </div>

            <div className="pill-field">
              <span className="field-icon">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="#F2B818">
                  <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.3 1.2.4 2.5.6 3.9.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.4.2 2.7.6 3.9.1.4 0 .8-.3 1.1l-2.2 1.8z" />
                </svg>
              </span>
              <span className="dial-code">+91</span>
              <input type="tel" id="phone" inputMode="numeric" maxLength="10" placeholder="Enter Phone Number" autoComplete="tel" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }} />
            </div>

            <div className="pill-field">
              <span className="field-icon">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="#F2B818">
                  <rect x="5" y="10" width="14" height="11" rx="3" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#F2B818" strokeWidth="2.4" />
                  <circle cx="12" cy="15.5" r="1.5" fill="#FFFDF5" />
                </svg>
              </span>
              <input type="password" id="password" placeholder="Create New Password" autoComplete="new-password" />
              <button type="button" className="eye-btn" onClick={(e) => togglePassword('password', e.currentTarget)} aria-label="Toggle password visibility">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#C89600" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>

            <div className="pill-field" id="confirmFieldGroup">
              <span className="field-icon">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="#F2B818">
                  <rect x="5" y="10" width="14" height="11" rx="3" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#F2B818" strokeWidth="2.4" />
                  <circle cx="12" cy="15.5" r="1.5" fill="#FFFDF5" />
                </svg>
              </span>
              <input type="password" id="confirmPassword" placeholder="Confirm New Password" autoComplete="new-password" />
              <button type="button" className="eye-btn" onClick={(e) => togglePassword('confirmPassword', e.currentTarget)} aria-label="Toggle confirm password visibility">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#C89600" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>

            <div className="pill-field" id="refFieldGroup">
              <span className="field-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#F2B818">
                  <circle cx="12" cy="8" r="4.2" />
                  <path d="M4.5 19.5c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6v1H4.5v-1z" />
                </svg>
              </span>
              <input type="text" id="refCode" className="code-input" value="RT663GG" placeholder="Referral Code" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.toUpperCase() }} />
              <button type="button" className="clear-btn" onClick={(e) => clearRefCode()} aria-label="Clear referral code">✕</button>
            </div>
          </div>

          <div className="terms-row">
            <label className="terms-check">
              <input type="checkbox" id="agreeTerms" defaultChecked />
              <span className="checkmark">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            </label>
            <label htmlFor="agreeTerms" className="terms-label">
              I have read <a href="#terms" onClick={(e) => openTerms(e)}>Terms &amp; Conditions</a>
            </label>
          </div>

          <button type="submit" className="cta-btn" id="submitBtn">
            <span className="cta-label" id="submitLabel">Register Now</span>
            <span className="cta-arrow" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="13 6 19 12 13 18" />
              </svg>
            </span>
          </button>

          <div className="bottom-link" id="bottomSwitch">
            <span className="dash-acc"></span>
            <span>Already have an account? <a href="#login" onClick={(e) => { e.preventDefault(); switchMode('login'); }}>Login</a></span>
            <span className="dash-acc"></span>
          </div>
        </form>
      </section>
    </div>
  </main>

  <div className="toast" id="toast" role="status" aria-live="polite"></div>

  

    </div>
  );
}
