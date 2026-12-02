import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AuthShell from '@/components/eco/AuthShell';
import { GoogleAuthButton, RegisterForm } from '@/components/eco/AuthForms';
import EcoShell from '@/components/eco/EcoShell';
import styles from '@/components/eco/eco.module.css';
import { googleLogin } from '@/lib/eco/loginAction';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Реєстрація — Екомоніторинг',
  description: 'Створити акаунт екомоніторингу через email або Google.',
  path: '/ecomonitoring/register',
  noIndex: true,
});

export default async function EcoRegisterPage() {
  const session = await auth();
  if (session?.user) redirect('/ecomonitoring/cabinet/');

  return (
    <EcoShell active="/ecomonitoring/login/">
      <AuthShell
        kicker="Новий учасник"
        title="Реєстрація"
        lead="Створіть акаунт email — ми надішлемо лист для підтвердження. Або одразу через Google."
        sideTitle="Після реєстрації"
      >
        <GoogleAuthButton action={googleLogin} label="Продовжити з Google" />
        <div className={styles.authDivider}>або email</div>
        <RegisterForm />
        <div className={styles.authLinks}>
          <Link href="/ecomonitoring/login/">Вже є акаунт? Увійти</Link>
        </div>
      </AuthShell>
    </EcoShell>
  );
}
