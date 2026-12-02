import {
  findUserById,
  getSchool,
  getSpecies,
  listBirdObservations,
  listSpecies,
  listWaterParams,
  listWaterSamples,
} from './db';
import type { BirdObservationView, EcoRole, EcoUser, WaterSampleView } from './types';

export function canManageObservation(viewer: EcoUser, ownerId: string, ownerSchoolId: string) {
  if (viewer.role === 'admin') return true;
  if (viewer.id === ownerId) return true;
  if (viewer.role === 'teacher' && viewer.schoolId && viewer.schoolId === ownerSchoolId) return true;
  return false;
}

export function enrichBirdObservation(id: string, locale: 'uk' | 'en' = 'uk'): BirdObservationView | undefined {
  const item = listBirdObservations().find((o) => o.id === id);
  if (!item) return undefined;
  return toBirdView(item, locale);
}

export function toBirdView(
  item: ReturnType<typeof listBirdObservations>[number],
  locale: 'uk' | 'en' = 'uk',
): BirdObservationView {
  const species = getSpecies(item.speciesId);
  const author = findUserById(item.userId);
  const school = getSchool(item.schoolId);
  return {
    ...item,
    speciesName: species ? (locale === 'en' ? species.nameEn : species.nameUk) : item.speciesId,
    authorName: author?.name || 'Учасник',
    schoolName: school?.name || '',
    confirmed: item.photos.length > 0,
  };
}

export function toWaterView(item: ReturnType<typeof listWaterSamples>[number]): WaterSampleView {
  const author = findUserById(item.userId);
  const school = getSchool(item.schoolId);
  return {
    ...item,
    authorName: author?.name || 'Учасник',
    schoolName: school?.name || '',
    confirmed: item.photos.length > 0,
  };
}

export function visibleBirds(viewer?: EcoUser | null, locale: 'uk' | 'en' = 'uk') {
  return listBirdObservations()
    .filter((item) => {
      if (!item.hidden) return true;
      if (!viewer) return false;
      return canManageObservation(viewer, item.userId, item.schoolId);
    })
    .map((item) => toBirdView(item, locale));
}

export function visibleWater(viewer?: EcoUser | null) {
  return listWaterSamples()
    .filter((item) => {
      if (!item.hidden) return true;
      if (!viewer) return false;
      return canManageObservation(viewer, item.userId, item.schoolId);
    })
    .map(toWaterView);
}

export function birdStats(locale: 'uk' | 'en' = 'uk') {
  const birds = visibleBirds(null, locale).filter((b) => !b.hidden);
  const bySpecies = new Map<string, number>();
  const byCommunity = new Map<string, number>();
  const byMonth = new Map<string, number>();

  for (const bird of birds) {
    bySpecies.set(bird.speciesName, (bySpecies.get(bird.speciesName) || 0) + bird.count);
    const community = bird.community || '—';
    byCommunity.set(community, (byCommunity.get(community) || 0) + 1);
    const month = bird.observedAt.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) || 0) + 1);
  }

  const topSpecies = [...bySpecies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const communities = [...byCommunity.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  const seasonal = [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, count }));

  return {
    totalObservations: birds.length,
    totalIndividuals: birds.reduce((sum, b) => sum + b.count, 0),
    speciesCatalog: listSpecies(locale).length,
    topSpecies,
    communities,
    seasonal,
  };
}

export function waterStats() {
  const samples = visibleWater(null).filter((s) => !s.hidden);
  const params = listWaterParams();
  const byWaterbody = new Map<string, number>();
  const averages: Record<string, { sum: number; n: number }> = {};

  for (const sample of samples) {
    byWaterbody.set(sample.waterbodyName, (byWaterbody.get(sample.waterbodyName) || 0) + 1);
    for (const param of params) {
      const value = sample.values[param.key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        const bucket = averages[param.key] || { sum: 0, n: 0 };
        bucket.sum += value;
        bucket.n += 1;
        averages[param.key] = bucket;
      }
    }
  }

  const avgParams = params.map((param) => {
    const bucket = averages[param.key];
    const avg = bucket && bucket.n ? bucket.sum / bucket.n : null;
    const outOfNorm =
      avg != null &&
      ((param.minNorm != null && avg < param.minNorm) || (param.maxNorm != null && avg > param.maxNorm));
    return {
      key: param.key,
      label: param.labelUk,
      unit: param.unit,
      average: avg == null ? null : Number(avg.toFixed(2)),
      outOfNorm: Boolean(outOfNorm),
      minNorm: param.minNorm,
      maxNorm: param.maxNorm,
    };
  });

  const timeline = samples
    .slice()
    .sort((a, b) => a.sampledAt.localeCompare(b.sampledAt))
    .map((sample) => ({
      id: sample.id,
      date: sample.sampledAt,
      waterbody: sample.waterbodyName,
      values: sample.values,
    }));

  return {
    totalSamples: samples.length,
    waterbodies: [...byWaterbody.entries()].map(([name, count]) => ({ name, count })),
    avgParams,
    timeline,
  };
}

export function roleLabel(role: EcoRole, locale: 'uk' | 'en' = 'uk') {
  if (locale === 'en') {
    if (role === 'admin') return 'Admin';
    if (role === 'teacher') return 'Teacher';
    return 'Student';
  }
  if (role === 'admin') return 'Адміністратор';
  if (role === 'teacher') return 'Вчитель / координатор';
  return 'Учень';
}

export function waterParamSeries(paramKey: string) {
  const samples = visibleWater(null)
    .filter((s) => !s.hidden)
    .slice()
    .sort((a, b) => a.sampledAt.localeCompare(b.sampledAt));
  const byWaterbody = new Map<string, { date: string; value: number }[]>();
  for (const sample of samples) {
    const value = sample.values[paramKey];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const list = byWaterbody.get(sample.waterbodyName) || [];
    list.push({ date: sample.sampledAt, value });
    byWaterbody.set(sample.waterbodyName, list);
  }
  return [...byWaterbody.entries()].map(([name, points]) => ({ name, points }));
}
