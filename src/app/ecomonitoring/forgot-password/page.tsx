import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AuthShell from '@/components/eco/AuthShell';
import { ForgotForm } from '@/components/eco/AuthForms';
import EcoShell from '@/components/eco/EcoShell';
import styles from '@/components/eco/eco.module.css';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Скидання пароля — Екомоніторинг',
  description: 'Відновлення доступу до кабінету екомоніторингу.',
  path: '/ecomonitoring/forgot-password',
  noIndex: true,
});

export default async function ForgotPasswordPage() {
  const session = await auth();
  if (session?.user) redirect('/ecomonitoring/cabinet/');

  return (
    <EcoShell active="/ecomonitoring/login/">
      <AuthShell
        kicker="Відновлення"
        title="Забули пароль?"
        lead="Вкажіть email — надішлемо посилання для нового пароля (дійсне 1 годину)."
        sideTitle="Підказка"
      >
        <ForgotForm />
        <div className={styles.authLinks}>
          <Link href="/ecomonitoring/login/">Назад до входу</Link>
          <Link href="/ecomonitoring/register/">Зареєструватись</Link>
        </div>
      </AuthShell>
    </EcoShell>
  );
}
