// Numbers of the game that do not come from its files. They live on Kefir's servers, so these are community figures:
// robrun.info, wikily.gg, ROB RUN Wiki, robruncalc.com, EtalonGame, gamerblurb and the MIT projects RobRunHelper and rob-run-overlay.

export const YEAR = 500000;                          // one year for every full $500 000
export const CAP = { server: 40, day: 40, all: 1200 };
export const LENNY = { cost: 1000000, years: 10 };

// line of the verdict every bought thing goes to; everything that is not listed is "Имущество"
export const LINE = [
  ['land', /^(plot|settlement)_sale/],
  ['estate', /^(home_|car_garage|helicopter_garage|narco_farm|meth_lab|workshop_building|storage_building|wall_|barbed_wire|car_lift)/],
  ['cars', /^(fukurou|royal|longhorn|buletti|romanov|car_(ecu|steering|suspension|engine|turbo|inventory|cargo|police))/],
];

// ---- years → what the game gives for them
export const TATTOOS = [ // [years, number of the game text, picture]
  [1, 13, 'one_life'], [5, 2, 'fearless_1'], [15, 3, 'funny_mask'], [40, 4, 'crime'], [60, 5, 'eagle'], [80, 7, 'sad_mask'], [100, 8, 'fire'],
  [120, 9, 'eagle'], [140, 11, 'roses'], [160, 10, 'trust_no_one'], [180, 12, 'no_risk'], [200, 1, ''], [240, 18, 'love_and_death'],
  [320, 14, 'back'], [360, 16, 'bank'], [400, 17, 'thorn'], [440, 21, 'diamond'], [480, 20, 'og'], [520, 19, 'crown'], [560, 23, 'temple'],
  [600, 24, 'luck'], [700, 25, 's'], [800, 26, 'pistols'],
];
export const PERKS = [
  [3, 'Чат сервера', 'Открывается и раньше, если купить участок или поселение', 'Icon_Mail'],
  [500, 'Серверы для опытных', 'Срок от 500 лет или покупки на $17.99', 'Icon_Server'],
];

// ---- workbenches. base = seconds without mods; time = base / (1 + sum of the bonuses)
const K = (id, n, i, q, x = {}) => ({ id, n, i, q, ...x });
const M = (id, n, i, q, add, x = {}) => ({ id, n, i, q, add, ...x });
const O = (id, n, i, q, min = 30) => K(id, n, i, q, { base: min * 60 });
const OPEN = [
  O('suitcase', 'Чемодан', 'Cargo_Suitcase_01', 1), O('cashbag', 'Закрытая сумка с деньгами', 'Cargo_CashBag_02', 1), O('bankbag', 'Банковская сумка с деньгами', 'Cargo_CashBag_01', 4),
  O('crate1', 'Ящик из магазина', 'Cargo_Electronics', 1), O('crate3', 'Ящик из магазина', 'Cargo_Jewelry', 3),
  O('gun1', 'Ящик с оружейными деталями', 'Gun_Box', 1), O('gun3', 'Ящик с оружейными деталями', 'Gun_Box', 3), O('gun4', 'Ящик с оружейными деталями', 'Gun_Box', 4),
  O('val4', 'Ценный груз', 'Gun_Box', 4), O('val5', 'Ценный груз', 'Gun_Box', 5), O('gift1', 'Новогодний подарок', 'Cargo_NewYear_1', 1), O('gift3', 'Новогодний подарок', 'Cargo_NewYear_2', 3),
  O('safe4', 'Маленький сейф', 'Cargo_Safe_01', 4, 60), O('safe5', 'Дорогой сейф', 'Cargo_Safe_Legendary_01', 5, 60),
];
export const BENCH = {
  grow: {
    tab: 'Кусты', n: 'Стол для рассады', short: 'Стол', ico: 'Icon_Plot', what: 'Скорость роста', done: 'Созрело', cells: [6], after: 5,
    kinds: [
      K('b1', 'Растущий куст', 'marijuana_bush_2', 1, { base: 3600, ripe: 'marijuana_bush_3', bag: 4000 }),
      K('b3', 'Растущий куст', 'marijuana_bush_2', 3, { base: 3600, ripe: 'marijuana_bush_3', bag: 6000 }),
      K('b4', 'Растущий куст', 'marijuana_bush_2', 4, { base: 3600, ripe: 'marijuana_bush_3', bag: 8000 }),
    ],
    mods: [M('fan', 'Вентилятор', 'fan_1', 1, .12), M('pump', 'Водяной насос', 'water_pump_1', 3, .14), M('lamp', 'Ультрафиолетовая лампа', 'uv_lamp_1', 4, .24)],
    slots: [['fan'], ['pump'], ['lamp']],
    note: 'На одной плантации 6 столов по 6 кустов. Рост 60 минут без модов.',
  },
  open: {
    tab: 'Вскрытие', n: 'Верстак для вскрытия грузов', ico: 'CargoOpenWorkbench', what: 'Скорость вскрытия', done: 'Вскрыто', cells: [2],
    kinds: OPEN,
    mods: [M('tools', 'Слесарные инструменты', 'cargo_open_workbench_toolbox_1', 1, .2), M('saw', 'Пила для вскрытия грузов', 'cargo_open_workbench_circular_saw_1', 3, .2),
      M('plasma', 'Плазменный резак', 'cargo_open_workbench_plasma_cutter_1', 4, .25), M('vise', 'Стационарные тиски', 'cargo_open_workbench_slot_1', 4, 0, { cells: 1 })],
    slots: [['tools', 'saw', 'plasma'], ['tools', 'saw', 'plasma'], ['vise']],
    note: 'Грузы вскрываются 30 минут, сейфы 60. Две ячейки сразу, тиски дают третью.',
  },
  swap: {
    tab: 'Контрабанда', n: 'Верстак для контрабанды', ico: 'CargoExchangeWorkbench', what: 'Скорость переупаковки', done: 'Переупаковано', cells: [1],
    kinds: [K('con1', 'Контрабандный груз', 'Cargo_Exchange_01_Grade_1', 1, { base: 1800, ripe: 'Cargo_Exchange_01_Grade_2' })],
    mods: [M('print1', 'Печатная машинка', 'sticker_printing_machine', 1, .15), M('print4', 'Печатная машинка', 'sticker_printing_machine', 4, .25),
      M('box3', 'Ящик с инструментами', 'cargo_exchange_workbench_additional_slot', 3, 0, { cells: 1 }), M('box4', 'Ящик с инструментами', 'cargo_exchange_workbench_additional_slot', 4, 0, { cells: 2 })],
    slots: [['print1', 'print4'], ['print1', 'print4'], ['box3', 'box4']],
    note: 'Контрабандный груз за $10 000 становится премиальным за $35 000.',
  },
  cook: {
    tab: 'Реактор', n: 'Химический реактор', short: 'Реактор', ico: 'Icon_Flasks', what: 'Скорость варки', done: 'Готово', cells: [1, 1, 1],
    grades: ['chemical_reactor', 'chemical_reactor_medium', 'chemical_reactor_latge'],
    kinds: [K('rea1', 'Канистры с реагентами', 'Cargo_Reagents_01', 1, { grade: [3600, 3180, 2696], ripe: 'cargo_liquid_crystals_1' }), K('rea3', 'Качественные реагенты', 'Cargo_Reagents_02', 3, { grade: [3600, 3180, 2696], ripe: 'cargo_liquid_crystals_2' })],
    parts: [4, 6, 8],
    mods: [M('engine', 'Промышленный мотор', 'mixing_engine', 1, 0, { t: 'качество' }), M('thermo', 'Промышленный термометр', 'Industrial_Thermometer_1', 3, 0, { t: 'качество' }), M('conv', 'Химический преобразователь', 'chemical_converter_1', 4, 0, { t: 'качество' })],
    slots: [['engine'], ['thermo'], ['conv']],
    note: 'Моды реактора повышают качество кристаллов, время не меняют. За раз выходит 4, 6 или 8 концентратов.',
  },
  freeze: {
    tab: 'Фризер', n: 'Промышленный фризер', short: 'Фризер', ico: 'LabScales', what: 'Скорость заморозки', done: 'Заморожено', cells: [4, 6, 8],
    grades: ['laboratory_freezer_small', 'laboratory_freezer_big', 'laboratory_freezer_big'],
    kinds: [K('conc1', 'Кристаллический концентрат', 'cargo_liquid_crystals_1', 1, { base: 1800, ripe: 'cargo_solid_crystals_1' }), K('conc3', 'Кристаллический концентрат', 'cargo_liquid_crystals_2', 3, { base: 1800, ripe: 'cargo_solid_crystals_2' }), K('conc4', 'Кристаллический концентрат', 'cargo_liquid_crystals_3', 4, { base: 1800, ripe: 'cargo_solid_crystals_3' })],
    mods: [M('evap', 'Улучшенный испаритель', 'improved_evaporator', 3, .117), M('cold', 'Качественный хладагент', 'refrigerating', 4, .13)],
    slots: [['evap'], ['cold']],
    note: 'Время заморозки спорное: одни игроки намерили 30 минут, другие 45. Засеки время в игре и впиши своё.',
  },
  lab: {
    tab: 'Лаб. стол', n: 'Лабораторный стол', short: 'Стол', ico: 'Table', what: 'Скорость измельчения', done: 'Измельчено', cells: [2],
    kinds: [K('cry1', 'Твердые кристаллы', 'cargo_solid_crystals_1', 1, { base: 10, ripe: 'drugs_crystals_1' }), K('cry3', 'Твердые кристаллы', 'cargo_solid_crystals_2', 3, { base: 10, ripe: 'drugs_crystals_1' }), K('cry4', 'Твердые кристаллы', 'cargo_solid_crystals_3', 4, { base: 10, ripe: 'drugs_crystals_1' })],
    mods: [M('scales', 'Химические весы', 'chemical_scales', 1, 0, { cells: 1 })],
    slots: [['scales']],
    note: 'Лоток твердых кристаллов измельчается 10 секунд.',
  },
  wash: {
    tab: 'Отмывка', n: 'Стол для отмывки', short: 'Стол', ico: 'MoneyLaundering', what: 'Скорость отмывки', done: 'Отмыто', cash: true,
    mods: [M('cnt1', 'Счетчик банкнот', 'money_workbench_speedup_1', 1, .15), M('cnt3', 'Счетчик банкнот', 'money_workbench_speedup_2', 3, .2), M('cnt4', 'Счетчик банкнот', 'money_workbench_speedup_3', 4, .3)],
    note: 'Стол отмывает $450 за 30 секунд. Чем больше денег лежит, тем быстрее: от +15% с $250 000 до +200% с $50 млн.',
  },
};
export const WASH = {
  tick: 30, rate: 450,
  homes: { home_1: { n: 'Трейлер', slots: 1, max: 5e6 }, home_2: { n: 'Небольшой дом', slots: 3, max: 5e7 }, home_3: { n: 'Особняк', slots: 6, max: 1e8 } },
  stored: [[5e7, 2], [2.5e7, 1.5], [1e7, 1], [5e6, .7], [2.5e6, .5], [1e6, .35], [5e5, .25], [2.5e5, .15]],
};
export const FAME = [0, .1, .2, .35, .5];            // notoriety 1–5: bonus of the fence
export const BAGS = { plain: 3, water: 3.75 };       // average bags from one bush, 2–4; the Reservoir settlement adds 1–2 half of the time

// ---- barman's trades. [thing, how many]; $ = cash
const T = (id, n, i, q, x = '', m = '') => ({ id, n, i, q, x, m });      // x = which one, m = the number on the cell
export const THINGS = Object.fromEntries([
  T('evidence', 'Улики', 'police_evidence_1', 3), T('keys_full', 'Ключи от банковских ячеек', 'deposit_box_1_full', 4, 'полные'),
  T('cam3_full', 'Экшн-камера', 'action_camera_2_full', 3, 'полная'), T('usb_full', 'USB-взломщик', 'usb_1_full', 4, 'полный'),
  T('tab_full', 'Кодовый планшет', 'tablet_1_full', 3, 'полный'), T('fuse3', 'Электронный предохранитель', 'defense_module_1', 3, 'защита\u00A03', '+3'),
  T('dec1', 'Декодер', 'decoder_1', 1, 'взлом\u00A01', '1'), T('dec3', 'Декодер', 'decoder_2', 3, 'взлом\u00A03', '3'), T('dec4', 'Декодер', 'decoder_3', 4, 'взлом\u00A05', '5'), T('badge1', 'Жетон сержанта', 'cop_reward_2', 1),
  T('cash', 'Наличные', 'cash_3', 0),
].map(t => [t.id, t]));
export const TRADES = [
  { get: { n: 'Бур', i: 'drill_1', q: 4 }, use: 'Открывает хранилище банка', need: [['cam3_full', 1], ['usb_full', 2], ['cash', 50000]] },
  { get: { n: 'ID-карта банка', i: 'vip_key_5', q: 5 }, use: 'Золотохранилище внутри банка, 63 слитка', need: [['keys_full', 1]] },
  { get: { n: 'ID-карта полиции', i: 'vip_key_2', q: 5 }, use: 'Арсенал полицейского участка', need: [['evidence', 20]] },
  { get: { n: 'Стеклорез', i: 'glass_cutter_1', q: 4 }, use: 'Экспонат в арт-галерее', need: [['tab_full', 3]] },
  { get: { n: 'Декодер', i: 'decoder_2', q: 3, m: '3' }, use: 'Взлом 3 на рейде', need: [['dec1', 3], ['cash', 10000]] },
  { get: { n: 'Декодер', i: 'decoder_2', q: 3, m: '3' }, use: 'Взлом 3 на рейде', need: [['cam3_full', 1]] },
  { get: { n: 'Электронный предохранитель', i: 'defense_module_1', q: 4, m: '+5' }, use: 'Защита 5 для постройки', need: [['fuse3', 1], ['cash', 250000]] },
  { get: { n: 'Жетон лейтенанта', i: 'cop_reward_1', q: 3 }, use: 'Экипировка лейтенанта в полиции', need: [['badge1', 15]] },
  { get: { n: 'Право на выселение', i: 'evict_plot_1', q: 5 }, use: 'Выселяет игрока с участка', need: [['dec3', 50], ['dec4', 5]] },
];

// ---- collections
export const COLL = [
  { n: 'Базовая', ico: 'Icon_CollectionBase', v: 50000, box: 'Cargo_CollectionBox_01', q: 1 },
  { n: 'Дополнительная', ico: 'Icon_CollectionSpecial', v: 50000, box: 'Cargo_CollectionBox_02', q: 1 },
  { n: 'Особая', ico: 'Icon_CollectionUnique', v: 150000, box: 'Cargo_CollectionBox_03', q: 3 },
  { n: 'Уникальная', ico: 'Icon_CollectionLegendary', v: 500000, box: 'Cargo_CollectionBox_04', q: 4 },
];
export const BULK = 10;                              // the common item every basic and additional set also needs

// ---- raids
export const FUSES = [{ i: 'defense_module_1', q: 1, v: 1 }, { i: 'defense_module_1', q: 3, v: 3 }, { i: 'defense_module_1', q: 4, v: 5 }, { i: 'defense_module_1', q: 5, v: 20 }];
/** v = breach points, p = what the fence pays: decoders are not sold anywhere. */
export const DECODERS = [{ i: 'decoder_1', q: 1, v: 1, p: 1000 }, { i: 'decoder_2', q: 3, v: 3, p: 5000 }, { i: 'decoder_3', q: 4, v: 5, p: 40000 }];
export const RAID = { sec: 12, block: 7, bunker: 3 };
export const TARGETS = [ // [id, name, picture, rarity, base defence, fuse slots]
  ['home_1', 'Трейлер', 'home_1', 1, 5, 9], ['home_2', 'Небольшой дом', 'home_2', 3, 15, 27], ['home_3', 'Особняк', 'home_3', 4, 30, 42],
  ['wall_2', 'Сетчатый забор', 'wall_2', 1, 2, 3], ['wall_3', 'Металлический забор', 'wall_3', 3, 5, 6], ['wall_4', 'Бетонный забор', 'wall_4', 4, 10, 9],
  ['car_garage_1', 'Автогараж', 'car_garage_1', 1, 4, 6], ['car_garage_2', 'Большой автогараж', 'car_garage_2', 3, 6, 12],
  ['storage_building_1', 'Склад', 'storage_building_1', 3, 10, 15], ['workshop_building_1', 'Мастерская', 'workshop_building_1', 3, 5, 9],
  ['narco_farm_1', 'Плантация', 'meth_lab_1', 3, 5, 9], ['meth_lab_1', 'Химическая лаборатория', 'cargo_charge_workbench_garden_bed', 3, 3, 6],
  ['gate', 'Ворота поселения', 'settlement_sale_2', 3, 10, 0],
].map(([id, n, i, q, base, slots]) => ({ id, n, i, q, base, slots }));

// ---- map. Safes, computers and cargo places are counted from the map data, here is what the map cannot tell
/** Picture and rarity of every key. The numbers are the ones on the map, the game itself does not show them. */
export const KEYS = {
  'room:1': ['room_key_1', 3], 'room:2': ['room_key_2', 3], 'room:3': ['room_key_13', 3], 'room:4': ['room_key_14', 3], 'room:5': ['room_key_5', 3], 'room:6': ['room_key_6', 4], 'room:7': ['room_key_12', 3],
  'room:8': ['room_key_8', 3], 'room:9': ['room_key_9', 3], 'room:10': ['room_key_10', 3], 'room:11': ['room_key_11', 3], 'room:12': ['room_key_7', 3], 'room:13': ['vip_key_3', 4],
  'vip:1': ['vip_key_1', 4], 'vip:2': ['room_key_old3', 4], 'vip:3': ['room_key_old7', 4], 'vip:4': ['vip_key_2', 5], 'vip:5': ['vip_key_5', 5], 'vip:6': ['vip_key_6', 4],
};
/** n = own name, box = cabinets opened by hand, usb = points of the computer (guides), loot = what players met inside, first = the door before this one. */
export const ROOMS = {
  'room:1': { box: 3, usb: 1 }, 'room:2': { box: 3, usb: 1 }, 'room:3': { box: 3, usb: 1 }, 'room:4': { box: 3, usb: 1 },
  'room:5': { n: 'Левая скрытая комната', box: 3, usb: 2, loot: 'брикеты' }, 'room:6': { n: 'Правая скрытая комната', box: 1, usb: 2, loot: 'автозапчасти, наличные' },
  'room:7': { box: 3, loot: 'пудра' }, 'room:8': { box: 3, usb: 1, loot: 'медикаменты' }, 'room:9': { box: 3, usb: 1, loot: 'медикаменты' }, 'room:10': { box: 3, usb: 1 }, 'room:11': { box: 3, usb: 1 }, 'room:12': { box: 3, usb: 1 },
  'room:13': { n: 'VIP-комната', box: 3, usb: 2, loot: 'пудра, DP-9 Mk2, наличные' },
  'vip:1': { n: 'Тайный склад', box: 2, usb: 2, loot: 'пудра, алкоголь, наличные' },
  'vip:2': { n: 'Подвал участка', box: 1, usb: 2, loot: 'наличные, брикеты, пудра', d: 'Дверь на первом этаже, за ней лестница в подвал.' },
  'vip:3': { n: 'Подвал с кустами', box: 3, loot: 'пудра, брикеты, наличные' },
  'vip:4': { n: 'Арсенал', loot: 'оружейные детали, LM 249 Mk2, гранаты', d: 'В том же подвале, что и комната по карте №2. Сейфов внутри нет, буры не нужны.', get: 'меняют у бармена на 20 улик', first: 'vip:2' },
  'vip:5': { n: 'Золотохранилище', loot: '63 золотых слитка', d: 'Дверь внутри хранилища банка. Сейфов внутри нет.', get: 'меняют у бармена на полные ключи от ячеек', first: 'vault' },
  'vip:6': { n: 'Хранилище галереи', usb: 2, loot: 'брикеты, хрупкая статуэтка, древности' },
  vault: { n: 'Хранилище банка', cells: 12, d: 'Дверь берёт только Бур. Как только его поставишь, об этом узнает весь город.' },
};
export const EXHIBITS = {
  egg: { n: 'BIG EGG #53', what: 'Экспонат галереи', i: 'glass_cutter_1', q: 4, tool: 'Стеклорез', get: 'меняют у бармена на 3 полных планшета', d: 'Стоит в общем зале, до двери по карте №6. Скупщик даёт за него $550 000. О краже узнает весь город.' },
  car: { n: 'Buletti Soltempra', what: 'Машина на выставке', i: 'auto_flipper_1', q: 5, tool: 'Джеммер', get: 'где его взять, источники пока не знают', d: 'Стоит в холле гранд-отеля. О взломе узнает весь город.', pic: 'buletti_soltempra' },
};
export const HOUSE_NOTE = { 2: 'В стене есть сейф, он открывается руками: ни ключ, ни бур не нужны.' };
export const DRILL = { safe: 60, bsafe: 120 };       // seconds of a mini drill for one safe
export const CHARGE = { tablet: 4, usb: 5, keys: 60 };

// ---- confiscation
export const WIPE = { days: 7, eu: 17, us: 1 };      // a server lives exactly 7 days; planned openings in UTC hours
