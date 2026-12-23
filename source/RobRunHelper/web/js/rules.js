// Numbers of the game that do not come from its files. They live on Kefir's servers, so these are community figures:
// robrun.info, wikily.gg, ROB RUN Wiki, robruncalc.com, EtalonGame, gamerblurb and the MIT projects RobRunHelper and rob-run-overlay.

import { tr } from './lang.js';

export const YEAR = 500000;                          // one year for every full $500 000
export const CAP = { server: 40, day: 40, all: 1200 };
export const LENNY = { cost: 1000000, years: 10 };

// line of the verdict every bought thing goes to; everything that is not listed is "Possessions"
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
  [3, tr('Server chat', 'Чат сервера'), tr('Opens earlier if you buy a plot or a settlement', 'Открывается и раньше, если купить участок или поселение'), 'Icon_Mail'],
  [500, tr('Servers for veterans', 'Серверы для опытных'), tr('500 years of jail time, or $17.99 spent in the shop', 'Срок от 500 лет или покупки на $17.99'), 'Icon_Server'],
];

// ---- workbenches. base = seconds without mods; time = base / (1 + sum of the bonuses)
const K = (id, n, i, q, x = {}) => ({ id, n, i, q, ...x });
const M = (id, n, i, q, add, x = {}) => ({ id, n, i, q, add, ...x });
const O = (id, n, i, q, min = 30) => K(id, n, i, q, { base: min * 60 });
const OPEN = [
  O('suitcase', tr('Suitcase', 'Чемодан'), 'Cargo_Suitcase_01', 1), O('cashbag', tr('Closed Money Bag', 'Закрытая сумка с деньгами'), 'Cargo_CashBag_02', 1), O('bankbag', tr('Bank Money Bag', 'Банковская сумка с деньгами'), 'Cargo_CashBag_01', 4),
  O('crate1', tr('Store Box', 'Ящик из магазина'), 'Cargo_Electronics', 1), O('crate3', tr('Store Box', 'Ящик из магазина'), 'Cargo_Jewelry', 3),
  O('gun1', tr('Weapon Parts Box', 'Ящик с оружейными деталями'), 'Gun_Box', 1), O('gun3', tr('Weapon Parts Box', 'Ящик с оружейными деталями'), 'Gun_Box', 3), O('gun4', tr('Weapon Parts Box', 'Ящик с оружейными деталями'), 'Gun_Box', 4),
  O('val4', tr('Valuable Cargo', 'Ценный груз'), 'Gun_Box', 4), O('val5', tr('Valuable Cargo', 'Ценный груз'), 'Gun_Box', 5), O('gift1', tr('New Year\'s Gift', 'Новогодний подарок'), 'Cargo_NewYear_1', 1), O('gift3', tr('New Year\'s Gift', 'Новогодний подарок'), 'Cargo_NewYear_2', 3),
  O('safe4', tr('Portable Safe', 'Маленький сейф'), 'Cargo_Safe_01', 4, 60), O('safe5', tr('Expensive Safe', 'Дорогой сейф'), 'Cargo_Safe_Legendary_01', 5, 60),
];
export const BENCH = {
  grow: {
    tab: tr('Bushes', 'Кусты'), n: tr('Grow Table', 'Стол для рассады'), short: tr('Table', 'Стол'), ico: 'Icon_Plot', what: tr('Growth speed', 'Скорость роста'), done: tr('Grown', 'Созрело'), cells: [6], after: 5,
    kinds: [
      K('b1', tr('Growing Bush', 'Растущий куст'), 'marijuana_bush_2', 1, { base: 3600, ripe: 'marijuana_bush_3', bag: 4000 }),
      K('b3', tr('Growing Bush', 'Растущий куст'), 'marijuana_bush_2', 3, { base: 3600, ripe: 'marijuana_bush_3', bag: 6000 }),
      K('b4', tr('Growing Bush', 'Растущий куст'), 'marijuana_bush_2', 4, { base: 3600, ripe: 'marijuana_bush_3', bag: 8000 }),
    ],
    mods: [M('fan', tr('Fan', 'Вентилятор'), 'fan_1', 1, .12), M('pump', tr('Water Pump', 'Водяной насос'), 'water_pump_1', 3, .14), M('lamp', tr('UV Lamp', 'Ультрафиолетовая лампа'), 'uv_lamp_1', 4, .24)],
    slots: [['fan'], ['pump'], ['lamp']],
    note: tr('A Grow Room holds 6 tables with 6 bushes each. Growing takes 60 minutes without mods.', 'На одной плантации 6 столов по 6 кустов. Рост 60 минут без модов.'),
  },
  open: {
    tab: tr('Opening', 'Вскрытие'), n: tr('Cargo Workbench', 'Верстак для вскрытия грузов'), ico: 'CargoOpenWorkbench', what: tr('Opening speed', 'Скорость вскрытия'), done: tr('Opened', 'Вскрыто'), cells: [2],
    kinds: OPEN,
    mods: [M('tools', tr('Locksmith Tools', 'Слесарные инструменты'), 'cargo_open_workbench_toolbox_1', 1, .2), M('saw', tr('Cargo Saw', 'Пила для вскрытия грузов'), 'cargo_open_workbench_circular_saw_1', 3, .2),
      M('plasma', tr('Plasma Cargo Cutter', 'Плазменный резак'), 'cargo_open_workbench_plasma_cutter_1', 4, .25), M('vise', tr('Bench Vise', 'Стационарные тиски'), 'cargo_open_workbench_slot_1', 4, 0, { cells: 1 })],
    slots: [['tools', 'saw', 'plasma'], ['tools', 'saw', 'plasma'], ['vise']],
    note: tr('Cargo opens in 30 minutes, safes in 60. Two slots at once, the Bench Vise adds a third.', 'Грузы вскрываются 30 минут, сейфы 60. Две ячейки сразу, тиски дают третью.'),
  },
  swap: {
    tab: tr('Contraband', 'Контрабанда'), n: tr('Contraband Workbench', 'Верстак для контрабанды'), ico: 'CargoExchangeWorkbench', what: tr('Repacking speed', 'Скорость переупаковки'), done: tr('Repacked', 'Переупаковано'), cells: [1],
    kinds: [K('con1', tr('Contraband Cargo', 'Контрабандный груз'), 'Cargo_Exchange_01_Grade_1', 1, { base: 1800, ripe: 'Cargo_Exchange_01_Grade_2' })],
    mods: [M('print1', tr('Label Printer', 'Печатная машинка'), 'sticker_printing_machine', 1, .15), M('print4', tr('Label Printer', 'Печатная машинка'), 'sticker_printing_machine', 4, .25),
      M('box3', tr('Tool Box', 'Ящик с инструментами'), 'cargo_exchange_workbench_additional_slot', 3, 0, { cells: 1 }), M('box4', tr('Tool Box', 'Ящик с инструментами'), 'cargo_exchange_workbench_additional_slot', 4, 0, { cells: 2 })],
    slots: [['print1', 'print4'], ['print1', 'print4'], ['box3', 'box4']],
    note: tr('Contraband Cargo worth $10,000 turns into Premium Cargo worth $35,000.', 'Контрабандный груз за $10 000 становится премиальным за $35 000.'),
  },
  cook: {
    tab: tr('Reactor', 'Реактор'), n: tr('Chemical Reactor', 'Химический реактор'), short: tr('Reactor', 'Реактор'), ico: 'Icon_Flasks', what: tr('Cooking speed', 'Скорость варки'), done: tr('Ready', 'Готово'), cells: [1, 1, 1],
    grades: ['chemical_reactor', 'chemical_reactor_medium', 'chemical_reactor_latge'],
    kinds: [K('rea1', tr('Reagent Canisters', 'Канистры с реагентами'), 'Cargo_Reagents_01', 1, { grade: [3600, 3180, 2696], ripe: 'cargo_liquid_crystals_1' }), K('rea3', tr('Quality Reagents', 'Качественные реагенты'), 'Cargo_Reagents_02', 3, { grade: [3600, 3180, 2696], ripe: 'cargo_liquid_crystals_2' })],
    parts: [4, 6, 8],
    mods: [M('engine', tr('Industrial Engine', 'Промышленный мотор'), 'mixing_engine', 1, 0, { t: tr('quality', 'качество') }), M('thermo', tr('Industrial Thermometer', 'Промышленный термометр'), 'Industrial_Thermometer_1', 3, 0, { t: tr('quality', 'качество') }), M('conv', tr('Chemical Converter', 'Химический преобразователь'), 'chemical_converter_1', 4, 0, { t: tr('quality', 'качество') })],
    slots: [['engine'], ['thermo'], ['conv']],
    note: tr('Reactor mods raise the quality of the crystals, not the speed. One run gives 4, 6 or 8 concentrates.', 'Моды реактора повышают качество кристаллов, время не меняют. За раз выходит 4, 6 или 8 концентратов.'),
  },
  freeze: {
    tab: tr('Freezer', 'Фризер'), n: tr('Industrial Freezer', 'Промышленный фризер'), short: tr('Freezer', 'Фризер'), ico: 'LabScales', what: tr('Freezing speed', 'Скорость заморозки'), done: tr('Frozen', 'Заморожено'), cells: [4, 6, 8],
    grades: ['laboratory_freezer_small', 'laboratory_freezer_big', 'laboratory_freezer_big'],
    kinds: [K('conc1', tr('Crystalline Concentrate', 'Кристаллический концентрат'), 'cargo_liquid_crystals_1', 1, { base: 1800, ripe: 'cargo_solid_crystals_1' }), K('conc3', tr('Crystalline Concentrate', 'Кристаллический концентрат'), 'cargo_liquid_crystals_2', 3, { base: 1800, ripe: 'cargo_solid_crystals_2' }), K('conc4', tr('Crystalline Concentrate', 'Кристаллический концентрат'), 'cargo_liquid_crystals_3', 4, { base: 1800, ripe: 'cargo_solid_crystals_3' })],
    mods: [M('evap', tr('Improved Evaporator', 'Улучшенный испаритель'), 'improved_evaporator', 3, .117), M('cold', tr('Quality Refrigerant', 'Качественный хладагент'), 'refrigerating', 4, .13)],
    slots: [['evap'], ['cold']],
    note: tr('The freezing time is disputed: some players measured 30 minutes, others 45. Time it in the game and enter your own.', 'Время заморозки спорное: одни игроки намерили 30 минут, другие 45. Засеки время в игре и впиши своё.'),
  },
  lab: {
    tab: tr('Lab Table', 'Лаб. стол'), n: tr('Lab Table', 'Лабораторный стол'), short: tr('Table', 'Стол'), ico: 'Table', what: tr('Grinding speed', 'Скорость измельчения'), done: tr('Ground', 'Измельчено'), cells: [2],
    kinds: [K('cry1', tr('Hard Crystals', 'Твердые кристаллы'), 'cargo_solid_crystals_1', 1, { base: 10, ripe: 'drugs_crystals_1' }), K('cry3', tr('Hard Crystals', 'Твердые кристаллы'), 'cargo_solid_crystals_2', 3, { base: 10, ripe: 'drugs_crystals_1' }), K('cry4', tr('Hard Crystals', 'Твердые кристаллы'), 'cargo_solid_crystals_3', 4, { base: 10, ripe: 'drugs_crystals_1' })],
    mods: [M('scales', tr('Laboratory Scales', 'Химические весы'), 'chemical_scales', 1, 0, { cells: 1 })],
    slots: [['scales']],
    note: tr('A tray of Hard Crystals is ground in 10 seconds.', 'Лоток твердых кристаллов измельчается 10 секунд.'),
  },
  wash: {
    tab: tr('Laundering', 'Отмывка'), n: tr('Laundering Desk', 'Стол для отмывки'), short: tr('Table', 'Стол'), ico: 'MoneyLaundering', what: tr('Laundering speed', 'Скорость отмывки'), done: tr('Laundered', 'Отмыто'), cash: true,
    mods: [M('cnt1', tr('Banknote Counter', 'Счетчик банкнот'), 'money_workbench_speedup_1', 1, .15), M('cnt3', tr('Banknote Counter', 'Счетчик банкнот'), 'money_workbench_speedup_2', 3, .2), M('cnt4', tr('Banknote Counter', 'Счетчик банкнот'), 'money_workbench_speedup_3', 4, .3)],
    note: tr('The desk launders $450 every 30 seconds. The more cash lies in it, the faster it goes: from +15% at $250,000 to +200% at $50M.', 'Стол отмывает $450 за 30 секунд. Чем больше денег лежит, тем быстрее: от +15% с $250 000 до +200% с $50 млн.'),
  },
};
export const WASH = {
  tick: 30, rate: 450,
  homes: { home_1: { n: tr('Trailer', 'Трейлер'), slots: 1, max: 5e6 }, home_2: { n: tr('Small House', 'Небольшой дом'), slots: 3, max: 5e7 } },
  stored: [[5e7, 2], [2.5e7, 1.5], [1e7, 1], [5e6, .7], [2.5e6, .5], [1e6, .35], [5e5, .25], [2.5e5, .15]],
};
export const FAME = [0, .1, .2, .35, .5];            // notoriety 1–5: bonus of the fence
export const BAGS = { plain: 3, water: 3.75 };       // average bags from one bush, 2–4; the Reservoir settlement adds 1–2 half of the time

// ---- barman's trades. [thing, how many]; $ = cash
const T = (id, n, i, q, x = '', m = '') => ({ id, n, i, q, x, m });      // x = which one, m = the number on the cell
export const THINGS = Object.fromEntries([
  T('evidence', tr('Evidence', 'Улики'), 'police_evidence_1', 3), T('keys_full', tr('Deposit Box Keys', 'Ключи от банковских ячеек'), 'deposit_box_1_full', 4, tr('full', 'полные')),
  T('cam3_full', tr('Action Camera', 'Экшн-камера'), 'action_camera_2_full', 3, tr('full', 'полная')), T('usb_full', tr('USB Hacking Tool', 'USB-взломщик'), 'usb_1_full', 4, tr('full', 'полный')),
  T('tab_full', tr('Code Tablet', 'Кодовый планшет'), 'tablet_1_full', 3, tr('full', 'полный')), T('fuse3', tr('Electronic Fuse', 'Электронный предохранитель'), 'defense_module_1', 3, tr('defense\u00A03', 'защита\u00A03'), '+3'),
  T('dec1', tr('Decoder', 'Декодер'), 'decoder_1', 1, tr('breach\u00A01', 'взлом\u00A01'), '1'), T('dec3', tr('Decoder', 'Декодер'), 'decoder_2', 3, tr('breach\u00A03', 'взлом\u00A03'), '3'), T('dec4', tr('Decoder', 'Декодер'), 'decoder_3', 4, tr('breach\u00A05', 'взлом\u00A05'), '5'), T('badge1', tr('Sergeant\'s Badge', 'Жетон сержанта'), 'cop_reward_2', 1),
  T('cash', tr('Cash', 'Наличные'), 'cash_3', 0),
].map(t => [t.id, t]));
export const TRADES = [
  { get: { n: tr('Drill', 'Бур'), i: 'drill_1', q: 4 }, use: tr('Opens the Bank Vault', 'Открывает хранилище банка'), need: [['cam3_full', 1], ['usb_full', 2], ['cash', 50000]] },
  { get: { n: tr('Bank ID Card', 'ID-карта банка'), i: 'vip_key_5', q: 5 }, use: tr('The gold vault inside the bank, 63 bars', 'Золотохранилище внутри банка, 63 слитка'), need: [['keys_full', 1]] },
  { get: { n: tr('Police ID Card', 'ID-карта полиции'), i: 'vip_key_2', q: 5 }, use: tr('The armory of the Police Station', 'Арсенал полицейского участка'), need: [['evidence', 20]] },
  { get: { n: tr('Glass Cutter', 'Стеклорез'), i: 'glass_cutter_1', q: 4 }, use: tr('The exhibit in the Art Gallery', 'Экспонат в арт-галерее'), need: [['tab_full', 3]] },
  { get: { n: tr('Decoder', 'Декодер'), i: 'decoder_2', q: 3, m: '3' }, use: tr('Breach 3 on a raid', 'Взлом 3 на рейде'), need: [['dec1', 3], ['cash', 10000]] },
  { get: { n: tr('Decoder', 'Декодер'), i: 'decoder_2', q: 3, m: '3' }, use: tr('Breach 3 on a raid', 'Взлом 3 на рейде'), need: [['cam3_full', 1]] },
  { get: { n: tr('Electronic Fuse', 'Электронный предохранитель'), i: 'defense_module_1', q: 4, m: '+5' }, use: tr('Defense 5 for a building', 'Защита 5 для постройки'), need: [['fuse3', 1], ['cash', 250000]] },
  { get: { n: tr('Lieutenant\'s Badge', 'Жетон лейтенанта'), i: 'cop_reward_1', q: 3 }, use: tr('Lieutenant\'s gear at the Police Station', 'Экипировка лейтенанта в полиции'), need: [['badge1', 15]] },
  { get: { n: tr('Eviction Right', 'Право на выселение'), i: 'evict_plot_1', q: 5 }, use: tr('Evicts a player from a plot', 'Выселяет игрока с участка'), need: [['dec3', 50], ['dec4', 5]] },
];

// ---- collections
export const COLL = [
  { n: tr('Basic', 'Базовая'), ico: 'Icon_CollectionBase', v: 50000, box: 'Cargo_CollectionBox_01', q: 1 },
  { n: tr('Additional', 'Дополнительная'), ico: 'Icon_CollectionSpecial', v: 50000, box: 'Cargo_CollectionBox_02', q: 1 },
  { n: tr('Special', 'Особая'), ico: 'Icon_CollectionUnique', v: 150000, box: 'Cargo_CollectionBox_03', q: 3 },
  { n: tr('Unique', 'Уникальная'), ico: 'Icon_CollectionLegendary', v: 500000, box: 'Cargo_CollectionBox_04', q: 4 },
];
export const BULK = 10;                              // the common item every basic and additional set also needs

// ---- raids
export const FUSES = [{ i: 'defense_module_1', q: 1, v: 1 }, { i: 'defense_module_1', q: 3, v: 3 }, { i: 'defense_module_1', q: 4, v: 5 }, { i: 'defense_module_1', q: 5, v: 20 }];
/** v = breach points, p = what the fence pays: decoders are not sold anywhere. */
export const DECODERS = [{ i: 'decoder_1', q: 1, v: 1, p: 1000 }, { i: 'decoder_2', q: 3, v: 3, p: 5000 }, { i: 'decoder_3', q: 4, v: 5, p: 40000 }];
export const RAID = { sec: 12, block: 7, bunker: 3 };
// The Mansion (home_3) is in the game files too, but there is no way to get one yet: it is not in the game's own tree.
export const TARGETS = [ // [id, name, picture, rarity, base defence, fuse slots]
  ['home_1', tr('Trailer', 'Трейлер'), 'home_1', 1, 5, 9], ['home_2', tr('Small House', 'Небольшой дом'), 'home_2', 3, 15, 27],
  ['wall_2', tr('Mesh Fence', 'Сетчатый забор'), 'wall_2', 1, 2, 3], ['wall_3', tr('Metal Fence', 'Металлический забор'), 'wall_3', 3, 5, 6], ['wall_4', tr('Concrete Fence', 'Бетонный забор'), 'wall_4', 4, 10, 9],
  ['car_garage_1', tr('Car Garage', 'Автогараж'), 'car_garage_1', 1, 4, 6], ['car_garage_2', tr('Large Car Garage', 'Большой автогараж'), 'car_garage_2', 3, 6, 12],
  ['storage_building_1', tr('Warehouse', 'Склад'), 'storage_building_1', 3, 10, 15], ['workshop_building_1', tr('Workshop', 'Мастерская'), 'workshop_building_1', 3, 5, 9],
  ['narco_farm_1', tr('Grow Room', 'Плантация'), 'meth_lab_1', 3, 5, 9], ['meth_lab_1', tr('Chemical Laboratory', 'Химическая лаборатория'), 'cargo_charge_workbench_garden_bed', 3, 3, 6],
  ['gate', tr('Settlement Gate', 'Ворота поселения'), 'settlement_sale_2', 3, 10, 0],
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
  'room:5': { n: tr('Left hidden room', 'Левая скрытая комната'), box: 3, usb: 2, loot: tr('bricks', 'брикеты') }, 'room:6': { n: tr('Right hidden room', 'Правая скрытая комната'), box: 1, usb: 2, loot: tr('car parts, cash', 'автозапчасти, наличные') },
  'room:7': { box: 3, loot: tr('powder', 'пудра') }, 'room:8': { box: 3, usb: 1, loot: tr('medications', 'медикаменты') }, 'room:9': { box: 3, usb: 1, loot: tr('medications', 'медикаменты') }, 'room:10': { box: 3, usb: 1 }, 'room:11': { box: 3, usb: 1 }, 'room:12': { box: 3, usb: 1 },
  'room:13': { n: tr('VIP Room', 'VIP-комната'), box: 3, usb: 2, loot: tr('powder, DP-9 Mk2, cash', 'пудра, DP-9 Mk2, наличные') },
  'vip:1': { n: tr('Secret storage', 'Тайный склад'), box: 2, usb: 2, loot: tr('powder, alcohol, cash', 'пудра, алкоголь, наличные') },
  'vip:2': { n: tr('Station basement', 'Подвал участка'), box: 1, usb: 2, loot: tr('cash, bricks, powder', 'наличные, брикеты, пудра'), d: tr('The door is on the first floor, behind it stairs lead to the basement.', 'Дверь на первом этаже, за ней лестница в подвал.') },
  'vip:3': { n: tr('Basement with bushes', 'Подвал с кустами'), box: 3, loot: tr('powder, bricks, cash', 'пудра, брикеты, наличные') },
  'vip:4': { n: tr('Armory', 'Арсенал'), loot: tr('weapon parts, LM 249 Mk2, grenades', 'оружейные детали, LM 249 Mk2, гранаты'), d: tr('In the same basement as the room for keycard #2. No safes inside, so no drills needed.', 'В том же подвале, что и комната по карте №2. Сейфов внутри нет, буры не нужны.'), get: tr('the bartender trades it for 20 Evidence', 'меняют у бармена на 20 улик'), first: 'vip:2' },
  'vip:5': { n: tr('Gold vault', 'Золотохранилище'), loot: tr('63 gold bars', '63 золотых слитка'), d: tr('The door is inside the Bank Vault. No safes behind it.', 'Дверь внутри хранилища банка. Сейфов внутри нет.'), get: tr('the bartender trades it for full Deposit Box Keys', 'меняют у бармена на полные ключи от ячеек'), first: 'vault' },
  'vip:6': { n: tr('Gallery vault', 'Хранилище галереи'), usb: 2, loot: tr('bricks, Fragile Figurine, antiques', 'брикеты, хрупкая статуэтка, древности') },
  vault: { n: tr('Bank Vault', 'Хранилище банка'), cells: 12, d: tr('Only the Drill opens this door. The whole city hears about it as soon as you place it.', 'Дверь берёт только Бур. Как только его поставишь, об этом узнает весь город.') },
};
export const EXHIBITS = {
  egg: { n: 'BIG EGG #53', what: tr('Gallery exhibit', 'Экспонат галереи'), i: 'glass_cutter_1', q: 4, tool: tr('Glass Cutter', 'Стеклорез'), get: tr('the bartender trades it for 3 full tablets', 'меняют у бармена на 3 полных планшета'), d: tr('Stands in the public hall, before the door for keycard #6. The fence pays $550,000 for it. The whole city hears about the theft.', 'Стоит в общем зале, до двери по карте №6. Скупщик даёт за него $550 000. О краже узнает весь город.') },
  car: { n: 'Buletti Soltempra', what: tr('Car on display', 'Машина на выставке'), i: 'auto_flipper_1', q: 5, tool: tr('Jammer', 'Джеммер'), get: tr('no source knows yet where to get it', 'где его взять, источники пока не знают'), d: tr('Stands in the lobby of the Grand Hotel. The whole city hears about the break-in.', 'Стоит в холле гранд-отеля. О взломе узнает весь город.'), pic: 'buletti_soltempra' },
};
export const HOUSE_NOTE = { 2: tr('There is a safe in the wall that opens by hand: no key or drill needed.', 'В стене есть сейф, он открывается руками: ни ключ, ни бур не нужны.') };
export const DRILL = { safe: 60, bsafe: 120 };       // seconds of a mini drill for one safe
export const CHARGE = { tablet: 4, usb: 5, keys: 60 };

// ---- confiscation
export const WIPE = { days: 7, eu: 17, us: 1 };      // a server lives exactly 7 days; planned openings in UTC hours
