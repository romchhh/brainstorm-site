'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { BirdSpecies } from '@/lib/eco/types';
import { IconBird, IconCamera, IconClock, IconPin, IconSearch, IconX } from './EcoIcons';
import { enqueueOfflineObservation } from './EcoPwa';
import LocationFields from './LocationFields';
import PhotoUploader from './PhotoUploader';
import styles from './eco.module.css';

type Props = {
  species: BirdSpecies[];
};

export default function BirdForm({ species }: Props) {
  const router = useRouter();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [speciesId, setSpeciesId] = useState(species[0]?.id || '');
  const [query, setQuery] = useState('');
  const [observedAt, setObservedAt] = useState(today);
  const [observedTime, setObservedTime] = useState('');
  const [count, setCount] = useState('1');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [placeLabel, setPlaceLabel] = useState('');
  const [community, setCommunity] = useState('Луцька громада');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return species;
    return species.filter(
      (item) =>
        item.nameUk.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.nameLatin.toLowerCase().includes(q),
    );
  }, [species, query]);

  const selectedSpecies = species.find((item) => item.id === speciesId);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    if (lat == null || lng == null) {
      setError('Поставте точку на карті або візьміть GPS');
      return;
    }
    if (!speciesId) {
      setError('Оберіть вид птаха');
      return;
    }
    setBusy(true);
    const payload = {
      speciesId,
      observedAt,
      observedTime,
      count: Number(count),
      lat,
      lng,
      placeLabel,
      community,
      comment,
      photos,
    };
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineObservation('bird', payload);
        setOk('Збережено офлайн — синхронізується після мережі');
        setBusy(false);
        return;
      }
      const res = await fetch('/api/eco/birds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'failed');
      }
      setOk('Спостереження збережено');
      router.push('/ecomonitoring/birds/');
      router.refresh();
    } catch (err) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        enqueueOfflineObservation('bird', payload);
        setOk('Збережено офлайн — синхронізується після мережі');
        return;
      }
      const code = err instanceof Error ? err.message : '';
      setError(
        code === 'unauthorized'
          ? 'Увійдіть через Google, щоб додати запис'
          : 'Перевірте поля: вид, дата, кількість і точка на карті',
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
            <IconBird className={styles.formSectionIcon} size={18} />
            Вид
          </h2>
          <p className={styles.formSectionLead}>Знайдіть птаха в довіднику</p>
        </div>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="speciesSearch">Пошук</label>
            <div className={styles.inputWithIcon}>
              <IconSearch className={styles.inputIcon} size={16} />
              <input
                id="speciesSearch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="лелека, tit, Ciconia"
              />
            </div>
          </div>
          <div className={styles.field}>
            <label htmlFor="speciesId">Назва</label>
            <select
              id="speciesId"
              value={speciesId}
              onChange={(e) => setSpeciesId(e.target.value)}
              required
            >
              {!filtered.length ? <option value="">Нічого не знайдено</option> : null}
              {filtered.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nameUk} — {item.nameLatin}
                </option>
              ))}
            </select>
          </div>
          {selectedSpecies ? (
            <p className={`${styles.speciesChip} ${styles.fieldFull}`}>
              <IconBird size={14} />
              <span>
                {selectedSpecies.nameUk}
                <em> {selectedSpecies.nameLatin}</em>
              </span>
              <Link href="/ecomonitoring/species/">усі види</Link>
            </p>
          ) : null}
        </div>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconClock className={styles.formSectionIcon} size={18} />
            Коли і скільки
          </h2>
          <p className={styles.formSectionLead}>Дата спостереження та кількість особин</p>
        </div>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="observedAt">Дата</label>
            <input
              id="observedAt"
              type="date"
              value={observedAt}
              max={today}
              onChange={(e) => setObservedAt(e.target.value)}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="observedTime">Час</label>
            <input
              id="observedTime"
              type="time"
              value={observedTime}
              onChange={(e) => setObservedTime(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="count">Особин</label>
            <input
              id="count"
              type="number"
              min={1}
              max={5000}
              step={1}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              required
            />
          </div>
          <div className={`${styles.field} ${styles.fieldFull}`}>
            <label htmlFor="comment">Коментар</label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Поведінка, погода…"
              rows={3}
            />
          </div>
        </div>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formSectionHead}>
          <h2 className={styles.formSectionTitle}>
            <IconPin className={styles.formSectionIcon} size={18} />
            Місце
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
            Фото
          </h2>
          <p className={styles.formSectionLead}>Необовʼязково, але підтверджує запис на карті</p>
        </div>
        <PhotoUploader value={photos} onChange={setPhotos} />
      </section>

      <div className={styles.formFooter}>
        <button type="submit" className={`ui-btn ui-btn--primary ${styles.iconBtn}`} disabled={busy}>
          <IconBird size={16} />
          {busy ? 'Збереження…' : 'Зберегти спостереження'}
        </button>
        <Link
          href="/ecomonitoring/birds/"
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
