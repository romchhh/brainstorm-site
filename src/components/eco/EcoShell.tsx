import { auth, signOut } from '@/auth';
import { roleLabel } from '@/lib/eco/queries';
import { getEcoSessionUser } from '@/lib/eco/session';
import EcoFooter from './EcoFooter';
import EcoNav from './EcoNav';
import EcoPwa from './EcoPwa';
import styles from './eco.module.css';

export default async function EcoShell({
  children,
  active,
}: {
  children: React.ReactNode;
  active?: string;
}) {
  const session = await auth();
  const ecoUser = session?.user ? await getEcoSessionUser() : null;

  async function signOutAction() {
    'use server';
    await signOut({ redirectTo: '/ecomonitoring/' });
  }

  return (
    <div className={styles.shell}>
      <EcoNav
        active={active}
        signedIn={Boolean(session?.user)}
        userName={ecoUser?.name || session?.user?.name}
        userImage={ecoUser?.image || session?.user?.image}
        userRole={
          ecoUser?.role
            ? roleLabel(ecoUser.role, 'uk')
            : session?.user?.role
              ? roleLabel(session.user.role, 'uk')
              : null
        }
        signOutAction={signOutAction}
      />
      <EcoPwa />
      <div className={styles.main}>{children}</div>
      <EcoFooter />
    </div>
  );
}
