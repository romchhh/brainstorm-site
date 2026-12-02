'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { adminFetch } from '@/app/components/admin/adminApi';
import {
  AdminCard,
  CancelIconButton,
  DeleteIconButton,
  EditIconButton,
  PrimaryButton,
} from '@/app/components/admin/AdminUi';
import ui from '@/app/components/admin/AdminUi.module.css';

type WaterParam = {
  id: string;
  key: string;
  labelUk: string;
  labelEn: string;
  unit: string;
  minNorm: number | null;
  maxNorm: number | null;
  sortOrder: number;
  published: boolean;
};

const empty = {
  key: '',
  labelUk: '',
  labelEn: '',
  unit: '',
  minNorm: '',
  maxNorm: '',
  sortOrder: '',
  published: true,
};

export default function EcoParamsAdmin() {
  const [items, setItems] = useState<WaterParam[]>([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const payload = await adminFetch<{ ok: boolean; waterParams?: WaterParam[] }>('/api/admin/eco');
      setItems(payload.waterParams || []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(item: WaterParam) {
    setEditId(item.id);
    setForm({
      key: item.key,
      labelUk: item.labelUk,
      labelEn: item.labelEn,
      unit: item.unit,
      minNorm: item.minNorm == null ? '' : String(item.minNorm),
      maxNorm: item.maxNorm == null ? '' : String(item.maxNorm),
      sortOrder: String(item.sortOrder),
      published: item.published,
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await adminFetch('/api/admin/eco', {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'upsert_water_param',
          id: editId || undefined,
          key: form.key,
          labelUk: form.labelUk,
          labelEn: form.labelEn || form.labelUk,
          unit: form.unit,
          minNorm: form.minNorm === '' ? null : Number(form.minNorm),
          maxNorm: form.maxNorm === '' ? null : Number(form.maxNorm),
          sortOrder: form.sortOrder === '' ? undefined : Number(form.sortOrder),
          published: form.published,
        }),
      });
      setMessage(editId ? 'Параметр оновлено' : 'Параметр додано');
      setEditId(null);
      setForm(empty);
      await load();
    } catch {
      setError('Не вдалося зберегти параметр');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminCard
      title="Параметри якості води"
      subtitle="Список числових полів форми. Норми підсвічують відхилення на карті й у статистиці."
    >
      <div className={ui.tableWrap}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th>Ключ</th>
              <th>Назва</th>
              <th>Од.</th>
              <th>Норма</th>
              <th>Порядок</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <code>{item.key}</code>
                </td>
                <td>
                  {item.labelUk}
                  {!item.published ? ' · приховано' : ''}
                </td>
                <td>{item.unit || '—'}</td>
                <td>
                  {item.minNorm != null || item.maxNorm != null
                    ? `${item.minNorm ?? '…'}–${item.maxNorm ?? '…'}`
                    : '—'}
                </td>
                <td>{item.sortOrder}</td>
                <td>
                  <div className={ui.iconActions}>
                    <EditIconButton label="Редагувати" onClick={() => startEdit(item)} />
                    <DeleteIconButton
                      label="Видалити"
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm(`Видалити параметр «${item.labelUk}»?`)) return;
                        void (async () => {
                          setBusy(true);
                          try {
                            await adminFetch('/api/admin/eco', {
                              method: 'PATCH',
                              body: JSON.stringify({ action: 'delete_water_param', id: item.id }),
                            });
                            if (editId === item.id) {
                              setEditId(null);
                              setForm(empty);
                            }
                            await load();
                          } finally {
                            setBusy(false);
                          }
                        })();
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={onSubmit} className={ui.formGrid} style={{ marginTop: 16 }}>
        <label>
          <span>Ключ (латиниця)</span>
          <input
            required
            value={form.key}
            onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
            placeholder="nitrates"
          />
        </label>
        <label>
          <span>Назва UK</span>
          <input
            required
            value={form.labelUk}
            onChange={(e) => setForm((f) => ({ ...f, labelUk: e.target.value }))}
          />
        </label>
        <label>
          <span>Назва EN</span>
          <input value={form.labelEn} onChange={(e) => setForm((f) => ({ ...f, labelEn: e.target.value }))} />
        </label>
        <label>
          <span>Одиниця</span>
          <input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} placeholder="мг/л" />
        </label>
        <label>
          <span>Мін. норма</span>
          <input
            value={form.minNorm}
            onChange={(e) => setForm((f) => ({ ...f, minNorm: e.target.value }))}
            type="number"
            step="any"
          />
        </label>
        <label>
          <span>Макс. норма</span>
          <input
            value={form.maxNorm}
            onChange={(e) => setForm((f) => ({ ...f, maxNorm: e.target.value }))}
            type="number"
            step="any"
          />
        </label>
        <label>
          <span>Порядок</span>
          <input
            value={form.sortOrder}
            onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
            type="number"
          />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22 }}>
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
          />
          Опубліковано у формі
        </label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? '…' : editId ? 'Оновити параметр' : '+ Додати параметр'}
          </PrimaryButton>
          {editId ? (
            <CancelIconButton
              label="Скасувати"
              onClick={() => {
                setEditId(null);
                setForm(empty);
              }}
            />
          ) : null}
          {message ? <span style={{ color: '#1b7a45' }}>{message}</span> : null}
          {error ? <span style={{ color: '#b42318' }}>{error}</span> : null}
        </div>
      </form>
    </AdminCard>
  );
}
