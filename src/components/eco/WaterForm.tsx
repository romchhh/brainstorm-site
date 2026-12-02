'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { WaterParam } from '@/lib/eco/types';
import { IconCamera, IconPin, IconWater, IconX } from './EcoIcons';
import { enqueueOfflineObservation } from './EcoPwa';
import LocationFields from './LocationFields';
import PhotoUploader from './PhotoUploader';
import styles from './eco.module.css';

type Props = {
  params: WaterParam[];
};

function normHint(param: WaterParam) {
  if (param.minNorm != null || param.maxNorm != null) {
    return `${param.minNorm ?? '…'}–${param.maxNorm ?? '…'}${param.unit ? ` ${param.unit}` : ''}`;
  }
  return '';
}

export default function WaterForm({ params }: Props) {
  const router = useRouter();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [waterbodyName, setWaterbodyName] = useState('');
  const [sampledAt, setSampledAt] = useState(today);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [placeLabel, setPlaceLabel] = useState('');
  const [community, setCommunity] = useState('Луцька громада');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const filledParams = params.filter((param) => values[param.key]?.trim()).length;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    if (lat == null || lng == null) {
      setError('Поставте точку відбору на карті або візьміть GPS');
      return;
    }
    setBusy(true);
    const payload = {
      waterbodyName,
      sampledAt,
      lat,
      lng,
      placeLabel,
      community,
      comment,
      photos,
      values,
    };
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineObservation('water', payload);
        setOk('Збережено офлайн — синхронізується після мережі');
        setBusy(false);
        return;
      }
      const res = await fetch('/api/eco/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'failed');
      router.push('/ecomonitoring/water/');
      router.refresh();
    } catch (err) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineObservation('water', payload);
        setOk('Збережено офлайн — синхронізується після мережі');
        return;
      }
      const code = err instanceof Error ? err.message : '';
      setError(
        code === 'unauthorized'
          ? 'Увійдіть через Google, щоб додати запис'
          : 'Перевірте назву водойми, дату та точку на карті',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.formSurface} onSubmit={onSubmit}>
      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconWater className={styles.formSectionIcon} size={18} />
            Водойма
          </h2>
          <p className={styles.formSectionLead}>Назва та дата відбору</p>
        </div>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="waterbodyName">Назва</label>
            <input
              id="waterbodyName"
              value={waterbodyName}
              onChange={(e) => setWaterbodyName(e.target.value)}
              required
              placeholder="р. Стир"
              list="waterbody-suggestions"
            />
            <datalist id="waterbody-suggestions">
              <option value="р. Стир" />
              <option value="р. Сапалаївка" />
              <option value="Теремнівські ставки" />
              <option value="Озеро Світязь" />
            </datalist>
          </div>
          <div className={styles.field}>
            <label htmlFor="sampledAt">Дата</label>
            <input
              id="sampledAt"
              type="date"
              value={sampledAt}
              max={today}
              onChange={(e) => setSampledAt(e.target.value)}
              required
            />
          </div>
        </div>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconWater className={styles.formSectionIcon} size={18} />
            Параметри
          </h2>
          <p className={styles.formSectionLead}>
            Заповніть те, що виміряли · {filledParams}/{params.length}
          </p>
        </div>
        <div className={styles.formGrid}>
          {params.map((param) => {
            const raw = values[param.key];
            const num = raw === '' || raw == null ? null : Number(raw);
            const out =
              num != null &&
              Number.isFinite(num) &&
              ((param.minNorm != null && num < param.minNorm) ||
                (param.maxNorm != null && num > param.maxNorm));
            return (
              <div key={param.id} className={styles.field}>
                <label htmlFor={param.key}>
                  {param.labelUk}
                  {param.unit ? `, ${param.unit}` : ''}
                </label>
                <input
                  id={param.key}
                  type="number"
                  step="any"
                  value={values[param.key] || ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [param.key]: e.target.value }))}
                  placeholder={normHint(param) || '—'}
                  aria-invalid={out || undefined}
                />
                {out ? <span className={styles.outOfNorm}>Поза нормою</span> : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconPin className={styles.formSectionIcon} size={18} />
            Точка відбору
          </h2>
          <p className={styles.formSectionLead}>GPS або клік по карті</p>
        </div>
        <LocationFields
          lat={lat}
          lng={lng}
          placeLabel={placeLabel}
          community={community}
          onChange={(next) => {
            setLat(next.lat);
            setLng(next.lng);
            setPlaceLabel(next.placeLabel);
            setCommunity(next.community);
          }}
        />
      </section>

      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconCamera className={styles.formSectionIcon} size={18} />
            Фото і нотатки
          </h2>
          <p className={styles.formSectionLead}>Місце відбору та короткий коментар</p>
        </div>
        <div className={styles.formGrid}>
          <div className={`${styles.field} ${styles.fieldFull}`}>
            <label htmlFor="comment">Коментар</label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Погода, берег, колір води…"
              rows={3}
            />
          </div>
          <PhotoUploader value={photos} onChange={setPhotos} />
        </div>
      </section>

      <div className={styles.formFooter}>
        <button type="submit" className={`ui-btn ui-btn--primary ${styles.iconBtn}`} disabled={busy}>
          <IconWater size={16} />
          {busy ? 'Збереження…' : 'Зберегти пробу'}
        </button>
        <Link
          href="/ecomonitoring/water/"
          className={styles.iconAction}
          title="Скасувати"
          aria-label="Скасувати"
        >
          <IconX size={18} />
        </Link>
        {error ? <span className={styles.error}>{error}</span> : null}
        {ok ? <span className={styles.ok}>{ok}</span> : null}
      </div>
    </form>
  );
}
