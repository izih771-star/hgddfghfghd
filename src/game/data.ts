import type {
  CityLocation,
  DecreeItem,
  FlightDestination,
  PlayerRole,
  ShopItemId,
  StewardOption,
  VehicleSpec,
} from './types';

export function roleAddress(role: PlayerRole, capitalize = false): string {
  if (role === 'fsb_chief') {
    return capitalize ? 'Товарищ начальник ФСБ' : 'товарищ начальник ФСБ';
  }
  return capitalize ? 'Господин президент' : 'господин президент';
}

export function roleShortTitle(role: PlayerRole): string {
  return role === 'fsb_chief' ? 'Начальник ФСБ' : 'Президент';
}

export const CITY_LOCATIONS: CityLocation[] = [
  {
    id: 'residence',
    name: 'Белый дом (Резиденция)',
    shortName: 'Белый дом',
    description: 'Отдел Президента: главный дворец, стол указов и золотой парадный кортеж.',
    coords: { x: 0, z: -22 },
    spawnPos: { x: 0, z: -2 },
    spawnYaw: 0,
    buildingColor: 0xeae2d2,
    accentColor: 0xc9a354,
    interactionLabel: 'Белый дом · Указы и документы',
    actionType: 'decree',
  },
  {
    id: 'parliament',
    name: 'Здание Парламента',
    shortName: 'Парламент',
    description: 'Законодательные инициативы, голосования и бюджетные пакеты.',
    coords: { x: -48, z: -18 },
    spawnPos: { x: -34, z: -8 },
    spawnYaw: Math.PI * 0.45,
    buildingColor: 0xd9d4c9,
    accentColor: 0x355c7d,
    interactionLabel: 'Выступить в Парламенте',
    actionType: 'parliament',
  },
  {
    id: 'security_hq',
    name: 'Главное управление ФСБ',
    shortName: 'ГУ ФСБ',
    description: 'Отдельный ведомственный комплекс: отделы, КПЗ, проверки и наряды ФСБ.',
    coords: { x: 48, z: -18 },
    spawnPos: { x: 34, z: -8 },
    spawnYaw: -Math.PI * 0.45,
    buildingColor: 0xc8a978,
    accentColor: 0x8e242a,
    interactionLabel: 'Здание ФСБ · Войти (Отделы и КПЗ)',
    actionType: 'security',
  },
  {
    id: 'press_center',
    name: 'Пресс-центр',
    shortName: 'Пресса',
    description: 'Прямые эфиры, ответы журналистам и рост народного рейтинга.',
    coords: { x: -48, z: 34 },
    spawnPos: { x: -33, z: 24 },
    spawnYaw: Math.PI * 0.65,
    buildingColor: 0xc8d2dd,
    accentColor: 0x2f6b8c,
    interactionLabel: 'Пресс-конференция',
    actionType: 'press',
  },
  {
    id: 'business',
    name: 'Бизнес-центр (Москва-Сити)',
    shortName: 'Бизнес-центр',
    description: 'Многокабинетный небоскрёб: 6 кабинетов (№101–№106), проверки и сделки.',
    coords: { x: 50, z: 34 },
    spawnPos: { x: 38, z: 24 },
    spawnYaw: -Math.PI * 0.65,
    buildingColor: 0x2e3b4e,
    accentColor: 0xd4af5f,
    interactionLabel: 'Войти в Бизнес-центр (6 кабинетов)',
    actionType: 'business',
  },
  {
    id: 'airport',
    name: 'Правительственный аэропорт',
    shortName: 'Аэропорт',
    description: 'Терминал №1, красная ковровая дорожка и готовый к вылету Борт №1.',
    coords: { x: 0, z: 68 },
    spawnPos: { x: 0, z: 50 },
    spawnYaw: Math.PI,
    buildingColor: 0xdde3ea,
    accentColor: 0x204d78,
    interactionLabel: 'Подняться на Борт №1',
    actionType: 'board_plane',
  },
  {
    id: 'shop',
    name: 'Магазин «24/7 Гастроном»',
    shortName: 'Магазин 24/7',
    description: 'Сигареты, зажигалка, перекус, энергетик, аптечка и задержания нарушителей.',
    coords: { x: -20, z: 32 },
    spawnPos: { x: -20, z: 22 },
    spawnYaw: Math.PI,
    buildingColor: 0xeef2ee,
    accentColor: 0x2a8f4d,
    interactionLabel: 'Войти в магазин 24/7',
    actionType: 'shop',
  },
  {
    id: 'alfa_bank',
    name: 'Альфа-Банк (Отделение №1)',
    shortName: 'Альфа-Банк',
    description: 'Фирменный красный офис: вклады, снятие средств, аудит и проверки ФСБ.',
    coords: { x: 20, z: -20 },
    spawnPos: { x: 20, z: -10 },
    spawnYaw: 0,
    buildingColor: 0xffffff,
    accentColor: 0xef3124,
    interactionLabel: 'Войти в Альфа-Банк',
    actionType: 'alfa_bank',
  },
  {
    id: 'tinkoff_bank',
    name: 'Тинькофф Банк (Главный офис)',
    shortName: 'Тинькофф Банк',
    description: 'Жёлто-чёрный современный офис: переводы, счета, инспекция и задержания.',
    coords: { x: 20, z: 32 },
    spawnPos: { x: 20, z: 22 },
    spawnYaw: Math.PI,
    buildingColor: 0x2b2d30,
    accentColor: 0xffdd2d,
    interactionLabel: 'Войти в Тинькофф Банк',
    actionType: 'tinkoff_bank',
  },
  {
    id: 'police_post_north',
    name: 'Пост ДПС · Северный',
    shortName: 'Пост ДПС',
    description: 'Полицейский пост со шлагбаумом: диалог, удостоверение или вызов наряда ФСБ.',
    coords: { x: 0, z: 22 },
    spawnPos: { x: 0, z: 16 },
    spawnYaw: Math.PI,
    buildingColor: 0xd9e4f0,
    accentColor: 0x1e5cb8,
    interactionLabel: 'Пост ДПС · Проверка документов',
    actionType: 'police_stop',
  },
  {
    id: 'police_post_west',
    name: 'Пост ДПС · Западный',
    shortName: 'Пост ДПС (Зап.)',
    description: 'КПП полиции на Дипломатическом бульваре с возможностью вызвать наряд ФСБ.',
    coords: { x: -20, z: 10 },
    spawnPos: { x: -13, z: 10 },
    spawnYaw: Math.PI / 2,
    buildingColor: 0xd9e4f0,
    accentColor: 0x1e5cb8,
    interactionLabel: 'Пост ДПС · Проверка документов',
    actionType: 'police_stop',
  },
];

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'aurus_limo',
    name: 'Aurus Senat Limousine',
    classLabel: 'Бронелимузин №1',
    description: 'Флагманский бронированный лимузин с просторным VIP-салоном и спецсвязью.',
    maxSpeed: 24,
    accel: 10,
    armor: 100,
    bodyColor: 0x10141c,
    trimColor: 0xd9dee6,
    length: 6.2,
    width: 2.15,
    height: 1.62,
  },
  {
    id: 'aurus_suv',
    name: 'Aurus Komendant',
    classLabel: 'Бронированный внедорожник',
    description: 'Усиленный президентский внедорожник с высоким клиренсом и обзором.',
    maxSpeed: 22,
    accel: 11,
    armor: 92,
    bodyColor: 0x1b2430,
    trimColor: 0xc9a354,
    length: 5.2,
    width: 2.1,
    height: 1.92,
    isSUV: true,
  },
  {
    id: 'pullman',
    name: 'Maybach S680 Pullman',
    classLabel: 'Дипломатический седан',
    description: 'Классический длиннобазный лимузин для саммитов и протокольных визитов.',
    maxSpeed: 26,
    accel: 12,
    armor: 85,
    bodyColor: 0x262930,
    trimColor: 0xd7dfe8,
    length: 6.0,
    width: 2.05,
    height: 1.56,
  },
  {
    id: 'coupe',
    name: 'Apex GT Presidential',
    classLabel: 'Скоростное купе',
    description: 'Лёгкое спорткупе для личных поездок за рулём по проспектам столицы.',
    maxSpeed: 34,
    accel: 18,
    armor: 52,
    bodyColor: 0x7c1d23,
    trimColor: 0xe6e0d4,
    length: 4.7,
    width: 2.02,
    height: 1.32,
    isCoupe: true,
  },
];

export const FLIGHT_DESTINATIONS: FlightDestination[] = [
  {
    id: 'home',
    city: 'Столица (База)',
    country: 'Родная страна',
    summitTitle: 'Возвращение в резиденцию',
    flightDurationSec: 12,
    distanceKm: 0,
    skyTop: 0x3b78b8,
    skyHorizon: 0xcfdff0,
    leaderName: 'Начальник штаба',
    leaderRole: 'Доклад на борту',
    briefing: 'Мы возвращаемся на правительственный аэродром. Кортеж и охрана ожидают у трапа.',
    choices: [
      {
        id: 'home_report',
        label: 'Принять доклад по стране',
        effectText: '+4 Безопасность · +2 Рейтинг',
        approval: 2,
        budget: 0,
        diplomacy: 0,
        security: 4,
        reply: 'Отлично, всё готово. Кортеж выстроен по протоколу у красной дорожки.',
      },
    ],
  },
  {
    id: 'geneva',
    city: 'Женева',
    country: 'Швейцария',
    summitTitle: 'Мирный саммит и торговый договор',
    flightDurationSec: 14,
    distanceKm: 2450,
    skyTop: 0x2f68a6,
    skyHorizon: 0xd9e6f5,
    leaderName: 'Советник Анри Дюмон',
    leaderRole: 'Представитель коалиции',
    briefing: 'На столе переговоров в салоне Борта №1 — рамочное соглашение о беспошлинной торговле и гарантиях безопасности.',
    choices: [
      {
        id: 'gen_trade',
        label: 'Подписать торговый пакт',
        effectText: '+35 млрд Бюджет · +12 Дипломатия · +4 Рейтинг',
        approval: 4,
        budget: 35,
        diplomacy: 12,
        security: 0,
        reply: 'Историческое рукопожатие! Тарифы снижены, рынки реагируют ростом.',
      },
      {
        id: 'gen_sec',
        label: 'Требовать жёстких гарантий безопасности',
        effectText: '+14 Безопасность · +6 Дипломатия · +5 Рейтинг',
        approval: 5,
        budget: -10,
        diplomacy: 6,
        security: 14,
        reply: 'Стороны приняли ваши условия мониторинга и контроля границ.',
      },
    ],
  },
  {
    id: 'tokyo',
    city: 'Токио',
    country: 'Япония',
    summitTitle: 'Технологический альянс',
    flightDurationSec: 16,
    distanceKm: 7480,
    skyTop: 0x28568f,
    skyHorizon: 0xf0d6c2,
    leaderName: 'Министр Кендзи Такахаси',
    leaderRole: 'Глава делегации',
    briefing: 'Обсуждаем строительство совместного завода микрочипов, скоростных поездов и обмен инженерами.',
    choices: [
      {
        id: 'tok_tech',
        label: 'Инвестировать в завод чипов',
        effectText: '-25 млрд Бюджет · +15 Дипломатия · +10 Рейтинг',
        approval: 10,
        budget: -25,
        diplomacy: 15,
        security: 5,
        reply: 'Проект утверждён! Через год появятся десятки тысяч высокотехнологичных рабочих мест.',
      },
      {
        id: 'tok_export',
        label: 'Предложить экспорт сырья и энергии',
        effectText: '+50 млрд Бюджет · +8 Дипломатия · +2 Рейтинг',
        approval: 2,
        budget: 50,
        diplomacy: 8,
        security: 0,
        reply: 'Контракт на 10 лет подписан прямо на борту самолёта.',
      },
    ],
  },
  {
    id: 'dubai',
    city: 'Дубай',
    country: 'ОАЭ',
    summitTitle: 'Энергетический контракт',
    flightDurationSec: 14,
    distanceKm: 3650,
    skyTop: 0x3f7fb8,
    skyHorizon: 0xf4dfc0,
    leaderName: 'Шейх Тарик Аль-Мансур',
    leaderRole: 'Фонд инвестиций',
    briefing: 'Фонд готов вложить крупные средства в порты, солнечную энергетику и инфраструктуру вашей столицы.',
    choices: [
      {
        id: 'dub_fund',
        label: 'Открыть совместный фонд развития',
        effectText: '+65 млрд Бюджет · +10 Дипломатия · +6 Рейтинг',
        approval: 6,
        budget: 65,
        diplomacy: 10,
        security: 0,
        reply: 'Фонд выделяет первый транш! Финансовые новости уже в эфире.',
      },
      {
        id: 'dub_avia',
        label: 'Заключить авиационно-логистический союз',
        effectText: '+30 млрд Бюджет · +10 Безопасность · +8 Дипломатия',
        approval: 4,
        budget: 30,
        diplomacy: 8,
        security: 10,
        reply: 'Новый транзитный коридор открыт для правительственной и грузовой авиации.',
      },
    ],
  },
  {
    id: 'beijing',
    city: 'Пекин',
    country: 'Китай',
    summitTitle: 'Промышленный коридор',
    flightDurationSec: 16,
    distanceKm: 5820,
    skyTop: 0x456891,
    skyHorizon: 0xded5cb,
    leaderName: 'Зампред Ли Вэй',
    leaderRole: 'Стратегический совет',
    briefing: 'Делегация предлагает построить высокоскоростную магистраль и снизить пошлины на оборудование.',
    choices: [
      {
        id: 'bei_rail',
        label: 'Согласовать скоростную магистраль',
        effectText: '+40 млрд Бюджет · +12 Дипломатия · +7 Рейтинг',
        approval: 7,
        budget: 40,
        diplomacy: 12,
        security: 2,
        reply: 'Совместная комиссия начинает проектирование уже на следующей неделе.',
      },
      {
        id: 'bei_quota',
        label: 'Защитить местных производителей',
        effectText: '+9 Рейтинг · +6 Безопасность · +5 Дипломатия',
        approval: 9,
        budget: 10,
        diplomacy: 5,
        security: 6,
        reply: 'Баланс соблюдён: квоты защищают внутренний рынок и укрепляют доверие.',
      },
    ],
  },
  {
    id: 'newyork',
    city: 'Нью-Йорк',
    country: 'США',
    summitTitle: 'Ассамблея ООН',
    flightDurationSec: 18,
    distanceKm: 8140,
    skyTop: 0x26548a,
    skyHorizon: 0xbcd3eb,
    leaderName: 'Посол Клэр Беннетт',
    leaderRole: 'Спецпосланник ООН',
    briefing: 'Выступление на главной трибуне и закрытые переговоры в конференц-зале самолёта по климату и торговле.',
    choices: [
      {
        id: 'ny_speech',
        label: 'Произнести речь о мирном партнёрстве',
        effectText: '+16 Дипломатия · +9 Рейтинг · +3 Безопасность',
        approval: 9,
        budget: 0,
        diplomacy: 16,
        security: 3,
        reply: 'Аплодисменты делегаций! Международный авторитет страны заметно вырос.',
      },
      {
        id: 'ny_finance',
        label: 'Договориться о доступе к рынку капитала',
        effectText: '+55 млрд Бюджет · +8 Дипломатия · +4 Рейтинг',
        approval: 4,
        budget: 55,
        diplomacy: 8,
        security: 0,
        reply: 'Кредитный рейтинг страны повышен, инвесторы возвращают капитал.',
      },
    ],
  },
  {
    id: 'astana',
    city: 'Астана',
    country: 'Казахстан',
    summitTitle: 'Региональный договор',
    flightDurationSec: 13,
    distanceKm: 2150,
    skyTop: 0x2d76b8,
    skyHorizon: 0xd5ecfa,
    leaderName: 'Советник Аскар Нургалиев',
    leaderRole: 'Совет по сотрудничеству',
    briefing: 'Обсуждаются единые таможенные коридоры, энергетика и совместная безопасность границ.',
    choices: [
      {
        id: 'ast_union',
        label: 'Укрепить таможенный союз',
        effectText: '+28 млрд Бюджет · +10 Дипломатия · +6 Рейтинг',
        approval: 6,
        budget: 28,
        diplomacy: 10,
        security: 4,
        reply: 'Соседи поддержали пакет инициатив. Логистика ускоряется вдвое.',
      },
      {
        id: 'ast_shield',
        label: 'Создать единый контур безопасности',
        effectText: '+15 Безопасность · +7 Дипломатия · +5 Рейтинг',
        approval: 5,
        budget: -8,
        diplomacy: 7,
        security: 15,
        reply: 'Совместный штаб мониторинга запущен на постоянной основе.',
      },
    ],
  },
];

export const DECREES: DecreeItem[] = [
  {
    id: 'dec_infra',
    title: 'Модернизация дорог и мостов',
    category: 'Экономика',
    summary: 'Крупная федеральная программа строительства магистралей и развязок.',
    approval: 9,
    budget: -28,
    security: 2,
    diplomacy: 0,
    energyCost: 10,
  },
  {
    id: 'dec_fso',
    title: 'Усиление ФСБ и контрразведки',
    category: 'Безопасность',
    summary: 'Новые отделы ФСБ, спецтранспорт, оперативная связь и подготовка сотрудников.',
    approval: -1,
    budget: -16,
    security: 16,
    diplomacy: 0,
    energyCost: 8,
  },
  {
    id: 'dec_social',
    title: 'Повышение стипендий и пенсий',
    category: 'Социум',
    summary: 'Прямые выплаты семьям, врачам, учителям и студентам.',
    approval: 14,
    budget: -35,
    security: 0,
    diplomacy: 2,
    energyCost: 10,
  },
  {
    id: 'dec_tax',
    title: 'Налоговые каникулы для бизнеса',
    category: 'Экономика',
    summary: 'Льготный режим для новых производств и IT-компаний.',
    approval: 3,
    budget: 42,
    security: 0,
    diplomacy: 4,
    energyCost: 8,
  },
  {
    id: 'dec_diplomacy',
    title: 'Открытие безвизовых коридоров',
    category: 'Дипломатия',
    summary: 'Упрощение деловых и туристических поездок со странами-партнёрами.',
    approval: 6,
    budget: 18,
    security: -3,
    diplomacy: 12,
    energyCost: 6,
  },
  {
    id: 'dec_media',
    title: 'Открытые эфиры с гражданами',
    category: 'Медиа',
    summary: 'Еженедельные прямые трансляции из пресс-центра и ответы на вопросы.',
    approval: 11,
    budget: -6,
    security: 0,
    diplomacy: 3,
    energyCost: 12,
  },
  {
    id: 'dec_defense',
    title: 'Модернизация правительственного флота',
    category: 'Оборона',
    summary: 'Обновление авионики Борта №1 и систем сопровождения.',
    approval: 4,
    budget: -24,
    security: 12,
    diplomacy: 5,
    energyCost: 8,
  },
];

export const STEWARD_OPTIONS: StewardOption[] = [
  {
    id: 'espresso',
    name: 'Двойной эспрессо и круассан',
    description: 'Быстро бодрит перед важными переговорами в салоне.',
    energyDelta: 28,
    approvalDelta: 0,
    reply: 'Пожалуйста! Свежесваренный эспрессо и круассан готовы.',
  },
  {
    id: 'dinner',
    name: 'Горячий обед от шеф-повара',
    description: 'Полное восстановление сил во время дальнего перелёта.',
    energyDelta: 45,
    approvalDelta: 1,
    reply: 'Приятного аппетита! Стейк из лосося и зелёный чай уже на столе.',
  },
  {
    id: 'announce',
    name: 'Обращение по громкой связи борта',
    description: 'Поблагодарить экипаж и делегацию за отличную работу.',
    energyDelta: 5,
    approvalDelta: 3,
    reply: 'Капитан и команда благодарят вас за тёплые слова, настроение на борту отличное.',
  },
  {
    id: 'briefing_notes',
    name: 'Папка с тезисами саммита',
    description: 'Уточнить повестку переговоров перед посадкой.',
    energyDelta: 10,
    approvalDelta: 2,
    reply: 'Папка доставлена в зал переговоров. Советники ждут вас у овального стола.',
  },
];

export const CITY_MAP_BOUNDS = {
  minX: -68,
  maxX: 68,
  minZ: -52,
  maxZ: 88,
};

export function getCityLocation(id: string): CityLocation {
  return CITY_LOCATIONS.find((c) => c.id === id) ?? CITY_LOCATIONS[0];
}

export function getVehicleSpec(id: string): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export function getFlightDestination(id: string): FlightDestination {
  return FLIGHT_DESTINATIONS.find((d) => d.id === id) ?? FLIGHT_DESTINATIONS[0];
}

export interface FsbDepartment {
  id: 'counterintel' | 'alpha' | 'inspections';
  name: string;
  chief: string;
  staffCount: number;
  description: string;
  actionLabel: string;
}

export const FSB_DEPARTMENTS: FsbDepartment[] = [
  {
    id: 'counterintel',
    name: 'Отдел контрразведки',
    chief: 'Полковник А. Морозов',
    staffCount: 42,
    description: 'Проверка иностранных контактов, защита связи и предотвращение утечек.',
    actionLabel: 'Проверить каналы связи',
  },
  {
    id: 'alpha',
    name: 'Спецотдел «Альфа» (Задержания)',
    chief: 'Подполковник Д. Соколов',
    staffCount: 28,
    description: 'Оперативная группа выезда: показ удостоверения и задержание подозреваемых.',
    actionLabel: 'Провести задержание',
  },
  {
    id: 'inspections',
    name: 'Управление проверок и инспекций',
    chief: 'Генерал-майор В. Крылов',
    staffCount: 35,
    description: 'Выездные проверки чиновников, банков, медиахолдингов и аэропорта.',
    actionLabel: 'Запустить проверку объекта',
  },
];

export interface FsbInspectionTarget {
  id: string;
  siteName: string;
  summary: string;
  reportOk: string;
  securityDelta: number;
  budgetDelta: number;
  approvalDelta: number;
}

export const FSB_INSPECTIONS: FsbInspectionTarget[] = [
  {
    id: 'insp_business',
    siteName: 'Деловой квартал (банки и фонды)',
    summary: 'Аудит госзакупок, проверка счетов и лицензий инвесторов.',
    reportOk: 'Нарушения на 18 млрд пресечены, средства возвращены в бюджет.',
    securityDelta: 8,
    budgetDelta: 18,
    approvalDelta: 3,
  },
  {
    id: 'insp_parliament',
    siteName: 'Комитеты Парламента',
    summary: 'Проверка допуска к гостайне и служебных деклараций.',
    reportOk: 'Все протоколы проверены, утечек секретных документов нет.',
    securityDelta: 10,
    budgetDelta: 0,
    approvalDelta: 2,
  },
  {
    id: 'insp_airport',
    siteName: 'Правительственный аэропорт',
    summary: 'Осмотр полосы, топливных резервуаров и ангара Борта №1.',
    reportOk: 'Борт №1 и периметр аэродрома соответствуют высшему классу защиты.',
    securityDelta: 12,
    budgetDelta: -6,
    approvalDelta: 1,
  },
  {
    id: 'insp_press',
    siteName: 'Пресс-центр и узлы связи',
    summary: 'Киберпроверка трансляций и защита от несанкционированного доступа.',
    reportOk: 'Зафиксированы и заблокированы попытки взлома прямого эфира.',
    securityDelta: 9,
    budgetDelta: -4,
    approvalDelta: 4,
  },
];

export interface ShopItemSpec {
  id: ShopItemId;
  name: string;
  price: number; // млрд усл. ед. / тыс. — displayed in friendly budget units
  description: string;
  effectLabel: string;
  energyDelta?: number;
  approvalDelta?: number;
  securityDelta?: number;
  consumable: boolean;
}

export const SHOP_ITEMS: ShopItemSpec[] = [
  {
    id: 'cigarettes',
    name: 'Сигареты «Премиум»',
    price: 2,
    description: 'Пачка сигарет. Нужна зажигалка, чтобы закурить от первого лица.',
    effectLabel: 'Снимает стресс · +8 Силы (с зажигалкой)',
    energyDelta: 8,
    consumable: true,
  },
  {
    id: 'lighter',
    name: 'Зажигалка Zippo (латунь)',
    price: 3,
    description: 'Надёжная ветрозащитная зажигалка. Используется вместе с сигаретами.',
    effectLabel: 'Позволяет закурить (клавиша G)',
    consumable: false,
  },
  {
    id: 'energy_drink',
    name: 'Энергетик «Форсаж»',
    price: 2,
    description: 'Мгновенно возвращает бодрость во время проверок и ночных поездок.',
    effectLabel: '+26 Силы',
    energyDelta: 26,
    consumable: true,
  },
  {
    id: 'sandwich',
    name: 'Сэндвич и кофе с собой',
    price: 3,
    description: 'Сытный перекус прямо на посту или в машине кортежа.',
    effectLabel: '+22 Силы · +1 Рейтинг',
    energyDelta: 22,
    approvalDelta: 1,
    consumable: true,
  },
  {
    id: 'medkit',
    name: 'Аптечка и таблетки',
    price: 4,
    description: 'Полностью убирает усталость и последствия алкоголя.',
    effectLabel: '+34 Силы · Ясная голова',
    energyDelta: 34,
    consumable: true,
  },
  {
    id: 'sunglasses',
    name: 'Тёмные очки (стиль ФСБ)',
    price: 5,
    description: 'Классические зеркальные очки для спецопераций и кортежа.',
    effectLabel: '+6 Охрана · +3 Рейтинг',
    securityDelta: 6,
    approvalDelta: 3,
    consumable: false,
  },
];

export interface PoliceChoice {
  id: string;
  label: string;
  hint: string;
  approvalDelta: number;
  securityDelta: number;
  replyPresident: string;
  replyFsb: string;
  opensBarrier: boolean;
}

export const POLICE_DIALOGUES: PoliceChoice[] = [
  {
    id: 'polite',
    label: '«Добрый день, служебная поездка. Проверьте всё спокойно.»',
    hint: 'Вежливый ответ · +4 Рейтинг',
    approvalDelta: 4,
    securityDelta: 2,
    replyPresident: 'Инспектор вытянулся по стойке смирно: «Виноват, господин президент! Проезд свободен!»',
    replyFsb: 'Инспектор отдал честь: «Принял, товарищ начальник ФСБ! Шлагбаум поднят, путь свободен!»',
    opensBarrier: true,
  },
  {
    id: 'strict',
    label: '«На каком основании остановка? Назовите звание и причину.»',
    hint: 'Жёсткий тон · +6 Охрана · -1 Рейтинг',
    approvalDelta: -1,
    securityDelta: 6,
    replyPresident: '«Лейтенант Сорокин! Проводили план-перехват, проезжайте, господин президент!»',
    replyFsb: '«Лейтенант Сорокин! Усиление периметра по сводке. Документы не требуются, проезжайте!»',
    opensBarrier: true,
  },
  {
    id: 'urgent',
    label: '«Срочное государственное задание, откройте шлагбаум немедленно!»',
    hint: 'Быстрый пропуск · +3 Охрана',
    approvalDelta: 0,
    securityDelta: 3,
    replyPresident: '«Так точно! Передаю по рации: кортежу Белого дома зелёный коридор!»',
    replyFsb: '«Так точно! Передаю по рации: спецмашине ФСБ зелёный коридор!»',
    opensBarrier: true,
  },
];

export interface BankSpec {
  id: 'alfa_bank' | 'tinkoff_bank';
  name: string;
  brandLetter: string;
  bgHex: string;
  accentHex: string;
  fgHex: string;
  primaryColor: number;
  accentColor: number;
  description: string;
  suspectName: string;
  suspectReason: string;
}

export const BANK_SPECS: Record<'alfa_bank' | 'tinkoff_bank', BankSpec> = {
  alfa_bank: {
    id: 'alfa_bank',
    name: 'Альфа-Банк',
    brandLetter: 'A',
    bgHex: '#ef3124',
    accentHex: '#ffffff',
    fgHex: '#ffffff',
    primaryColor: 0xef3124,
    accentColor: 0xffffff,
    description: 'Федеральный офис: депозиты, бюджетные переводы, проверка транзакций и задержания.',
    suspectName: 'И. Кравцов (финдиректор)',
    suspectReason: 'Подозрение в выводе средств через офшоры',
  },
  tinkoff_bank: {
    id: 'tinkoff_bank',
    name: 'Тинькофф Банк',
    brandLetter: 'Т',
    bgHex: '#ffdd2d',
    accentHex: '#1c1d21',
    fgHex: '#1c1d21',
    primaryColor: 0x26282e,
    accentColor: 0xffdd2d,
    description: 'Цифровой флагман: быстрые переводы, аудит киберзащиты и выездная проверка ФСБ.',
    suspectName: 'М. Дорофеев (IT-куратор)',
    suspectReason: 'Попытка копирования базы клиентских счетов',
  },
};

export interface BusinessOfficeSpec {
  id: string;
  number: string;
  title: string;
  occupant: string;
  description: string;
  actionLabel: string;
  budgetDelta: number;
  securityDelta: number;
  approvalDelta: number;
  suspectName?: string;
}

export const BUSINESS_OFFICES: BusinessOfficeSpec[] = [
  {
    id: 'office_101',
    number: '№101',
    title: 'Кабинет Генерального директора',
    occupant: 'О. Мельников',
    description: 'Переговоры о крупных инвестициях, госконтрактах и налоговых поступлениях.',
    actionLabel: 'Подписать контракт (+30 млрд)',
    budgetDelta: 30,
    securityDelta: 0,
    approvalDelta: 3,
    suspectName: 'О. Мельников (гендиректор)',
  },
  {
    id: 'office_102',
    number: '№102',
    title: 'Юридический отдел',
    occupant: 'Е. Смирнова',
    description: 'Экспертиза указов, согласование договоров и защита интересов государства.',
    actionLabel: 'Проверить договоры (+6 Охрана)',
    budgetDelta: 5,
    securityDelta: 6,
    approvalDelta: 2,
  },
  {
    id: 'office_103',
    number: '№103',
    title: 'Бухгалтерия и аудит',
    occupant: 'С. Волков',
    description: 'Проверка отчётности, кассовых ордеров и уплаты налогов в бюджет.',
    actionLabel: 'Провести аудит (+22 млрд)',
    budgetDelta: 22,
    securityDelta: 5,
    approvalDelta: 1,
    suspectName: 'С. Волков (главбух)',
  },
  {
    id: 'office_104',
    number: '№104',
    title: 'Зал переговоров',
    occupant: 'Делегация инвесторов',
    description: 'Закрытая встреча по промышленному коридору и новым рабочим местам.',
    actionLabel: 'Утвердить проект (+18 млрд · +5 Рейт.)',
    budgetDelta: 18,
    securityDelta: 2,
    approvalDelta: 5,
  },
  {
    id: 'office_105',
    number: '№105',
    title: 'Служба безопасности объекта',
    occupant: 'Майор А. Котов',
    description: 'Мониторинг камер наблюдения, списки пропусков и связь с отделом ФСБ.',
    actionLabel: 'Снять записи камер (+9 Охрана)',
    budgetDelta: 0,
    securityDelta: 9,
    approvalDelta: 1,
  },
  {
    id: 'office_106',
    number: '№106',
    title: 'Серверная и киберцентр',
    occupant: 'Инженер Д. Громов',
    description: 'Стойки с базами данных, защита трафика и обнаружение утечек.',
    actionLabel: 'Усилить шифрование (+10 Охрана)',
    budgetDelta: -5,
    securityDelta: 10,
    approvalDelta: 2,
    suspectName: 'Д. Громов (сисадмин)',
  },
];

export const DETENTION_SCENARIOS = [
  { name: 'А. Петров', reason: 'Уклонение от проверки и подделка пропуска', location: 'Улица / ГУ ФСБ' },
  { name: 'Р. Захаров', reason: 'Кража товаров и угроза охране', location: 'Магазин 24/7' },
  { name: 'И. Кравцов', reason: 'Незаконный вывод бюджетных средств', location: 'Альфа-Банк' },
  { name: 'С. Волков', reason: 'Двойная бухгалтерия в бизнес-центре', location: 'Бизнес-центр (№103)' },
];
