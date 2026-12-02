'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { IconCheck, IconGps } from './EcoIcons';
import styles from './eco.module.css';

const EcoMap = dynamic(() => import('./EcoMap'), { ssr: false });

type Props = {
  lat: number | null;
  lng: number | null;
  placeLabel: string;
  community: string;
  onChange: (next: { lat: number | null; lng: number | null; placeLabel: string; community: string }) => void;
};

const COMMUNITIES = [
  'Луцька громада',
  'Боратинська громада',
  'Підгайцівська громада',
  'Волинська область',
];

export default function LocationFields({ lat, lng, placeLabel, community, onChange }: Props) {
  const [gpsError, setGpsError] = useState('');
  const [gpsBusy, setGpsBusy] = useState(false);

  function useGps() {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Геолокація недоступна на цьому пристрої');
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          placeLabel,
          community,
        });
        setGpsBusy(false);
      },
      () => {
        setGpsError('Не вдалося отримати GPS. Поставте точку на карті.');
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  return (
    <div className={styles.fieldFull}>
      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label htmlFor="placeLabel">Орієнтир</label>
          <input
            id="placeLabel"
            value={placeLabel}
            onChange={(e) => onChange({ lat, lng, placeLabel: e.target.value, community })}
            placeholder="набережна Стиру"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="community">Громада</label>
          <input
            id="community"
            value={community}
            onChange={(e) => onChange({ lat, lng, placeLabel, community: e.target.value })}
            placeholder="Луцька громада"
            list="eco-communities"
          />
          <datalist id="eco-communities">
            {COMMUNITIES.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>
      </div>

      <div className={styles.locToolbar}>
        <button type="button" className={`ui-btn ui-btn--outline ${styles.iconBtn}`} onClick={useGps} disabled={gpsBusy}>
          <IconGps size={16} />
          {gpsBusy ? 'Шукаємо…' : 'Мій GPS'}
        </button>
        {lat != null && lng != null ? (
          <span className={styles.coordChip}>
            <IconCheck size={14} />
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        ) : (
          <span className={styles.error}>Оберіть точку на карті</span>
        )}
      </div>
      {gpsError ? <p className={styles.error}>{gpsError}</p> : null}

      <div className={styles.mapWrap}>
        <EcoMap
          points={[]}
          pickMode
          showLegend={false}
          pickValue={lat != null && lng != null ? { lat, lng } : null}
          onPick={(coords) => onChange({ ...coords, placeLabel, community })}
          zoom={12}
        />
      </div>
    </div>
  );
}
