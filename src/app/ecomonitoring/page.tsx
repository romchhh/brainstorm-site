import type { Metadata } from 'next';
import Link from 'next/link';
import DecorMark from '@/components/DecorMark';
import EcoShell from '@/components/eco/EcoShell';
import { IconArrow, IconBird, IconCabinet, IconLeaf, IconPlus, IconWater } from '@/components/eco/EcoIcons';
import styles from '@/components/eco/eco.module.css';
import { auth } from '@/auth';
import { listSpecies } from '@/lib/eco/db';
import { birdStats, visibleBirds, visibleWater, waterStats } from '@/lib/eco/queries';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Екомоніторинг — Brainstorm',
  description:
    'Громадянська наука для школярів: спостереження за птахами та моніторинг якості води з картами й фото-підтвердженнями.',
  path: '/ecomonitoring',
  image: '/about-outdoor.jpg',
});

export const dynamic = 'force-dynamic';

export default async function EcomonitoringPage() {
  const session = await auth();
  const birds = birdStats('uk');
  const water = waterStats();
  const species = listSpecies('uk').slice(0, 8);
  const recentBirds = visibleBirds(null, 'uk')
    .filter((b) => !b.hidden)
    .slice()
    .sort((a, b) => b.observedAt.localeCompare(a.observedAt) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);
  const recentWater = visibleWater(null)
    .filter((s) => !s.hidden)
    .slice()
    .sort((a, b) => b.sampledAt.localeCompare(a.sampledAt) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  const feed = [
    ...recentBirds.map((item) => ({
      id: item.id,
      kind: 'bird' as const,
      title: item.speciesName,
      meta: `${item.observedAt} · ${item.count} ос. · ${item.authorName}`,
      photo: item.photos[0],
      href: '/ecomonitoring/birds/',
    })),
    ...recentWater.map((item) => ({
      id: item.id,
      kind: 'water' as const,
      title: item.waterbodyName,
      meta: `${item.sampledAt} · ${item.authorName}`,
      photo: item.photos[0],
      href: '/ecomonitoring/water/',
    })),
  ].slice(0, 6);

  return (
    <EcoShell active="/ecomonitoring/">
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <DecorMark tone="blue" className={styles.wave} width={88} height={20} />
          <p className={styles.kicker}>
            <IconLeaf size={14} />
            Екомоніторинг · Волинь
          </p>
          <h1 className={styles.title}>
            Птахи і вода <em className={styles.titleAccent}>на спільній карті</em>
          </h1>
          <p className={styles.lead}>
            Для учнів і вчителів: короткі форми, GPS, фото й відкриті дані громади.
          </p>
          <div className={styles.actions}>
            {session?.user ? (
              <Link href="/ecomonitoring/cabinet/" className="ui-btn ui-btn--primary">
                Мій кабінет
              </Link>
            ) : (
              <Link href="/ecomonitoring/login/" className="ui-btn ui-btn--primary">
                Увійти / Зареєструватись
              </Link>
            )}
            <Link href="/ecomonitoring/birds/new/" className={`ui-btn ui-btn--outline ${styles.iconBtn}`}>
              <IconPlus size={16} />
              Додати птаха
            </Link>
            <Link href="/ecomonitoring/water/new/" className={`ui-btn ui-btn--outline ${styles.iconBtn}`}>
              <IconPlus size={16} />
              Додати воду
            </Link>
          </div>
        </div>

        <aside className={styles.heroPanel}>
          <div className={styles.heroPanelTitle}>Зараз у базі</div>
          <div className={styles.statsGrid}>
            <div className={`${styles.stat} ${styles.statBird}`}>
              <div className={styles.statValue}>{birds.totalObservations}</div>
              <div className={styles.statLabel}>спостережень птахів</div>
            </div>
            <div className={`${styles.stat} ${styles.statGreen}`}>
              <div className={styles.statValue}>{birds.totalIndividuals}</div>
              <div className={styles.statLabel}>особин</div>
            </div>
            <div className={`${styles.stat} ${styles.statWater}`}>
              <div className={styles.statValue}>{water.totalSamples}</div>
              <div className={styles.statLabel}>проб води</div>
            </div>
            <div className={`${styles.stat} ${styles.statPink}`}>
              <div className={styles.statValue}>{birds.speciesCatalog}</div>
              <div className={styles.statLabel}>видів у довіднику</div>
            </div>
          </div>
          <div className={styles.actions}>
            <Link href="/ecomonitoring/birds/" className="ui-btn ui-btn--outline">
              Карта птахів
            </Link>
            <Link href="/ecomonitoring/water/" className="ui-btn ui-btn--outline">
              Карта води
            </Link>
          </div>
        </aside>
      </section>

      <section className={styles.cardGrid}>
        <Link href="/ecomonitoring/birds/new/" className={`${styles.card} ${styles.cardToneBird}`}>
          <h2 className={styles.cardTitle}>
            <IconPlus className={styles.cardIcon} size={18} />
            Додати птаха
          </h2>
          <p className={styles.cardText}>Вид, місце на карті, фото за бажанням.</p>
          <span className={styles.cardArrow} aria-hidden>
            <IconArrow size={22} />
          </span>
        </Link>
        <Link href="/ecomonitoring/water/new/" className={`${styles.card} ${styles.cardToneWater}`}>
          <h2 className={styles.cardTitle}>
            <IconPlus className={styles.cardIcon} size={18} />
            Додати пробу води
          </h2>
          <p className={styles.cardText}>Водойма, виміри й точка відбору.</p>
          <span className={styles.cardArrow} aria-hidden>
            <IconArrow size={22} />
          </span>
        </Link>
        <Link href="/ecomonitoring/cabinet/" className={`${styles.card} ${styles.cardToneCab}`}>
          <h2 className={styles.cardTitle}>
            <IconCabinet className={styles.cardIcon} size={18} />
            Кабінет
          </h2>
          <p className={styles.cardText}>Історія записів і експорт даних.</p>
          <span className={styles.cardArrow} aria-hidden>
            <IconArrow size={22} />
          </span>
        </Link>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Як це працює</h2>
            <p className={styles.sectionLead}>Три кроки від спостереження до спільної карти громади.</p>
          </div>
        </div>
        <div className={styles.stepGrid}>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>01</span>
            <h3>Увійдіть</h3>
            <p>Google або email — і можна додавати записи з телефону чи ноутбука.</p>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>02</span>
            <h3>Зафіксуйте</h3>
            <p>Птах або проба води: GPS / точка на карті, короткі поля й фото за бажанням.</p>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>03</span>
            <h3>Дивіться разом</h3>
            <p>Спільні карти, статистика й експорт для уроків і звітів школи.</p>
          </article>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Довідник видів</h2>
            <p className={styles.sectionLead}>Швидкий вибір у формі — з фото для розпізнавання.</p>
          </div>
          <Link href="/ecomonitoring/species/" className="ui-btn ui-btn--outline">
            Усі види
          </Link>
        </div>
        <div className={styles.speciesRail}>
          {species.map((item) => (
            <Link key={item.id} href="/ecomonitoring/species/" className={styles.speciesRailItem}>
              {item.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photo} alt="" />
              ) : null}
              <strong>{item.nameUk}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Останні записи</h2>
          <Link href="/ecomonitoring/stats/" className="ui-btn ui-btn--outline">
            Статистика
          </Link>
        </div>
        <div className={styles.panel}>
          {feed.length ? (
            feed.map((item) => (
              <Link key={item.id} href={item.href} className={styles.activityRow}>
                {item.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.photo} alt="" className={styles.activityThumb} />
                ) : (
                  <span className={`${styles.activityThumb} ${styles.activityThumbIcon}`}>
                    {item.kind === 'bird' ? <IconBird size={18} /> : <IconWater size={18} />}
                  </span>
                )}
                <div>
                  <strong>{item.title}</strong>
                  <div className={styles.mapHint}>{item.meta}</div>
                </div>
                <span className={styles.activityKind} data-kind={item.kind}>
                  {item.kind === 'bird' ? 'птах' : 'вода'}
                </span>
              </Link>
            ))
          ) : (
            <div className={styles.empty}>
              <div className={styles.emptyTitle}>Поки тихо</div>
              <p className={styles.mapHint}>Станьте першими — додайте спостереження птаха або пробу води.</p>
            </div>
          )}
        </div>
      </section>
    </EcoShell>
  );
}
