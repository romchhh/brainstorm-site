import {
  ecoUid,
  insertBirdObservation,
  insertWaterSample,
  listBirdObservations,
  listWaterSamples,
} from './db';

/** Insert a few public demo points once, so maps are not empty on first open. */
export function ensureEcoDemoData() {
  if (listBirdObservations().length > 0 || listWaterSamples().length > 0) return;

  const now = new Date().toISOString();
  const demoUserId = 'user_demo_public';

  insertBirdObservation({
    id: ecoUid('bird'),
    userId: demoUserId,
    speciesId: 'bird-stork',
    observedAt: '2026-11-20',
    observedTime: '10:30',
    count: 2,
    lat: 50.7478,
    lng: 25.3258,
    placeLabel: 'Центр Луцька',
    community: 'Луцька громада',
    schoolId: 'school-lutsk-1',
    comment: 'Пара лелек на даху',
    photos: ['/about-outdoor.jpg'],
    hidden: false,
    createdAt: now,
    updatedAt: now,
  });

  insertBirdObservation({
    id: ecoUid('bird'),
    userId: demoUserId,
    speciesId: 'bird-heron',
    observedAt: '2026-11-22',
    observedTime: '08:10',
    count: 1,
    lat: 50.7425,
    lng: 25.3182,
    placeLabel: 'Набережна Стиру',
    community: 'Луцька громада',
    schoolId: 'school-lutsk-14',
    comment: '',
    photos: [],
    hidden: false,
    createdAt: now,
    updatedAt: now,
  });

  insertWaterSample({
    id: ecoUid('water'),
    userId: demoUserId,
    waterbodyName: 'р. Стир',
    sampledAt: '2026-11-21',
    lat: 50.7431,
    lng: 25.3194,
    placeLabel: 'Міст біля набережної',
    community: 'Луцька громада',
    schoolId: 'school-lutsk-1',
    comment: 'Ранок, без дощу',
    photos: ['/about/values/photos/value-lab.jpg'],
    values: {
      ph: 7.2,
      temperature: 8.4,
      nitrates: 12,
      nitrites: 0.1,
      ammonium: 0.2,
      phosphates: 0.8,
      dissolvedOxygen: 7.5,
      turbidity: 2.1,
    },
    hidden: false,
    createdAt: now,
    updatedAt: now,
  });
}
