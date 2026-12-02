import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AuthShell from '@/components/eco/AuthShell';
import EcoShell from '@/components/eco/EcoShell';
import styles from '@/components/eco/eco.module.css';
import { verifyEmailToken } from '@/lib/eco/authActions';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Підтвердження email — Екомоніторинг',
  description: 'Підтвердження email для кабінету екомоніторингу.',
  path: '/ecomonitoring/verify-email',
  noIndex: true,
});

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ token?: string }>;

export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const token = params.token || '';

  if (!token) {
    return (
      <EcoShell active="/ecomonitoring/login/">
        <AuthShell kicker="Email" title="Немає токена" lead="Відкрийте посилання з листа підтвердження.">
          <div className={`${styles.authBanner} ${styles.authBannerError}`}>
            Посилання неповне. Запросіть новий лист зі сторінки входу.
          </div>
          <div className={styles.authLinks}>
            <Link href="/ecomonitoring/login/">До входу</Link>
          </div>
        </AuthShell>
      </EcoShell>
    );
  }

  const result = await verifyEmailToken(token);
  if (result.ok) {
    redirect(`/ecomonitoring/login/?notice=verified&email=${encodeURIComponent(result.email)}`);
  }

  const message =
    result.error === 'expired_token'
      ? 'Посилання прострочене. Увійдіть і надішліть лист ще раз.'
      : 'Посилання недійсне або вже використане.';

  return (
    <EcoShell active="/ecomonitoring/login/">
      <AuthShell kicker="Email" title="Не вдалося підтвердити" lead={message}>
        <div className={`${styles.authBanner} ${styles.authBannerError}`}>{message}</div>
        <div className={styles.authLinks}>
          <Link href="/ecomonitoring/login/">До входу</Link>
          <Link href="/ecomonitoring/register/">Зареєструватись знову</Link>
        </div>
      </AuthShell>
    </EcoShell>
  );
}
