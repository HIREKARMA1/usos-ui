'use client';

import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from '@/components/ui/Spinner';
import styles from '../payment.module.css';

/** Legacy Cashfree return URL — membership now uses manual UPI on /payment. */
function ReturnRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/payment');
  }, [router]);

  return (
    <div className={styles.page}>
      <div className={styles.loading}>
        <Spinner />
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
      <ReturnRedirect />
    </Suspense>
  );
}
