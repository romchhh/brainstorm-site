'use client';

import { useEffect, useRef, useState } from 'react';
import { ALLOWED_IMAGE_ACCEPT, filterImageFiles, uploadEcoImage } from '@/lib/clientUpload';
import { IconPlus } from './EcoIcons';
import styles from './eco.module.css';

type Props = {
  value: string[];
  onChange: (urls: string[]) => void;
};

type Pending = {
  id: string;
  blobUrl: string;
};

export default function PhotoUploader({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);

  valueRef.current = value;

  useEffect(() => {
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.blobUrl));
    };
    // only on unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onFiles(files: FileList | File[] | null) {
    const room = Math.max(0, 6 - valueRef.current.length - pending.length);
    const list = filterImageFiles(files).slice(0, room);
    if (!list.length) {
      if (files?.length) {
        setError('Формат не підтримується. Лише JPG, PNG, WEBP, GIF (не HEIC).');
      }
      return;
    }

    const jobs = list.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      blobUrl: URL.createObjectURL(file),
      file,
    }));

    // Instant local preview (HomeHub-style feedback)
    setPending((prev) => [...prev, ...jobs.map(({ id, blobUrl }) => ({ id, blobUrl }))]);
    setBusy(true);
    setError('');

    let current = [...valueRef.current];
    try {
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i];
        setProgress(`Завантаження ${i + 1} / ${jobs.length}…`);
        try {
          const uploaded = await uploadEcoImage(job.file);
          current = [...current, uploaded.url].slice(0, 6);
          onChange(current);
          valueRef.current = current;
        } catch {
          setError('Не вдалося завантажити фото');
        } finally {
          URL.revokeObjectURL(job.blobUrl);
          setPending((prev) => prev.filter((item) => item.id !== job.id));
        }
      }
    } finally {
      setBusy(false);
      setProgress('');
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function removeCommitted(src: string) {
    onChange(value.filter((item) => item !== src));
  }

  const previews = [...value, ...pending.map((p) => p.blobUrl)];

  return (
    <div className={`${styles.field} ${styles.fieldFull}`}>
      <div
        className={`${styles.uploadZone} ${dragOver ? styles.uploadZoneActive : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void onFiles(e.dataTransfer.files);
        }}
      >
        <div>
          <strong>
            <IconPlus className={styles.uploadGlyph} size={18} />
            {busy ? progress || 'Завантаження…' : 'Додайте фото'}
          </strong>
          <p className={styles.fieldMeta}>До 6 файлів · JPG / PNG / WEBP / GIF · без HEIC</p>
        </div>
        <input
          ref={inputRef}
          id="photos"
          type="file"
          accept={ALLOWED_IMAGE_ACCEPT}
          capture="environment"
          multiple
          disabled={busy || previews.length >= 6}
          onChange={(e) => void onFiles(e.target.files)}
          className={styles.uploadInput}
          aria-label="Завантажити фото"
        />
      </div>
      {error ? <span className={styles.error}>{error}</span> : null}
      {previews.length ? (
        <div className={styles.photoPreview}>
          {value.map((src) => (
            <button
              key={src}
              type="button"
              className={styles.photoBtn}
              onClick={() => removeCommitted(src)}
              title="Прибрати"
              aria-label="Прибрати фото"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className={styles.photoThumb} />
              <span className={styles.photoRemove}>×</span>
            </button>
          ))}
          {pending.map((item) => (
            <div key={item.id} className={styles.photoBtn} aria-busy="true" title="Завантаження…">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.blobUrl} alt="" className={styles.photoThumb} />
              <span className={styles.photoUploading}>…</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
