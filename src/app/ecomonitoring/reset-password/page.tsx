import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AuthShell from '@/components/eco/AuthShell';
import { ResetForm } from '@/components/eco/AuthForms';
import EcoShell from '@/components/eco/EcoShell';
import styles from '@/components/eco/eco.module.css';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Новий пароль — Екомоніторинг',
  description: 'Встановлення нового пароля для кабінету екомоніторингу.',
  path: '/ecomonitoring/reset-password',
  noIndex: true,
});

type SearchParams = Promise<{ token?: string }>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth();
  if (session?.user) redirect('/ecomonitoring/cabinet/');
  const params = await searchParams;

  return (
    <EcoShell active="/ecomonitoring/login/">
      <AuthShell
        kicker="Безпека"
        title="Новий пароль"
        lead="Придумайте надійний пароль (мінімум 8 символів) і збережіть його."
      >
        <ResetForm token={params.token || ''} />
        <div className={styles.authLinks}>
          <Link href="/ecomonitoring/login/">До входу</Link>
          <Link href="/ecomonitoring/forgot-password/">Надіслати посилання ще раз</Link>
        </div>
      </AuthShell>
    </EcoShell>
  );
}
