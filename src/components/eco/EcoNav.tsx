'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  IconArrow,
  IconBird,
  IconBook,
  IconCabinet,
  IconChart,
  IconHome,
  IconLeaf,
  IconUser,
  IconWater,
} from './EcoIcons';
import styles from './eco.module.css';

const links = [
  { href: '/ecomonitoring/', label: 'Огляд', Icon: IconHome },
  { href: '/ecomonitoring/birds/', label: 'Птахи', Icon: IconBird },
  { href: '/ecomonitoring/water/', label: 'Вода', Icon: IconWater },
  { href: '/ecomonitoring/species/', label: 'Довідник', Icon: IconBook },
  { href: '/ecomonitoring/stats/', label: 'Статистика', Icon: IconChart },
  { href: '/ecomonitoring/cabinet/', label: 'Кабінет', Icon: IconCabinet },
];

const tabLinks = [
  { href: '/ecomonitoring/', label: 'Огляд', Icon: IconHome },
  { href: '/ecomonitoring/birds/', label: 'Птахи', Icon: IconBird },
  { href: '/ecomonitoring/water/', label: 'Вода', Icon: IconWater },
  { href: '/ecomonitoring/stats/', label: 'Стат.', Icon: IconChart },
  { href: '/ecomonitoring/cabinet/', label: 'Кабінет', Icon: IconCabinet },
];

type Props = {
  active?: string;
  userName?: string | null;
  userImage?: string | null;
  userRole?: string | null;
  signedIn: boolean;
  signOutAction: () => Promise<void>;
};

function isActive(pathname: string, href: string, active?: string) {
  if (active) return active === href;
  if (href === '/ecomonitoring/') return pathname === '/ecomonitoring' || pathname === '/ecomonitoring/';
  return pathname.startsWith(href.replace(/\/$/, ''));
}

export default function EcoNav({
  active,
  userName,
  userImage,
  userRole,
  signedIn,
  signOutAction,
}: Props) {
  const pathname = usePathname() || '';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <header className={styles.topBar} data-menu-open={open ? 'true' : 'false'}>
        <div className={styles.topInner}>
          <Link href="/ecomonitoring/" className={styles.brand}>
            <span className={styles.brandMark}>
              <IconLeaf size={12} />
              Eco
            </span>
            Brainstorm
          </Link>

          <nav className={styles.navDesktop} aria-label="Екомоніторинг">
            {links.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                data-active={isActive(pathname, href, active) ? 'true' : 'false'}
              >
                <Icon size={14} />
                {label}
              </Link>
            ))}
            <Link href="/">На сайт</Link>
          </nav>

          <div className={styles.userChip}>
            {signedIn ? (
              <>
                {userImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={userImage} alt="" className={styles.avatar} />
                ) : (
                  <span className={`${styles.avatar} ${styles.avatarFallback}`} aria-hidden>
                    <IconUser size={16} />
                  </span>
                )}
                <div className={styles.userMeta}>
                  <span className={styles.userName}>{userName || 'Учасник'}</span>
                  {userRole ? <span className={styles.userRole}>{userRole}</span> : null}
                </div>
                <form action={signOutAction}>
                  <button type="submit" className="ui-btn ui-btn--outline">
                    Вийти
                  </button>
                </form>
              </>
            ) : (
              <Link href="/ecomonitoring/login/" className="ui-btn ui-btn--primary">
                Увійти
              </Link>
            )}
          </div>

          <button
            type="button"
            className={styles.menuBtn}
            aria-label={open ? 'Закрити меню' : 'Відкрити меню'}
            aria-expanded={open}
            data-open={open ? 'true' : 'false'}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {open ? (
        <div className={styles.mobileDrawerOpen} role="dialog" aria-modal="true">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              <span className={styles.drawerLabel}>
                <Icon size={18} />
                {label}
              </span>
              <span className={styles.arrowCircle} aria-hidden>
                <IconArrow size={18} />
              </span>
            </Link>
          ))}
          <Link href="/" onClick={() => setOpen(false)}>
            На сайт
            <span className={styles.arrowCircle} aria-hidden>
              <IconArrow size={18} />
            </span>
          </Link>
          {!signedIn ? (
            <Link href="/ecomonitoring/login/" onClick={() => setOpen(false)}>
              Увійти
              <span className={styles.arrowCircle} aria-hidden>
                <IconArrow size={18} />
              </span>
            </Link>
          ) : (
            <form action={signOutAction} style={{ marginTop: 24 }}>
              <button type="submit" className="ui-btn ui-btn--outline">
                Вийти
              </button>
            </form>
          )}
        </div>
      ) : null}

      <nav className={styles.mobileTabBar} aria-label="Швидка навігація">
        {tabLinks.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            data-active={isActive(pathname, href, active) ? 'true' : 'false'}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
