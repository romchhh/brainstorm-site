import { listBirdObservations, listSchools, listUsers, listWaterSamples } from './db';
import type { EcoUser } from './types';

export type EcoBadge = {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  current: number;
  target: number;
};

export type EcoScoreCard = {
  points: number;
  birds: number;
  water: number;
  withPhoto: number;
  badges: EcoBadge[];
  rankInSchool: number | null;
  schoolTotal: number;
};

export type EcoRankingRow = {
  id: string;
  name: string;
  className: string;
  schoolName: string;
  points: number;
  birds: number;
  water: number;
};

function scoreForUser(userId: string) {
  const birds = listBirdObservations().filter((b) => b.userId === userId && !b.hidden);
  const water = listWaterSamples().filter((w) => w.userId === userId && !w.hidden);
  const withPhoto = [...birds, ...water].filter((item) => item.photos.length > 0).length;
  // 10 pts per bird obs (+2 per extra individual above 1), 12 per water, +5 photo bonus
  const birdPoints = birds.reduce((sum, b) => sum + 10 + Math.max(0, b.count - 1) * 2, 0);
  const waterPoints = water.length * 12;
  const photoBonus = withPhoto * 5;
  return {
    birds: birds.length,
    water: water.length,
    withPhoto,
    points: birdPoints + waterPoints + photoBonus,
  };
}

function badgesFor(stats: { birds: number; water: number; withPhoto: number; points: number }): EcoBadge[] {
  const defs = [
    {
      id: 'first-bird',
      title: 'Перший птах',
      description: 'Додайте перше спостереження птаха',
      current: stats.birds,
      target: 1,
    },
    {
      id: 'first-water',
      title: 'Перша проба',
      description: 'Додайте першу пробу води',
      current: stats.water,
      target: 1,
    },
    {
      id: 'photographer',
      title: 'Фотограф',
      description: '3 записи з фото',
      current: stats.withPhoto,
      target: 3,
    },
    {
      id: 'explorer',
      title: 'Дослідник',
      description: '10 записів разом',
      current: stats.birds + stats.water,
      target: 10,
    },
    {
      id: 'champion',
      title: 'Чемпіон громади',
      description: '100+ балів',
      current: stats.points,
      target: 100,
    },
  ];
  return defs.map((d) => ({
    id: d.id,
    title: d.title,
    description: d.description,
    current: d.current,
    target: d.target,
    earned: d.current >= d.target,
  }));
}

export function getUserScoreCard(user: EcoUser): EcoScoreCard {
  const stats = scoreForUser(user.id);
  const schoolmates = listUsers().filter((u) => u.schoolId && u.schoolId === user.schoolId);
  const ranked = schoolmates
    .map((mate) => ({ id: mate.id, points: scoreForUser(mate.id).points }))
    .sort((a, b) => b.points - a.points || a.id.localeCompare(b.id));
  const rank = ranked.findIndex((r) => r.id === user.id);

  return {
    ...stats,
    badges: badgesFor(stats),
    rankInSchool: rank >= 0 ? rank + 1 : null,
    schoolTotal: ranked.length,
  };
}

export function getSchoolRanking(schoolId?: string, limit = 12): EcoRankingRow[] {
  const schools = listSchools();
  const users = listUsers().filter((u) => (schoolId ? u.schoolId === schoolId : true));
  return users
    .map((user) => {
      const stats = scoreForUser(user.id);
      return {
        id: user.id,
        name: user.name,
        className: user.className,
        schoolName: schools.find((s) => s.id === user.schoolId)?.name || '—',
        points: stats.points,
        birds: stats.birds,
        water: stats.water,
      };
    })
    .filter((row) => row.points > 0)
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'uk'))
    .slice(0, limit);
}

export function getClassRanking(schoolId: string): { className: string; points: number; users: number }[] {
  const users = listUsers().filter((u) => u.schoolId === schoolId);
  const map = new Map<string, { points: number; users: number }>();
  for (const user of users) {
    const key = user.className || 'Без класу';
    const stats = scoreForUser(user.id);
    const bucket = map.get(key) || { points: 0, users: 0 };
    bucket.points += stats.points;
    bucket.users += 1;
    map.set(key, bucket);
  }
  return [...map.entries()]
    .map(([className, data]) => ({ className, ...data }))
    .sort((a, b) => b.points - a.points);
}
