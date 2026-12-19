import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import '../styles/PaymentResult.css';

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function downloadInvoice(transaction) {
  if (!transaction || transaction.status !== 'paid') return;
  const invoiceNumber = transaction.receipt || transaction.paymentId || transaction.orderId;
  const invoiceDate = transaction.paymentDate
    ? new Date(transaction.paymentDate).toLocaleString('en-IN')
    : new Date().toLocaleString('en-IN');
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(invoiceNumber)}</title>
<style>
body{font-family:Arial,sans-serif;color:#222;margin:0;padding:32px;background:#fff}
.invoice{max-width:720px;margin:auto;border:1px solid #ddd;padding:28px}
.head{display:flex;justify-content:space-between;border-bottom:2px solid #e60012;padding-bottom:16px}
h1{color:#e60012;margin:0}.meta{text-align:right;font-size:13px}
table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border-bottom:1px solid #eee;padding:12px;text-align:left}
th{background:#fafafa}.total{text-align:right;font-size:18px;font-weight:bold;margin-top:20px}.paid{color:#168a45}
</style></head><body><div class="invoice">
<div class="head"><div><h1>AMUL GHEE</h1><p>Payment Invoice</p></div>
<div class="meta"><b>Invoice:</b> ${escapeHtml(invoiceNumber)}<br><b>Date:</b> ${escapeHtml(invoiceDate)}<br><b>Status:</b> <span class="paid">Paid</span></div></div>
<table><thead><tr><th>Description</th><th>Quantity</th><th>Amount</th></tr></thead>
<tbody><tr><td>${escapeHtml(transaction.productName)}</td><td>${escapeHtml(transaction.quantity || 1)}</td><td>${escapeHtml(formatINR(transaction.amount))}</td></tr></tbody></table>
<div class="total">Total: ${escapeHtml(formatINR(transaction.amount))}</div>
<p><b>Transaction ID:</b> ${escapeHtml(transaction.paymentId || transaction.orderId)}</p>
<p><b>Payment method:</b> ${escapeHtml((transaction.paymentMethod || 'online').toUpperCase())}</p>
</div></body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice-${String(invoiceNumber).replace(/[^a-z0-9_-]/gi, '-')}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [transaction, setTransaction] = useState(null);
  const [error, setError] = useState('');
  const pollCount = useRef(0);

  const refreshStatus = useCallback(async () => {
    if (!orderId) {
      setError('Payment order was not supplied.');
      return;
    }
    try {
      const response = await apiFetch(`/api/payment/status/${encodeURIComponent(orderId)}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to load payment status.');
      setTransaction(data);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load payment status.');
    }
  }, [orderId]);

  useEffect(() => {
    refreshStatus();
    const timer = setInterval(() => {
      if (transaction?.status === 'pending' && pollCount.current < 20) {
        pollCount.current += 1;
        refreshStatus();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [refreshStatus, transaction?.status]);

  const status = transaction?.status || 'pending';
  const title = status === 'paid'
    ? 'Payment successful'
    : status === 'failed'
      ? 'Payment failed'
      : status === 'cancelled'
        ? 'Payment cancelled'
        : 'Payment processing';

  return (
    <main className="payment-result-page">
      <section className={`payment-result-card payment-result-card--${status}`}>
        <div className="payment-result-icon" aria-hidden="true">
          {status === 'paid' ? '✓' : status === 'pending' ? '…' : '!'}
        </div>
        <h1>{title}</h1>
        <p className="payment-result-message">
          {status === 'paid'
            ? 'Your payment has been verified and recorded.'
            : status === 'failed'
              ? transaction?.failureReason || 'No purchase or recharge was activated.'
              : status === 'cancelled'
                ? 'No payment was taken. You can try again when ready.'
                : 'We are confirming the payment with Razorpay. This page will refresh automatically.'}
        </p>
        {error && <p className="payment-result-error" role="alert">{error}</p>}
        {transaction && (
          <dl className="payment-result-details">
            <div><dt>Item</dt><dd>{transaction.productName}</dd></div>
            <div><dt>Amount</dt><dd>{formatINR(transaction.amount)}</dd></div>
            <div><dt>Payment status</dt><dd className={`payment-status payment-status--${status}`}>{status}</dd></div>
            <div><dt>Transaction ID</dt><dd>{transaction.paymentId || transaction.orderId}</dd></div>
            {status === 'paid' && transaction.type === 'recharge' && Number.isFinite(Number(transaction.walletBalance)) && (
              <div><dt>Available balance</dt><dd>{formatINR(transaction.walletBalance)}</dd></div>
            )}
            {transaction.paymentMethod && <div><dt>Payment method</dt><dd>{transaction.paymentMethod.toUpperCase()}</dd></div>}
            {transaction.paymentDate && <div><dt>Date</dt><dd>{new Date(transaction.paymentDate).toLocaleString('en-IN')}</dd></div>}
          </dl>
        )}
        {status === 'pending' && (
          <button type="button" className="payment-result-refresh" onClick={refreshStatus}>Check status</button>
        )}
        {status === 'paid' && (
          <button type="button" className="payment-result-refresh" onClick={() => downloadInvoice(transaction)}>
            Download Invoice
          </button>
        )}
        <nav className="payment-result-links">
          <Link to="/home">Home</Link>
          <Link to="/income">Transaction history</Link>
          {status === 'failed' || status === 'cancelled'
            ? <Link to={transaction?.type === 'recharge' ? '/recharge' : '/home'}>Try again</Link>
            : null}
        </nav>
      </section>
    </main>
  );
}
