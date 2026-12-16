import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Team.css';

export default function TeamPage() {
  const navigate = useNavigate();

  useEffect(() => {

// Expandable Team Level rows
document.querySelectorAll(".level-row").forEach((btn) => {
  btn.addEventListener("click", () => {
    btn.closest(".level-item").classList.toggle("is-open");
  });
});

// Invite Sheet Open/Close
const backdrop = document.getElementById("sheet-backdrop");
const sheet = document.getElementById("invite-sheet");
const closeBtn = document.getElementById("close-invite-btn");
const toast = document.getElementById("toast");

function toggleSheet(show) {
  if (backdrop) backdrop.classList.toggle("show", show);
  if (sheet) sheet.classList.toggle("show", show);
}

// openBtn now navigates to invite.html (Link in markup)
if (closeBtn) closeBtn.addEventListener("click", () => toggleSheet(false));
if (backdrop) backdrop.addEventListener("click", () => toggleSheet(false));

// Copy Referral Code / Link
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.getAttribute("data-copy"));
    if (!target) return;
    navigator.clipboard?.writeText(target.textContent.trim());
    if (toast) {
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 1800);
    }
  });
});

(async function loadTeamStats() {
  try {
    let res = await apiFetch('/api/auth/referral-stats');
    if (!res.ok) return;
    const s = await res.json();
    const t = s.totalByLevel || {};
    const fmt = v => 'Commission ₹' + Number(v || 0).toFixed(2);
    const e1 = document.getElementById('l1Comm'); if (e1) e1.textContent = fmt(t[1]);
    const e2 = document.getElementById('l2Comm'); if (e2) e2.textContent = fmt(t[2]);
    const e3 = document.getElementById('l3Comm'); if (e3) e3.textContent = fmt(t[3]);
    const m1 = document.getElementById('l1Members'); if (m1) m1.textContent = (s.level1Count || 0) + ' members';
    const m2 = document.getElementById('l2Members'); if (m2) m2.textContent = (s.level2Count || 0) + ' members';
    const m3 = document.getElementById('l3Members'); if (m3) m3.textContent = (s.level3Count || 0) + ' members';
  } catch (e) {}
})();

  }, []);

  return (
    <div className="page-team">


  <div className="page">
    
    <header className="team-header">
      <h1>My Team</h1>
      <div className="team-count">0</div>
      <div className="team-sub">Members across 3 levels</div>
      <div className="team-iconbox">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      </div>
      <div className="team-deco"></div>
      <div className="team-deco-2"></div>
    </header>

    
    <main className="scroll-container">
      
      <section className="team-stats" aria-label="Team Statistics">
        <div className="team-col">
          <div className="team-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12" />
              <polyline points="8 11 12 15 16 11" />
              <rect x="4" y="17" width="16" height="4" rx="1" />
            </svg>
          </div>
          <div className="team-val">₹0</div>
          <div className="team-lbl">Team recharge</div>
        </div>

        <div className="team-col">
          <div className="team-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 15V3" />
              <polyline points="8 7 12 3 16 7" />
              <rect x="4" y="17" width="16" height="4" rx="1" />
            </svg>
          </div>
          <div className="team-val">₹0</div>
          <div className="team-lbl">Team withdraw</div>
        </div>

        <div className="team-col">
          <div className="team-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
          </div>
          <div className="team-val">0</div>
          <div className="team-lbl">Team members</div>
        </div>
      </section>

      
      <section className="grow-banner">
        <div>
          <h3>Grow your team</h3>
          <p>Earn up to 10% on every plan your team buys.</p>
        </div>
        <Link to="/invite" className="invite-btn" id="open-invite-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          <span>Invite</span>
        </Link>
      </section>

      
      <section className="levels-card">
        <div className="levels-head">
          <h2>Team levels</h2>
          <span>Tap a level to see members</span>
        </div>

        
        <div className="level-item">
          <button type="button" className="level-row">
            <div className="level-badge"><span>Level</span><b>1</b></div>
            <div className="level-mid">
              <div className="m" id="l1Members">0 members</div>
              <div className="bar">
                <div className="bar-fill"></div>
              </div>
              <div className="sub">0 active</div>
            </div>
            <div className="level-right">
              <span className="comm-pill">10% commission</span>
              <div className="rc" id="l1Comm">Commission ₹0.00</div>
            </div>
            <div className="chev">›</div>
          </button>
          <div className="level-drawer">No Level 1 members yet. Share your invite link to get started.</div>
        </div>

        
        <div className="level-item">
          <button type="button" className="level-row">
            <div className="level-badge level-badge--l2"><span>Level</span><b>2</b></div>
            <div className="level-mid">
              <div className="m" id="l2Members">0 members</div>
              <div className="bar">
                <div className="bar-fill"></div>
              </div>
              <div className="sub">0 active</div>
            </div>
            <div className="level-right">
              <span className="comm-pill">3% commission</span>
              <div className="rc" id="l2Comm">Commission ₹0.00</div>
            </div>
            <div className="chev">›</div>
          </button>
          <div className="level-drawer">No Level 2 members yet.</div>
        </div>

        
        <div className="level-item">
          <button type="button" className="level-row">
            <div className="level-badge level-badge--l3"><span>Level</span><b>3</b></div>
            <div className="level-mid">
              <div className="m" id="l3Members">0 members</div>
              <div className="bar">
                <div className="bar-fill"></div>
              </div>
              <div className="sub">0 active</div>
            </div>
            <div className="level-right">
              <span className="comm-pill">1% commission</span>
              <div className="rc" id="l3Comm">Commission ₹0.00</div>
            </div>
            <div className="chev">›</div>
          </button>
          <div className="level-drawer">No Level 3 members yet.</div>
        </div>
      </section>

      
      <section className="act-card">
        <div className="act-ic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <div className="act-title">No team recharges yet</div>
        <div className="act-desc">When your Level 1 members recharge, it will show up here.</div>
      </section>
    </main>

    
    <div className="sheet-backdrop" id="sheet-backdrop"></div>
    <div className="invite-sheet" id="invite-sheet" role="dialog" aria-modal="true">
      <div className="sheet-grab"></div>
      <div className="sheet-head">
        <h3>Invite &amp; Earn Commission</h3>
        <button type="button" className="sheet-close" id="close-invite-btn" aria-label="Close">×</button>
      </div>
      <div className="ref-box">
        <div>
          <div className="ref-label">Invitation Code</div>
          <div className="ref-value" id="ref-code">KITKAT8824</div>
        </div>
        <button type="button" className="copy-pill" data-copy="ref-code">Copy Code</button>
      </div>
      <div className="ref-box">
        <div>
          <div className="ref-label">Invitation Link</div>
          <div className="ref-value" id="ref-link">https://kitkat.app/register?ref=KITKAT8824</div>
        </div>
        <button type="button" className="copy-pill" data-copy="ref-link">Copy Link</button>
      </div>
    </div>

    
    <div className="toast" id="toast">Copied to clipboard!</div>

    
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
      <Link to="/team" className="nav-item active">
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
