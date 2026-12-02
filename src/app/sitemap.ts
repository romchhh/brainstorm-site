import type { MetadataRoute } from 'next';
import { cmsEvents, cmsNews, cmsProjects } from '@/lib/cms/content';
import { pagePathForLocale } from '@/lib/localeServer';
import { toCanonical } from '@/lib/seo';

function lastModifiedFromDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function localizedEntry(
  path: string,
  opts: {
    lastModified: Date;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priorityUk: number;
    priorityEn?: number;
  },
): MetadataRoute.Sitemap {
  const ukPath = pagePathForLocale(path, 'uk');
  const enPath = pagePathForLocale(path, 'en');
  const ukUrl = toCanonical(ukPath);
  const enUrl = toCanonical(enPath);
  const languages = { uk: ukUrl, en: enUrl, 'x-default': ukUrl };

  return [
    {
      url: ukUrl,
      lastModified: opts.lastModified,
      changeFrequency: opts.changeFrequency,
      priority: opts.priorityUk,
      alternates: { languages },
    },
    {
      url: enUrl,
      lastModified: opts.lastModified,
      changeFrequency: opts.changeFrequency,
      priority: opts.priorityEn ?? Math.max(0.1, Number((opts.priorityUk - 0.1).toFixed(2))),
      alternates: { languages },
    },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    ...localizedEntry('/', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 1,
      priorityEn: 0.85,
    }),
    ...localizedEntry('/about', {
      lastModified: now,
      changeFrequency: 'monthly',
      priorityUk: 0.85,
    }),
    ...localizedEntry('/projects', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.8,
    }),
    ...localizedEntry('/contacts', {
      lastModified: now,
      changeFrequency: 'monthly',
      priorityUk: 0.75,
    }),
    ...localizedEntry('/media', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.55,
      priorityEn: 0.4,
    }),
    ...localizedEntry('/news', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.5,
      priorityEn: 0.35,
    }),
    ...localizedEntry('/transparency', {
      lastModified: now,
      changeFrequency: 'monthly',
      priorityUk: 0.55,
    }),
    ...localizedEntry('/ecomonitoring', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.7,
    }),
    ...localizedEntry('/ecomonitoring/birds', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.55,
    }),
    ...localizedEntry('/ecomonitoring/water', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.55,
    }),
    ...localizedEntry('/ecomonitoring/species', {
      lastModified: now,
      changeFrequency: 'monthly',
      priorityUk: 0.45,
    }),
    ...localizedEntry('/ecomonitoring/stats', {
      lastModified: now,
      changeFrequency: 'weekly',
      priorityUk: 0.5,
    }),
    ...localizedEntry('/privacy-policy', {
      lastModified: now,
      changeFrequency: 'yearly',
      priorityUk: 0.2,
      priorityEn: 0.15,
    }),
    ...localizedEntry('/public-offer', {
      lastModified: now,
      changeFrequency: 'yearly',
      priorityUk: 0.2,
      priorityEn: 0.15,
    }),
  ];

  const projectRoutes: MetadataRoute.Sitemap = cmsProjects('uk').flatMap((project) =>
    localizedEntry(`/projects/${project.id}`, {
      lastModified: now,
      changeFrequency: 'monthly',
      priorityUk: 0.65,
    }),
  );

  const newsRoutes: MetadataRoute.Sitemap = cmsNews('uk').flatMap((item) =>
    localizedEntry(`/media/${item.id}`, {
      lastModified: lastModifiedFromDate(item.date, now),
      changeFrequency: 'monthly',
      priorityUk: 0.45,
      priorityEn: 0.3,
    }),
  );

  const eventRoutes: MetadataRoute.Sitemap = cmsEvents('uk').flatMap((event) =>
    localizedEntry(`/events/${event.id}`, {
      lastModified: lastModifiedFromDate(event.date, now),
      changeFrequency: 'weekly',
      priorityUk: 0.5,
      priorityEn: 0.35,
    }),
  );

  return [...staticRoutes, ...projectRoutes, ...newsRoutes, ...eventRoutes];
}

export const revalidate = 3600;
