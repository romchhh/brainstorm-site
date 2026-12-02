import type { Metadata } from 'next';
import Link from 'next/link';
import EcoShell from '@/components/eco/EcoShell';
import { IconBook, IconPlus } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { listSpecies } from '@/lib/eco/db';
import { visibleBirds } from '@/lib/eco/queries';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Довідник видів — Екомоніторинг',
  description: 'Каталог птахів для спостережень громадянської науки Brainstorm.',
  path: '/ecomonitoring/species',
});

export const dynamic = 'force-dynamic';

export default function SpeciesPage() {
  const species = listSpecies('uk');
  const birds = visibleBirds(null, 'uk').filter((b) => !b.hidden);
  const counts = new Map<string, number>();
  for (const bird of birds) {
    counts.set(bird.speciesId, (counts.get(bird.speciesId) || 0) + bird.count);
  }

  return (
    <EcoShell active="/ecomonitoring/species/">
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.kicker}>
            <IconBook size={14} />
            Довідник
          </p>
          <h1 className={styles.sectionTitle}>Види птахів</h1>
          <p className={styles.sectionLead}>
            {species.length} видів із фото, коротким описом і поширенням. Кількість — сума особин у відкритих
            записах.
          </p>
        </div>
        <Link href="/ecomonitoring/birds/new/" className={`ui-btn ui-btn--primary ${styles.iconBtn}`}>
          <IconPlus size={16} />
          Додати спостереження
        </Link>
      </div>

      <div className={styles.speciesGrid}>
        {species.map((item, index) => {
          const count = counts.get(item.id) || 0;
          return (
            <article key={item.id} className={styles.speciesCard}>
              {item.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photo} alt={item.nameUk} className={styles.speciesPhoto} />
              ) : null}
              <div className={styles.speciesBody}>
                <div className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</div>
                <h2 className={styles.cardTitle}>{item.nameUk}</h2>
                <p className={styles.speciesLatin}>{item.nameLatin}</p>
                <p className={styles.mapHint}>{item.nameEn}</p>
                {item.descriptionUk ? <p className={styles.speciesDesc}>{item.descriptionUk}</p> : null}
                {item.rangeUk ? (
                  <p className={styles.speciesRange}>
                    <strong>Поширення:</strong> {item.rangeUk}
                  </p>
                ) : null}
                <div className={styles.actions} style={{ marginTop: 12 }}>
                  <span className={styles.badge}>{count ? `${count} ос.` : 'ще немає'}</span>
                  <Link
                    href={`/ecomonitoring/birds/?species=${encodeURIComponent(item.id)}`}
                    className="ui-btn ui-btn--outline"
                  >
                    На карті
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </EcoShell>
  );
}
