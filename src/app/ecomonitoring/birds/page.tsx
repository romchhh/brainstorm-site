import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import EcoShell from '@/components/eco/EcoShell';
import BirdsExplorer from '@/components/eco/BirdsExplorer';
import { IconBird, IconPlus } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { getEcoSessionUser } from '@/lib/eco/session';
import { listSpecies } from '@/lib/eco/db';
import { visibleBirds } from '@/lib/eco/queries';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Карта птахів — Екомоніторинг',
  description: 'Спостереження за птахами на карті з фільтрами та фото-підтвердженнями.',
  path: '/ecomonitoring/birds',
});

export const dynamic = 'force-dynamic';

export default async function BirdsPage() {
  const user = await getEcoSessionUser();
  const items = visibleBirds(user, 'uk');
  const species = listSpecies('uk');
  const canModerate = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <EcoShell active="/ecomonitoring/birds/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconBird size={14} />
            Модуль · птахи
          </p>
          <h1 className={styles.sectionTitle}>Спостереження за птахами</h1>
          <p className={styles.sectionLead}>
            Фільтри, карта та деталі запису. Зелена позначка — є фото, жовта — без фото.
          </p>
        </div>
        <div className={styles.actions}>
          <Link href="/ecomonitoring/species/" className="ui-btn ui-btn--outline">
            Довідник
          </Link>
          <Link href="/ecomonitoring/birds/new/" className={`ui-btn ui-btn--primary ${styles.iconBtn}`}>
            <IconPlus size={16} />
            Додати запис
          </Link>
        </div>
      </div>
      <Suspense fallback={<div className={styles.panel}>Завантаження карти…</div>}>
        <BirdsExplorer items={items} species={species} canModerate={canModerate} />
      </Suspense>
    </EcoShell>
  );
}
