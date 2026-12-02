'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { WaterParam, WaterSampleView } from '@/lib/eco/types';
import { IconEye, IconEyeOff } from './EcoIcons';
import styles from './eco.module.css';

const EcoMap = dynamic(() => import('./EcoMap'), { ssr: false });

type Props = {
  items: WaterSampleView[];
  params: WaterParam[];
  canModerate?: boolean;
};

function isOutOfNorm(param: WaterParam, value: number) {
  return (
    (param.minNorm != null && value < param.minNorm) || (param.maxNorm != null && value > param.maxNorm)
  );
}

export default function WaterExplorer({ items, params, canModerate }: Props) {
  const [waterbody, setWaterbody] = useState('');
  const [paramKey, setParamKey] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [outOnly, setOutOnly] = useState(false);
  const [photoOnly, setPhotoOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rows, setRows] = useState(items);

  useEffect(() => {
    setRows(items);
  }, [items]);

  const filtered = useMemo(() => {
    return rows.filter((item) => {
      if (waterbody && !item.waterbodyName.toLowerCase().includes(waterbody.toLowerCase())) return false;
      if (from && item.sampledAt < from) return false;
      if (to && item.sampledAt > to) return false;
      if (paramKey && typeof item.values[paramKey] !== 'number') return false;
      if (photoOnly && !item.confirmed) return false;
      if (outOnly) {
        const hasOut = params.some((param) => {
          const value = item.values[param.key];
          return typeof value === 'number' && isOutOfNorm(param, value);
        });
        if (!hasOut) return false;
      }
      return true;
    });
  }, [rows, waterbody, from, to, paramKey, photoOnly, outOnly, params]);

  const selected = filtered.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    if (selectedId && !filtered.some((item) => item.id === selectedId)) {
      setSelectedId(null);
    }
  }, [filtered, selectedId]);

  async function toggleHidden(id: string, hidden: boolean) {
    const res = await fetch('/api/eco/water', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, hidden }),
    });
    if (!res.ok) return;
    setRows((prev) => prev.map((item) => (item.id === id ? { ...item, hidden } : item)));
  }

  function clearFilters() {
    setWaterbody('');
    setParamKey('');
    setFrom('');
    setTo('');
    setOutOnly(false);
    setPhotoOnly(false);
  }

  return (
    <div className={styles.split}>
      <div>
        <div className={styles.filters}>
          <input
            value={waterbody}
            onChange={(e) => setWaterbody(e.target.value)}
            placeholder="Водойма"
            aria-label="Водойма"
          />
          <select value={paramKey} onChange={(e) => setParamKey(e.target.value)} aria-label="Параметр">
            <option value="">Усі параметри</option>
            {params.map((param) => (
              <option key={param.id} value={param.key}>
                {param.labelUk}
              </option>
            ))}
          </select>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Від дати" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="До дати" />
          <label className={styles.badge} style={{ cursor: 'pointer', justifyContent: 'center' }}>
            <input
              type="checkbox"
              checked={photoOnly}
              onChange={(e) => setPhotoOnly(e.target.checked)}
              style={{ marginRight: 6 }}
            />
            З фото
          </label>
          <label className={styles.badge} style={{ cursor: 'pointer', justifyContent: 'center' }}>
            <input
              type="checkbox"
              checked={outOnly}
              onChange={(e) => setOutOnly(e.target.checked)}
              style={{ marginRight: 6 }}
            />
            Поза нормою
          </label>
        </div>
        <div className={styles.actions} style={{ marginBottom: 10 }}>
          <span className={styles.mapHint}>
            Показано {filtered.length} з {rows.length}
          </span>
          <button type="button" className="ui-btn ui-btn--outline" onClick={clearFilters}>
            Скинути фільтри
          </button>
        </div>
        <EcoMap
          tall
          cluster
          selectedId={selectedId}
          onSelect={setSelectedId}
          points={filtered.map((item) => ({
            id: item.id,
            lat: item.lat,
            lng: item.lng,
            title: item.waterbodyName,
            subtitle: item.sampledAt,
            meta: item.authorName,
            detail: params
              .map((param) => {
                const value = item.values[param.key];
                if (typeof value !== 'number') return null;
                return `${param.labelUk}: ${value}${param.unit ? ` ${param.unit}` : ''}`;
              })
              .filter(Boolean)
              .join(' · '),
            confirmed: item.confirmed,
            photo: item.photos[0],
            kind: 'water' as const,
          }))}
        />
      </div>

      <div>
        <div className={styles.list}>
          {filtered.map((item) => {
            const outs = params.filter((param) => {
              const value = item.values[param.key];
              return typeof value === 'number' && isOutOfNorm(param, value);
            }).length;
            return (
              <article
                key={item.id}
                className={`${styles.row} ${selectedId === item.id ? styles.rowActive : ''}`}
                onClick={() => setSelectedId(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(item.id);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <span className={styles.badge}>
                  <span className={`${styles.dot} ${item.confirmed ? styles.dotOk : styles.dotWarn}`} />
                  {item.confirmed ? 'фото' : 'без фото'}
                </span>
                <div>
                  <strong>{item.waterbodyName}</strong>
                  <div className={styles.mapHint}>
                    {item.sampledAt} · {item.authorName}
                    {outs ? ` · ${outs} поза нормою` : ''}
                  </div>
                  <div className={styles.mapHint}>
                    {params
                      .map((param) => {
                        const value = item.values[param.key];
                        if (typeof value !== 'number') return null;
                        const out = isOutOfNorm(param, value);
                        return (
                          <span key={param.key} className={out ? styles.outOfNorm : undefined}>
                            {param.labelUk}: {value}
                            {param.unit ? ` ${param.unit}` : ''}
                            {' · '}
                          </span>
                        );
                      })
                      .filter(Boolean)}
                  </div>
                  {item.hidden ? <div className={styles.error}>Приховано</div> : null}
                </div>
                {canModerate ? (
                  <button
                    type="button"
                    className={styles.iconAction}
                    title={item.hidden ? 'Показати' : 'Приховати'}
                    aria-label={item.hidden ? 'Показати' : 'Приховати'}
                    onClick={(e) => {
                      e.stopPropagation();
                      void toggleHidden(item.id, !item.hidden);
                    }}
                  >
                    {item.hidden ? <IconEye size={16} /> : <IconEyeOff size={16} />}
                  </button>
                ) : null}
              </article>
            );
          })}
          {!filtered.length ? (
            <div className={styles.empty}>
              <div className={styles.emptyTitle}>Нічого не знайдено</div>
              <p className={styles.mapHint}>Скиньте фільтри або додайте першу пробу води.</p>
            </div>
          ) : null}
        </div>

        {selected ? (
          <div className={styles.detail}>
            {selected.photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected.photos[0]} alt="" className={styles.detailPhoto} />
            ) : null}
            <div className={styles.detailMeta}>
              <strong>{selected.waterbodyName}</strong>
              <span>{selected.sampledAt}</span>
              <span>
                {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}
                {selected.placeLabel ? ` · ${selected.placeLabel}` : ''}
              </span>
              <span>
                {selected.authorName}
                {selected.schoolName ? ` · ${selected.schoolName}` : ''}
              </span>
              {params.map((param) => {
                const value = selected.values[param.key];
                if (typeof value !== 'number') return null;
                const out = isOutOfNorm(param, value);
                return (
                  <span key={param.key} className={out ? styles.outOfNorm : undefined}>
                    {param.labelUk}: {value}
                    {param.unit ? ` ${param.unit}` : ''}
                    {out ? ' · поза нормою' : ''}
                  </span>
                );
              })}
              {selected.comment ? <span>{selected.comment}</span> : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
