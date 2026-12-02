import {
  getSchool,
  listBirdObservations,
  listSchools,
  listSpecies,
  listUsers,
  listWaterParams,
  listWaterSamples,
} from '@/lib/eco/db';
import { birdStats, toBirdView, toWaterView, visibleBirds, visibleWater, waterStats } from '@/lib/eco/queries';
import type { EcoRole } from '@/lib/eco/types';

function authMethod(user: { googleId: string; passwordHash: string }) {
  const google = Boolean(user.googleId && !user.googleId.startsWith('local_'));
  const password = Boolean(user.passwordHash);
  if (google && password) return 'google+email';
  if (google) return 'google';
  return 'email';
}

export function ecoAdminSummary() {
  const users = listUsers().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const birdsRaw = listBirdObservations();
  const waterRaw = listWaterSamples();
  const birds = birdsRaw.map((item) => toBirdView(item, 'uk')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const water = waterRaw.map(toWaterView).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const schools = listSchools();
  const bStats = birdStats('uk');
  const wStats = waterStats();

  const byRole: Record<EcoRole, number> = { student: 0, teacher: 0, admin: 0 };
  let verified = 0;
  let unverified = 0;
  for (const user of users) {
    byRole[user.role] = (byRole[user.role] || 0) + 1;
    if (user.emailVerified) verified += 1;
    else unverified += 1;
  }

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newUsersWeek = users.filter((u) => new Date(u.createdAt).getTime() >= weekAgo).length;
  const newBirdsWeek = birds.filter((b) => new Date(b.createdAt).getTime() >= weekAgo).length;
  const newWaterWeek = water.filter((w) => new Date(w.createdAt).getTime() >= weekAgo).length;

  const schoolBreakdown = schools.map((school) => {
    const members = users.filter((u) => u.schoolId === school.id);
    return {
      id: school.id,
      name: school.name,
      community: school.community,
      users: members.length,
      birds: birds.filter((b) => b.schoolId === school.id && !b.hidden).length,
      water: water.filter((w) => w.schoolId === school.id && !w.hidden).length,
    };
  });

  return {
    stats: {
      users: users.length,
      verified,
      unverified,
      teachers: byRole.teacher + byRole.admin,
      students: byRole.student,
      birds: birds.filter((b) => !b.hidden).length,
      birdsHidden: birds.filter((b) => b.hidden).length,
      birdIndividuals: bStats.totalIndividuals,
      water: water.filter((w) => !w.hidden).length,
      waterHidden: water.filter((w) => w.hidden).length,
      species: listSpecies('uk').length,
      waterParams: listWaterParams().length,
      schools: schools.length,
      newUsersWeek,
      newBirdsWeek,
      newWaterWeek,
      confirmedBirds: birds.filter((b) => b.confirmed && !b.hidden).length,
      confirmedWater: water.filter((w) => w.confirmed && !w.hidden).length,
    },
    byRole,
    topSpecies: bStats.topSpecies,
    communities: bStats.communities,
    waterbodies: wStats.waterbodies,
    schoolBreakdown,
    users: users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      schoolId: user.schoolId,
      schoolName: getSchool(user.schoolId)?.name || '',
      className: user.className,
      emailVerified: user.emailVerified,
      authMethod: authMethod(user),
      image: user.image,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      birdsCount: birds.filter((b) => b.userId === user.id).length,
      waterCount: water.filter((w) => w.userId === user.id).length,
    })),
    birds: birds.map((item) => ({
      id: item.id,
      speciesName: item.speciesName,
      speciesId: item.speciesId,
      count: item.count,
      observedAt: item.observedAt,
      observedTime: item.observedTime,
      authorName: item.authorName,
      userId: item.userId,
      schoolName: item.schoolName,
      community: item.community,
      placeLabel: item.placeLabel,
      lat: item.lat,
      lng: item.lng,
      confirmed: item.confirmed,
      hidden: item.hidden,
      photos: item.photos,
      comment: item.comment,
      createdAt: item.createdAt,
    })),
    water: water.map((item) => ({
      id: item.id,
      waterbodyName: item.waterbodyName,
      sampledAt: item.sampledAt,
      authorName: item.authorName,
      userId: item.userId,
      schoolName: item.schoolName,
      community: item.community,
      placeLabel: item.placeLabel,
      lat: item.lat,
      lng: item.lng,
      confirmed: item.confirmed,
      hidden: item.hidden,
      photos: item.photos,
      values: item.values,
      comment: item.comment,
      createdAt: item.createdAt,
    })),
    publicVisible: {
      birds: visibleBirds(null, 'uk').filter((b) => !b.hidden).length,
      water: visibleWater(null).filter((w) => !w.hidden).length,
    },
  };
}
