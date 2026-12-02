import type { Metadata } from 'next';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import TickerFromCms from '@/components/TickerFromCms';
import Directions from '@/components/Directions';
import HomeUpcomingEvents from '@/components/HomeUpcomingEvents';
import HomeJoinBanner from '@/components/HomeJoinBanner';
import Footer from '@/components/Footer';
import { cmsEvents, cmsSettings } from '@/lib/cms/content';
import { getServerLocale } from '@/lib/localeServer';
import {
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_DESCRIPTION_EN,
  SITE_DEFAULT_TITLE,
  SITE_DEFAULT_TITLE_EN,
  DEFAULT_OG_IMAGE,
  DEFAULT_KEYWORDS,
  buildPageMetadata,
  breadcrumbJsonLd,
  jsonLdScript,
  webPageJsonLd,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  if (locale === 'en') {
    return buildPageMetadata({
      title: SITE_DEFAULT_TITLE_EN,
      description: SITE_DEFAULT_DESCRIPTION_EN,
      path: '/',
      image: DEFAULT_OG_IMAGE,
      imageAlt: 'Brainstorm youth community in Lutsk, Ukraine',
      locale: 'en',
      keywords: [
        'Brainstorm Lutsk',
        'youth NGO Lutsk',
        'debates Lutsk',
        'STEM Volyn',
        'ecology Ukraine',
        'critical thinking',
        'robotics festival Lutsk',
      ],
    });
  }

  return buildPageMetadata({
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    path: '/',
    image: DEFAULT_OG_IMAGE,
    imageAlt: 'Учасники Brainstorm на фестивалі повітряних зміїв у Луцьку',
    locale: 'uk',
    keywords: [...DEFAULT_KEYWORDS],
  });
}

export const revalidate = 300;

export default async function Home() {
  const locale = await getServerLocale();
  const events = cmsEvents(locale);
  const settings = cmsSettings(locale);
  const breadcrumbs = breadcrumbJsonLd([
    { name: locale === 'en' ? 'Home' : 'Головна', path: locale === 'en' ? '/en' : '/' },
  ]);
  const pageLd = webPageJsonLd({
    name: locale === 'en' ? SITE_DEFAULT_TITLE_EN : SITE_DEFAULT_TITLE,
    description: locale === 'en' ? SITE_DEFAULT_DESCRIPTION_EN : SITE_DEFAULT_DESCRIPTION,
    path: locale === 'en' ? '/en' : '/',
    locale,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbs)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(pageLd)} />
      <Header locale={locale} donateUrl={settings.donateUrl} />
      <main>
        <Hero locale={locale} donateUrl={settings.donateUrl} />
        <TickerFromCms locale={locale} />
        <Directions locale={locale} />
        <HomeUpcomingEvents events={events} locale={locale} />
        <HomeJoinBanner locale={locale} variant="pickEvent" />
      </main>
      <Footer locale={locale} />
    </>
  );
}
