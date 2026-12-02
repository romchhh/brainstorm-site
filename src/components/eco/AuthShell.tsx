import DecorMark from '@/components/DecorMark';
import { IconBird, IconCabinet, IconCheck, IconLeaf, IconPin, IconWater } from './EcoIcons';
import styles from './eco.module.css';

const BENEFITS = [
  { text: 'Історія спостережень і особиста карта', Icon: IconCabinet },
  { text: 'GPS, фото та експорт CSV / Excel / GeoJSON', Icon: IconPin },
  { text: 'Спільні карти птахів і якості води', Icon: IconBird },
  { text: 'Для вчителів — зріз по школі', Icon: IconWater },
];

export default function AuthShell({
  kicker,
  title,
  lead,
  children,
  sideTitle = 'Навіщо кабінет',
}: {
  kicker: string;
  title: string;
  lead: string;
  children: React.ReactNode;
  sideTitle?: string;
}) {
  return (
    <section className={styles.authLayout}>
      <div className={styles.authCard}>
        <DecorMark tone="yellow" className={styles.wave} width={88} height={20} />
        <p className={styles.kicker}>
          <IconLeaf size={14} />
          {kicker}
        </p>
        <h1 className={styles.authTitle}>{title}</h1>
        <p className={styles.authLead}>{lead}</p>
        {children}
      </div>
      <aside className={styles.authSide}>
        <div className={styles.heroPanelTitle}>{sideTitle}</div>
        <ul className={styles.authSideList}>
          {BENEFITS.map(({ text, Icon }) => (
            <li key={text}>
              <Icon className={styles.authSideDot} size={16} />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <p className={styles.authSideHint}>
          <IconCheck size={14} />
          Карти можна дивитись без входу. Додавання записів — у кабінеті.
        </p>
      </aside>
    </section>
  );
}
