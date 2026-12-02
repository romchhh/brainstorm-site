'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { BirdObservationView, BirdSpecies } from '@/lib/eco/types';
import { IconCheck, IconEye, IconEyeOff, IconPencil, IconSave, IconX } from './EcoIcons';
import styles from './eco.module.css';

const EcoMap = dynamic(() => import('./EcoMap'), { ssr: false });

type Props = {
  items: BirdObservationView[];
  species: BirdSpecies[];
  canModerate?: boolean;
};

export default function BirdsExplorer({ items, species, canModerate }: Props) {
  const searchParams = useSearchParams();
  const initialSpecies = searchParams.get('species') || '';
  const [speciesId, setSpeciesId] = useState(initialSpecies);
  const [community, setCommunity] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [photoOnly, setPhotoOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rows, setRows] = useState(items);
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState({ count: '1', comment: '', observedAt: '', observedTime: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = searchParams.get('species') || '';
    if (next) setSpeciesId(next);
  }, [searchParams]);

  useEffect(() => {
    setRows(items);
  }, [items]);

  const communities = useMemo(
    () => [...new Set(items.map((item) => item.community).filter(Boolean))].sort(),
    [items],
  );

  const schools = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (item.schoolId && item.schoolName) map.set(item.schoolId, item.schoolName);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], 'uk'));
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((item) => {
      if (speciesId && item.speciesId !== speciesId) return false;
      if (community && item.community !== community) return false;
      if (schoolId && item.schoolId !== schoolId) return false;
      if (from && item.observedAt < from) return false;
      if (to && item.observedAt > to) return false;
      if (photoOnly && !item.confirmed) return false;
      if (
        q &&
        !`${item.speciesName} ${item.authorName} ${item.placeLabel} ${item.schoolName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, speciesId, community, schoolId, from, to, photoOnly, query]);

  const selected = filtered.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    if (selectedId && !filtered.some((item) => item.id === selectedId)) {
      setSelectedId(null);
      setEditing(false);
    }
  }, [filtered, selectedId]);

  useEffect(() => {
    if (!selected) return;
    setEditDraft({
      count: String(selected.count),
      comment: selected.comment || '',
      observedAt: selected.observedAt,
      observedTime: selected.observedTime || '',
    });
    setEditing(false);
  }, [selected?.id]);

  async function toggleHidden(id: string, hidden: boolean) {
    const res = await fetch('/api/eco/birds', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, hidden }),
    });
    if (!res.ok) return;
    setRows((prev) => prev.map((item) => (item.id === id ? { ...item, hidden } : item)));
  }

  async function saveEdit() {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch('/api/eco/birds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          count: Number(editDraft.count),
          comment: editDraft.comment,
          observedAt: editDraft.observedAt,
          observedTime: editDraft.observedTime,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return;
      setRows((prev) =>
        prev.map((item) =>
          item.id === selected.id
            ? {
                ...item,
                count: Number(editDraft.count) || item.count,
                comment: editDraft.comment,
                observedAt: editDraft.observedAt,
                observedTime: editDraft.observedTime,
              }
            : item,
        ),
      );
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  function clearFilters() {
    setSpeciesId('');
    setCommunity('');
    setSchoolId('');
    setFrom('');
    setTo('');
    setPhotoOnly(false);
    setQuery('');
  }

  return (
    <div className={styles.split}>
      <div>
        <div className={styles.filters}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук: вид, автор, місце"
            aria-label="Пошук"
          />
          <select value={speciesId} onChange={(e) => setSpeciesId(e.target.value)} aria-label="Вид">
            <option value="">Усі види</option>
            {species.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nameUk}
              </option>
            ))}
          </select>
          <select value={community} onChange={(e) => setCommunity(e.target.value)} aria-label="Громада">
            <option value="">Усі громади</option>
            {communities.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} aria-label="Школа">
            <option value="">Усі школи</option>
            {schools.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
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
            Лише з фото
          </label>
        </div>
        <div className={styles.actions} style={{ marginBottom: 10 }}>
          <span className={styles.mapHint}>
            Показано {filtered.length} з {rows.length} · кластеризація увімкнена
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
            title: item.speciesName,
            subtitle: `${item.observedAt}${item.observedTime ? ` · ${item.observedTime}` : ''}`,
            meta: `${item.count} ос. · ${item.authorName}${item.schoolName ? ` · ${item.schoolName}` : ''}`,
            confirmed: item.confirmed,
            photo: item.photos[0],
            kind: 'bird' as const,
          }))}
        />
      </div>

      <div>
        <div className={styles.list}>
          {filtered.map((item) => (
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
                <strong>{item.speciesName}</strong>
                <div className={styles.mapHint}>
                  {item.observedAt}
                  {item.observedTime ? ` · ${item.observedTime}` : ''} · {item.count} ос. · {item.authorName}
                  {item.schoolName ? ` · ${item.schoolName}` : ''}
                </div>
                {item.placeLabel ? <div className={styles.mapHint}>{item.placeLabel}</div> : null}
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
          ))}
          {!filtered.length ? (
            <div className={styles.empty}>
              <div className={styles.emptyTitle}>Нічого не знайдено</div>
              <p className={styles.mapHint}>Скиньте фільтри або додайте перше спостереження.</p>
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
              <strong>{selected.speciesName}</strong>
              {!editing ? (
                <>
                  <span>
                    {selected.observedAt}
                    {selected.observedTime ? ` · ${selected.observedTime}` : ''} · {selected.count} ос.
                  </span>
                  <span>
                    {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}
                    {selected.placeLabel ? ` · ${selected.placeLabel}` : ''}
                  </span>
                  <span>
                    {selected.authorName}
                    {selected.schoolName ? ` · ${selected.schoolName}` : ''}
                    {selected.community ? ` · ${selected.community}` : ''}
                  </span>
                  {selected.comment ? <span>{selected.comment}</span> : null}
                </>
              ) : (
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="edit-date">Дата</label>
                    <input
                      id="edit-date"
                      type="date"
                      value={editDraft.observedAt}
                      onChange={(e) => setEditDraft((d) => ({ ...d, observedAt: e.target.value }))}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="edit-time">Час</label>
                    <input
                      id="edit-time"
                      type="time"
                      value={editDraft.observedTime}
                      onChange={(e) => setEditDraft((d) => ({ ...d, observedTime: e.target.value }))}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="edit-count">Особин</label>
                    <input
                      id="edit-count"
                      type="number"
                      min={1}
                      value={editDraft.count}
                      onChange={(e) => setEditDraft((d) => ({ ...d, count: e.target.value }))}
                    />
                  </div>
                  <div className={`${styles.field} ${styles.fieldFull}`}>
                    <label htmlFor="edit-comment">Коментар</label>
                    <textarea
                      id="edit-comment"
                      rows={2}
                      value={editDraft.comment}
                      onChange={(e) => setEditDraft((d) => ({ ...d, comment: e.target.value }))}
                    />
                  </div>
                </div>
              )}
              {canModerate ? (
                <div className={styles.iconActionRow}>
                  {!editing ? (
                    <button
                      type="button"
                      className={styles.iconAction}
                      title="Редагувати"
                      aria-label="Редагувати"
                      onClick={() => setEditing(true)}
                    >
                      <IconPencil size={16} />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`${styles.iconAction} ${styles.iconActionPrimary}`}
                        disabled={busy}
                        title={busy ? 'Збереження…' : 'Зберегти'}
                        aria-label={busy ? 'Збереження…' : 'Зберегти'}
                        onClick={() => void saveEdit()}
                      >
                        {busy ? <IconCheck size={16} /> : <IconSave size={16} />}
                      </button>
                      <button
                        type="button"
                        className={styles.iconAction}
                        title="Скасувати"
                        aria-label="Скасувати"
                        onClick={() => setEditing(false)}
                      >
                        <IconX size={16} />
                      </button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
