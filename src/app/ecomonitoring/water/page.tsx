import type { Metadata } from 'next';
import Link from 'next/link';
import EcoShell from '@/components/eco/EcoShell';
import WaterExplorer from '@/components/eco/WaterExplorer';
import { IconPlus, IconWater } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { listWaterParams } from '@/lib/eco/db';
import { visibleWater } from '@/lib/eco/queries';
import { getEcoSessionUser } from '@/lib/eco/session';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Карта якості води — Екомоніторинг',
  description: 'Точки вимірювання якості води з параметрами аналізу та фото місця відбору.',
  path: '/ecomonitoring/water',
});

export const dynamic = 'force-dynamic';

export default async function WaterPage() {
  const user = await getEcoSessionUser();
  const items = visibleWater(user);
  const params = listWaterParams();
  const canModerate = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <EcoShell active="/ecomonitoring/water/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconWater size={14} />
            Модуль · вода
          </p>
          <h1 className={styles.sectionTitle}>Якість води</h1>
          <p className={styles.sectionLead}>
            Проби на карті з фільтрами, підсвіткою поза нормою та деталями вимірювань.
          </p>
        </div>
        <Link href="/ecomonitoring/water/new/" className={`ui-btn ui-btn--primary ${styles.iconBtn}`}>
          <IconPlus size={16} />
          Додати пробу
        </Link>
      </div>
      <WaterExplorer items={items} params={params} canModerate={canModerate} />
    </EcoShell>
  );
}
