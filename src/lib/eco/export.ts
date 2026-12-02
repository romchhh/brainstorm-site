import * as XLSX from 'xlsx';
import type { BirdObservationView, WaterParam, WaterSampleView } from './types';

export function birdsToCsv(rows: BirdObservationView[]) {
  const header = [
    'id',
    'species',
    'date',
    'time',
    'count',
    'lat',
    'lng',
    'place',
    'community',
    'school',
    'author',
    'confirmed',
    'comment',
  ];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        csv(row.speciesName),
        row.observedAt,
        row.observedTime,
        row.count,
        row.lat,
        row.lng,
        csv(row.placeLabel),
        csv(row.community),
        csv(row.schoolName),
        csv(row.authorName),
        row.confirmed ? 'yes' : 'no',
        csv(row.comment),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export function waterToCsv(rows: WaterSampleView[], params: WaterParam[]) {
  const header = [
    'id',
    'waterbody',
    'date',
    'lat',
    'lng',
    'place',
    'community',
    'school',
    'author',
    'confirmed',
    ...params.map((p) => p.key),
    'comment',
  ];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        csv(row.waterbodyName),
        row.sampledAt,
        row.lat,
        row.lng,
        csv(row.placeLabel),
        csv(row.community),
        csv(row.schoolName),
        csv(row.authorName),
        row.confirmed ? 'yes' : 'no',
        ...params.map((p) => row.values[p.key] ?? ''),
        csv(row.comment),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export function birdsToXlsx(rows: BirdObservationView[]) {
  const sheet = XLSX.utils.json_to_sheet(
    rows.map((row) => ({
      id: row.id,
      species: row.speciesName,
      date: row.observedAt,
      time: row.observedTime,
      count: row.count,
      lat: row.lat,
      lng: row.lng,
      place: row.placeLabel,
      community: row.community,
      school: row.schoolName,
      author: row.authorName,
      confirmed: row.confirmed,
      comment: row.comment,
    })),
  );
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'birds');
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export function waterToXlsx(rows: WaterSampleView[], params: WaterParam[]) {
  const sheet = XLSX.utils.json_to_sheet(
    rows.map((row) => {
      const base: Record<string, string | number | boolean> = {
        id: row.id,
        waterbody: row.waterbodyName,
        date: row.sampledAt,
        lat: row.lat,
        lng: row.lng,
        place: row.placeLabel,
        community: row.community,
        school: row.schoolName,
        author: row.authorName,
        confirmed: row.confirmed,
        comment: row.comment,
      };
      for (const param of params) {
        const value = row.values[param.key];
        base[param.key] = typeof value === 'number' ? value : '';
      }
      return base;
    }),
  );
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'water');
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export function birdsToGeoJson(rows: BirdObservationView[]) {
  return {
    type: 'FeatureCollection',
    features: rows.map((row) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [row.lng, row.lat] },
      properties: {
        id: row.id,
        kind: 'bird',
        species: row.speciesName,
        date: row.observedAt,
        count: row.count,
        author: row.authorName,
        confirmed: row.confirmed,
        photos: row.photos,
      },
    })),
  };
}

export function waterToGeoJson(rows: WaterSampleView[]) {
  return {
    type: 'FeatureCollection',
    features: rows.map((row) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [row.lng, row.lat] },
      properties: {
        id: row.id,
        kind: 'water',
        waterbody: row.waterbodyName,
        date: row.sampledAt,
        author: row.authorName,
        confirmed: row.confirmed,
        values: row.values,
        photos: row.photos,
      },
    })),
  };
}

function csv(value: string) {
  const safe = String(value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}
