import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import EcoShell from '@/components/eco/EcoShell';
import WaterForm from '@/components/eco/WaterForm';
import { IconWater } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { auth } from '@/auth';
import { listWaterParams } from '@/lib/eco/db';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Нова проба води',
  description: 'Форма внесення результатів аналізу якості води.',
  path: '/ecomonitoring/water/new',
  noIndex: true,
});

export default async function NewWaterPage() {
  const session = await auth();
  if (!session?.user) redirect('/ecomonitoring/login/');
  const params = listWaterParams();

  return (
    <EcoShell active="/ecomonitoring/water/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconWater size={14} />
            Новий запис
          </p>
          <h1 className={styles.sectionTitle}>Проба води</h1>
          <p className={styles.sectionLead}>Водойма, параметри, точка відбору й фото місця.</p>
        </div>
        <Link href="/ecomonitoring/water/" className="ui-btn ui-btn--outline">
          До карти
        </Link>
      </div>
      <WaterForm params={params} />
    </EcoShell>
  );
}
