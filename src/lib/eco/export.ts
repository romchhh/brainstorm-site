import ExcelJS from 'exceljs';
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

async function workbookToBuffer(workbook: ExcelJS.Workbook) {
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function birdsToXlsx(rows: BirdObservationView[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('birds');
  sheet.columns = [
    { header: 'id', key: 'id' },
    { header: 'species', key: 'species' },
    { header: 'date', key: 'date' },
    { header: 'time', key: 'time' },
    { header: 'count', key: 'count' },
    { header: 'lat', key: 'lat' },
    { header: 'lng', key: 'lng' },
    { header: 'place', key: 'place' },
    { header: 'community', key: 'community' },
    { header: 'school', key: 'school' },
    { header: 'author', key: 'author' },
    { header: 'confirmed', key: 'confirmed' },
    { header: 'comment', key: 'comment' },
  ];
  for (const row of rows) {
    sheet.addRow({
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
    });
  }
  return workbookToBuffer(workbook);
}

export async function waterToXlsx(rows: WaterSampleView[], params: WaterParam[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('water');
  sheet.columns = [
    { header: 'id', key: 'id' },
    { header: 'waterbody', key: 'waterbody' },
    { header: 'date', key: 'date' },
    { header: 'lat', key: 'lat' },
    { header: 'lng', key: 'lng' },
    { header: 'place', key: 'place' },
    { header: 'community', key: 'community' },
    { header: 'school', key: 'school' },
    { header: 'author', key: 'author' },
    { header: 'confirmed', key: 'confirmed' },
    ...params.map((p) => ({ header: p.key, key: p.key })),
    { header: 'comment', key: 'comment' },
  ];
  for (const row of rows) {
    const values: Record<string, string | number | boolean> = {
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
      values[param.key] = typeof value === 'number' ? value : '';
    }
    sheet.addRow(values);
  }
  return workbookToBuffer(workbook);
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
