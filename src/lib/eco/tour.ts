export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export type EcoTourStep = {
  id: string;
  target?: string;
  section?: string;
  title: string;
  description: string;
  tips?: string[];
  placement?: TourPlacement;
  /** Admin eco tabs */
  tab?: 'overview' | 'users' | 'birds' | 'water';
};

export const ECO_CABINET_TOUR_KEY = 'eco_cabinet_tour_v1';
export const ECO_ADMIN_TOUR_KEY = 'eco_admin_tour_v1';

export function cabinetTourSteps(opts: { teacher?: boolean }): EcoTourStep[] {
  const steps: EcoTourStep[] = [
    {
      id: 'welcome',
      section: 'Старт',
      title: 'Ласкаво просимо в кабінет!',
      description:
        'Коротко покажемо блоки: профіль, бали, як додавати записи, карта, експорт і історія спостережень.',
      tips: [
        'Можна пройти всі кроки або натиснути «Розберуся сам»',
        'Повторити інструкції можна будь-коли кнопкою «Інструкції»',
      ],
      placement: 'center',
    },
    {
      id: 'profile',
      target: 'cabinet-profile',
      section: 'Профіль',
      title: 'Ваш профіль',
      description:
        'Тут імʼя, школа й клас. Фото додається кнопкою на аватарці, олівець відкриває редагування.',
      tips: [
        'Школа й клас видно вчителю та в рейтингах',
        'Email змінити тут не можна — він з реєстрації',
      ],
      placement: 'bottom',
    },
    {
      id: 'score',
      target: 'cabinet-score',
      section: 'Бали',
      title: 'Бали й рейтинг',
      description:
        'За спостереження нараховуються бали. Кільце показує ваш рахунок і місце в школі.',
      tips: [
        'Птах ≈ 10 балів, проба води ≈ 12, фото дає бонус',
        'Рейтинг зʼявляється, коли є учасники школи з балами',
      ],
      placement: 'bottom',
    },
    {
      id: 'stats',
      target: 'cabinet-stats',
      section: 'Огляд',
      title: 'Швидка статистика',
      description: 'Скільки у вас записів птахів, проб води, балів і яке місце в рейтингу.',
      placement: 'bottom',
    },
    {
      id: 'actions',
      target: 'cabinet-actions',
      section: 'Додати',
      title: 'Додати спостереження',
      description:
        'Звідси швидко відкриваєте форму птаха або проби води — з картою, GPS і фото.',
      tips: ['Можна також додавати з меню «Птахи» / «Вода»'],
      placement: 'bottom',
    },
    {
      id: 'badges',
      target: 'cabinet-badges',
      section: 'Досягнення',
      title: 'Значки й рейтинги',
      description:
        'Значки відкриваються за прогресом. Нижче — рейтинг учасників і класів вашої школи.',
      tips: ['Шкала на картці показує, скільки лишилось до значка'],
      placement: 'top',
    },
    {
      id: 'map',
      target: 'cabinet-map',
      section: 'Карта',
      title: 'Моя карта',
      description: 'Усі ваші точки птахів і води на спільній карті. Новий запис зʼявиться тут автоматично.',
      placement: 'top',
    },
    {
      id: 'export',
      target: 'cabinet-export',
      section: 'Експорт',
      title: 'Завантаження даних',
      description:
        'CSV, Excel або GeoJSON — для уроків, звітів і QGIS. Окремо можна забрати лише свої дані.',
      tips: opts.teacher
        ? ['Вчителям також доступний експорт усієї школи']
        : ['Після перших записів експорт стане кориснішим'],
      placement: 'top',
    },
  ];

  if (opts.teacher) {
    steps.push({
      id: 'school',
      target: 'cabinet-school',
      section: 'Школа',
      title: 'Клас і школа',
      description:
        'Огляд учасників вашої школи: хто вже додавав птахів і проби води.',
      placement: 'top',
    });
  }

  steps.push(
    {
      id: 'history',
      target: 'cabinet-history',
      section: 'Історія',
      title: 'Історія записів',
      description:
        'Список усіх ваших спостережень з фільтром «Птахи / Вода». Натисніть рядок, щоб відкрити карту.',
      placement: 'top',
    },
    {
      id: 'finish',
      section: 'Готово',
      title: 'Все готово — час досліджувати',
      description:
        'Додайте першого птаха або пробу води, заповніть профіль і слідкуйте за балами.',
      tips: ['Інструкції знову: кнопка «Інструкції» зверху кабінету'],
      placement: 'center',
    },
  );

  return steps;
}

export const ADMIN_ECO_TOUR_STEPS: EcoTourStep[] = [
  {
    id: 'welcome',
    section: 'Старт',
    title: 'Адмінка екомоніторингу',
    description:
      'Тут модерація учасників, птахів і проб води, статистика та експорт для школи й громади.',
    tips: [
      'Тур пройде по вкладках — нічого шукати вручну',
      'Повторити можна кнопкою «Інструкції»',
    ],
    placement: 'center',
    tab: 'overview',
  },
  {
    id: 'stats',
    target: 'admin-eco-stats',
    section: 'Огляд',
    title: 'Ключові цифри',
    description:
      'Скільки учасників, записів птахів і проб води, динаміка за тиждень.',
    placement: 'bottom',
    tab: 'overview',
  },
  {
    id: 'tabs',
    target: 'admin-eco-tabs',
    section: 'Навігація',
    title: 'Вкладки розділів',
    description:
      'Огляд — зведення. Реєстрації, Птахи й Вода — повні списки з пошуком і діями.',
    placement: 'bottom',
    tab: 'overview',
  },
  {
    id: 'overview',
    target: 'admin-eco-overview',
    section: 'Огляд',
    title: 'Огляд активності',
    description:
      'Останні реєстрації, топ видів і розбивка по школах — швидкий зріз без переходів.',
    placement: 'top',
    tab: 'overview',
  },
  {
    id: 'users',
    target: 'admin-eco-users',
    section: 'Реєстрації',
    title: 'Учасники',
    description:
      'Усі акаунти: роль, школа, клас, кількість записів. Можна змінити роль або видалити користувача.',
    tips: ['Видалення користувача — остаточне', 'Експорт CSV зручний для звітів'],
    placement: 'top',
    tab: 'users',
  },
  {
    id: 'birds',
    target: 'admin-eco-birds',
    section: 'Птахи',
    title: 'Спостереження птахів',
    description:
      'Модерація записів: сховати з карти або видалити. Фільтр і експорт — у шапці таблиці.',
    tips: ['«Сховати» прибирає з публічної карти, але запис лишається в базі'],
    placement: 'top',
    tab: 'birds',
  },
  {
    id: 'water',
    target: 'admin-eco-water',
    section: 'Вода',
    title: 'Проби води',
    description:
      'Так само, як із птахами: перевірка, приховування, видалення та експорт вимірів.',
    placement: 'top',
    tab: 'water',
  },
  {
    id: 'finish',
    section: 'Готово',
    title: 'Можна модерувати',
    description:
      'Почніть з вкладки «Реєстрації» або перевірте нові записи птахів і води за тиждень.',
    tips: ['Публічний кабінет відкривається кнопкою «Відкрити кабінет»'],
    placement: 'center',
    tab: 'overview',
  },
];
