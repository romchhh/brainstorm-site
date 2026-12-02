'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { EcoBadge, EcoRankingRow, EcoScoreCard } from '@/lib/eco/gamification';
import { ECO_CABINET_TOUR_KEY, cabinetTourSteps } from '@/lib/eco/tour';
import type { BirdObservationView, EcoRole, EcoSchool, EcoUser, WaterSampleView } from '@/lib/eco/types';
import { ALLOWED_IMAGE_ACCEPT, filterImageFiles, uploadEcoImage } from '@/lib/clientUpload';
import EcoTour from './EcoTour';
import {
  IconBird,
  IconBook,
  IconCamera,
  IconCabinet,
  IconChart,
  IconCheck,
  IconLeaf,
  IconPencil,
  IconPlus,
  IconSave,
  IconTrash,
  IconWater,
  IconX,
} from './EcoIcons';
import styles from './eco.module.css';

function roleLabelUk(role: EcoRole) {
  if (role === 'admin') return 'Адміністратор';
  if (role === 'teacher') return 'Вчитель / координатор';
  return 'Учень';
}

function badgeIcon(id: string) {
  if (id === 'first-bird') return IconBird;
  if (id === 'first-water') return IconWater;
  if (id === 'photographer') return IconCamera;
  if (id === 'explorer') return IconLeaf;
  return IconChart;
}

const EcoMap = dynamic(() => import('./EcoMap'), { ssr: false });

type Props = {
  user: EcoUser;
  schools: EcoSchool[];
  birds: BirdObservationView[];
  water: WaterSampleView[];
  schoolBirds?: BirdObservationView[];
  schoolWater?: WaterSampleView[];
  schoolmates?: {
    id: string;
    name: string;
    className: string;
    image?: string;
    birds: number;
    water: number;
  }[];
  score: EcoScoreCard;
  ranking: EcoRankingRow[];
  classRanking?: { className: string; points: number; users: number }[];
};

export default function CabinetClient({
  user,
  schools,
  birds,
  water,
  schoolBirds = [],
  schoolWater = [],
  schoolmates = [],
  score,
  ranking,
  classRanking = [],
}: Props) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState(user);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'bird' | 'water'>('all');
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [draft, setDraft] = useState({
    name: user.name,
    className: user.className,
    schoolId: user.schoolId,
  });

  const teacherRole = profile.role === 'teacher' || profile.role === 'admin';
  const tourSteps = useMemo(() => cabinetTourSteps({ teacher: teacherRole }), [teacherRole]);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(ECO_CABINET_TOUR_KEY) !== '1') {
        setTourOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  function finishTour() {
    try {
      window.localStorage.setItem(ECO_CABINET_TOUR_KEY, '1');
    } catch {
      /* ignore */
    }
    setTourOpen(false);
  }

  async function persistProfile(next: Partial<EcoUser>, successText = 'Профіль оновлено') {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/eco/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: next.name ?? profile.name,
          schoolId: next.schoolId ?? profile.schoolId,
          className: next.className ?? profile.className,
          image: next.image !== undefined ? next.image : profile.image,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError('Не вдалося зберегти профіль');
        return false;
      }
      setProfile(data.user);
      setDraft({
        name: data.user.name,
        className: data.user.className,
        schoolId: data.user.schoolId,
      });
      setMessage(successText);
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  }

  function openProfileEdit() {
    setDraft({
      name: profile.name,
      className: profile.className,
      schoolId: profile.schoolId,
    });
    setMessage('');
    setError('');
    setEditingProfile(true);
  }

  function cancelProfileEdit() {
    setDraft({
      name: profile.name,
      className: profile.className,
      schoolId: profile.schoolId,
    });
    setMessage('');
    setError('');
    setEditingProfile(false);
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const ok = await persistProfile({
      name: draft.name,
      className: draft.className,
      schoolId: draft.schoolId,
    });
    if (ok) setEditingProfile(false);
  }

  async function onAvatarFile(files: FileList | null) {
    const file = filterImageFiles(files)[0];
    if (!file) {
      setError('Формат не підтримується. Лише JPG, PNG, WEBP, GIF (не HEIC).');
      return;
    }

    const blobUrl = URL.createObjectURL(file);
    const previous = profile.image;
    // Instant preview while uploading
    setProfile((prev) => ({ ...prev, image: blobUrl }));
    setAvatarBusy(true);
    setError('');
    setMessage('');
    try {
      const uploaded = await uploadEcoImage(file);
      setProfile((prev) => ({ ...prev, image: uploaded.url }));
      await persistProfile({ image: uploaded.url }, 'Фото профілю оновлено');
    } catch (err) {
      setProfile((prev) => ({ ...prev, image: previous }));
      const code = err instanceof Error ? err.message : '';
      setError(
        code === 'unsupported_type'
          ? 'Формат фото не підтримується'
          : code === 'too_large'
            ? 'Файл завеликий (макс. 10 МБ)'
            : 'Не вдалося завантажити фото',
      );
    } finally {
      URL.revokeObjectURL(blobUrl);
      setAvatarBusy(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  }

  async function clearAvatar() {
    setProfile((prev) => ({ ...prev, image: '' }));
    await persistProfile({ image: '' }, 'Фото профілю прибрано');
  }

  const points = useMemo(
    () => [
      ...birds.map((item) => ({
        id: item.id,
        lat: item.lat,
        lng: item.lng,
        title: item.speciesName,
        confirmed: item.confirmed,
        subtitle: 'Птах',
        photo: item.photos[0],
        kind: 'bird' as const,
      })),
      ...water.map((item) => ({
        id: item.id,
        lat: item.lat,
        lng: item.lng,
        title: item.waterbodyName,
        confirmed: item.confirmed,
        subtitle: 'Вода',
        photo: item.photos[0],
        kind: 'water' as const,
      })),
    ],
    [birds, water],
  );

  const teacher = teacherRole;
  const schoolName = schools.find((s) => s.id === profile.schoolId)?.name || '—';
  const schoolCommunity = schools.find((s) => s.id === profile.schoolId)?.community || '';
  const earnedBadges = score.badges.filter((b) => b.earned).length;
  const firstName = (profile.name || '').split(' ')[0] || '';

  const history = useMemo(() => {
    const birdRows = birds.map((item) => ({
      id: item.id,
      kind: 'bird' as const,
      title: item.speciesName,
      date: item.observedAt,
      meta: `${item.count} ос.${item.confirmed ? ' · фото' : ''}`,
      photo: item.photos[0],
      href: '/ecomonitoring/birds/',
    }));
    const waterRows = water.map((item) => ({
      id: item.id,
      kind: 'water' as const,
      title: item.waterbodyName,
      date: item.sampledAt,
      meta: item.confirmed ? 'фото' : 'без фото',
      photo: item.photos[0],
      href: '/ecomonitoring/water/',
    }));
    return [...birdRows, ...waterRows]
      .filter((row) => historyFilter === 'all' || row.kind === historyFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [birds, water, historyFilter]);

  return (
    <>
      <div className={`${styles.sectionHead} ${styles.cabinetHead}`}>
        <div>
          <p className={styles.kicker}>
            <IconCabinet size={14} />
            Кабінет
          </p>
          <h1 className={styles.sectionTitle}>Привіт, {firstName}</h1>
          <p className={styles.sectionLead}>
            Профіль, карта, експорт, бали й історія спостережень.
          </p>
        </div>
        <button
          type="button"
          className={`ui-btn ui-btn--outline ${styles.iconBtn}`}
          onClick={() => setTourOpen(true)}
        >
          <IconBook size={16} />
          Інструкції
        </button>
      </div>

      <section className={styles.profileHero} data-tour="cabinet-profile">
        <div className={styles.profileIdentity}>
          <div className={styles.profileAvatarWrap}>
            {profile.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.image} alt="" className={styles.profileAvatar} />
            ) : (
              <span className={`${styles.profileAvatar} ${styles.profileAvatarFallback}`} aria-hidden>
                {(profile.name || '?').trim().charAt(0).toUpperCase()}
              </span>
            )}
            <div className={styles.profileAvatarActions}>
              <button
                type="button"
                className={`${styles.iconAction} ${styles.iconActionPrimary}`}
                disabled={avatarBusy || busy}
                onClick={() => avatarInputRef.current?.click()}
                title={avatarBusy ? 'Завантаження…' : profile.image ? 'Змінити фото' : 'Додати фото'}
                aria-label={avatarBusy ? 'Завантаження…' : profile.image ? 'Змінити фото' : 'Додати фото'}
              >
                {profile.image ? <IconCamera size={16} /> : <IconPlus size={16} />}
              </button>
              {profile.image ? (
                <button
                  type="button"
                  className={`${styles.iconAction} ${styles.iconActionDanger}`}
                  disabled={avatarBusy || busy}
                  onClick={() => void clearAvatar()}
                  title="Прибрати фото"
                  aria-label="Прибрати фото"
                >
                  <IconTrash size={16} />
                </button>
              ) : null}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept={ALLOWED_IMAGE_ACCEPT}
              capture="user"
              tabIndex={-1}
              className={styles.srOnly}
              onChange={(e) => void onAvatarFile(e.target.files)}
              aria-hidden
            />
          </div>
          <div className={styles.profileHeroBody}>
            <div className={styles.profileHeroTop}>
              <p className={styles.kicker}>{roleLabelUk(profile.role)}</p>
              {!editingProfile ? (
                <button
                  type="button"
                  className={styles.iconAction}
                  title="Редагувати профіль"
                  aria-label="Редагувати профіль"
                  onClick={openProfileEdit}
                >
                  <IconPencil size={16} />
                </button>
              ) : null}
            </div>
            <h2 className={styles.profileName}>{profile.name}</h2>
            <p className={styles.profileMeta}>
              {schoolName}
              {schoolCommunity ? ` · ${schoolCommunity}` : ''}
              {profile.className ? ` · ${profile.className}` : ''}
            </p>
            <p className={styles.profileEmail}>{profile.email}</p>
            <div className={styles.profileChips}>
              <span className={styles.profileChip}>{birds.length} птахів</span>
              <span className={styles.profileChip}>{water.length} проб води</span>
              <span className={styles.profileChip}>
                {score.withPhoto} з фото
              </span>
            </div>
          </div>
        </div>
        <aside className={styles.profileScore} aria-label="Бали профілю" data-tour="cabinet-score">
          <div className={styles.profileScoreRing}>
            <strong className={styles.profileScoreValue}>{score.points}</strong>
            <span className={styles.profileScoreUnit}>балів</span>
          </div>
          <div className={styles.profileScoreCopy}>
            <p className={styles.profileScoreMeta}>
              {score.rankInSchool
                ? `#${score.rankInSchool} з ${score.schoolTotal} у школі`
                : 'Рейтинг зʼявиться після перших балів'}
            </p>
            <p className={styles.profileScoreMeta}>
              {earnedBadges}/{score.badges.length} значків
            </p>
          </div>
        </aside>
      </section>

      {editingProfile ? (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <div>
              <h2 className={styles.sectionTitle}>Редагування профілю</h2>
              <p className={styles.sectionLead}>Імʼя, школа й клас — видно вчителю та в рейтингах.</p>
            </div>
            <button
              type="button"
              className={styles.iconAction}
              title="Скасувати"
              aria-label="Скасувати"
              onClick={cancelProfileEdit}
            >
              <IconX size={16} />
            </button>
          </div>
          <form className={styles.panel} onSubmit={saveProfile}>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="name">Імʼя</label>
                <input
                  id="name"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="className">Клас / група</label>
                <input
                  id="className"
                  value={draft.className}
                  onChange={(e) => setDraft((prev) => ({ ...prev, className: e.target.value }))}
                  placeholder="напр. 8-Б"
                />
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label htmlFor="schoolId">Школа</label>
                <select
                  id="schoolId"
                  value={draft.schoolId}
                  onChange={(e) => setDraft((prev) => ({ ...prev, schoolId: e.target.value }))}
                >
                  {schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name} · {school.community}
                    </option>
                  ))}
                </select>
              </div>
              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label>Email</label>
                <input value={profile.email} disabled readOnly />
                <span className={styles.fieldMeta}>
                  {profile.emailVerified ? 'Email підтверджено' : 'Email ще не підтверджено'}
                </span>
              </div>
            </div>
            <div className={styles.iconActionRow}>
              <button
                type="submit"
                className={`${styles.iconAction} ${styles.iconActionPrimary}`}
                disabled={busy || avatarBusy}
                title={busy ? 'Збереження…' : 'Зберегти профіль'}
                aria-label={busy ? 'Збереження…' : 'Зберегти профіль'}
              >
                <IconSave size={16} />
              </button>
              <button
                type="button"
                className={styles.iconAction}
                disabled={busy}
                title="Скасувати"
                aria-label="Скасувати"
                onClick={cancelProfileEdit}
              >
                <IconX size={16} />
              </button>
              {message ? <span className={styles.ok}>{message}</span> : null}
              {error ? <span className={styles.error}>{error}</span> : null}
            </div>
          </form>
        </section>
      ) : null}

      <div className={styles.statsWide} data-tour="cabinet-stats">
        <div className={`${styles.stat} ${styles.statBird}`}>
          <div className={styles.statValue}>{birds.length}</div>
          <div className={styles.statLabel}>моїх записів птахів</div>
        </div>
        <div className={`${styles.stat} ${styles.statWater}`}>
          <div className={styles.statValue}>{water.length}</div>
          <div className={styles.statLabel}>моїх проб води</div>
        </div>
        <div className={`${styles.stat} ${styles.statGreen}`}>
          <div className={styles.statValue}>{score.points}</div>
          <div className={styles.statLabel}>балів · {score.withPhoto} з фото</div>
        </div>
        <div className={`${styles.stat} ${styles.statPink}`}>
          <div className={styles.statValue}>
            {score.rankInSchool ? `#${score.rankInSchool}` : '—'}
          </div>
          <div className={styles.statLabel}>
            {roleLabelUk(profile.role)} · {schoolName}
          </div>
        </div>
      </div>

      <div className={styles.actions} style={{ marginBottom: 28 }} data-tour="cabinet-actions">
        <Link href="/ecomonitoring/birds/new/" className={`ui-btn ui-btn--primary ${styles.iconBtn}`}>
          <IconPlus size={16} />
          Додати птаха
        </Link>
        <Link href="/ecomonitoring/water/new/" className={`ui-btn ui-btn--outline ${styles.iconBtn}`}>
          <IconPlus size={16} />
          Додати воду
        </Link>
      </div>

      <section className={styles.section} data-tour="cabinet-badges">
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Досягнення</h2>
            <p className={styles.sectionLead}>Бали за спостереження, значки та рейтинг школи.</p>
          </div>
        </div>
        <div className={styles.badgeGrid}>
          {score.badges.map((badge: EcoBadge) => {
            const Icon = badgeIcon(badge.id);
            const progress = Math.min(100, Math.round((badge.current / Math.max(1, badge.target)) * 100));
            return (
              <div
                key={badge.id}
                className={`${styles.badgeCard} ${badge.earned ? styles.badgeCardOn : ''}`}
              >
                <div className={styles.badgeCardHead}>
                  <span className={styles.badgeIcon} aria-hidden>
                    {badge.earned ? <IconCheck size={20} /> : <Icon size={20} />}
                  </span>
                  <em>{badge.earned ? 'отримано' : 'ще попереду'}</em>
                </div>
                <strong>{badge.title}</strong>
                <span>{badge.description}</span>
                <div className={styles.badgeProgress} aria-hidden>
                  <div className={styles.badgeProgressTrack}>
                    <div className={styles.badgeProgressFill} style={{ width: `${progress}%` }} />
                  </div>
                  <span className={styles.badgeProgressLabel}>
                    {Math.min(badge.current, badge.target)}/{badge.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className={styles.split} style={{ marginTop: 14 }}>
          <div className={styles.panel}>
            <h3 className={styles.cardTitle}>Рейтинг учасників</h3>
            <div className={styles.list} style={{ maxHeight: 320 }}>
              {ranking.map((row, index) => (
                <div key={row.id} className={styles.row}>
                  <span className={styles.badge}>#{index + 1}</span>
                  <div>
                    <strong>{row.name}</strong>
                    <div className={styles.mapHint}>
                      {row.className || '—'} · {row.birds} птахів · {row.water} води
                    </div>
                  </div>
                  <strong>{row.points}</strong>
                </div>
              ))}
              {!ranking.length ? <p className={styles.mapHint}>Ще немає балів у школі.</p> : null}
            </div>
          </div>
          {classRanking.length ? (
            <div className={styles.panel}>
              <h3 className={styles.cardTitle}>Рейтинг класів</h3>
              <div className={styles.barList}>
                {classRanking.map((row) => {
                  const max = Math.max(1, ...classRanking.map((c) => c.points));
                  return (
                    <div key={row.className} className={styles.barRow}>
                      <div>
                        <div>
                          {row.className} · {row.users} уч.
                        </div>
                        <div className={styles.barTrack}>
                          <div className={styles.barFill} style={{ width: `${(row.points / max) * 100}%` }} />
                        </div>
                      </div>
                      <strong>{row.points}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className={styles.panel}>
              <h3 className={styles.cardTitle}>Ваш прогрес</h3>
              <p className={styles.mapHint}>
                {score.points} балів · {score.birds} птахів · {score.water} проб · {earnedBadges}/
                {score.badges.length} значків
              </p>
            </div>
          )}
        </div>
      </section>

      <section className={styles.section} data-tour="cabinet-map">
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Моя карта</h2>
            <p className={styles.sectionLead}>Усі ваші точки птахів і води.</p>
          </div>
        </div>
        {points.length ? (
          <EcoMap points={points} />
        ) : (
          <div className={styles.empty}>
            <div className={styles.emptyTitle}>Ще немає точок</div>
            <p className={styles.mapHint}>Додайте перше спостереження — воно зʼявиться тут.</p>
          </div>
        )}
      </section>

      <section className={styles.section} data-tour="cabinet-export">
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Експорт</h2>
            <p className={styles.sectionLead}>Завантажте свої дані для уроків, звітів чи QGIS.</p>
          </div>
        </div>
        <div className={styles.panel}>
          <p className={styles.fieldMeta}>Мої дані</p>
          <div className={styles.actions}>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=birds&format=csv&scope=mine">
              Птахи CSV
            </a>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=birds&format=xlsx&scope=mine">
              Птахи Excel
            </a>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=birds&format=geojson&scope=mine">
              Птахи GeoJSON
            </a>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=water&format=csv&scope=mine">
              Вода CSV
            </a>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=water&format=xlsx&scope=mine">
              Вода Excel
            </a>
            <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=water&format=geojson&scope=mine">
              Вода GeoJSON
            </a>
          </div>
          {teacher ? (
            <>
              <p className={styles.fieldMeta} style={{ marginTop: 18 }}>
                Дані школи
              </p>
              <div className={styles.actions}>
                <a className="ui-btn ui-btn--primary" href="/api/eco/export?kind=birds&format=xlsx&scope=school">
                  Школа: птахи Excel
                </a>
                <a className="ui-btn ui-btn--primary" href="/api/eco/export?kind=water&format=xlsx&scope=school">
                  Школа: вода Excel
                </a>
                <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=birds&format=geojson&scope=school">
                  Школа: птахи GeoJSON
                </a>
                <a className="ui-btn ui-btn--outline" href="/api/eco/export?kind=water&format=geojson&scope=school">
                  Школа: вода GeoJSON
                </a>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {teacher ? (
        <section className={styles.section} data-tour="cabinet-school">
          <div className={styles.sectionHead}>
            <div>
              <h2 className={styles.sectionTitle}>Клас / школа</h2>
              <p className={styles.sectionLead}>
                Огляд учасників школи: {schoolBirds.length} записів птахів · {schoolWater.length} проб води.
              </p>
            </div>
          </div>
          <div className={styles.panel}>
            {schoolmates.length ? (
              <div className={styles.list} style={{ maxHeight: 360 }}>
                {schoolmates.map((mate) => (
                  <div key={mate.id} className={styles.row}>
                    {mate.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mate.image} alt="" className={styles.avatar} />
                    ) : (
                      <span className={`${styles.avatar} ${styles.avatarFallback}`} aria-hidden>
                        {(mate.name || '?').charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <strong>{mate.name}</strong>
                      <div className={styles.mapHint}>
                        {mate.className || '—'} · птахи: {mate.birds} · вода: {mate.water}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.empty}>
                <div className={styles.emptyTitle}>Поки немає учнів з цієї школи</div>
                <p className={styles.mapHint}>Коли учні оберуть школу в профілі — вони зʼявляться тут.</p>
              </div>
            )}
          </div>
        </section>
      ) : null}

      <section className={styles.section} data-tour="cabinet-history">
        <div className={styles.sectionHead}>
          <div>
            <h2 className={styles.sectionTitle}>Історія записів</h2>
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className="ui-btn ui-btn--outline"
              data-active={historyFilter === 'all' ? 'true' : undefined}
              onClick={() => setHistoryFilter('all')}
            >
              Усі
            </button>
            <button type="button" className="ui-btn ui-btn--outline" onClick={() => setHistoryFilter('bird')}>
              Птахи
            </button>
            <button type="button" className="ui-btn ui-btn--outline" onClick={() => setHistoryFilter('water')}>
              Вода
            </button>
          </div>
        </div>
        <div className={styles.list} style={{ maxHeight: 480 }}>
          {history.map((item) => (
            <Link key={item.id} href={item.href} className={styles.activityRow}>
              {item.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photo} alt="" className={styles.activityThumb} />
              ) : (
                <span
                  className={styles.activityThumb}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                  }}
                >
                  {item.kind === 'bird' ? 'птах' : 'вода'}
                </span>
              )}
              <div>
                <strong>{item.title}</strong>
                <div className={styles.mapHint}>
                  {item.date} · {item.meta}
                </div>
              </div>
            </Link>
          ))}
          {!history.length ? (
            <div className={styles.empty}>
              <div className={styles.emptyTitle}>Поки немає записів</div>
              <p className={styles.mapHint}>Додайте спостереження — історія зʼявиться автоматично.</p>
            </div>
          ) : null}
        </div>
      </section>

      <EcoTour
        open={tourOpen}
        steps={tourSteps}
        firstName={firstName}
        onComplete={finishTour}
        onSkip={finishTour}
      />
    </>
  );
}
