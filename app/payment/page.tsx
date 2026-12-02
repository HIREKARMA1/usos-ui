'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { useContent } from '@/hooks/useContent';
import { api } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { needsPayment, postAuthPath } from '@/lib/access';
import { openCashfreeCheckout } from '@/lib/cashfree';
import { formatCurrency } from '@/lib/format';
import type { PaymentConfig, UpiPayment } from '@/types';
import styles from './payment.module.css';

function errorDetail(err: unknown, fallback: string) {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0] && typeof detail[0] === 'object' && 'msg' in detail[0]) {
    return String((detail[0] as { msg?: string }).msg || fallback);
  }
  return fallback;
}

function PaymentContent() {
  const t = useContent('auth').payment;
  const dash = useContent('dashboard');
  const { user, loading, loginSuccess, logout } = useAuth();
  const router = useRouter();
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [payment, setPayment] = useState<UpiPayment | null>(null);
  const [amountPaise, setAmountPaise] = useState(0);
  const [packageName, setPackageName] = useState('—');
  const [paying, setPaying] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadingCheckout, setLoadingCheckout] = useState(true);

  const loadConfig = useCallback(async () => {
    setLoadError('');
    setLoadingCheckout(true);
    try {
      // Cashfree membership checkout — never call legacy /payments/upi here.
      const cfg = await api.getPaymentConfig();
      setConfig(cfg);
      setAmountPaise(cfg.entry_fee_paise || 0);
      if (user?.packageId) {
        setPackageName(String(user.packageId).toUpperCase());
      }
    } catch (err: unknown) {
      setLoadError(errorDetail(err, t.error));
    } finally {
      setLoadingCheckout(false);
    }
  }, [t.error, user?.packageId]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!needsPayment(user)) {
      router.replace(postAuthPath(user));
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (loading || !user || !needsPayment(user)) return;
    let active = true;
    api
      .getMemberActivation()
      .then((status) => {
        if (!active) return;
        if (status.needs_repurchase) {
          router.replace('/shop?reactivate=1');
          return;
        }
        void loadConfig();
      })
      .catch(() => {
        if (active) void loadConfig();
      });
    return () => {
      active = false;
    };
  }, [loading, user, loadConfig, router]);

  useEffect(() => {
    if (!payment || !['approved', 'paid'].includes(payment.status)) return;
    const timer = window.setInterval(() => {
      void api
        .getUpiPaymentStatus(payment.id)
        .then(async (next) => {
          setPayment(next);
          if (!['approved', 'paid'].includes(next.status)) return;
          const token = getStoredToken();
          const me = await api.getMe();
          if (token) loginSuccess(token, me);
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [payment, loginSuccess]);

  const amountInr = amountPaise / 100;
  const amountLabel = amountPaise ? formatCurrency(amountInr) : '—';
  const status = payment?.status;
  const approved = status === 'approved' || status === 'paid';
  const failed = status === 'failed' || status === 'rejected';

  async function onPayNow() {
    setPaying(true);
    setLoadError('');
    try {
      const session = await api.createPaymentOrder();
      setAmountPaise(session.amount || amountPaise);
      setPayment({
        id: session.payment_record_id,
        user_id: user?.id || '',
        application_id: session.payment_record_id,
        amount_paise: session.amount,
        amount_inr: session.amount / 100,
        currency: session.currency || 'INR',
        payment_method: 'CASHFREE',
        payment_reference: session.order_id,
        status: 'created',
      });
      const mode = (session.checkout.environment || config?.environment || 'sandbox') as
        | 'sandbox'
        | 'production';
      await openCashfreeCheckout({
        paymentSessionId: session.checkout.payment_session_id,
        mode,
      });
    } catch (err: unknown) {
      const message = errorDetail(err, t.error);
      setLoadError(message);
      toast.error(message);
      setPaying(false);
    }
  }

  async function onContinue() {
    setContinuing(true);
    try {
      const token = getStoredToken();
      const me = await api.getMe();
      if (token) loginSuccess(token, me);
      if (needsPayment(me)) {
        toast.error(t.pendingBody);
        setContinuing(false);
        return;
      }
      router.replace(postAuthPath(me));
    } catch (err: unknown) {
      toast.error(errorDetail(err, t.error));
      setContinuing(false);
    }
  }

  function onLogout() {
    logout();
    router.replace('/login');
  }

  if (loading || !user || !needsPayment(user) || (loadingCheckout && !config && !loadError)) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <Spinner />
        </div>
      </div>
    );
  }

  const cardClass = approved ? `${styles.card} ${styles.submitted}` : styles.card;

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.col}>
          <main className={cardClass} id="card">
            <div className={styles.main}>
              <div className={styles.sum}>
                <div>
                  <p className={styles.lbl}>{t.amountLabel || 'Total to pay'}</p>
                  <p className={styles.amt}>{amountLabel}</p>
                </div>
                <span className={styles.tag}>{packageName}</span>
              </div>
              <div className={styles.tear} aria-hidden="true" />

              {loadError ? (
                <div className={`${styles.alert} ${styles.alertError}`} role="alert">
                  <p>{loadError}</p>
                  <button type="button" className={styles.retryBtn} onClick={() => void loadConfig()}>
                    {t.retry}
                  </button>
                </div>
              ) : null}

              {failed && !approved ? (
                <div className={`${styles.alert} ${styles.alertError}`} role="status">
                  <span className={`${styles.statusPill} ${styles.statusRejected}`}>
                    {t.statusRejected || 'Failed'}
                  </span>
                  <p>
                    <strong>{t.rejectedTitle || 'Payment not completed'}</strong>
                  </p>
                  <p className={styles.note} style={{ marginTop: 6 }}>
                    {t.cashfreeFailedBody ||
                      'The payment did not succeed. You can try again with Cashfree Checkout.'}
                  </p>
                </div>
              ) : null}

              {!approved ? (
                <section className={styles.verify}>
                  <p className={styles.hint}>
                    {t.cashfreeSubtitle ||
                      'Pay securely with debit card, credit card, UPI, or net banking via Cashfree.'}
                  </p>
                  <ul className={styles.hint} style={{ margin: '12px 0 20px', paddingLeft: 18 }}>
                    <li>Debit Card</li>
                    <li>Credit Card</li>
                    <li>UPI</li>
                    <li>Net Banking</li>
                  </ul>
                  <button
                    className={styles.go}
                    type="button"
                    disabled={paying || Boolean(loadError && !config)}
                    onClick={() => void onPayNow()}
                  >
                    {paying ? '…' : t.payNow || 'Pay Now'}
                  </button>
                  <button className={styles.logout} type="button" onClick={onLogout}>
                    {dash.topbar?.logout || t.logout}
                  </button>
                </section>
              ) : null}
            </div>

            {approved ? (
              <div className={styles.okView}>
                <span className={`${styles.statusPill} ${styles.statusApproved}`}>
                  {t.statusApproved || 'Paid'}
                </span>
                <div className={styles.tick}>✓</div>
                <h2>{t.approvedTitle || 'Payment successful'}</h2>
                <p>{t.approvedBody || 'Your package is now active.'}</p>
                {payment?.transaction_id ? (
                  <p style={{ marginTop: 8 }}>
                    {t.transactionLabel || 'Payment ID'}: <b>{payment.transaction_id}</b>
                  </p>
                ) : null}
                <button
                  type="button"
                  className={styles.continueBtn}
                  disabled={continuing}
                  onClick={() => void onContinue()}
                >
                  {continuing ? '…' : t.continue}
                </button>
                <button className={styles.logout} type="button" onClick={onLogout}>
                  {dash.topbar?.logout || t.logout}
                </button>
              </div>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <div className={styles.loading}>
            <Spinner />
          </div>
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
