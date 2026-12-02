import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import EcoShell from '@/components/eco/EcoShell';
import BirdForm from '@/components/eco/BirdForm';
import { IconBird } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { auth } from '@/auth';
import { listSpecies } from '@/lib/eco/db';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Нове спостереження птаха',
  description: 'Форма внесення спостереження за птахами.',
  path: '/ecomonitoring/birds/new',
  noIndex: true,
});

export default async function NewBirdPage() {
  const session = await auth();
  if (!session?.user) redirect('/ecomonitoring/login/');
  const species = listSpecies('uk');

  return (
    <EcoShell active="/ecomonitoring/birds/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconBird size={14} />
            Новий запис
          </p>
          <h1 className={styles.sectionTitle}>Спостереження птаха</h1>
          <p className={styles.sectionLead}>Чотири короткі кроки: вид, дата, місце й фото.</p>
        </div>
        <Link href="/ecomonitoring/birds/" className="ui-btn ui-btn--outline">
          До карти
        </Link>
      </div>
      <BirdForm species={species} />
    </EcoShell>
  );
}
