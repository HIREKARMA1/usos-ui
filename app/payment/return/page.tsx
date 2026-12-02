'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { useContent } from '@/hooks/useContent';
import { api } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { needsPayment, postAuthPath } from '@/lib/access';
import styles from '../payment.module.css';

function errorDetail(err: unknown, fallback: string) {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0] && typeof detail[0] === 'object' && 'msg' in detail[0]) {
    return String((detail[0] as { msg?: string }).msg || fallback);
  }
  return fallback;
}

function ReturnContent() {
  const t = useContent('auth').payment;
  const dash = useContent('dashboard');
  const { user, loading, loginSuccess, logout } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const orderId = (params.get('order_id') || params.get('orderId') || '').trim();

  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string>('pending');
  const [activated, setActivated] = useState(false);
  const [continuing, setContinuing] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!orderId) {
      setMessage(t.cashfreeMissingOrder || 'Missing Cashfree order id.');
      setStatus('failed');
      setChecking(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const result = await api.verifyPayment(orderId);
        if (cancelled) return;
        setMessage(result.message);
        setStatus(result.status);
        setActivated(Boolean(result.package_activated));
        if (result.package_activated || ['approved', 'paid'].includes(result.status)) {
          const token = getStoredToken();
          const me = await api.getMe();
          if (token) loginSuccess(token, me);
        }
      } catch (err: unknown) {
        if (cancelled) return;
        setStatus('failed');
        setMessage(errorDetail(err, t.error));
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, user, orderId, loginSuccess, router, t.cashfreeMissingOrder, t.error]);

  async function onContinue() {
    setContinuing(true);
    try {
      const token = getStoredToken();
      const me = await api.getMe();
      if (token) loginSuccess(token, me);
      if (needsPayment(me)) {
        toast.error(t.pendingBody);
        router.replace('/payment');
        return;
      }
      router.replace(postAuthPath(me));
    } catch (err: unknown) {
      toast.error(errorDetail(err, t.error));
      setContinuing(false);
    }
  }

  const success = activated || status === 'approved' || status === 'paid';
  const pending = !success && (status === 'created' || status === 'pending' || status === 'pending_approval');

  if (loading || checking) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <Spinner />
          <p style={{ marginTop: 16 }}>{t.cashfreeVerifying || 'Verifying payment…'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.col}>
          <main className={`${styles.card} ${styles.submitted}`}>
            <div className={styles.okView} style={{ display: 'block' }}>
              {success ? (
                <>
                  <span className={`${styles.statusPill} ${styles.statusApproved}`}>
                    {t.statusApproved || 'Paid'}
                  </span>
                  <div className={styles.tick}>✓</div>
                  <h2>{t.approvedTitle || 'Payment successful'}</h2>
                  <p>{message || t.approvedBody}</p>
                  <button
                    type="button"
                    className={styles.continueBtn}
                    disabled={continuing}
                    onClick={() => void onContinue()}
                  >
                    {continuing ? '…' : t.continue}
                  </button>
                </>
              ) : pending ? (
                <>
                  <span className={`${styles.statusPill} ${styles.statusPending}`}>
                    {t.statusPending || 'Pending'}
                  </span>
                  <h2>{t.cashfreePendingTitle || 'Payment pending'}</h2>
                  <p>
                    {message ||
                      t.cashfreePendingBody ||
                      'Cashfree has not confirmed this payment yet. Do not assume success from the redirect alone.'}
                  </p>
                  <button type="button" className={styles.go} onClick={() => router.replace('/payment')}>
                    {t.retry || 'Back to payment'}
                  </button>
                </>
              ) : (
                <>
                  <span className={`${styles.statusPill} ${styles.statusRejected}`}>
                    {t.statusRejected || 'Failed'}
                  </span>
                  <h2>{t.rejectedTitle || 'Payment failed'}</h2>
                  <p>
                    {message ||
                      t.cashfreeFailedBody ||
                      'The payment was not successful. Your package was not activated.'}
                  </p>
                  <button type="button" className={styles.go} onClick={() => router.replace('/payment')}>
                    {t.payNow || 'Try again'}
                  </button>
                </>
              )}
              <button
                className={styles.logout}
                type="button"
                onClick={() => {
                  logout();
                  router.replace('/login');
                }}
              >
                {dash.topbar?.logout || t.logout}
              </button>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function PaymentReturnPage() {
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
      <ReturnContent />
    </Suspense>
  );
}
