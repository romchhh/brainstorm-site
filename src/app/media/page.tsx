import type { Metadata } from 'next';
import Image from 'next/image';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TickerFromCms from '@/components/TickerFromCms';
import Link from 'next/link';
import { cmsEvents, cmsNews, cmsSettings } from '@/lib/cms/content';
import { getServerLocale, pagePathForLocale } from '@/lib/localeServer';
import PageHero, { HeroMark } from '@/components/PageHero';
import EventsCalendar from '@/components/EventsCalendar';
import HomeJoinBanner from '@/components/HomeJoinBanner';
import { CtaArrow } from '@/components/CtaArrow';
import { getMessages } from '@/i18n/messages';
import {
  buildPageMetadata,
  breadcrumbJsonLd,
  eventJsonLd,
  itemListJsonLd,
  jsonLdScript,
  newsArticleJsonLd,
  SITE_URL,
  toCanonical,
} from '@/lib/seo';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  if (locale === 'en') {
    return buildPageMetadata({
      title: 'News & events — Brainstorm calendar',
      description:
        'Community news and upcoming Brainstorm events: debates, ecology actions, STEM workshops and public talks.',
      path: '/media',
      image: '/about-outdoor.jpg',
      imageAlt: 'Brainstorm community events',
      locale: 'en',
      keywords: ['Brainstorm news', 'event calendar', 'debate events', 'ecology actions', 'STEM workshops'],
    });
  }

  return buildPageMetadata({
    title: 'Новини та події — календар Brainstorm',
    description:
      'Новини спільноти Brainstorm і найближчі події: дебати, екологічні акції, STEM-воркшопи та публічні виступи.',
    path: '/media',
    image: '/about-outdoor.jpg',
    imageAlt: 'Події та новини спільноти Brainstorm',
    locale: 'uk',
    keywords: ['новини Brainstorm', 'анонси подій', 'календар подій', 'дебатні турніри', 'екоакції', 'STEM заходи'],
  });
}

export const revalidate = 300;

export default async function MediaPage() {
  const locale = await getServerLocale();
  const news = cmsNews(locale);
  const schedule = cmsEvents(locale);
  const settings = cmsSettings(locale);
  const m = getMessages(locale);
  const previewNews = news.slice(0, 3);
  const pageTitle =
    locale === 'en' ? 'News & events — Brainstorm calendar' : 'Новини та події — календар Brainstorm';
  const pageDescription =
    locale === 'en'
      ? 'Community news and upcoming Brainstorm events: debates, ecology actions, STEM workshops and public talks.'
      : 'Новини спільноти Brainstorm і найближчі події: дебати, екологічні акції, STEM-воркшопи та публічні виступи.';
  const mediaPath = pagePathForLocale('/media', locale);

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pageTitle,
    description: pageDescription,
    url: toCanonical(mediaPath),
    inLanguage: locale === 'en' ? 'en-US' : 'uk-UA',
    isPartOf: { '@id': `${SITE_URL}/#website` },
  };

  const breadcrumbs = breadcrumbJsonLd([
    { name: locale === 'en' ? 'Home' : 'Головна', path: locale === 'en' ? '/en' : '/' },
    { name: locale === 'en' ? 'News & events' : 'Актуальні події', path: mediaPath },
  ]);

  const newsListJsonLd = itemListJsonLd(
    news.map((item) => ({
      name: item.title,
      url: toCanonical(pagePathForLocale(`/media/${item.id}`, locale)),
    })),
  );

  const eventsJsonLd = schedule.slice(0, 10).map((event) =>
    eventJsonLd({
      title: event.title,
      date: event.date,
      place: event.place,
      description: `${event.direction} · ${event.place}`,
    }),
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(collectionJsonLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbs)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(newsListJsonLd)} />
      {previewNews.map((item) => (
        <script
          key={item.id}
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(
            newsArticleJsonLd({
              title: item.title,
              excerpt: item.excerpt,
              date: item.date,
              image: item.image,
              path: `/media/${item.id}`,
            }),
          )}
        />
      ))}
      {eventsJsonLd.map((data, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(data)} />
      ))}
      <Header locale={locale} donateUrl={settings.donateUrl} />
      <main className={styles.main}>
        <PageHero
          title={
            locale === 'en' ? (
              <>
                News, updates
                <br />
                <HeroMark tone="yellow">& events</HeroMark>
              </>
            ) : (
              <>
                Новини, анонси
                <br />
                <HeroMark tone="yellow">і події</HeroMark>
              </>
            )
          }
          description={
            locale === 'en'
              ? 'Follow what is happening in the community: fresh posts, upcoming events, and ways to join.'
              : 'Слідкуйте за тим, що відбувається в спільноті: свіжі публікації, найближчі заходи та можливості долучитися.'
          }
          primary={{ href: '#schedule', label: locale === 'en' ? 'EVENT CALENDAR' : 'КАЛЕНДАР ПОДІЙ' }}
          secondary={{ href: '#news', label: locale === 'en' ? 'READ NEWS' : 'ЧИТАТИ НОВИНИ' }}
          leftImage="/about-lecture.jpg"
          leftAlt={locale === 'en' ? 'Debate event participants' : 'Учасники дебатного заходу'}
          rightImage="/about-outdoor.jpg"
          rightAlt={locale === 'en' ? 'Community ecology action' : 'Екологічна акція спільноти'}
          accent="yellow"
        />

        <TickerFromCms locale={locale} />

        <section className={styles.scheduleSection} id="schedule" data-reveal="up">
          <div className={styles.container}>
            <h2 className={styles.sectionTitle}>
              {locale === 'en' ? 'Event calendar' : 'Календар подій'}
            </h2>
            <p className={styles.sectionLead}>
              {locale === 'en'
                ? 'Pick a day on the calendar. Marker color matches the activity direction.'
                : 'Оберіть день у календарі. Колір позначки відповідає напрямку діяльності.'}
            </p>

            <EventsCalendar events={schedule} locale={locale} />
          </div>
        </section>

        <section className={styles.section} id="news" data-reveal="up">
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Новини та анонси</h2>
                <p className={styles.sectionLead}>
                  {locale === 'en'
                    ? 'Latest posts from the community. Open any article for the full story.'
                    : 'Останні публікації зі спільноти. Відкрийте статтю для повного тексту.'}
                </p>
              </div>
              <Link href={pagePathForLocale('/news', locale)} className="ui-btn ui-btn--outline">
                {m.cta.allNews}
                <CtaArrow />
              </Link>
            </div>

            <div className={styles.newsGrid}>
              {previewNews.map((item) => (
                <article key={item.title} className={styles.newsCard} data-reveal="up">
                  <div className={`${styles.newsMedia} ui-card-photo`}>
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className={styles.newsPhoto}
                      sizes="(max-width: 900px) 100vw, 33vw"
                    />
                  </div>
                  <div className={styles.newsBody}>
                    <div className={styles.newsMeta}>
                      <span className={styles.newsTag} style={{ ['--tag' as string]: item.tagColor }}>
                        {item.tag}
                      </span>
                      <time className={styles.newsDate}>{item.date}</time>
                    </div>
                    <h3 className={styles.newsTitle}>{item.title}</h3>
                    <p className={styles.newsExcerpt}>{item.excerpt}</p>
                    <Link href={pagePathForLocale(`/media/${item.id}`, locale)} className={styles.newsLink}>
                      {locale === 'en' ? 'Read more' : 'Читати далі'}
                      <span className={styles.newsLinkIcon}>
                        <ArrowIcon />
                      </span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <HomeJoinBanner locale={locale} variant="support" donateUrl={settings.donateUrl} />
      </main>
      <Footer locale={locale} />
    </>
  );
}

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M3 13L13 3M13 3H5M13 3V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
