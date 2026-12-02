'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminFetch } from '@/app/components/admin/adminApi';
import {
  AdminCard,
  AdminPageHeader,
  ConfirmIconButton,
  DeleteIconButton,
  GhostButton,
  HideIconButton,
  PrimaryButton,
  ShowIconButton,
  StatCard,
  StatusBadge,
} from '@/app/components/admin/AdminUi';
import ui from '@/app/components/admin/AdminUi.module.css';
import EcoTour from '@/components/eco/EcoTour';
import { formatKyivTime } from '@/lib/datetime';
import { ADMIN_ECO_TOUR_STEPS, ECO_ADMIN_TOUR_KEY, type EcoTourStep } from '@/lib/eco/tour';

type EcoUserRow = {
  id: string;
  email: string;
  name: string;
  image?: string;
  role: 'student' | 'teacher' | 'admin';
  schoolId: string;
  schoolName: string;
  className: string;
  emailVerified: boolean;
  authMethod: string;
  createdAt: string;
  updatedAt?: string;
  birdsCount: number;
  waterCount: number;
};

type BirdRow = {
  id: string;
  speciesName: string;
  count: number;
  observedAt: string;
  authorName: string;
  schoolName: string;
  community: string;
  placeLabel: string;
  confirmed: boolean;
  hidden: boolean;
  createdAt: string;
};

type WaterRow = {
  id: string;
  waterbodyName: string;
  sampledAt: string;
  authorName: string;
  schoolName: string;
  community: string;
  placeLabel: string;
  confirmed: boolean;
  hidden: boolean;
  values: Record<string, number | null>;
  createdAt: string;
};

type EcoPayload = {
  stats: {
    users: number;
    verified: number;
    unverified: number;
    teachers: number;
    students: number;
    birds: number;
    birdsHidden: number;
    birdIndividuals: number;
    water: number;
    waterHidden: number;
    species: number;
    schools: number;
    newUsersWeek: number;
    newBirdsWeek: number;
    newWaterWeek: number;
    confirmedBirds: number;
    confirmedWater: number;
  };
  byRole: Record<string, number>;
  topSpecies: { name: string; count: number }[];
  communities: { name: string; count: number }[];
  waterbodies: { name: string; count: number }[];
  schoolBreakdown: {
    id: string;
    name: string;
    community: string;
    users: number;
    birds: number;
    water: number;
  }[];
  users: EcoUserRow[];
  birds: BirdRow[];
  water: WaterRow[];
};

type Tab = 'overview' | 'users' | 'birds' | 'water';

function roleLabel(role: string) {
  if (role === 'admin') return 'Адмін';
  if (role === 'teacher') return 'Вчитель';
  return 'Учень';
}

function downloadCsv(filename: string, rows: string[][]) {
  const bom = '\uFEFF';
  const body = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([bom + body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function EcoMonitoringView() {
  const [data, setData] = useState<EcoPayload | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState('');
  const [tourOpen, setTourOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const payload = await adminFetch<EcoPayload & { ok: boolean }>('/api/admin/eco');
      setData(payload);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(ECO_ADMIN_TOUR_KEY) !== '1') {
        setTourOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const onTourStepChange = useCallback((step: EcoTourStep) => {
    if (step.tab) setTab(step.tab);
  }, []);

  function finishTour() {
    try {
      window.localStorage.setItem(ECO_ADMIN_TOUR_KEY, '1');
    } catch {
      /* ignore */
    }
    setTourOpen(false);
    setTab('overview');
  }

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter((u) =>
      `${u.name} ${u.email} ${u.schoolName} ${u.className} ${u.role}`.toLowerCase().includes(q),
    );
  }, [data, query]);

  const filteredBirds = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) return data.birds;
    return data.birds.filter((b) =>
      `${b.speciesName} ${b.authorName} ${b.schoolName} ${b.community} ${b.placeLabel}`
        .toLowerCase()
        .includes(q),
    );
  }, [data, query]);

  const filteredWater = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) return data.water;
    return data.water.filter((w) =>
      `${w.waterbodyName} ${w.authorName} ${w.schoolName} ${w.community}`.toLowerCase().includes(q),
    );
  }, [data, query]);

  async function patch(action: string, payload: Record<string, unknown>, id: string) {
    setBusyId(id);
    try {
      await adminFetch('/api/admin/eco', {
        method: 'PATCH',
        body: JSON.stringify({ action, ...payload }),
      });
      await load();
    } finally {
      setBusyId('');
    }
  }

  async function remove(action: string, payload: Record<string, unknown>, id: string, label: string) {
    if (!window.confirm(`${label}\n\nЦю дію не можна скасувати.`)) return;
    await patch(action, payload, id);
  }

  if (error) return <p className={ui.empty}>Помилка: {error}</p>;
  if (!data) return <p className={ui.loading}>Завантаження екомоніторингу…</p>;

  const { stats } = data;

  return (
    <div className={ui.stack}>
      <AdminPageHeader
        title="Екомоніторинг"
        description="Реєстрації учасників, спостереження птахів і проби води. Модерація та експорт для школи / громади."
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <GhostButton onClick={() => setTourOpen(true)}>Інструкції</GhostButton>
            <a className={ui.ghostBtn} href="/ecomonitoring/" target="_blank" rel="noreferrer">
              Відкрити кабінет →
            </a>
          </div>
        }
      />

      <div className={ui.grid4} data-tour="admin-eco-stats">
        <StatCard
          label="Учасники"
          value={String(stats.users)}
          delta={stats.newUsersWeek ? `+${stats.newUsersWeek} / 7 дн.` : 'за тиждень 0'}
          hint={`${stats.verified} підтверджених · ${stats.unverified} без email`}
          trend={stats.newUsersWeek ? 'up' : 'neutral'}
        />
        <StatCard
          label="Птахи"
          value={String(stats.birds)}
          delta={`${stats.birdIndividuals} особин`}
          hint={`+${stats.newBirdsWeek} за тиждень · ${stats.confirmedBirds} з фото`}
          trend={stats.newBirdsWeek ? 'up' : 'neutral'}
        />
        <StatCard
          label="Проби води"
          value={String(stats.water)}
          delta={stats.newWaterWeek ? `+${stats.newWaterWeek} / 7 дн.` : 'за тиждень 0'}
          hint={`${stats.confirmedWater} з фото · приховано ${stats.waterHidden}`}
          trend={stats.newWaterWeek ? 'up' : 'neutral'}
        />
        <StatCard
          label="Школи / види"
          value={`${stats.schools} / ${stats.species}`}
          delta={`${stats.students} учнів`}
          hint={`${stats.teachers} вчителів/адмінів`}
          trend="neutral"
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} data-tour="admin-eco-tabs">
        {(
          [
            ['overview', 'Огляд'],
            ['users', `Реєстрації (${stats.users})`],
            ['birds', `Птахи (${stats.birds})`],
            ['water', `Вода (${stats.water})`],
          ] as const
        ).map(([id, label]) => (
          <GhostButton key={id} onClick={() => setTab(id)}>
            {tab === id ? `· ${label} ·` : label}
          </GhostButton>
        ))}
      </div>

      {tab !== 'overview' ? (
        <AdminCard>
          <div className={ui.formGrid}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-muted)' }}>Пошук</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === 'users' ? 'імʼя, email, школа…' : tab === 'birds' ? 'вид, автор, громада…' : 'водойма, автор…'
                }
              />
            </label>
          </div>
        </AdminCard>
      ) : null}

      {tab === 'overview' ? (
        <div data-tour="admin-eco-overview">
          <div className={ui.grid2}>
            <AdminCard title="Останні реєстрації" subtitle="Нові акаунти екокабінету">
              <div className={ui.tableWrap}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Учасник</th>
                      <th>Роль</th>
                      <th>Вхід</th>
                      <th>Дата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.slice(0, 8).map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            {user.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={user.image}
                                alt=""
                                width={36}
                                height={36}
                                style={{ borderRadius: '50%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span
                                style={{
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  background: 'var(--admin-soft)',
                                  fontWeight: 800,
                                  fontSize: 13,
                                }}
                              >
                                {(user.name || '?').charAt(0).toUpperCase()}
                              </span>
                            )}
                            <div>
                              <strong>{user.name}</strong>
                              <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{roleLabel(user.role)}</td>
                        <td>
                          <StatusBadge status={user.emailVerified ? 'confirmed' : 'waitlist'} />
                          <div style={{ fontSize: 11, color: 'var(--admin-muted)', marginTop: 4 }}>
                            {user.authMethod}
                          </div>
                        </td>
                        <td>{formatKyivTime(user.createdAt)}</td>
                      </tr>
                    ))}
                    {!data.users.length ? (
                      <tr>
                        <td colSpan={4} className={ui.empty}>
                          Ще немає реєстрацій у екокабінеті.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 12 }}>
                <GhostButton onClick={() => setTab('users')}>Усі реєстрації</GhostButton>
              </div>
            </AdminCard>

            <AdminCard title="Школи" subtitle="Активність по навчальних закладах">
              <div className={ui.tableWrap}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Школа</th>
                      <th>Люди</th>
                      <th>Птахи</th>
                      <th>Вода</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.schoolBreakdown.map((school) => (
                      <tr key={school.id}>
                        <td>
                          <strong>{school.name}</strong>
                          <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>{school.community}</div>
                        </td>
                        <td>{school.users}</td>
                        <td>{school.birds}</td>
                        <td>{school.water}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          </div>

          <div className={ui.grid2}>
            <AdminCard title="ТОП видів" subtitle="За кількістю особин">
              <div className={ui.tableWrap}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Вид</th>
                      <th>Особин</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topSpecies.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{item.count}</td>
                      </tr>
                    ))}
                    {!data.topSpecies.length ? (
                      <tr>
                        <td colSpan={2} className={ui.empty}>
                          Немає спостережень.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </AdminCard>

            <AdminCard title="Водойми" subtitle="Кількість проб">
              <div className={ui.tableWrap}>
                <table className={ui.table}>
                  <thead>
                    <tr>
                      <th>Водойма</th>
                      <th>Проб</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.waterbodies
                      .slice()
                      .sort((a, b) => b.count - a.count)
                      .map((item) => (
                        <tr key={item.name}>
                          <td>{item.name}</td>
                          <td>{item.count}</td>
                        </tr>
                      ))}
                    {!data.waterbodies.length ? (
                      <tr>
                        <td colSpan={2} className={ui.empty}>
                          Немає проб води.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          </div>

          <AdminCard title="Швидкі посилання">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Link href="/ecomonitoring/birds/" className={ui.ghostBtn} target="_blank">
                Карта птахів
              </Link>
              <Link href="/ecomonitoring/water/" className={ui.ghostBtn} target="_blank">
                Карта води
              </Link>
              <Link href="/ecomonitoring/stats/" className={ui.ghostBtn} target="_blank">
                Публічна статистика
              </Link>
              <Link href="/ecomonitoring/species/" className={ui.ghostBtn} target="_blank">
                Довідник видів
              </Link>
            </div>
          </AdminCard>
        </div>
      ) : null}

      {tab === 'users' ? (
        <div data-tour="admin-eco-users">
        <AdminCard title="Реєстрації екокабінету" subtitle="Google / email · підтвердження · ролі">
          <div style={{ marginBottom: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <PrimaryButton
              onClick={() =>
                downloadCsv('eco-users.csv', [
                  [
                    'name',
                    'email',
                    'role',
                    'school',
                    'class',
                    'verified',
                    'auth',
                    'image',
                    'birds',
                    'water',
                    'createdAt',
                  ],
                  ...filteredUsers.map((u) => [
                    u.name,
                    u.email,
                    u.role,
                    u.schoolName,
                    u.className,
                    u.emailVerified ? 'yes' : 'no',
                    u.authMethod,
                    u.image || '',
                    String(u.birdsCount),
                    String(u.waterCount),
                    u.createdAt,
                  ]),
                ])
              }
            >
              CSV учасників
            </PrimaryButton>
          </div>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Учасник</th>
                  <th>Школа / клас</th>
                  <th>Роль</th>
                  <th>Статус</th>
                  <th>Записи</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {user.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={user.image}
                            alt=""
                            width={40}
                            height={40}
                            style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                          />
                        ) : (
                          <span
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'var(--admin-soft)',
                              fontWeight: 800,
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            {(user.name || '?').charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <strong>{user.name}</strong>
                          <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>{user.email}</div>
                          <div style={{ fontSize: 11, color: 'var(--admin-muted)' }}>
                            {user.authMethod} · {formatKyivTime(user.createdAt)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {user.schoolName || '—'}
                      <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>
                        {user.className || 'клас не вказано'}
                      </div>
                    </td>
                    <td>
                      <select
                        value={user.role}
                        disabled={busyId === user.id}
                        onChange={(e) =>
                          void patch(
                            'set_user_role',
                            { userId: user.id, role: e.target.value },
                            user.id,
                          )
                        }
                      >
                        <option value="student">Учень</option>
                        <option value="teacher">Вчитель</option>
                        <option value="admin">Адмін eco</option>
                      </select>
                    </td>
                    <td>
                      <StatusBadge status={user.emailVerified ? 'confirmed' : 'waitlist'} />
                      {!user.emailVerified ? (
                        <div style={{ marginTop: 6 }}>
                          <ConfirmIconButton
                            label="Підтвердити email"
                            disabled={busyId === user.id}
                            onClick={() =>
                              void patch(
                                'set_user_verified',
                                { userId: user.id, emailVerified: true },
                                user.id,
                              )
                            }
                          />
                        </div>
                      ) : null}
                    </td>
                    <td>
                      {user.birdsCount} птах. · {user.waterCount} вод.
                    </td>
                    <td>
                      <div className={ui.iconActions}>
                        <DeleteIconButton
                          label="Видалити учасника"
                          disabled={busyId === user.id}
                          onClick={() =>
                            void remove(
                              'delete_user',
                              { userId: user.id },
                              user.id,
                              `Видалити учасника «${user.name}» (${user.email}) разом із усіма спостереженнями?`,
                            )
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredUsers.length ? (
                  <tr>
                    <td colSpan={6} className={ui.empty}>
                      Нікого не знайдено.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </AdminCard>
        </div>
      ) : null}

      {tab === 'birds' ? (
        <div data-tour="admin-eco-birds">
        <AdminCard title="Спостереження птахів" subtitle="Модерація видимості на публічній карті">
          <div style={{ marginBottom: 12 }}>
            <PrimaryButton
              onClick={() =>
                downloadCsv('eco-birds.csv', [
                  ['species', 'count', 'date', 'author', 'school', 'community', 'confirmed', 'hidden', 'createdAt'],
                  ...filteredBirds.map((b) => [
                    b.speciesName,
                    String(b.count),
                    b.observedAt,
                    b.authorName,
                    b.schoolName,
                    b.community,
                    b.confirmed ? 'yes' : 'no',
                    b.hidden ? 'yes' : 'no',
                    b.createdAt,
                  ]),
                ])
              }
            >
              CSV птахів
            </PrimaryButton>
          </div>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Вид</th>
                  <th>Дата</th>
                  <th>Автор</th>
                  <th>Фото</th>
                  <th>Статус</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {filteredBirds.map((bird) => (
                  <tr key={bird.id}>
                    <td>
                      <strong>{bird.speciesName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>
                        {bird.count} ос. · {bird.placeLabel || bird.community}
                      </div>
                    </td>
                    <td>{bird.observedAt}</td>
                    <td>
                      {bird.authorName}
                      <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>{bird.schoolName}</div>
                    </td>
                    <td>
                      <StatusBadge status={bird.confirmed ? 'confirmed' : 'waitlist'} />
                    </td>
                    <td>
                      <StatusBadge status={bird.hidden ? 'hidden' : 'published'} />
                    </td>
                    <td>
                      <div className={ui.iconActions}>
                        {bird.hidden ? (
                          <ShowIconButton
                            label="Показати"
                            disabled={busyId === bird.id}
                            onClick={() =>
                              void patch('set_bird_hidden', { id: bird.id, hidden: false }, bird.id)
                            }
                          />
                        ) : (
                          <HideIconButton
                            label="Приховати"
                            disabled={busyId === bird.id}
                            onClick={() =>
                              void patch('set_bird_hidden', { id: bird.id, hidden: true }, bird.id)
                            }
                          />
                        )}
                        <DeleteIconButton
                          label="Видалити"
                          disabled={busyId === bird.id}
                          onClick={() =>
                            void remove(
                              'delete_bird',
                              { id: bird.id },
                              bird.id,
                              `Видалити спостереження «${bird.speciesName}» від ${bird.authorName}?`,
                            )
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredBirds.length ? (
                  <tr>
                    <td colSpan={6} className={ui.empty}>
                      Записів немає.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </AdminCard>
        </div>
      ) : null}

      {tab === 'water' ? (
        <div data-tour="admin-eco-water">
        <AdminCard title="Проби води" subtitle="Параметри аналізу та модерація">
          <div style={{ marginBottom: 12 }}>
            <PrimaryButton
              onClick={() =>
                downloadCsv('eco-water.csv', [
                  ['waterbody', 'date', 'author', 'school', 'confirmed', 'hidden', 'createdAt'],
                  ...filteredWater.map((w) => [
                    w.waterbodyName,
                    w.sampledAt,
                    w.authorName,
                    w.schoolName,
                    w.confirmed ? 'yes' : 'no',
                    w.hidden ? 'yes' : 'no',
                    w.createdAt,
                  ]),
                ])
              }
            >
              CSV води
            </PrimaryButton>
          </div>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Водойма</th>
                  <th>Дата</th>
                  <th>Автор</th>
                  <th>Показники</th>
                  <th>Статус</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>
                {filteredWater.map((sample) => (
                  <tr key={sample.id}>
                    <td>
                      <strong>{sample.waterbodyName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>
                        {sample.community || sample.placeLabel}
                      </div>
                    </td>
                    <td>{sample.sampledAt}</td>
                    <td>
                      {sample.authorName}
                      <div style={{ fontSize: 12, color: 'var(--admin-muted)' }}>{sample.schoolName}</div>
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 220 }}>
                      {Object.entries(sample.values)
                        .filter(([, v]) => typeof v === 'number')
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ') || '—'}
                    </td>
                    <td>
                      <StatusBadge status={sample.hidden ? 'hidden' : 'published'} />
                      <div style={{ marginTop: 4 }}>
                        <StatusBadge status={sample.confirmed ? 'confirmed' : 'waitlist'} />
                      </div>
                    </td>
                    <td>
                      <div className={ui.iconActions}>
                        {sample.hidden ? (
                          <ShowIconButton
                            label="Показати"
                            disabled={busyId === sample.id}
                            onClick={() =>
                              void patch('set_water_hidden', { id: sample.id, hidden: false }, sample.id)
                            }
                          />
                        ) : (
                          <HideIconButton
                            label="Приховати"
                            disabled={busyId === sample.id}
                            onClick={() =>
                              void patch('set_water_hidden', { id: sample.id, hidden: true }, sample.id)
                            }
                          />
                        )}
                        <DeleteIconButton
                          label="Видалити"
                          disabled={busyId === sample.id}
                          onClick={() =>
                            void remove(
                              'delete_water',
                              { id: sample.id },
                              sample.id,
                              `Видалити пробу «${sample.waterbodyName}» від ${sample.authorName}?`,
                            )
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredWater.length ? (
                  <tr>
                    <td colSpan={6} className={ui.empty}>
                      Проб немає.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </AdminCard>
        </div>
      ) : null}

      <EcoTour
        open={tourOpen}
        steps={ADMIN_ECO_TOUR_STEPS}
        onComplete={finishTour}
        onSkip={finishTour}
        onStepChange={onTourStepChange}
      />
    </div>
  );
}
