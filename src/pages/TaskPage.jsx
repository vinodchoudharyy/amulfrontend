import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Task.css';

export default function TaskPage() {
  const navigate = useNavigate();

  useEffect(() => {

const prizes = ["200", "250", "300", "400", "200", "250", "300", "400"];
const segGroup = document.getElementById("wheel-segments");
const labelGroup = document.getElementById("wheel-labels");
const rotor = document.getElementById("wheel-rotor");
const centerBtn = document.getElementById("center-spin-btn");
const barBtn = document.getElementById("bar-spin-btn");
const spinsCountEl = document.getElementById("spins-count");
const hintEl = document.getElementById("task-hint");
const winModal = document.getElementById("win-modal");
const winPrizeText = document.getElementById("win-prize-text");
const winCloseBtn = document.getElementById("win-close-btn");
const planModal = document.getElementById("plan-required-modal");
const planModalClose = document.getElementById("plan-required-close");

const cx = 110, cy = 110, R = 108;
const sliceDeg = 360 / prizes.length;

// Build 8 wheel segments starting from top (-90deg)
prizes.forEach((amount, i) => {
  const startDeg = -90 + i * sliceDeg;
  const endDeg = startDeg + sliceDeg;
  const a0 = (startDeg * Math.PI) / 180;
  const a1 = (endDeg * Math.PI) / 180;

  const x0 = cx + R * Math.cos(a0);
  const y0 = cy + R * Math.sin(a0);
  const x1 = cx + R * Math.cos(a1);
  const y1 = cy + R * Math.sin(a1);

  const d = `M${cx},${cy} L${x0},${y0} A${R},${R} 0 0,1 ${x1},${y1} Z`;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", i % 2 === 0 ? "#FFFFFF" : "#E60012");
  path.setAttribute("stroke", "#FFD6DA");
  path.setAttribute("stroke-width", "1");
  segGroup.appendChild(path);

  const midDeg = startDeg + sliceDeg / 2;
  const midRad = (midDeg * Math.PI) / 180;
  const labelR = R * 0.65;
  const lx = cx + labelR * Math.cos(midRad);
  const ly = cy + labelR * Math.sin(midRad);

  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.setAttribute("x", lx);
  text.setAttribute("y", ly);
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("dominant-baseline", "middle");
  text.setAttribute("font-size", "12");
  text.setAttribute("font-weight", "800");
  text.setAttribute("fill", i % 2 === 0 ? "#6B000A" : "#FFFFFF");
  text.setAttribute("transform", `rotate(${midDeg + 90}, ${lx}, ${ly})`);
  text.textContent = "₹" + amount;
  labelGroup.appendChild(text);
});

let spinsLeft = 1;
let isSpinning = false;
let hasPurchasedPlan = false;
let currentRotation = 0;

function updateSpinUI() {
  spinsCountEl.textContent = spinsLeft;
  if (!hasPurchasedPlan) {
    barBtn.textContent = "Unlock Spin";
    barBtn.classList.add("is-empty");
    centerBtn.disabled = isSpinning;
    barBtn.disabled = isSpinning;
    hintEl.textContent = "Buy any plan first to unlock the daily spin";
    return;
  }

  if (spinsLeft <= 0) {
    barBtn.textContent = "No spins left";
    barBtn.classList.add("is-empty");
    hintEl.textContent = "Come back tomorrow for your free spin";
  } else {
    barBtn.textContent = "Spin Now";
    barBtn.classList.remove("is-empty");
    hintEl.textContent = "Tap SPIN GO to win up to ₹400 bonus points";
  }
  centerBtn.disabled = isSpinning || spinsLeft <= 0;
  barBtn.disabled = isSpinning || spinsLeft <= 0;
}

function showPlanRequired() {
  if (planModal) planModal.classList.add("show");
}

function hidePlanRequired() {
  if (planModal) planModal.classList.remove("show");
}

async function loadSpinState() {
  try {
    const res = await apiFetch('/api/spin/mine');
    if (res.status === 401) {
      spinsLeft = 0;
      hintEl.textContent = "Login and buy a plan to unlock your daily spin";
      updateSpinUI();
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    hasPurchasedPlan = Boolean(data.hasPurchasedPlan);
    spinsLeft = data.hasSpunToday ? 0 : 1;
    updateSpinUI();
  } catch (e) {}
}

async function triggerSpin() {
  if (isSpinning) return;
  if (!hasPurchasedPlan) {
    showPlanRequired();
    return;
  }
  if (spinsLeft <= 0) {
    hintEl.style.color = "#E60012";
    hintEl.textContent = "No spins left! Come back tomorrow for your free spin.";
    setTimeout(() => {
      hintEl.style.color = "";
      updateSpinUI();
      loadSpinState();
    }, 2000);
    return;
  }

  isSpinning = true;
  centerBtn.disabled = true;
  barBtn.disabled = true;
  hintEl.textContent = "Spinning...";

  let amount;
  try {
    const res = await apiFetch('/api/spin/go', { method: 'POST' });
    if (res.status === 401) {
      hasPurchasedPlan = false;
      spinsLeft = 0;
      isSpinning = false;
      updateSpinUI();
      hintEl.textContent = "Please login and buy a plan to unlock spins";
      setTimeout(() => navigate('/login'), 800);
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 403) {
      hasPurchasedPlan = false;
      updateSpinUI();
      hintEl.textContent = data.error || "Buy any plan first to unlock the daily spin";
      isSpinning = false;
      return;
    }
    if (!res.ok) throw new Error(data.error || 'Spin failed');
    amount = String(data.amount);
  } catch (err) {
    hintEl.textContent = err.message || 'Spin failed';
    isSpinning = false; centerBtn.disabled = false; barBtn.disabled = false;
    return;
  }

  spinsLeft = 0;
  updateSpinUI();

  const matches = prizes.map((p, i) => p === amount ? i : -1).filter(i => i >= 0);
  const winIndex = matches.length ? matches[Math.floor(Math.random() * matches.length)] : Math.floor(Math.random() * prizes.length);
  const segmentCenterOffset = winIndex * sliceDeg + sliceDeg / 2;
  const targetAngle = 360 - segmentCenterOffset;
  const extraSpins = 360 * 6;

  const remainder = currentRotation % 360;
  currentRotation += extraSpins + ((targetAngle - remainder + 360) % 360);

  rotor.style.transform = `rotate(${currentRotation}deg)`;

  setTimeout(() => {
    isSpinning = false;
    centerBtn.disabled = false;
    barBtn.disabled = false;
    winPrizeText.textContent = "₹" + amount;
    winModal.classList.add("show");
    updateSpinUI();
  }, 4300);
}

if (centerBtn) centerBtn.addEventListener("click", triggerSpin);
if (barBtn) barBtn.addEventListener("click", triggerSpin);
if (planModalClose) planModalClose.addEventListener("click", hidePlanRequired);
if (planModal) planModal.addEventListener("click", (e) => {
  if (e.target === planModal) hidePlanRequired();
});
if (winCloseBtn) winCloseBtn.addEventListener("click", () => winModal.classList.remove("show"));
if (winModal) winModal.addEventListener("click", (e) => {
  if (e.target === winModal) winModal.classList.remove("show");
});

updateSpinUI();
loadSpinState();

  }, []);

  return (
    <div className="page-task">


  <div className="page">
    
    <div className="task-header">
      <h1>Lucky Spin</h1>
      <div className="wheel-stage">
        
        <svg className="wheel-pointer" viewBox="0 0 28 32" fill="none">
          <path d="M14 31L2 8C0.8 5.2 2.8 2 5.9 2H22.1C25.2 2 27.2 5.2 26 8L14 31Z" fill="#FBC430" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>

        
        <div className="wheel-rim">
          <div className="wheel-rotor" id="wheel-rotor">
            <svg viewBox="0 0 220 220" id="wheel-svg">
              <g id="wheel-segments"></g>
              <g id="wheel-labels"></g>
            </svg>
          </div>
        </div>

        
        <button type="button" className="spin-go-btn" id="center-spin-btn" aria-label="Spin the wheel">
          <span>SPIN</span>
          <span>GO</span>
        </button>
      </div>
      <div className="task-deco"></div>
      <div className="task-deco-2"></div>
    </div>

    
    <div className="scroll-container">
      
      <div className="spins-card">
        <div className="spins-left">
          <div className="spins-coin">₹</div>
          <div>
            <div className="spins-num" id="spins-count">1</div>
            <div className="spins-lbl">Spins left</div>
          </div>
        </div>
        <button type="button" className="spin-action-btn" id="bar-spin-btn">Spin Now</button>
      </div>

      <div className="task-hint" id="task-hint">Tap SPIN GO to win up to ₹400 cash reward</div>

      
      <div className="task-section">
        <h2>How it works</h2>
        <div className="sub">Spin daily and win up to ₹400 cash reward</div>

        <div className="step">
          <div className="step-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span className="step-badge">1</span>
          </div>
          <div>
            <div className="step-title">Buy a plan</div>
            <div className="step-desc">Any active investment plan unlocks the daily spin</div>
          </div>
        </div>

        <div className="step">
          <div className="step-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            <span className="step-badge">2</span>
          </div>
          <div>
            <div className="step-title">Press SPIN once a day</div>
            <div className="step-desc">Get 1 free spin every single day</div>
          </div>
        </div>

        <div className="step">
          <div className="step-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
              <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
              <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
            </svg>
            <span className="step-badge">3</span>
          </div>
          <div>
            <div className="step-title">Cash lands in your wallet</div>
            <div className="step-desc">Winnings are added instantly and visible under Income.</div>
          </div>
        </div>

        <Link to="/home" className="explore-btn">Explore plans →</Link>
      </div>

      
      <div className="task-section">
        <h2>Reward segments</h2>
        <div className="sub">8 cash prizes on the wheel</div>
        <div className="reward-grid">
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹200</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹250</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹300</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹350</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹400</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹250</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹300</div>
          </div>
          <div className="reward-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
            </svg>
            <div className="reward-amt">₹200</div>
          </div>
        </div>
      </div>
    </div>

    
    <div className="win-modal" id="win-modal">
      <div className="win-box">
        <div className="win-badge">₹</div>
        <div className="win-title">Congratulations!</div>
        <div className="win-prize" id="win-prize-text">₹250</div>
        <div className="win-sub">Cash reward has been added to your wallet balance.</div>
        <button type="button" className="win-close" id="win-close-btn">Awesome</button>
      </div>
    </div>

    <div className="win-modal plan-required-modal" id="plan-required-modal" role="dialog" aria-modal="true" aria-labelledby="plan-required-title">
      <div className="win-box">
        <div className="win-badge">!</div>
        <div className="win-title" id="plan-required-title">Buy a plan to spin</div>
        <div className="win-sub">Purchase any plan first to unlock your free daily spin.</div>
        <Link to="/home" className="win-close plan-required-cta" onClick={() => hidePlanRequired()}>Explore Plans</Link>
        <button type="button" className="plan-required-dismiss" id="plan-required-close">Maybe later</button>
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
