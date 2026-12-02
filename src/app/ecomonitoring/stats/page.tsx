import type { Metadata } from 'next';
import EcoShell from '@/components/eco/EcoShell';
import StatsPanels from '@/components/eco/StatsPanels';
import { IconChart } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { birdStats, waterStats } from '@/lib/eco/queries';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Статистика — Екомоніторинг',
  description: 'Візуалізація спостережень птахів і якості води.',
  path: '/ecomonitoring/stats',
});

export const dynamic = 'force-dynamic';

export default function EcoStatsPage() {
  const birds = birdStats('uk');
  const water = waterStats();

  return (
    <EcoShell active="/ecomonitoring/stats/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconChart size={14} />
            Аналітика
          </p>
          <h1 className={styles.sectionTitle}>Результати спостережень</h1>
          <p className={styles.sectionLead}>
            Зведені показники по птахах і воді — для уроків, звітів і публічних презентацій.
          </p>
        </div>
      </div>
      <StatsPanels birds={birds} water={water} />
    </EcoShell>
  );
}
