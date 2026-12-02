import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AuthShell from '@/components/eco/AuthShell';
import { GoogleAuthButton, LoginForm } from '@/components/eco/AuthForms';
import EcoShell from '@/components/eco/EcoShell';
import styles from '@/components/eco/eco.module.css';
import { googleLogin } from '@/lib/eco/loginAction';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Вхід — Екомоніторинг Brainstorm',
  description: 'Увійти до кабінету екомоніторингу через Google або email.',
  path: '/ecomonitoring/login',
  noIndex: true,
});

type SearchParams = Promise<{ notice?: string; email?: string }>;

export default async function EcoLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth();
  if (session?.user) redirect('/ecomonitoring/cabinet/');

  const params = await searchParams;
  const notice =
    params.notice === 'verified' || params.notice === 'reset' || params.notice === 'registered'
      ? params.notice
      : null;

  return (
    <EcoShell active="/ecomonitoring/login/">
      <AuthShell
        kicker="Кабінет учасника"
        title="Вхід до екомоніторингу"
        lead="Google за секунду або email із паролем — після підтвердження пошти."
      >
        <GoogleAuthButton action={googleLogin} label="Увійти з Google" />
        <div className={styles.authDivider}>або email</div>
        <LoginForm initialEmail={params.email || ''} notice={notice} />
        <div className={styles.authLinks}>
          <Link href="/ecomonitoring/register/">Немає акаунта? Зареєструватись</Link>
          <Link href="/ecomonitoring/forgot-password/">Забули пароль</Link>
        </div>
      </AuthShell>
    </EcoShell>
  );
}
