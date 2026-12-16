import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Invite.css';

export default function InvitePage() {
  const navigate = useNavigate();
function showToast(msg) {
  showToastById('toast', msg, 2000);
}

function copyRef() {
  const link = document.getElementById('refLink').textContent.trim();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).catch(() => { });
  }
  const label = document.getElementById('copyText');
  label.textContent = 'Copied';
  showToast('Referral link copied');
  setTimeout(() => { label.textContent = 'Copy'; }, 1800);
}

function shareInvite(platform) {
  const link = encodeURIComponent(document.getElementById('refLink').textContent.trim());
  const text = encodeURIComponent('Join Amul Ghee using my referral link: ');
  const urls = {
    whatsapp: `https://wa.me/?text=${text}${link}`,
    telegram: `https://t.me/share/url?url=${link}&text=${text}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
    twitter: `https://twitter.com/intent/tweet?text=${text}&url=${link}`
  };

  if (urls[platform]) {
    window.open(urls[platform], '_blank', 'noopener,noreferrer');
  } else if (navigator.share) {
    navigator.share({
      title: 'Invite & Earn - Amul Ghee',
      text: 'Join Amul Ghee using my referral link:',
      url: document.getElementById('refLink').textContent.trim()
    }).catch(() => { });
  } else {
    copyRef();
  }
}

  useEffect(() => {


  }, []);

  return (
    <div className="page-invite">

  <div className="page">
    
    <header className="topbar">
      <button type="button" className="top-btn" onClick={() => window.history.back()} aria-label="Back">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <h1>Invite &amp; Earn</h1>
      <button type="button" className="top-btn" onClick={(e) => shareInvite('more')} aria-label="Share">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      </button>
    </header>

    <div className="scroll-container">
      
      <section className="hero-card">
        <div className="hero-artwork">
          <img src="/image/17f39d4215a18ce1eef8.jpg" alt="Amul Ghee Invite Theme" />
          <svg viewBox="0 0 440 200" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF1A2E" />
                <stop offset="55%" stopColor="#D40010" />
                <stop offset="100%" stopColor="#7A000B" />
              </linearGradient>
              <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE670" />
                <stop offset="60%" stopColor="#FFC414" />
                <stop offset="100%" stopColor="#D88400" />
              </linearGradient>
              <linearGradient id="gheePool" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFB800" />
                <stop offset="50%" stopColor="#FFE052" />
                <stop offset="100%" stopColor="#E59200" />
              </linearGradient>
            </defs>

            
            <rect width="440" height="200" fill="url(#bgGrad)" />
            <circle cx="70" cy="40" r="95" fill="#FFD02F" opacity="0.16" />
            <circle cx="385" cy="55" r="80" fill="#FFFFFF" opacity="0.1" />

            
            <path d="M0 156 Q110 132 220 156 T440 152 L440 200 L0 200 Z" fill="url(#gheePool)" opacity="0.92" />
            <path d="M0 168 Q125 148 250 170 T440 165 L440 200 L0 200 Z" fill="#FFD02F" />

            
            <g transform="translate(18, 18)">
              
              <rect x="0" y="0" width="94" height="40" rx="10" fill="#FFFDF5" stroke="#FFD02F" strokeWidth="2.5" />
              <text x="47" y="18" textAnchor="middle" fill="#E60012" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="800">Amul</text>
              <text x="47" y="32" textAnchor="middle" fill="#6B000A" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10" fontWeight="800" letterSpacing="1.2">PURE GHEE</text>

              
              <g transform="translate(8, 52)">
                <rect x="6" y="14" width="66" height="72" rx="10" fill="url(#goldGrad)" stroke="#FFF3B0" strokeWidth="2" />
                <rect x="2" y="6" width="74" height="12" rx="5" fill="#FFE670" stroke="#B86B00" strokeWidth="1.5" />
                <rect x="13" y="30" width="52" height="38" rx="6" fill="#FFFDF7" />
                <text x="39" y="47" textAnchor="middle" fill="#E60012" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="800">Amul</text>
                <text x="39" y="60" textAnchor="middle" fill="#7A000B" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="8.5" fontWeight="800">COW GHEE</text>
              </g>
            </g>

            
            <text x="235" y="66" textAnchor="middle" fill="#FFFFFF" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="27" fontWeight="800" letterSpacing="-0.4">Share &amp;</text>
            <text x="235" y="98" textAnchor="middle" fill="#FFE24A" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="31" fontWeight="800" letterSpacing="-0.5">Invite</text>
            <rect x="166" y="110" width="138" height="24" rx="12" fill="rgba(107,0,10,0.42)" />
            <text x="235" y="126" textAnchor="middle" fill="#FFF7CC" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10.5" fontWeight="700">Amul Ghee Referral Rewards</text>

            
            <g transform="translate(322, 22)">
              <circle cx="52" cy="48" r="24" fill="#FFD02F" opacity="0.25" />
              <circle cx="52" cy="48" r="17" fill="#FFFFFF" />
              
              <circle cx="56" cy="42" r="3" fill="#E60012" />
              <circle cx="46" cy="48" r="3" fill="#E60012" />
              <circle cx="56" cy="54" r="3" fill="#E60012" />
              <line x1="48.5" y1="46.5" x2="53.5" y2="43.5" stroke="#E60012" strokeWidth="1.8" />
              <line x1="48.5" y1="49.5" x2="53.5" y2="52.5" stroke="#E60012" strokeWidth="1.8" />

              
              <circle cx="16" cy="20" r="11" fill="#FFE4E6" stroke="#fff" strokeWidth="2" />
              <circle cx="16" cy="18" r="4" fill="#6B000A" />
              <path d="M10 27 Q16 22 22 27" fill="#6B000A" />

              <circle cx="88" cy="24" r="11" fill="#FFF3B0" stroke="#fff" strokeWidth="2" />
              <circle cx="88" cy="22" r="4" fill="#A80010" />
              <path d="M82 31 Q88 26 94 31" fill="#A80010" />

              <circle cx="84" cy="84" r="11" fill="#FFE4E6" stroke="#fff" strokeWidth="2" />
              <circle cx="84" cy="82" r="4" fill="#6B000A" />
              <path d="M78 91 Q84 86 90 91" fill="#6B000A" />
            </g>
          </svg>
        </div>
      </section>

      
      <section className="ref-card">
        <div className="ref-head">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          <span>Your referral link</span>
        </div>

        <div className="ref-box">
          <span className="ref-url" id="refLink">https://amul-ghee.example.in/pages/register/?ref=AMUL7469</span>
          <button type="button" className="copy-btn" onClick={(e) => copyRef()}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span id="copyText">Copy</span>
          </button>
        </div>

        <div className="share-divider">Share via</div>

        <div className="share-row">
          <button type="button" className="share-item" onClick={(e) => shareInvite('whatsapp')}>
            <span className="share-ic wa">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.66 15L2 22l5.16-1.35A10 10 0 1 0 12 2zm4.8 14.1c-.2.56-1.15 1.07-1.6 1.14-.42.06-.96.09-1.55-.1-.36-.12-.82-.27-1.4-.52-2.46-1.06-4.07-3.56-4.19-3.73-.12-.17-1-1.33-1-2.54s.63-1.8.86-2.05c.22-.25.49-.31.65-.31h.47c.15 0 .35-.05.55.42.2.48.68 1.66.74 1.78.06.12.1.26.02.42-.08.16-.12.26-.24.4-.12.14-.25.31-.36.42-.12.12-.24.25-.1.49.14.24.61 1.01 1.31 1.63.9.8 1.66 1.05 1.9 1.17.24.12.38.1.52-.06.14-.16.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.58-.14 1.14z" />
              </svg>
            </span>
            <span className="share-lbl">WhatsApp</span>
          </button>

          <button type="button" className="share-item" onClick={(e) => shareInvite('telegram')}>
            <span className="share-ic tg">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21.5 4.2L2.8 11.4c-1.2.5-1.2 1.2-.2 1.5l4.8 1.5 11.1-7c.5-.3 1-.1.6.2l-9 8.1-.3 4.9c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5z" />
              </svg>
            </span>
            <span className="share-lbl">Telegram</span>
          </button>

          <button type="button" className="share-item" onClick={(e) => shareInvite('facebook')}>
            <span className="share-ic fb">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
              </svg>
            </span>
            <span className="share-lbl">Facebook</span>
          </button>

          <button type="button" className="share-item" onClick={(e) => shareInvite('twitter')}>
            <span className="share-ic tw">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </span>
            <span className="share-lbl">Twitter</span>
          </button>

          <button type="button" className="share-item" onClick={(e) => shareInvite('more')}>
            <span className="share-ic more">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="6" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="18" cy="12" r="2" />
              </svg>
            </span>
            <span className="share-lbl">More</span>
          </button>
        </div>
      </section>

      
      <div className="sec-row">
        <h2>Commission levels</h2>
        <span className="meta">3 levels deep</span>
      </div>

      <section className="comm-grid">
        <div className="comm-card lv1">
          <div className="comm-top">LV 1</div>
          <div className="comm-pct">10%</div>
          <div className="comm-lbl">Commission</div>
          <div className="comm-sub">Direct joins</div>
        </div>
        <div className="comm-card lv2">
          <div className="comm-top">LV 2</div>
          <div className="comm-pct">3%</div>
          <div className="comm-lbl">Commission</div>
          <div className="comm-sub">Invited by Level 1</div>
        </div>
        <div className="comm-card lv3">
          <div className="comm-top">LV 3</div>
          <div className="comm-pct">1%</div>
          <div className="comm-lbl">Commission</div>
          <div className="comm-sub">Invited by Level 2</div>
        </div>
      </section>

      
      <div className="sec-row">
        <h2>How it works</h2>
      </div>

      <section className="steps-card">
        <div className="step-item">
          <div className="step-num">1</div>
          <div className="step-body">
            <div className="step-title">Share your link</div>
            <div className="step-desc">Send it on WhatsApp, Telegram or anywhere you like.</div>
          </div>
        </div>
        <div className="step-item">
          <div className="step-num">2</div>
          <div className="step-body">
            <div className="step-title">They register and buy a plan</div>
            <div className="step-desc">Your friend signs up through your link and activates a plan.</div>
          </div>
        </div>
        <div className="step-item">
          <div className="step-num">3</div>
          <div className="step-body">
            <div className="step-title">You earn commission</div>
            <div className="step-desc">Your share is credited to your wallet across all three levels.</div>
          </div>
        </div>
      </section>
    </div>

    <div className="toast" id="toast"></div>
  </div>

  

    </div>
  );
}
