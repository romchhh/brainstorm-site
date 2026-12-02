'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import styles from './eco.module.css';

type BirdStats = {
  totalObservations: number;
  totalIndividuals: number;
  speciesCatalog: number;
  topSpecies: { name: string; count: number }[];
  communities: { name: string; count: number }[];
  seasonal: { month: string; count: number }[];
};

type WaterStats = {
  totalSamples: number;
  waterbodies: { name: string; count: number }[];
  avgParams: {
    key: string;
    label: string;
    unit: string;
    average: number | null;
    outOfNorm: boolean;
    minNorm: number | null;
    maxNorm: number | null;
  }[];
  timeline: {
    id: string;
    date: string;
    waterbody: string;
    values: Record<string, number | null>;
  }[];
};

function monthLabel(ym: string) {
  const [y, m] = ym.split('-');
  const names = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  const idx = Number(m) - 1;
  return `${names[idx] || m} ${y}`;
}

function sparkPath(values: number[], width: number, height: number) {
  if (!values.length) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 8) - 4;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function StatsPanels({ birds, water }: { birds: BirdStats; water: WaterStats }) {
  const maxSpecies = Math.max(1, ...birds.topSpecies.map((item) => item.count));
  const maxSeason = Math.max(1, ...birds.seasonal.map((item) => item.count));
  const maxWaterbody = Math.max(1, ...water.waterbodies.map((item) => item.count));
  const [paramKey, setParamKey] = useState(water.avgParams[0]?.key || 'ph');

  const series = useMemo(() => {
    const map = new Map<string, { date: string; value: number }[]>();
    for (const row of water.timeline || []) {
      const value = row.values?.[paramKey];
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const list = map.get(row.waterbody) || [];
      list.push({ date: row.date, value });
      map.set(row.waterbody, list);
    }
    return [...map.entries()]
      .map(([name, points]) => ({
        name,
        points: points.sort((a, b) => a.date.localeCompare(b.date)),
      }))
      .sort((a, b) => b.points.length - a.points.length)
      .slice(0, 6);
  }, [water.timeline, paramKey]);

  const selectedParam = water.avgParams.find((p) => p.key === paramKey);

  return (
    <>
      <div className={styles.statsWide}>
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

      <div className={styles.actions} style={{ marginBottom: 28 }}>
        <Link href="/ecomonitoring/birds/" className="ui-btn ui-btn--outline">
          Карта птахів
        </Link>
        <Link href="/ecomonitoring/water/" className="ui-btn ui-btn--outline">
          Карта води
        </Link>
        <Link href="/ecomonitoring/species/" className="ui-btn ui-btn--outline">
          Довідник
        </Link>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Птахи</h2>
            <p className={styles.sectionLead}>Топ видів, сезонність і географія спостережень.</p>
          </div>
        </div>
        <div className={styles.split}>
          <div className={styles.panel}>
            <h3 className={styles.cardTitle}>ТОП видів (за особинами)</h3>
            <div className={styles.barList}>
              {birds.topSpecies.map((item) => (
                <div key={item.name} className={styles.barRow}>
                  <div>
                    <div>{item.name}</div>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{ width: `${(item.count / maxSpecies) * 100}%` }} />
                    </div>
                  </div>
                  <strong>{item.count}</strong>
                </div>
              ))}
              {!birds.topSpecies.length ? (
                <div className={styles.empty}>
                  <div className={styles.emptyTitle}>Ще немає даних</div>
                </div>
              ) : null}
            </div>
          </div>
          <div className={styles.panel}>
            <h3 className={styles.cardTitle}>Сезонна динаміка</h3>
            <div className={styles.barList}>
              {birds.seasonal.map((item) => (
                <div key={item.month} className={styles.barRow}>
                  <div>
                    <div>{monthLabel(item.month)}</div>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{ width: `${(item.count / maxSeason) * 100}%` }} />
                    </div>
                  </div>
                  <strong>{item.count}</strong>
                </div>
              ))}
              {!birds.seasonal.length ? (
                <div className={styles.empty}>
                  <div className={styles.emptyTitle}>Ще немає даних</div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className={styles.panel} style={{ marginTop: 14 }}>
          <h3 className={styles.cardTitle}>По громадах</h3>
          <div className={styles.list} style={{ maxHeight: 280 }}>
            {birds.communities.map((item) => (
              <div key={item.name} className={styles.row}>
                <strong>{item.name}</strong>
                <span className={styles.badge}>{item.count} записів</span>
              </div>
            ))}
            {!birds.communities.length ? <p className={styles.mapHint}>Ще немає даних.</p> : null}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Вода</h2>
            <p className={styles.sectionLead}>
              Середні значення, порівняння водойм і зміна показників у часі.
            </p>
          </div>
        </div>
        <div className={styles.split}>
          <div className={styles.panel}>
            <h3 className={styles.cardTitle}>Середні показники</h3>
            <div className={styles.list} style={{ maxHeight: 420 }}>
              {water.avgParams.map((param) => (
                <div key={param.key} className={styles.row}>
                  <div>
                    <strong className={param.outOfNorm ? styles.outOfNorm : undefined}>{param.label}</strong>
                    <div className={styles.mapHint}>
                      норма:{' '}
                      {param.minNorm != null || param.maxNorm != null
                        ? `${param.minNorm ?? '…'}–${param.maxNorm ?? '…'}`
                        : 'не задано'}
                    </div>
                  </div>
                  <span className={param.outOfNorm ? styles.outOfNorm : undefined}>
                    {param.average == null ? '—' : `${param.average}${param.unit ? ` ${param.unit}` : ''}`}
                    {param.outOfNorm ? ' ⚠' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.panel}>
            <h3 className={styles.cardTitle}>Порівняння водойм</h3>
            <div className={styles.barList}>
              {water.waterbodies
                .slice()
                .sort((a, b) => b.count - a.count)
                .map((item) => (
                  <div key={item.name} className={styles.barRow}>
                    <div>
                      <div>{item.name}</div>
                      <div className={styles.barTrack}>
                        <div
                          className={`${styles.barFill} ${styles.barFillBlue}`}
                          style={{ width: `${(item.count / maxWaterbody) * 100}%` }}
                        />
                      </div>
                    </div>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              {!water.waterbodies.length ? (
                <div className={styles.empty}>
                  <div className={styles.emptyTitle}>Ще немає проб</div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className={styles.panel} style={{ marginTop: 14 }}>
          <div className={styles.sectionHead} style={{ marginBottom: 12 }}>
            <h3 className={styles.cardTitle}>Зміна показників у часі</h3>
            <select
              value={paramKey}
              onChange={(e) => setParamKey(e.target.value)}
              aria-label="Параметр для графіка"
              style={{ minHeight: 42, borderRadius: 12, padding: '0 12px' }}
            >
              {water.avgParams.map((param) => (
                <option key={param.key} value={param.key}>
                  {param.label}
                </option>
              ))}
            </select>
          </div>
          {selectedParam ? (
            <p className={styles.mapHint} style={{ marginBottom: 12 }}>
              {selectedParam.label}
              {selectedParam.unit ? `, ${selectedParam.unit}` : ''}
              {selectedParam.minNorm != null || selectedParam.maxNorm != null
                ? ` · норма ${selectedParam.minNorm ?? '…'}–${selectedParam.maxNorm ?? '…'}`
                : ''}
            </p>
          ) : null}
          <div className={styles.chartGrid}>
            {series.map((item) => {
              const values = item.points.map((p) => p.value);
              const last = values[values.length - 1];
              const out =
                last != null &&
                selectedParam &&
                ((selectedParam.minNorm != null && last < selectedParam.minNorm) ||
                  (selectedParam.maxNorm != null && last > selectedParam.maxNorm));
              return (
                <article key={item.name} className={styles.chartCard}>
                  <div className={styles.chartHead}>
                    <strong>{item.name}</strong>
                    <span className={out ? styles.outOfNorm : undefined}>
                      {last != null ? last : '—'}
                      {selectedParam?.unit ? ` ${selectedParam.unit}` : ''}
                    </span>
                  </div>
                  <svg viewBox="0 0 240 72" className={styles.chartSvg} role="img" aria-label={item.name}>
                    <path d={sparkPath(values, 240, 72)} fill="none" stroke="currentColor" strokeWidth="2.5" />
                  </svg>
                  <div className={styles.mapHint}>
                    {item.points[0]?.date} → {item.points[item.points.length - 1]?.date} · {item.points.length} точок
                  </div>
                </article>
              );
            })}
            {!series.length ? (
              <div className={styles.empty}>
                <div className={styles.emptyTitle}>Немає даних для графіка</div>
                <p className={styles.mapHint}>Додайте проби з обраним параметром.</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
