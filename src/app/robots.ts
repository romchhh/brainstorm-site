import type { MetadataRoute } from 'next';
import { SITE_URL, sitemapUrl } from '@/lib/seo';

const PRIVATE = [
  '/admin/',
  '/api/',
  '/ecomonitoring/cabinet/',
  '/ecomonitoring/login/',
  '/ecomonitoring/register/',
  '/ecomonitoring/forgot-password/',
  '/ecomonitoring/reset-password/',
  '/ecomonitoring/verify-email/',
  '/ecomonitoring/birds/new/',
  '/ecomonitoring/water/new/',
  '/en/ecomonitoring/cabinet/',
  '/en/ecomonitoring/login/',
  '/en/ecomonitoring/register/',
  '/en/ecomonitoring/forgot-password/',
  '/en/ecomonitoring/reset-password/',
  '/en/ecomonitoring/verify-email/',
  '/en/ecomonitoring/birds/new/',
  '/en/ecomonitoring/water/new/',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE,
      },
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: PRIVATE,
      },
      {
        userAgent: 'ChatGPT-User',
        allow: '/',
        disallow: PRIVATE,
      },
      {
        userAgent: 'Google-Extended',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
      {
        userAgent: 'anthropic-ai',
        allow: '/',
        disallow: PRIVATE,
      },
      {
        userAgent: 'Bytespider',
        disallow: PRIVATE,
      },
    ],
    sitemap: sitemapUrl(),
    host: SITE_URL.replace(/\/$/, ''),
  };
}
