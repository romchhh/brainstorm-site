'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from '@/app/components/admin/adminApi';
import { AdminCard, AdminPageHeader, CopyIconButton } from '@/app/components/admin/AdminUi';
import ui from '@/app/components/admin/AdminUi.module.css';
import { ALLOWED_IMAGE_ACCEPT, filterAdminUploadFiles, uploadAdminImage } from '@/lib/clientUpload';

type MediaFile = { name: string; url: string; size: number };

type Pending = {
  id: string;
  blobUrl: string;
  name: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaLibraryView() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Pending[]>([]);

  async function load() {
    setLoading(true);
    try {
      const data = await adminFetch<{ files: MediaFile[] }>('/api/admin/uploads/');
      setFiles(data.files || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onUpload(list: FileList | null) {
    if (!list?.length) return;
    const batch = filterAdminUploadFiles(list);
    if (!batch.length) {
      setError('Формат не підтримується. JPG, PNG, WEBP, GIF або PDF (не HEIC).');
      return;
    }

    const jobs = batch.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      blobUrl: file.type.startsWith('image/') || !file.type ? URL.createObjectURL(file) : '',
      name: file.name,
      file,
    }));

    setPending((prev) => [
      ...jobs.map(({ id, blobUrl, name }) => ({ id, blobUrl, name })),
      ...prev,
    ]);
    setUploading(true);
    setError('');

    try {
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i];
        setProgress(`Завантаження ${i + 1} / ${jobs.length}…`);
        try {
          await uploadAdminImage(job.file);
        } catch {
          setError(`Не вдалося завантажити «${job.name}»`);
        } finally {
          if (job.blobUrl) URL.revokeObjectURL(job.blobUrl);
          setPending((prev) => prev.filter((item) => item.id !== job.id));
        }
      }
      await load();
    } finally {
      setUploading(false);
      setProgress('');
    }
  }

  return (
    <div className={ui.stack}>
      <AdminPageHeader
        title="Медіатека"
        description="Превʼю зʼявляється одразу, файли вантажаться по одному (як у HomeHub). Оптимізація WebP до 1920px."
        action={
          <label className={ui.primaryBtn} style={{ cursor: uploading ? 'wait' : 'pointer', opacity: uploading ? 0.7 : 1 }}>
            {uploading ? progress || 'Завантаження…' : '+ Додати файли'}
            <input
              type="file"
              accept={`${ALLOWED_IMAGE_ACCEPT},application/pdf,.pdf`}
              multiple
              hidden
              disabled={uploading}
              onChange={(e) => {
                void onUpload(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        }
      />

      {error ? <p style={{ color: '#b91c1c', margin: 0 }}>{error}</p> : null}

      <AdminCard>
        {loading && !files.length && !pending.length ? (
          <p className={ui.loading}>Завантаження…</p>
        ) : files.length === 0 && pending.length === 0 ? (
          <p className={ui.empty}>Файлів ще немає — завантажте перше зображення або PDF.</p>
        ) : (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Превʼю</th>
                  <th>URL</th>
                  <th>Розмір</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pending.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.blobUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.blobUrl}
                          alt=""
                          style={{ width: 64, height: 40, objectFit: 'cover', borderRadius: 6, opacity: 0.75 }}
                        />
                      ) : (
                        '…'
                      )}
                    </td>
                    <td>
                      <code style={{ fontSize: 12 }}>{item.name} · завантаження…</code>
                    </td>
                    <td>—</td>
                    <td />
                  </tr>
                ))}
                {files.map((file) => (
                  <tr key={file.name}>
                    <td>
                      {file.url.endsWith('.pdf') ? (
                        'PDF'
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.url} alt="" style={{ width: 64, height: 40, objectFit: 'cover', borderRadius: 6 }} />
                      )}
                    </td>
                    <td>
                      <code style={{ fontSize: 12 }}>{file.url}</code>
                    </td>
                    <td>{formatSize(file.size)}</td>
                    <td>
                      <CopyIconButton
                        label="Копіювати URL"
                        onClick={() => {
                          void navigator.clipboard.writeText(file.url);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
