import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import EcoShell from '@/components/eco/EcoShell';
import CabinetClient from '@/components/eco/CabinetClient';
import { listSchools, listUsers } from '@/lib/eco/db';
import { getClassRanking, getSchoolRanking, getUserScoreCard } from '@/lib/eco/gamification';
import { visibleBirds, visibleWater } from '@/lib/eco/queries';
import { getEcoSessionUser } from '@/lib/eco/session';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Кабінет — Екомоніторинг',
  description: 'Особистий кабінет учасника екомоніторингу Brainstorm.',
  path: '/ecomonitoring/cabinet',
  noIndex: true,
});

export const dynamic = 'force-dynamic';

export default async function CabinetPage() {
  const user = await getEcoSessionUser();
  if (!user) redirect('/ecomonitoring/login/');

  const allBirds = visibleBirds(user, 'uk');
  const allWater = visibleWater(user);
  const birds = allBirds.filter((item) => item.userId === user.id);
  const water = allWater.filter((item) => item.userId === user.id);
  const schools = listSchools();

  const teacher = user.role === 'teacher' || user.role === 'admin';
  const schoolBirds = teacher
    ? allBirds.filter((item) => item.schoolId === user.schoolId && !item.hidden)
    : [];
  const schoolWater = teacher
    ? allWater.filter((item) => item.schoolId === user.schoolId && !item.hidden)
    : [];

  const schoolmates = teacher
    ? listUsers()
        .filter((u) => u.schoolId === user.schoolId)
        .map((mate) => ({
          id: mate.id,
          name: mate.name,
          className: mate.className,
          image: mate.image,
          birds: schoolBirds.filter((b) => b.userId === mate.id).length,
          water: schoolWater.filter((w) => w.userId === mate.id).length,
        }))
        .sort((a, b) => b.birds + b.water - (a.birds + a.water) || a.name.localeCompare(b.name, 'uk'))
    : [];

  const score = getUserScoreCard(user);
  const ranking = getSchoolRanking(user.schoolId || undefined, 10);
  const classRanking = teacher && user.schoolId ? getClassRanking(user.schoolId) : [];

  return (
    <EcoShell active="/ecomonitoring/cabinet/">
      <CabinetClient
        user={user}
        schools={schools}
        birds={birds}
        water={water}
        schoolBirds={schoolBirds}
        schoolWater={schoolWater}
        schoolmates={schoolmates}
        score={score}
        ranking={ranking}
        classRanking={classRanking}
      />
    </EcoShell>
  );
}
