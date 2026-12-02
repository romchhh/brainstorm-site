import Image from 'next/image';
import Link from 'next/link';
import { IconBird, IconBook, IconCabinet, IconChart, IconLeaf, IconPlus, IconWater } from './EcoIcons';
import styles from './eco.module.css';

const explore = [
  { href: '/ecomonitoring/birds/', label: 'Карта птахів', Icon: IconBird },
  { href: '/ecomonitoring/water/', label: 'Карта води', Icon: IconWater },
  { href: '/ecomonitoring/species/', label: 'Довідник видів', Icon: IconBook },
  { href: '/ecomonitoring/stats/', label: 'Статистика', Icon: IconChart },
];

const account = [
  { href: '/ecomonitoring/cabinet/', label: 'Кабінет', Icon: IconCabinet },
  { href: '/ecomonitoring/birds/new/', label: 'Додати птаха', Icon: IconPlus },
  { href: '/ecomonitoring/water/new/', label: 'Додати воду', Icon: IconPlus },
  { href: '/ecomonitoring/login/', label: 'Увійти', Icon: IconCabinet },
];

const site = [
  { href: '/', label: 'Головна сайту' },
  { href: '/about/', label: 'Про нас' },
  { href: '/projects/', label: 'Проєкти' },
  { href: '/contacts/', label: 'Контакти' },
];

export default function EcoFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.ecoFooter}>
      <div className={styles.ecoFooterInner}>
        <div className={styles.ecoFooterBrand}>
          <Link href="/ecomonitoring/" className={styles.ecoFooterLogo}>
            <span className={styles.brandMark}>
              <IconLeaf size={12} />
              Eco
            </span>
            Brainstorm
          </Link>
          <p className={styles.ecoFooterLead}>
            Громадянська наука для школярів Волині: птахи, якість води, карти й відкриті дані.
          </p>
          <div className={styles.ecoFooterChips}>
            <span>Птахи</span>
            <span>Вода</span>
            <span>GPS</span>
            <span>Фото</span>
          </div>
        </div>

        <div className={styles.ecoFooterCols}>
          <div className={styles.ecoFooterCol}>
            <h3 className={styles.ecoFooterHead}>Досліджувати</h3>
            <ul className={styles.ecoFooterList}>
              {explore.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link href={href}>
                    <Icon size={14} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.ecoFooterCol}>
            <h3 className={styles.ecoFooterHead}>Участь</h3>
            <ul className={styles.ecoFooterList}>
              {account.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link href={href}>
                    <Icon size={14} />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.ecoFooterCol}>
            <h3 className={styles.ecoFooterHead}>Brainstorm</h3>
            <ul className={styles.ecoFooterList}>
              {site.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className={styles.ecoFooterSupport}>
        <p className={styles.ecoFooterSupportText}>
          Розроблено за підтримки Посольства Республіки Словенія в Києві
        </p>
        <div className={styles.ecoFooterSupportLogos}>
          <Image
            src="/eco/partners/embassy-slovenia-kyiv.png"
            alt="Посольство Республіки Словенія в Києві"
            width={240}
            height={37}
            className={styles.ecoFooterSupportLogoEmbassy}
          />
          <Image
            src="/eco/partners/slovenia-aid.png"
            alt="Slovenia Aid & Partnerships"
            width={200}
            height={53}
            className={styles.ecoFooterSupportLogoAid}
          />
        </div>
      </div>

      <div className={styles.ecoFooterBottom}>
        <span>© {year} Brainstorm · Екомоніторинг</span>
        <div className={styles.ecoFooterLegal}>
          <Link href="/privacy-policy/">Конфіденційність</Link>
          <Link href="/public-offer/">Оферта</Link>
        </div>
      </div>
    </footer>
  );
}
