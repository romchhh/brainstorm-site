'use client';

import { useEffect, useRef, useState } from 'react';
import { ALLOWED_IMAGE_ACCEPT, filterAdminUploadFiles, uploadAdminImage } from '@/lib/clientUpload';
import ui from './AdminUi.module.css';

type Props = {
  value: string;
  onChange: (url: string) => void;
  label?: string;
};

export default function ImageUploadField({ value, onChange, label = 'Зображення' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  async function onFileChange(file: File | undefined) {
    if (!file) return;
    const chosen = filterAdminUploadFiles([file])[0];
    if (!chosen) {
      setError('Формат не підтримується. JPG, PNG, WEBP, GIF або PDF (не HEIC).');
      return;
    }

    if (localPreview) URL.revokeObjectURL(localPreview);
    const blobUrl = chosen.type.startsWith('image/') || !chosen.type ? URL.createObjectURL(chosen) : null;
    if (blobUrl) setLocalPreview(blobUrl);

    setUploading(true);
    setError('');
    try {
      const uploaded = await uploadAdminImage(chosen);
      onChange(uploaded.url);
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
        setLocalPreview(null);
      }
    } catch {
      setError('Не вдалося завантажити файл');
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
        setLocalPreview(null);
      }
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const shown = localPreview || value;

  return (
    <div className={ui.field}>
      <span>{label}</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/hero-kite.jpg або /api/media/..."
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className={ui.ghostBtn}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Завантаження…' : 'Завантажити файл'}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={`${ALLOWED_IMAGE_ACCEPT},application/pdf,.pdf`}
            hidden
            onChange={(e) => void onFileChange(e.target.files?.[0])}
          />
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown}
              alt=""
              style={{
                width: 96,
                height: 64,
                objectFit: 'cover',
                borderRadius: 8,
                border: localPreview ? '2px solid #2f9e62' : '1px solid #e5e5e5',
                opacity: uploading ? 0.75 : 1,
              }}
            />
          ) : null}
        </div>
        {error ? <span style={{ color: '#b91c1c', fontSize: 12 }}>{error}</span> : null}
      </div>
    </div>
  );
}
