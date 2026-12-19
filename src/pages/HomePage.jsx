import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, showToastById, loadRazorpay, API_BASE } from '../lib/api.js';
import '../styles/Home.css';

export default function HomePage() {
  const navigate = useNavigate();
const selectedProductIdRef = useRef(null);
const hasSpecialOfferRef = useRef(false);
const userBalanceRef = useRef(0);
const catalogReadyRef = useRef(false);
let hideTimer = null;

function showToast(message, time) {
  const toast = document.getElementById('gToast');
  if (!toast) return;
  time = (typeof time === 'number' && time > 0) ? time : 3;
  clearTimeout(hideTimer);
  document.getElementById('gToastMsg').textContent = message;
  void toast.offsetWidth;
  toast.classList.add('show');
  hideTimer = setTimeout(function () { toast.classList.remove('show'); }, time * 1000);
}

function hideToast() {
  const t = document.getElementById('gToast');
  if (!t) return;
  clearTimeout(hideTimer);
  t.classList.remove('show');
}

function closeWelcome() {
  const popup = document.getElementById("welcomePopup");
  if (popup) popup.style.display = "none";
}

function isSpecialOfferName(name) {
  if (!name) return false;
  const n = name.toLowerCase();
  return n.indexOf('special offer') !== -1 || n.indexOf('offer plan') !== -1;
}

function openBuy(btn) {
  if (!catalogReadyRef.current || !btn.getAttribute('data-db-product-id')) {
    showToast('Product details are still loading. Please try again.', 4);
    return;
  }
  const planName = btn.getAttribute("data-name") || '';

  if (!hasSpecialOfferRef.current
    && !isSpecialOfferName(planName)
    && userBalanceRef.current > 0) {
    showToast('Please purchase the Offer Plan (₹10) first before buying any other plan.', 4);
    return;
  }

  selectedProductIdRef.current = btn.getAttribute("data-db-product-id");
  document.getElementById("cfName").textContent = planName;
  document.getElementById("cfAmt").textContent = btn.getAttribute("data-price");
  document.getElementById("cfDaily").textContent = btn.getAttribute("data-daily");
  document.getElementById("cfDays").textContent = btn.getAttribute("data-days");
  const image = btn.getAttribute("data-image");
  const imgEl = document.getElementById("cfImg");
  if (image) { imgEl.style.backgroundImage = "url('" + image + "')"; imgEl.textContent = ''; }
  else { imgEl.style.backgroundImage = ''; imgEl.style.background = 'linear-gradient(135deg,#FF6B7D,#E60012,#A80010)'; imgEl.textContent = '🍫'; }
  document.getElementById("confirmOv").classList.add("show");
  document.getElementById("confirmCard").classList.add("show");
}

function closeBuy() {
  document.getElementById("confirmCard").classList.remove("show");
  document.getElementById("confirmOv").classList.remove("show");
  selectedProductIdRef.current = null;
}

function openService() {
  document.getElementById("svcOv").classList.add("show");
  document.getElementById("svcSheet").classList.add("show");
}

function closeService() {
  document.getElementById("svcOv").classList.remove("show");
  document.getElementById("svcSheet").classList.remove("show");
}

async function purchaseProduct() {
  if (!selectedProductIdRef.current) return;
  document.getElementById("gLoader").classList.add("show");
  const pid = selectedProductIdRef.current;
  let gatewayOrderId;
  try {
    const res = await apiFetch('/api/payment/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'product', productId: pid, quantity: 1 })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      document.getElementById("gLoader").classList.remove("show");
      closeBuy();
      showToast('Please login to purchase.');
      setTimeout(() => navigate('/login'), 700);
      return;
    }
    if (!res.ok) throw new Error(data.error || 'Unable to create payment order');
    gatewayOrderId = data.razorpayOrderId;
    await loadRazorpay();
    document.getElementById("gLoader").classList.remove("show");
    closeBuy();

    let paymentHandled = false;
    const checkout = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      order_id: gatewayOrderId,
      name: 'Amul Ghee',
      description: data.productName,
      method: { upi: true, card: true, netbanking: true, wallet: true },
      theme: { color: '#E60012' },
      handler: async response => {
        paymentHandled = true;
        try {
          const verifyResponse = await apiFetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response)
          });
          if (!verifyResponse.ok && verifyResponse.status !== 202) {
            const result = await verifyResponse.json().catch(() => ({}));
            throw new Error(result.error || 'Payment verification failed');
          }
        } catch (error) {
          showToast(error.message || 'Checking payment status…', 4);
        }
        navigate(`/payment-result?orderId=${encodeURIComponent(gatewayOrderId)}`);
      },
      modal: {
        ondismiss: async () => {
          if (paymentHandled) return;
          await apiFetch(`/api/payment/cancel/${encodeURIComponent(gatewayOrderId)}`, { method: 'POST' }).catch(() => {});
          showToast('Payment cancelled. You can try again.', 4);
        }
      }
    });
    checkout.on('payment.failed', response => {
      const message = response?.error?.description || 'Payment failed. Please try again.';
      showToast(message, 4);
      navigate(`/payment-result?orderId=${encodeURIComponent(gatewayOrderId)}`);
    });
    checkout.open();
  } catch (err) {
    document.getElementById("gLoader").classList.remove("show");
    if (gatewayOrderId) {
      await apiFetch(`/api/payment/cancel/${encodeURIComponent(gatewayOrderId)}`, { method: 'POST' }).catch(() => {});
    }
    showToast(err.message || 'Unable to start payment. Please try again.', 4);
  }
}

async function loadProductCatalog() {
  const response = await apiFetch('/api/products');
  if (!response.ok) throw new Error('Unable to load current product prices.');
  const products = await response.json();
  const byCatalogId = new Map(products.map(product => [String(product.catalogId), product]));
  const formatPrice = value => '₹' + Number(value).toLocaleString('en-IN');

  document.querySelectorAll('.buyBtn').forEach(button => {
    const product = byCatalogId.get(button.getAttribute('data-product-id'));
    if (!product || !product.isActive) {
      button.disabled = true;
      return;
    }
    const isOfferPlan = button.getAttribute('data-product-id') === '27';
    const displayPrice = isOfferPlan ? 10 : product.price;
    button.setAttribute('data-db-product-id', product._id);
    button.setAttribute('data-name', product.name);
    button.setAttribute('data-price', formatPrice(displayPrice));
    const card = button.closest('.product');
    const title = card?.querySelector('.p-title');
    const price = card?.querySelector('.p-row--price .p-val');
    if (title) title.textContent = product.name;
    if (price) price.textContent = formatPrice(displayPrice);
    if (isOfferPlan) {
      const rows = card?.querySelectorAll('.p-row');
      if (rows?.[1]) rows[1].querySelector('.p-val').textContent = '₹15';
      if (rows?.[2]) rows[2].querySelector('.p-val').textContent = '₹30';
      button.setAttribute('data-daily', '₹15');
      button.setAttribute('data-total', '₹30');
    }
    button.disabled = false;
  });
  catalogReadyRef.current = true;
}

  useEffect(() => {

const popup = document.getElementById("welcomePopup");
if (popup) popup.style.display = "";
document.querySelectorAll('.buyBtn').forEach(button => { button.disabled = true; });
loadProductCatalog().catch(error => showToast(error.message || 'Unable to load products.', 4));

const RIPPLE = ".quick-item, .p-buy, .banner-nav, .cf-yes, .cf-no, .svc-item, .svc-go, .pop-cta, .nav-item, .product, .product-tab";
const LIGHT = ".p-buy, .cf-yes, .pop-cta, .banner-nav";
const onPointerDown = function (event) {
  const target = event.target.closest(RIPPLE);
  if (!target || target.classList.contains("soon") || target.disabled) return;
  const box = target.getBoundingClientRect();
  const size = Math.max(box.width, box.height);
  const style = getComputedStyle(target);
  if (style.position === "static") target.style.position = "relative";
  if (style.overflow !== "hidden") target.style.overflow = "hidden";
  const ripple = document.createElement("span");
  ripple.className = "rp" + (target.matches(LIGHT) ? " light" : "");
  ripple.style.width = ripple.style.height = size + "px";
  ripple.style.left = (event.clientX - box.left - size / 2) + "px";
  ripple.style.top = (event.clientY - box.top - size / 2) + "px";
  target.appendChild(ripple);
  setTimeout(function () { ripple.remove(); }, 560);
  target.classList.add("tap-press");
  setTimeout(function () { target.classList.remove("tap-press"); }, 130);
};
document.addEventListener("pointerdown", onPointerDown, { passive: true });

document.querySelectorAll(".buyBtn").forEach(function (btn) {
  btn.addEventListener("click", function () { openBuy(btn); });
});
const bsConfirmEl = document.getElementById("bsConfirm");
if (bsConfirmEl) bsConfirmEl.addEventListener("click", purchaseProduct);

return () => {
  document.removeEventListener("pointerdown", onPointerDown);
  clearTimeout(hideTimer);
};

  }, []);

  return (
    <div className="page-home">

    <div className="pop-ov" id="welcomePopup" style={{display: "none"}}>
        <div className="pop-card">
            <button className="pop-x" onClick={(e) => closeWelcome()} aria-label="Close">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fill="currentColor" d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2s10 4.477 10 10" opacity=".5" />
                    <path fill="currentColor" d="M8.97 8.97a.75.75 0 0 1 1.06 0L12 10.94l1.97-1.97a.75.75 0 1 1 1.06 1.06L13.06 12l1.97 1.97a.75.75 0 0 1-1.06 1.06L12 13.06l-1.97 1.97a.75.75 0 0 1-1.06-1.06L10.94 12l-1.97-1.97a.75.75 0 0 1 0-1.06" />
                </svg>
            </button>
            <div className="pop-top">
                <div className="pop-logo"><img src="https://www.bbassets.com/media/uploads/p/xl/40050536_6-amul-ghee.jpghttps://www.bbassets.com/media/uploads/p/xl/40050536_6-amul-ghee.jpg" alt="" /></div>
                <div className="pop-title">Welcome To AmulGhee</div>
                <span className="pop-uline"></span>
            </div>
            <div className="wp-grid">
                <div className="wp-tile"><span>Min deposit</span><b>₹250.00</b></div>
                <div className="wp-tile"><span>Min withdraw</span><b>₹120.00</b></div>
            </div>
            <div className="wp-comm">
                <div className="wp-comm__t">Invite commission</div>
                <div className="wp-comm__row">
                    <div className="wp-lv"><span>Level 1</span><b>40%</b></div>
                    <div className="wp-lv"><span>Level 2</span><b>3%</b></div>
                    <div className="wp-lv"><span>Level 3</span><b>1%</b></div>
                </div>
            </div>
            <div className="pop-cta-row">
                <a href="https://t.me/amulGhee" target="_blank" rel="noopener" className="pop-cta pop-cta--sup" onClick={(e) => closeWelcome()}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path fill="currentColor" fillRule="evenodd" d="M10.4036 22.4797L10.6787 22.015C11.1195 21.2703 11.3399 20.8979 11.691 20.6902C12.0422 20.4825 12.5001 20.4678 13.4161 20.4385C14.275 20.4111 14.8523 20.3361 15.3458 20.1317C16.385 19.7012 17.2106 18.8756 17.641 17.8365C17.9639 17.0571 17.9639 16.0691 17.9639 14.093V13.2448C17.9639 10.4683 17.9639 9.08006 17.3389 8.06023C16.9892 7.48958 16.5094 7.0098 15.9388 6.66011C14.919 6.03516 13.5307 6.03516 10.7542 6.03516H8.20964C5.43314 6.03516 4.04489 6.03516 3.02507 6.66011C2.45442 7.0098 1.97464 7.48958 1.62495 8.06023C1 9.08006 1 10.4683 1 13.2448V14.093C1 16.0691 1 17.0571 1.32282 17.8365C1.75326 18.8756 2.57886 19.7012 3.61802 20.1317C4.11158 20.3361 4.68882 20.4111 5.5477 20.4385C6.46368 20.4678 6.92167 20.4825 7.27278 20.6902C7.6239 20.8979 7.84431 21.2703 8.28514 22.015L8.5602 22.4797C8.97002 23.1721 9.9938 23.1721 10.4036 22.4797Z" clipRule="evenodd" />
                        <path fill="currentColor" opacity=".55" d="M15.486 1C16.7529 0.999992 17.7603 0.999986 18.5683 1.07681C19.3967 1.15558 20.0972 1.32069 20.7212 1.70307C21.3632 2.09648 21.9029 2.63623 22.2963 3.27821C22.6787 3.90219 22.8438 4.60265 22.9226 5.43112C22.9994 6.23907 22.9994 7.24658 22.9994 8.51343V9.37869C22.9994 10.2803 22.9994 10.9975 22.9597 11.579C22.9191 12.174 22.8344 12.6848 22.6362 13.1632C22.152 14.3323 21.2232 15.2611 20.0541 15.7453L19.966 15.7804H17.9477C17.9639 15.416 17.9639 14.8217 17.9639 14.093V13.2448C17.9639 10.4683 17.9639 9.08006 17.3389 8.06023C16.9892 7.48958 16.5094 7.0098 15.9388 6.66011C14.919 6.03516 13.5307 6.03516 10.7542 6.03516H8.20964C7.22423 6.03516 6.41369 6.03516 5.73242 6.06309V4.4127C5.86255 4.0169 5.95202 3.75751 6.20848 3.27821C6.60188 2.63623 7.14163 2.09648 7.78361 1.70307C8.40759 1.32069 9.10805 1.15558 9.93651 1.07681C10.7445 0.999986 11.7519 0.999992 13.0188 1H15.486Z" />
                    </svg>
                    <span>Support</span>
                </a>
                <a href="https://t.me/amulGhee" target="_blank" rel="noopener" className="pop-cta" onClick={(e) => closeWelcome()}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path fill="currentColor" fillRule="evenodd" d="M5.796 18.204L21.512 2.488c-.988-.989-2.86-.364-6.606.884l-9.331 3.11c-2.082.694-3.123 1.041-3.439 1.804q-.112.271-.133.564c-.059.824.717 1.6 2.269 3.151l.283.283c.254.254.382.382.478.523c.19.28.297.607.31.945c.008.171-.019.35-.072.705c-.196 1.304-.294 1.956-.179 2.458c.114.495.362.938.704 1.289" clipRule="evenodd" />
                        <path fill="currentColor" d="m17.498 18.486l3.13-9.392c1.25-3.745 1.873-5.617.885-6.606L5.797 18.204c.348.356.794.617 1.296.74c.5.122 1.153.033 2.46-.144l.071-.01c.369-.05.553-.075.73-.064c.32.02.63.124.898.303c.147.099.278.23.541.493l.251.251c1.51 1.51 2.266 2.265 3.067 2.226c.22-.01.438-.062.64-.151c.734-.323 1.072-1.336 1.747-3.362" opacity=".5" />
                    </svg>
                    <span>Telegram</span>
                </a>
            </div>
        </div>
    </div>
    <div className="page">
        <div className="scroll-container" id="scrollContainer">
            <div className="banner">
                <div className="banner-track" id="bannerTrack">

                    <div className="banner-slide" style={{backgroundImage: "url('/image/2A40133C-EDE6-4E79-8B52-C33850A9968E.png')", backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center"}}>
                    </div>
                    <button type="button" className="banner-nav banner-nav--prev" id="bannerPrev" aria-label="Previous"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path fill="currentColor" d="M11.596 8.303L8.165 11.63a.5.5 0 0 0 0 .74l6.63 6.43c.414.401 1.205.158 1.205-.37v-5.723z" />
                            <path fill="currentColor" d="M16 11.293V5.57c0-.528-.791-.771-1.205-.37l-2.482 2.406z" opacity=".5" />
                        </svg></button>
                    <button type="button" className="banner-nav banner-nav--next" id="bannerNext" aria-label="Next"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path fill="currentColor" d="m12.404 8.303l3.431 3.327c.22.213.22.527 0 .74l-6.63 6.43C8.79 19.201 8 18.958 8 18.43v-5.723z" />
                            <path fill="currentColor" d="M8 11.293V5.57c0-.528.79-.771 1.205-.37l2.481 2.406z" opacity=".5" />
                        </svg></button>
                    <div className="banner-dots" id="bannerDots"><span className="banner-dot active"></span></div>
                </div>
                <div className="quick">
                    <Link to="/recharge" className="quick-item"><span className="quick-ic"><svg width="64px" height="64px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4.8916 9.61431C4.8916 9.21193 5.21525 8.88574 5.61449 8.88574H9.46991C9.86916 8.88574 10.1928 9.21193 10.1928 9.61431C10.1928 10.0167 9.86916 10.3429 9.46991 10.3429H5.61449C5.21525 10.3429 4.8916 10.0167 4.8916 9.61431Z" fill="#E60012" />
                                <path fillRule="evenodd" clipRule="evenodd" d="M21.1884 10.0038C21.1262 9.99995 21.0584 9.99998 20.9881 10L20.9706 10H18.2149C15.9435 10 14 11.7361 14 14C14 16.2639 15.9435 18 18.2149 18H20.9706L20.9881 18C21.0584 18 21.1262 18 21.1884 17.9962C22.111 17.9397 22.927 17.2386 22.9956 16.2594C23.0001 16.1952 23 16.126 23 16.0619L23 16.0444V11.9556L23 11.9381C23 11.874 23.0001 11.8048 22.9956 11.7406C22.927 10.7614 22.111 10.0603 21.1884 10.0038ZM17.9706 15.0667C18.5554 15.0667 19.0294 14.5891 19.0294 14C19.0294 13.4109 18.5554 12.9333 17.9706 12.9333C17.3858 12.9333 16.9118 13.4109 16.9118 14C16.9118 14.5891 17.3858 15.0667 17.9706 15.0667Z" fill="#E60012" />
                                <path opacity="0.5" d="M21.1394 10.0015C21.1394 8.82091 21.0965 7.55447 20.3418 6.64658C20.2689 6.55894 20.1914 6.47384 20.1088 6.39124C19.3604 5.64288 18.4114 5.31076 17.239 5.15314C16.0998 4.99997 14.6442 4.99999 12.8064 5H10.6936C8.85583 4.99999 7.40019 4.99997 6.26098 5.15314C5.08856 5.31076 4.13961 5.64288 3.39124 6.39124C2.64288 7.13961 2.31076 8.08856 2.15314 9.26098C1.99997 10.4002 1.99999 11.8558 2 13.6936V13.8064C1.99999 15.6442 1.99997 17.0998 2.15314 18.239C2.31076 19.4114 2.64288 20.3604 3.39124 21.1088C4.13961 21.8571 5.08856 22.1892 6.26098 22.3469C7.40018 22.5 8.8558 22.5 10.6935 22.5H12.8064C14.6442 22.5 16.0998 22.5 17.239 22.3469C18.4114 22.1892 19.3604 21.8571 20.1088 21.1088C20.3133 20.9042 20.487 20.6844 20.6346 20.4486C21.0851 19.7291 21.1394 18.8473 21.1394 17.9985C21.0912 18 21.0404 18 20.9882 18L18.2149 18C15.9435 18 14 16.2639 14 14C14 11.7361 15.9435 10 18.2149 10L20.9881 10C21.0403 9.99999 21.0912 9.99997 21.1394 10.0015Z" fill="#E60012" />
                                <path d="M10.1013 2.57211L7.99988 3.99253L6.2666 5.15237C7.40496 4.99997 8.8588 4.99999 10.6935 5H12.8063C14.6441 4.99998 16.0997 4.99997 17.2389 5.15314C17.4681 5.18394 17.6887 5.22142 17.9009 5.26737L15.9999 4L13.8874 2.57211C12.7588 1.8093 11.2299 1.8093 10.1013 2.57211Z" fill="#E60012" />
                            </svg></span><span className="quick-lbl">Recharge</span></Link>
                    <Link to="/withdraw" className="quick-item"><span className="quick-ic"><svg width="64px" height="64px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path opacity="0.5" d="M8.99956 20H14.9996C16.8852 20 17.828 20 18.4138 19.4142C18.8853 18.9427 18.9773 18.2398 18.9952 17H5.00391C5.02184 18.2398 5.1138 18.9427 5.58535 19.4142C6.17113 20 7.11394 20 8.99956 20Z" fill="#E60012" />
                                <path d="M11.25 6H9C7.11438 6 6.17157 6 5.58579 6.58579C5 7.17157 5 8.11438 5 10V16C5 16.3677 5 16.6996 5.00435 17H18.9957C19 16.6996 19 16.3677 19 16V10C19 8.11438 19 7.17157 18.4142 6.58579C17.8284 6 16.8856 6 15 6H12.75V10.9726L13.4306 10.1786C13.7001 9.86408 14.1736 9.82766 14.4881 10.0972C14.8026 10.3668 14.839 10.8403 14.5694 11.1548L12.5694 13.4881C12.427 13.6543 12.2189 13.75 12 13.75C11.7811 13.75 11.573 13.6543 11.4306 13.4881L9.43056 11.1548C9.16099 10.8403 9.19741 10.3668 9.51191 10.0972C9.8264 9.82766 10.2999 9.86408 10.5694 10.1786L11.25 10.9726V6Z" fill="#E60012" />
                                <path opacity="0.5" d="M18.1111 3H5.88889C3.74112 3 2 4.79998 2 7.02036C2 8.92457 3.28058 10.5196 5 10.9352V10C5 8.11438 5 7.17157 5.58579 6.58579C6.17157 6 7.11438 6 9 6H11.25H12.75H15C16.8856 6 17.8284 6 18.4142 6.58579C19 7.17157 19 8.11438 19 10V10.9352C20.7194 10.5196 22 8.92457 22 7.02036C22 4.79998 20.2589 3 18.1111 3Z" fill="#E60012" />
                            </svg></span><span className="quick-lbl">Withdraw</span></Link>
                    <Link to="/invite" className="quick-item"><span className="quick-ic"><img src="/image/17f39d4215a18ce1eef8.jpg" alt="" style={{width: "30px", height: "30px", objectFit: "cover", borderRadius: "8px", display: "block"}} /><svg width="64px" height="64px" style={{display: "none"}} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <g opacity="0.5">
                                    <path d="M7.20468 7.56232C7.51523 7.28822 7.54478 6.81427 7.27069 6.50371C6.99659 6.19316 6.52264 6.1636 6.21208 6.4377C4.39676 8.03992 3.25 10.3865 3.25 13C3.25 13.4142 3.58579 13.75 4 13.75C4.41421 13.75 4.75 13.4142 4.75 13C4.75 10.8347 5.69828 8.89188 7.20468 7.56232Z" fill="#E60012" />
                                    <path d="M17.7879 6.4377C17.4774 6.1636 17.0034 6.19316 16.7293 6.50371C16.4552 6.81427 16.4848 7.28822 16.7953 7.56232C18.3017 8.89188 19.25 10.8347 19.25 13C19.25 13.4142 19.5858 13.75 20 13.75C20.4142 13.75 20.75 13.4142 20.75 13C20.75 10.3865 19.6032 8.03992 17.7879 6.4377Z" fill="#E60012" />
                                    <path d="M10.1869 20.0217C9.7858 19.9184 9.37692 20.1599 9.27367 20.5611C9.17043 20.9622 9.41192 21.3711 9.81306 21.4743C10.5129 21.6544 11.2458 21.75 12 21.75C12.7542 21.75 13.4871 21.6544 14.1869 21.4743C14.5881 21.3711 14.8296 20.9622 14.7263 20.5611C14.6231 20.1599 14.2142 19.9184 13.8131 20.0217C13.2344 20.1706 12.627 20.25 12 20.25C11.373 20.25 10.7656 20.1706 10.1869 20.0217Z" fill="#E60012" />
                                </g>
                                <path d="M9 6C9 7.65685 10.3431 9 12 9C13.6569 9 15 7.65685 15 6C15 4.34315 13.6569 3 12 3C10.3431 3 9 4.34315 9 6Z" fill="#E60012" />
                                <path d="M2.5 18C2.5 19.6569 3.84315 21 5.5 21C7.15685 21 8.5 19.6569 8.5 18C8.5 16.3431 7.15685 15 5.5 15C3.84315 15 2.5 16.3431 2.5 18Z" fill="#E60012" />
                                <path d="M18.5 21C16.8431 21 15.5 19.6569 15.5 18C15.5 16.3431 16.8431 15 18.5 15C20.1569 15 21.5 16.3431 21.5 18C21.5 19.6569 20.1569 21 18.5 21Z" fill="#E60012" />
                            </svg></span><span className="quick-lbl">Invite</span></Link>
                    <button type="button" className="quick-item" onClick={(e) => openService()}><span className="quick-ic"><svg width="64px" height="64px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" clipRule="evenodd" d="M10.4036 22.4797L10.6787 22.015C11.1195 21.2703 11.3399 20.8979 11.691 20.6902C12.0422 20.4825 12.5001 20.4678 13.4161 20.4385C14.275 20.4111 14.8523 20.3361 15.3458 20.1317C16.385 19.7012 17.2106 18.8756 17.641 17.8365C17.9639 17.0571 17.9639 16.0691 17.9639 14.093V13.2448C17.9639 10.4683 17.9639 9.08006 17.3389 8.06023C16.9892 7.48958 16.5094 7.0098 15.9388 6.66011C14.919 6.03516 13.5307 6.03516 10.7542 6.03516H8.20964C5.43314 6.03516 4.04489 6.03516 3.02507 6.66011C2.45442 7.0098 1.97464 7.48958 1.62495 8.06023C1 9.08006 1 10.4683 1 13.2448V14.093C1 16.0691 1 17.0571 1.32282 17.8365C1.75326 18.8756 2.57886 19.7012 3.61802 20.1317C4.11158 20.3361 4.68882 20.4111 5.5477 20.4385C6.46368 20.4678 6.92167 20.4825 7.27278 20.6902C7.6239 20.8979 7.84431 21.2703 8.28514 22.015L8.5602 22.4797C8.97002 23.1721 9.9938 23.1721 10.4036 22.4797ZM13.1928 14.5171C13.7783 14.5171 14.253 14.0424 14.253 13.4568C14.253 12.8713 13.7783 12.3966 13.1928 12.3966C12.6072 12.3966 12.1325 12.8713 12.1325 13.4568C12.1325 14.0424 12.6072 14.5171 13.1928 14.5171ZM10.5422 13.4568C10.5422 14.0424 10.0675 14.5171 9.48193 14.5171C8.89637 14.5171 8.42169 14.0424 8.42169 13.4568C8.42169 12.8713 8.89637 12.3966 9.48193 12.3966C10.0675 12.3966 10.5422 12.8713 10.5422 13.4568ZM5.77108 14.5171C6.35664 14.5171 6.83133 14.0424 6.83133 13.4568C6.83133 12.8713 6.35664 12.3966 5.77108 12.3966C5.18553 12.3966 4.71084 12.8713 4.71084 13.4568C4.71084 14.0424 5.18553 14.5171 5.77108 14.5171Z" fill="#E60012" />
                                <path opacity="0.5" d="M15.486 1C16.7529 0.999992 17.7603 0.999986 18.5683 1.07681C19.3967 1.15558 20.0972 1.32069 20.7212 1.70307C21.3632 2.09648 21.9029 2.63623 22.2963 3.27821C22.6787 3.90219 22.8438 4.60265 22.9226 5.43112C22.9994 6.23907 22.9994 7.24658 22.9994 8.51343V9.37869C22.9994 10.2803 22.9994 10.9975 22.9597 11.579C22.9191 12.174 22.8344 12.6848 22.6362 13.1632C22.152 14.3323 21.2232 15.2611 20.0541 15.7453C20.0249 15.7574 19.9955 15.7691 19.966 15.7804C19.8249 15.8343 19.7039 15.8806 19.5978 15.915H17.9477C17.9639 15.416 17.9639 14.8217 17.9639 14.093V13.2448C17.9639 10.4683 17.9639 9.08006 17.3389 8.06023C16.9892 7.48958 16.5094 7.0098 15.9388 6.66011C14.919 6.03516 13.5307 6.03516 10.7542 6.03516H8.20964C7.22423 6.03516 6.41369 6.03516 5.73242 6.06309V4.4127C5.76513 4.29934 5.80995 4.16941 5.86255 4.0169C5.95202 3.75751 6.06509 3.51219 6.20848 3.27821C6.60188 2.63623 7.14163 2.09648 7.78361 1.70307C8.40759 1.32069 9.10805 1.15558 9.93651 1.07681C10.7445 0.999986 11.7519 0.999992 13.0188 1H15.486Z" fill="#E60012" />
                            </svg></span><span className="quick-lbl">Online</span></button>
                </div>
                <div className="content">
                    <div className="product-tabs">
                        <a href="?ptab=fixed" className="product-tab is-active">Normal Plan</a>
                        <a href="?ptab=welfare" className="product-tab ">Vip Plan</a>
                    </div>
                    <div className="product-list" id="planList">
                        <div className="product">
                            <div className="p-title">Offer Plan-Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/82-F2973-F-DD23-441-D-B355-3-A3950-7BD56.png')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹10</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹15</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹30</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">2 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="27" data-name="Offer Plan-Daily Withdrawal" data-image="image/82-F2973-F-DD23-441-D-B355-3-A3950-ADA589.png" data-price="₹10" data-daily="₹15" data-days="2 Days" data-total="₹30">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product A - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/03220ce1b229698e7fe1.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹285</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹245</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹7,350</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">30 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="28" data-name="Product A - Daily Withdrawal" data-image="image/03220ce1b229698e7fe1.jpg" data-price="₹285" data-daily="₹245" data-days="30 Days" data-total="₹7,350">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product B - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/989e3ca902722b99d234.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹520</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹1,565</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹10,955</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">7 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="29" data-name="Product B - Daily Withdrawal" data-image="image/989e3ca902722b99d234.jpg" data-price="₹520" data-daily="₹1,565" data-days="7 Days" data-total="₹10,955">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product C - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/25d288937c243e1fc3a6.png')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹1,000</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹8,586</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹25,758</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">3 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="30" data-name="Product C - Daily Withdrawal" data-image="image/25d288937c243e1fc3a6.png" data-price="₹1,000" data-daily="₹8,586" data-days="3 Days" data-total="₹25,758">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product D - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/17f39d4215a18ce1eef8.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹1,600</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹1,463</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹21,945</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">15 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="31" data-name="Product D - Daily Withdrawal" data-image="image/17f39d4215a18ce1eef8.jpg" data-price="₹1,600" data-daily="₹1,463" data-days="15 Days" data-total="₹21,945">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product E - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/ccd11c4143a8c66e022a.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹2,200</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹1,967</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹37,373</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">19 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="32" data-name="Product E - Daily Withdrawal" data-image="image/ccd11c4143a8c66e022a.jpg" data-price="₹2,200" data-daily="₹1,967" data-days="19 Days" data-total="₹37,373">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product F - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/59b71dcb33a778178a27.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹3,500</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹4,502</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹13,506</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">3 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="33" data-name="Product F - Daily Withdrawal" data-image="image/59b71dcb33a778178a27.jpg" data-price="₹3,500" data-daily="₹4,502" data-days="3 Days" data-total="₹13,506">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                        <div className="product">
                            <div className="p-title">Product F - Daily Withdrawal</div>
                            <div className="p-body">
                                <div className="p-media" style={{backgroundImage: "url('/image/fd167353bf650503078d.jpg')"}}>
                                    <span className="p-quota">Limit 0/10</span>
                                </div>
                                <div className="p-stats">
                                    <div className="p-row p-row--price"><span className="p-dot"></span><span className="p-lbl">Price</span><span className="p-val">₹4,735</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Daily</span><span className="p-val">₹19,053</span></div>
                                    <div className="p-row"><span className="p-dot"></span><span className="p-lbl">Total</span><span className="p-val">₹38,106</span></div>
                                    <div className="p-row p-row--end"><span className="p-dot"></span><span className="p-lbl">End
                                            day</span><span className="p-val">2 day</span></div>
                                </div>
                            </div>
                            <button type="button" className="p-buy buyBtn" data-product-id="34" data-name="Product F - Daily Withdrawal" data-image="image/fd167353bf650503078d.jpg" data-price="₹4,735" data-daily="₹19,053" data-days="2 Days" data-total="₹38,106">
                                Buy Now
                                <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M1.28869 2.76282C1.41968 2.36986 1.84442 2.15749 2.23737 2.28848L2.50229 2.37678C2.51549 2.38118 2.52864 2.38557 2.54176 2.38994C3.16813 2.59871 3.69746 2.77513 4.11369 2.96876C4.55613 3.17459 4.94002 3.42968 5.23112 3.83355C5.52221 4.23743 5.64282 4.68229 5.69817 5.16711C5.75025 5.62321 5.75023 6.18117 5.7502 6.84142L5.7502 9.49999C5.7502 10.9354 5.7518 11.9365 5.85335 12.6919C5.952 13.4256 6.13245 13.8142 6.40921 14.091C6.68598 14.3677 7.07455 14.5482 7.80832 14.6468C8.56367 14.7484 9.56479 14.75 11.0002 14.75H18.0002C18.4144 14.75 18.7502 15.0858 18.7502 15.5C18.7502 15.9142 18.4144 16.25 18.0002 16.25H10.9453C9.57774 16.25 8.47542 16.25 7.60845 16.1335C6.70834 16.0125 5.95047 15.7536 5.34855 15.1516C4.74664 14.5497 4.48774 13.7918 4.36673 12.8917C4.25017 12.0248 4.25018 10.9225 4.2502 9.55487L4.2502 6.88303C4.2502 6.17003 4.24907 5.69826 4.20785 5.33726C4.16883 4.99541 4.10068 4.83052 4.01426 4.71062C3.92784 4.59072 3.79296 4.47392 3.481 4.3288C3.15155 4.17554 2.70435 4.02527 2.02794 3.79981L1.76303 3.7115C1.37008 3.58052 1.15771 3.15578 1.28869 2.76282Z" fill="#ffffff" />
                                    <path opacity="0.5" d="M5.74512 5.99997C5.75008 6.25909 5.75008 6.53954 5.75007 6.84137L5.75006 9.49997C5.75006 10.9354 5.75166 11.9365 5.85321 12.6918C5.86803 12.8021 5.8847 12.9045 5.90326 13H16.0221C16.9815 13 17.4612 13 17.8369 12.7522C18.2126 12.5045 18.4016 12.0636 18.7795 11.1817L19.2081 10.1817C20.0176 8.29291 20.4223 7.3485 19.9777 6.67423C19.5331 5.99997 18.5056 5.99997 16.4507 5.99997H5.74512Z" fill="#ffffff" />
                                    <path d="M7.25 9C7.25 8.58579 7.58579 8.25 8 8.25H11C11.4142 8.25 11.75 8.58579 11.75 9C11.75 9.41421 11.4142 9.75 11 9.75H8C7.58579 9.75 7.25 9.41421 7.25 9Z" fill="#ffffff" />
                                    <path d="M7.5 18C8.32843 18 9 18.6716 9 19.5C9 20.3284 8.32843 21 7.5 21C6.67157 21 6 20.3284 6 19.5C6 18.6716 6.67157 18 7.5 18Z" fill="#ffffff" />
                                    <path d="M18 19.5001C18 18.6716 17.3284 18.0001 16.5 18.0001C15.6716 18.0001 15 18.6716 15 19.5001C15 20.3285 15.6716 21.0001 16.5 21.0001C17.3284 21.0001 18 20.3285 18 19.5001Z" fill="#ffffff" />
                                </svg>
                                <span className="p-buy__arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path opacity="0.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#E60012" />
                                        <path d="M11.0303 8.46967C10.7374 8.17678 10.2626 8.17678 9.96967 8.46967C9.67678 8.76256 9.67678 9.23744 9.96967 9.53033L12.4393 12L9.96967 14.4697C9.67678 14.7626 9.67678 15.2374 9.96967 15.5303C10.2626 15.8232 10.7374 15.8232 11.0303 15.5303L14.0303 12.5303C14.3232 12.2374 14.3232 11.7626 14.0303 11.4697L11.0303 8.46967Z" fill="#E60012" />
                                    </svg></span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <a href="https://t.me/amulGhee" target="_blank" rel="noopener" className="float-support" aria-label="Customer Support">
            <span className="sup-ic">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fill="currentColor" opacity=".55" d="M12 2a9 9 0 0 0-9 9v5a2 2 0 0 0 2 2h1v-7H4v-1A8 8 0 0 1 20 10v1h-2v7h1a2 2 0 0 0 2-2v-5a9 9 0 0 0-9-9Z" />
                    <path fill="currentColor" d="M3 11h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-6Zm18 0h-4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-6ZM13 18.5h3V21h-3a1.5 1.5 0 0 1 0-3Z" />
                </svg>
            </span>
            <span className="sup-txt">Support</span>
        </a>
        <nav className="footer">
            <Link to="/home" className="nav-item active"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <g fill="currentColor">
                        <path d="M2 12.2039C2 9.91549 2 8.77128 2.5192 7.82274C3.0384 6.87421 3.98695 6.28551 5.88403 5.10813L7.88403 3.86687C9.88939 2.62229 10.8921 2 12 2C13.1079 2 14.1106 2.62229 16.116 3.86687L18.116 5.10812C20.0131 6.28551 20.9616 6.87421 21.4808 7.82274C22 8.77128 22 9.91549 22 12.2039V13.725C22 17.6258 22 19.5763 20.8284 20.7881C19.6569 22 17.7712 22 14 22H10C6.22876 22 4.34315 22 3.17157 20.7881C2 19.5763 2 17.6258 2 13.725V12.2039Z" opacity=".5" />
                        <path d="M9.44666 15.3975C9.11389 15.1509 8.64418 15.2207 8.39752 15.5534C8.15086 15.8862 8.22067 16.3559 8.55343 16.6026C9.52585 17.3234 10.7151 17.75 12 17.75C13.285 17.75 14.4742 17.3234 15.4467 16.6026C15.7794 16.3559 15.8492 15.8862 15.6026 15.5534C15.3559 15.2207 14.8862 15.1509 14.5534 15.3975C13.8251 15.9374 12.9459 16.25 12 16.25C11.0541 16.25 10.175 15.9374 9.44666 15.3975Z" />
                    </g>
                </svg><span>Home</span></Link>
            <Link to="/income" className="nav-item"><svg viewBox="0 0 24 24" fill="none">
                    <g fill="currentColor">
                        <path d="M4 12h16" opacity=".5" />
                    </g>
                </svg><span>Income</span></Link>
            <Link to="/task" className="nav-spin" aria-label="Lucky wheel"><span className="nav-spin__btn"><img src="https://i.postimg.cc/mZdkqZBn/IMG-6086.png" alt="" /></span><span>Task</span></Link>
            <Link to="/team" className="nav-item"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <g fill="currentColor">
                        <circle cx="15" cy="6" r="3" opacity=".5" />
                        <ellipse cx="16" cy="17" opacity=".5" rx="5" ry="3" />
                        <circle cx="9.001" cy="6" r="4" />
                        <ellipse cx="9.001" cy="17.001" rx="7" ry="4" />
                    </g>
                </svg><span>Team</span></Link>
            <Link to="/profile" className="nav-item"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <g fill="currentColor">
                        <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" opacity=".5" />
                        <path d="M16.807 19.0112C15.4398 19.9504 13.7841 20.5 12 20.5C10.2159 20.5 8.56023 19.9503 7.193 19.0111C6.58915 18.5963 6.33109 17.8062 6.68219 17.1632C7.41001 15.8302 8.90973 15 12 15C15.0903 15 16.59 15.8303 17.3178 17.1632C17.6689 17.8062 17.4108 18.5964 16.807 19.0112Z" />
                        <path d="M12 12C13.6569 12 15 10.6569 15 9C15 7.34315 13.6569 6 12 6C10.3432 6 9.00004 7.34315 9.00004 9C9.00004 10.6569 10.3432 12 12 12Z" />
                    </g>
                </svg><span>Profile</span></Link>
        </nav>
        <div className="confirm-ov" id="confirmOv" onClick={(e) => closeBuy()}></div>
        <div className="confirm-card" id="confirmCard">
            <div className="cf-top">
                <div className="cf-img" id="cfImg">🍫</div>
            </div>
            <div className="cf-name" id="cfName">Product</div>
            <div className="cf-amt-lbl">Price</div>
            <div className="cf-amt" id="cfAmt">₹0</div>
            <div className="cf-meta">
                <div className="cf-meta-item">
                    <div className="m-lbl">Daily</div>
                    <div className="m-val gold" id="cfDaily">₹0</div>
                </div>
                <div className="cf-meta-item">
                    <div className="m-lbl">Duration</div>
                    <div className="m-val" id="cfDays">0 Days</div>
                </div>
            </div>
            <div className="cf-actions">
                <button type="button" className="cf-no" onClick={(e) => closeBuy()}>No</button>
                <button type="button" className="cf-yes" id="bsConfirm">Yes, Buy</button>
            </div>
        </div>
        <div className="sheet-ov" id="svcOv" onClick={(e) => closeService()}></div>
        <div className="svc-sheet" id="svcSheet">
            <div className="bs-grab"></div>
            <div className="svc-head">
                <h3>Customer Service</h3><button type="button" className="svc-close" onClick={(e) => closeService()}>✕</button>
            </div>
            <div className="svc-item">
                <div className="svc-ic care"><svg viewBox="0 0 24 24" fill="none">
                        <path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm1-13h-2v6h2V7Zm0 8h-2v2h2v-2Z" />
                    </svg></div>
                <div className="svc-info">
                    <div className="t">Customer Care</div>
                    <div className="s">Get help from support</div>
                </div>
                <a className="svc-go" href="https://t.me/amulGhee" target="_blank" rel="noopener">Open</a>
            </div>
            <div className="svc-item">
                <div className="svc-ic chan"><svg viewBox="0 0 24 24" fill="none">
                        <path fill="currentColor" d="M5.796 18.204 21.512 2.488c-.988-.989-2.86-.364-6.606.884l-9.331 3.11c-2.082.694-3.123 1.041-3.439 1.804a1.6 1.6 0 0 0-.133.564c-.059.824.717 1.6 2.269 3.151l.283.283c.254.254.382.382.478.523.19.28.297.607.31.945.008.171-.019.35-.072.705-.196 1.304-.294 1.956-.179 2.458.114.495.362.938.704 1.289Z" />
                    </svg></div>
                <div className="svc-info">
                    <div className="t">Telegram Channel</div>
                    <div className="s">Join our official channel</div>
                </div>
                <a className="svc-go" href="https://t.me/amulGhee" target="_blank" rel="noopener">Join</a>
            </div>
            <div className="svc-item">
                <div className="svc-ic care"><svg viewBox="0 0 24 24" fill="none">
                        <path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-5 10c.45-2.45 2.13-4 5-4s4.55 1.55 5 4H7Z" />
                    </svg></div>
                <div className="svc-info">
                    <div className="t">AI Bot</div>
                    <div className="s">Get instant automated support</div>
                </div>
                <a className="svc-go" href="https://t.me/amulGhee" target="_blank" rel="noopener">Open</a>
            </div>
        </div>
        <div className="load-ov" id="gLoader">
            <div className="load-box">
                <div className="spinner"></div><span>Processing...</span>
            </div>
        </div>
        
        <div id="gToast" role="alert" aria-live="polite" onClick={(e) => hideToast()}>
            <div className="g-msg" id="gToastMsg"></div>
        </div>
        
</div>
    </div>
  );
}
