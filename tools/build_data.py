"""Builds the data and picture files of the app.

  python -I tools/build_data.py <folder with the decoded atlas> [--no-images]

Reads tools/src (tree, prices, names, sets, map) and writes source/RobRunHelper/web/data + web/img.
Game files are never touched here: the atlas was decoded once by tools/GameReader.
"""
import csv, json, os, re, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
WEB = os.path.join(HERE, '..', 'source', 'RobRunHelper', 'web')
IMAGES = '--no-images' not in sys.argv
ART = next((a for a in sys.argv[1:] if not a.startswith('--')), None)

load = lambda n: json.load(open(os.path.join(SRC, n), encoding='utf-8'))
lines = lambda n: [l.strip() for l in open(os.path.join(SRC, n), encoding='utf-8') if l.strip() and l[0] != '#']
NODES, S = load('nodes.json'), load('strings.json')
CSV = {r['id']: r for r in csv.DictReader(open(os.path.join(SRC, 'items.csv'), encoding='utf-8-sig'))}
IDS = dict(l.split('=') for l in lines('ids.txt'))
GUNS = {'dp-9': 'dp9', 'lbr-44': 'lbr44', 'vulture-50': 'vulture50', 'harris-500': 'harris500', 'ordr-12': 'ordr12',
        'tag-12k': 'tag12k', 'mc-10': 'mc10', 'cb45': 'cb45', 'jp-7': 'jp7', 'ap-scalar': 'apscalar', 'kl-545': 'kl545',
        'star-h': 'starh', 'rc-5-56': 'rc556', 'sr-reaper': 'srreaper', 'drm-14': 'drm14'}
RAR = {'Обычный': 0, 'Необычный': 1, 'Редкий': 2, 'Эпический': 3, 'Легендарный': 4, 'Экзотический': 5}
clean = lambda t: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', t)).strip()

def gid(slug):
    if slug in IDS: return IDS[slug]
    m = re.fullmatch(r'(.+)-mk(\d)', slug)
    return f'{GUNS[m[1]]}_m{m[2]}' if m else slug.replace('-', '_')

# names the string table keeps under another key
NAMES = {
    'police_badge_1': 'Жетон сержанта', 'police_badge_2': 'Жетон лейтенанта', 'police_badge_3': 'Жетон капитана',
    'action_camera_2_cumulative': 'Экшн-камера', 'action_camera_3_cumulative': 'Экшн-камера',
    'cargo_manifest_2_cumulative': 'Грузовая ведомость', 'armor_plate_2': 'Стальная пластина',
    'car_lift_1': 'Автоподъемник', 'cargo_workbench_lab_table_1': 'Лабораторный стол',
    'cargo_open_workbench_upgrade_additional_slot_2': 'Химические весы',
    'cargo_production_workbench_1': 'Химический реактор', 'cargo_production_workbench_2': 'Химический реактор',
    'cargo_production_workbench_3': 'Химический реактор',
    'cargo_production_workbench_upgrade_engine_1': 'Промышленный мотор',
    'cargo_production_workbench_upgrade_thermometer_1': 'Промышленный термометр',
    'CargoProductionWorkbenchUpgradeConverter1': 'Химический преобразователь',
    'cargo_charge_workbench_upgrade_evaporator_1': 'Улучшенный испаритель',
    'cargo_charge_workbench_upgrade_refrigerant_1': 'Качественный хладагент',
    'cargo_exchange_workbench_additional_slot_upgrade': 'Ящик с инструментами',
    'cargo_exchange_workbench_additional_double_slot_upgrade': 'Ящик с инструментами',
    'cargo_workbench_1': 'Верстак для вскрытия грузов', 'cargo_workbench_toolbox_1': 'Слесарные инструменты',
    'cargo_workbench_circular_saw_1': 'Пила для вскрытия грузов', 'cargo_workbench_slot_1': 'Стационарные тиски',
    'barbed_wire_1': 'Колючая проволока', 'barbed_wire_electric_1': 'Колючая проволока под напряжением',
}
# what a node says when the string table keeps the text under another key
DESC = {
    'police_badge_1': 'cop_badge_preset_description_0', 'police_badge_2': 'cop_badge_preset_description_1',
    'police_badge_3': 'cop_badge_preset_description_2', 'action_camera_3_cumulative': 'action_camera_1_cumulative_description',
    'action_camera_2_cumulative': 'action_camera_1_cumulative_description',
    'cargo_production_workbench_upgrade_engine_1': 'item_cargo_production_workbench_upgrade_engine_1_description',
    'cargo_production_workbench_upgrade_thermometer_1': 'item_cargo_production_workbench_upgrade_thermometer_1_description',
    'CargoProductionWorkbenchUpgradeConverter1': 'item_cargo_production_workbench_upgrade_converter_1_description',
    'cargo_production_workbench_1': 'item_cargo_production_workbench_1_description',
    'cargo_production_workbench_2': 'item_cargo_production_workbench_2_description',
    'cargo_production_workbench_3': 'item_cargo_production_workbench_3_description',
    'cargo_workbench_1': 'cargo_open_workbench_1_description', 'cargo_workbench_toolbox_1': 'cargo_open_workbench_toolbox_1_description',
    'cargo_workbench_circular_saw_1': 'cargo_open_workbench_circular_saw_1_description',
    'cargo_workbench_slot_1': 'cargo_open_workbench_slot_1_description',
    'cargo_workbench_lab_table_1': 'cargo_open_workbench_lab_table_1_description',
    'cargo_open_workbench_upgrade_additional_slot_2': 'lab_slot_1_description',
    'cargo_charge_workbench_upgrade_evaporator_1': 'lab_speed_1_description',
    'cargo_charge_workbench_upgrade_refrigerant_1': 'lab_speed_2_description',
    'cargo_exchange_workbench_additional_slot_upgrade': 'cargo_exchange_workbench_additional_slot_description',
    'cargo_exchange_workbench_additional_double_slot_upgrade': 'cargo_exchange_workbench_additional_slot_description',
    'cargo_exchange_workbench_speedup_upgrade_2': 'cargo_exchange_workbench_speedup_upgrade_1_description',
    'cargo_manifest_2_cumulative': 'cargo_manifest_1_cumulative_description',
}
# pictures that go by another name in the atlas (upgrade grades share the first grade's picture)
# checked against the game's own table (InventoryItemViewDescriptions, build 27598886)
ICONS = {
    'vest1_m1': 'Equipment_Vest', 'vest2_m1': 'Equipment_Vest_2', 'vest3_m1': 'Equipment_Vest_3', 'vest4_m1': 'Equipment_Vest_4', 'backpack_2': 'backpack_1',
    'defense_module_2': 'defense_module_1', 'defense_module_3': 'defense_module_1',
    'car_ecu_2': 'car_ecu_1', 'car_ecu_3': 'car_ecu_1', 'car_suspension_2': 'car_suspension_1',
    'car_steering_rack_2': 'car_steering_rack_1', 'car_engine_cooling_2': 'car_engine_cooling_1',
    'car_turbocharger_2': 'car_turbocharger_1', 'car_inventory_2': 'car_inventory_1', 'car_inventory_3': 'car_inventory_1',
    'car_cargo_2': 'car_cargo_1', 'police_badge_1': 'cop_reward_2', 'police_badge_2': 'cop_reward_1', 'police_badge_3': 'cop_reward_3',
    'armor_plate_2': 'armor_plate_1', 'vulture50_m1': 'valture50_m1', 'vulture50_m2': 'valture50_m2', 'car_lift_1': 'carlift_1',
    'narco_farm_1': 'meth_lab_1', 'meth_lab_1': 'cargo_charge_workbench_garden_bed',
    'cargo_charge_workbench_garden_bed': 'cargo_table_marijuana', 'water_pump_2': 'water_pump_1', 'uv_lamp_3': 'uv_lamp_1',
    'cargo_workbench_lab_table_1': 'laboratory_table', 'cargo_open_workbench_upgrade_additional_slot_2': 'chemical_scales',
    'cargo_production_workbench_1': 'chemical_reactor', 'cargo_production_workbench_2': 'chemical_reactor_medium',
    'cargo_production_workbench_3': 'chemical_reactor_latge', 'cargo_production_workbench_upgrade_engine_1': 'mixing_engine',
    'cargo_production_workbench_upgrade_thermometer_1': 'Industrial_Thermometer_1',
    'CargoProductionWorkbenchUpgradeConverter1': 'chemical_converter_1',
    'cargo_charge_workbench_lab_freezer_1': 'laboratory_freezer_small', 'cargo_charge_workbench_lab_freezer_2': 'laboratory_freezer_big',
    'cargo_charge_workbench_lab_freezer_3': 'laboratory_freezer_big',
    'cargo_charge_workbench_upgrade_evaporator_1': 'improved_evaporator', 'cargo_charge_workbench_upgrade_refrigerant_1': 'refrigerating',
    'cargo_exchange_workbench_speedup_upgrade_1': 'sticker_printing_machine', 'cargo_exchange_workbench_speedup_upgrade_2': 'sticker_printing_machine',
    'cargo_exchange_workbench_additional_slot_upgrade': 'cargo_exchange_workbench_additional_slot',
    'cargo_exchange_workbench_additional_double_slot_upgrade': 'cargo_exchange_workbench_additional_slot',
    'cargo_workbench_1': 'cargo_open_workbench_1', 'cargo_workbench_toolbox_1': 'cargo_open_workbench_toolbox_1',
    'cargo_workbench_circular_saw_1': 'cargo_open_workbench_circular_saw_1', 'cargo_workbench_slot_1': 'cargo_open_workbench_slot_1',
    'barbed_wire_1': 'module_barbed_wire', 'barbed_wire_electric_1': 'module_barbed_wire_electro',
}
# branch of every root node, in the order of the game's tree
BRANCHES = [
    ('furniture', 'Мебель', 'up', -1, 'ImageFurnitureNodes', 'first_aid_cabinet_1 money_workbench_speedup_1 cargo_exchange_workbench_1 cargo_workbench_1 storage_4 shelving_1 collection_table'),
    ('lab', 'Производство', 'up', -1, 'ImageLabNodes', 'narco_farm_1 meth_lab_1'),
    ('gadgets', 'Гаджеты', 'up', -1, 'ImageGadjetsNodes', 'action_camera_1_cumulative lockpick_1 police_radio_1'),
    ('docs', 'Документы', 'up', 1, 'ImageDocumentsNodes', 'plot_sale_1 settlement_sale_1 police_badge_1'),
    ('build', 'Строительство', 'up', 1, 'ImageDefenceNodes', 'home_1 wall_2 defense_module_1 barbed_wire_1 car_lift_1'),
    ('cars', 'Транспорт', 'down', -1, 'ImageCarsNodes', 'fukurou_tensa longhorn_van romanov_r8'),
    ('guns', 'Оружие', 'down', 1, 'ImageWeaponNodes', 'dp9_m1 mc10_m1 harris500_m1 kl545_m1'),
    ('gear', 'Экипировка', 'down', 1, 'ImageGearNodes', 'vest1_m1 backpack_2 belt_1'),
]
# items a fence takes for 10% of the base price while they are empty (the csv shows it for the first grades)
BRANCH_EN = {'furniture': 'Furniture', 'lab': 'Production', 'gadgets': 'Gadgets', 'docs': 'Documents', 'build': 'Building', 'cars': 'Vehicles', 'guns': 'Weapons', 'gear': 'Gear'}
# map texts that are mine, not the game's
MAP_EN = {
    'Коттедж (растения)': 'Cottage (plants)', 'Минимаркеты': 'Convenience stores', 'Аптеки': 'Pharmacies', 'Магазины электроники': 'Electronics stores',
    'Магазины экипировки': 'Equipment stores', 'Ювелирные магазины': 'Jewelry stores',
    'Хранилище банка. Внутри лежит кругленькая сумма, однако сумку нужно вскрывать на специально оборудованном станке, чтобы не сработала ловушка с краской.': 'The Bank Vault. There is a tidy sum inside, but the bag has to be opened on a special workbench so that the dye trap does not go off.',
    'Хранилище конфиската в полиции. Контрабандное оружие. Можно открыть на верстаке для вскрытия грузов.': 'The evidence storage of the police. Contraband weapons. Can be opened on a Cargo Workbench.',
}
TENTH = {'action_camera_2_cumulative', 'action_camera_3_cumulative', 'cargo_manifest_2_cumulative'}

TATTOOS = set('Tattoo_Temple Tattoo_Bank Tattoo_Crime Tattoo_OG Tattoo_Diamond Tattoo_One_life Tattoo_S Tattoo_Love_and_death Tattoo_Roses '
              'Tattoo_Sad_mask Tattoo_Fire Tattoo_Luck Tattoo_Fearless_1 Tattoo_Back Tattoo_Pistols Tattoo_Thorn Tattoo_Crown Tattoo_Eagle '
              'Tattoo_No_risk Tattoo_Funny_mask Tattoo_Trust_No_One'.split())
BACKS = [('judge', 'page5_2048x1024_f25.png', 1400, 80), ('lenny', 'page14_1800x748_f4.png', 1200, 84), ('police', 'page12_816x832_f3.png', 816, 80)]

EN = {}
for ru, e in S.values(): EN.setdefault(clean(ru).lower(), clean(e))
for k, (ru, e) in S.items():
    if k.endswith('_name'): EN[clean(ru).lower()] = clean(e)        # a name of a thing wins over the same word in a menu
en_nodes, en_items = {}, {}
nodes = []
for x in NODES:
    g = gid(x['id'])
    nodes.append({'id': g, 'p': gid(x['after'][0]) if x['after'] else None, 'r': x['r'], 'b': x['b'], 'j': x['jail'], 'l': x['lvl'] or 0, 't': x['tier']})
nodes += [
    {'id': 'barbed_wire_1', 'p': None, 'r': 60000, 'b': 40000, 'j': 0, 'l': 0, 't': 1},
    {'id': 'barbed_wire_electric_1', 'p': 'barbed_wire_1', 'r': 180000, 'b': 80000, 'j': 0, 'l': 2, 't': 2},
]
by = {n['id']: n for n in nodes}
root = {r: i for i, b in enumerate(BRANCHES) for r in b[5].split()}
def top(n):
    while n['p']: n = by[n['p']]
    return n['id']
bad = []
for n in nodes:
    g = n['id']; c = CSV.get(g); mk = re.search(r'_m([123])$', g)
    first = by.get(re.sub(r'_m[23]$', '_m1', g)) if mk else None
    if n['b'] is None: n['b'] = first['b']
    n['n'] = clean(NAMES.get(g) or (S.get(g + '_name') or [''])[0] or (c or {}).get('name_ru') or '')
    if not n['n'] and mk:
        base = next(k for k, v in GUNS.items() if g.startswith(v + '_'))
        n['n'] = {'dp-9': 'DP-9', 'lbr-44': 'LBR-44', 'vulture-50': 'Vulture 50', 'tag-12k': 'TAG-12K', 'drm-14': 'DRM-14'}[base] + ' Mk' + mk[1]
    if not n['n']: bad.append('name ' + g)
    r = RAR.get((c or {}).get('rarity', ''))
    if r is None and first and first is not n: r = RAR.get((CSV.get(first['id']) or {}).get('rarity', ''))
    n['q'] = r if r is not None else {1: 1, 2: 3, 3: 4}[n['t']]
    fence = float(c['fence_price_min_usd']) if c and c['fence_price_min_usd'] else None
    # barbed wire: wikily and the wiki disagree by the base price, the 40% rule decides
    n['s'] = round(fence if fence is not None and not g.startswith('barbed') else n['b'] * (.1 if g in TENTH else .4))
    n['br'] = root[top(n)]
    n['i'] = ICONS.get(g, g)
    d = S.get(DESC.get(g, g + '_description')) or S.get(re.sub(r'_(\d)(_cumulative)?$', r'_1\2', g) + '_description')
    if d: n['d'] = clean(d[0])
    e = EN[NAMES[g].lower()] if g in NAMES else clean((S.get(g + '_name') or ['', ''])[1]) or (c or {}).get('name_en') or n['n']
    en_nodes[g] = [e] + ([clean(d[1])] if d else [])
    if re.search('[а-яё]', ' '.join(en_nodes[g]), re.I): bad.append('english ' + g)
    del n['t']

# ---- collections
en = {}
for k, (ru, e) in S.items():
    if k.endswith('_name'): en.setdefault(re.sub(r'[“”"«»]', '', e).replace('’', "'").strip().lower(), []).append((k[:-5], ru))
ATLAS = {}
if ART:
    for r in json.load(open(os.path.join(ART, 'atlas.json'), encoding='utf-8')): ATLAS.setdefault(r['name'].lower(), r)
def find(name):
    q = name.lower(); hit = en.get(q) or en.get(q + ' bottle')
    if name == 'Thermometer': hit = [h for h in hit if h[0].startswith('pharma')]
    if not hit: bad.append('set item ' + name); return None
    return hit[0]
items, sets = {}, []
ITEM_ICONS = {'car_device_2': 'car_device_4', 'car_device_3': 'car_device_2', 'car_device_5': 'car_device_3', 'weapon_trinket_4': 'weapon_trinket_5'}
# car parts are missing in items.csv: prices from wikily.gg (the last three from the totals of their collections),
# the colour is the usual one of their collection
CAR_PRICE = {'car_parts_6': 280, 'car_parts_2': 330, 'car_parts_4': 246, 'car_parts_5': 5360, 'car_parts_8': 29760, 'car_parts_1': 17076}
# the text table numbers a few groups differently from the items themselves (alcohol_2 is "Happy Forester" there, but the
# item and its picture are alcohol_4), so the item table is searched by the English name first
norm = lambda t: re.sub(r'[“”"«»]', '', t).replace('’', "'").strip().lower()
ROW = {}
for r in CSV.values():
    if r['rarity']: ROW.setdefault(norm(r['name_en']), r)
def item(name, tab=0):
    c = ROW.get(norm(name)) or ROW.get(norm(name) + ' bottle')
    f = (c['id'], c['name_ru']) if c else find(name)
    if not f: return None
    g, ru = f
    c = c or CSV.get(g) or {}
    items[g] = {'n': clean(ru), 'q': RAR.get(c.get('rarity', ''), (1, 1, 3, 4)[tab]), 'i': ITEM_ICONS.get(g) or g.replace('car_parts_parts_', 'car_parts_'), 's': round(float(c.get('fence_price_min_usd') or 0))}
    if not items[g]['s']: items[g]['s'] = CAR_PRICE.get(items[g]['i'], 0)
    en_items[g] = clean((c.get('name_en') if c.get('name_ru') == ru else None) or S[g + '_name'][1])
    return g
for l in lines('sets.txt'):
    tab, its, bulk = l.split('|')
    row = []
    for it in its.split(';'):
        nm, _, k = it.partition('*'); row.append([item(nm, int(tab)), int(k or 1)])
    sets.append({'t': int(tab), 'i': row, 'x': item(bulk) if bulk else None})

# ---- tattoo texts of the game
tattoos, en_tattoos = {}, {}
for k, (ru, e) in S.items():
    m = re.fullmatch(r'tattoo_set_0_grade_(\d+)_(name|description)', k)
    if m: tattoos.setdefault(m[1], {})[m[2][0]] = clean(ru); en_tattoos.setdefault(m[1], ['', ''])[m[2] == 'description'] = clean(e)

order = {b[5].split()[i]: i for b in BRANCHES for i in range(len(b[5].split()))}
data = {
    'branches': [{'id': b[0], 'n': b[1], 'dir': b[2], 'side': b[3], 'img': b[4], 'roots': b[5].split()} for b in BRANCHES],
    'nodes': nodes, 'items': items, 'sets': sets, 'tattooTexts': tattoos,
}
os.makedirs(os.path.join(WEB, 'data'), exist_ok=True)
with open(os.path.join(WEB, 'data', 'game.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// generated by tools/build_data.py\nexport default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
with open(os.path.join(WEB, 'data', 'game-en.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// generated by tools/build_data.py: the English texts of the game for game.js\nexport default ' + json.dumps({'branches': BRANCH_EN, 'nodes': en_nodes, 'items': en_items, 'tattoos': en_tattoos}, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---- the map: my older map plus the locked rooms measured again by the walls of the game (tools/src/zones.json)
M, Z = load('map.json'), load('zones.json')
a, b = Z['swapNames']                                # two minimarkets carried each other's name
for k in ('t', 'd'): M['buildings'][a][k], M['buildings'][b][k] = M['buildings'][b][k], M['buildings'][a][k]
lock_of = {e: k for k, es in Z['cargo'].items() for e in es}
for r in M['cargo']: r[7] = lock_of.get(r[5])
for r in M['fixed']: r['lock'] = lock_of.get(r['e'])
for p in M['plans']: p['l'] = [[k, z['p']] for k, z in Z['zones'].items() if z['b'] == p['b'] and z['f'] == p['f']]
for d in M['doors']: d['zf'] = Z['zones'][f"{d['kind']}:{d['n']}"]['f']
M['doors'].append({**Z['vault'], 'kind': 'vault', 'n': '', 'y': 11.8, 'zf': 1})
M['things'], M['exhibits'] = Z['things'], Z['exhibits']
drawn = {l[0] for p in M['plans'] for l in p['l']}
if drawn != set(Z['zones']): bad.append(f'zones without a plan: {set(Z["zones"]) - drawn}')
with open(os.path.join(WEB, 'data', 'map.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// generated by tools/build_data.py from the map RobRun_karta.html and the measured rooms\nexport default ' + json.dumps(M, ensure_ascii=False, separators=(',', ':')) + ';\n')

map_en = {}
def walk(o):
    if isinstance(o, (dict, list)):
        for v in (o.values() if isinstance(o, dict) else o): walk(v)
    elif isinstance(o, str) and re.search('[а-яё]', o, re.I):
        e = MAP_EN.get(o) or EN.get(clean(o).lower())
        if e: map_en[o] = e
        else: bad.append('map text ' + o)
walk(M)
with open(os.path.join(WEB, 'data', 'map-en.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// generated by tools/build_data.py: Russian text of map.js -> English text of the game\nexport default ' + json.dumps(map_en, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---- pictures
slug = lambda n: re.sub(r'\s+', '', n).lower()
want = {n['i'] for n in nodes} | {i['i'] for i in items.values()} | set(lines('icons.txt'))
ui = set(lines('ui_icons.txt'))
if IMAGES:
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    page = Image.open(os.path.join(ART, 'page0.png')).convert('RGBA')
    def cut(n):
        r = ATLAS.get(n.lower())
        if not r: bad.append('picture ' + n); return None
        x, y, w, h = r['X'], r['Y'], r['W'], r['H']
        o = Image.new('RGBA', (int(r['fw'] or w), int(r['fh'] or h)), (0, 0, 0, 0))
        o.paste(page.crop((round(x), round(page.height - y - h), round(x + w), round(page.height - y))), (round(r['OX']), round(o.height - r['OY'] - h)))
        return o
    def save(im, path, side, q):
        k = min(1, side / max(im.size))
        if k < 1: im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=q, method=6, alpha_quality=90)
    n = 0
    for group, names, side, q in [('it', want, 144, 86), ('ui', ui, 96, 90), ('art', {b[4] for b in BRANCHES} | {'Vendor', 'Stamp'}, 400, 88)]:
        for name in sorted(names):
            im = cut(name)
            if im: save(im, os.path.join(WEB, 'img', group, slug(name) + '.webp'), side, q); n += 1
    # tattoos and backgrounds live in their own textures next to the main atlas
    tat = os.path.join(ART, '..', 'tattoo')
    tp = Image.open(os.path.join(tat, 'page0_1024x2048_f12.png')).convert('RGBA')
    for r in json.load(open(os.path.join(tat, 'atlas.json'), encoding='utf-8')):
        if r['name'] in TATTOOS:
            x, y, w, h = r['X'], r['Y'], r['W'], r['H']
            save(tp.crop((round(x), round(tp.height - y - h), round(x + w), round(tp.height - y))), os.path.join(WEB, 'img', 'tat', slug(r['name']) + '.webp'), 176, 88); n += 1
    for name, src, side, q in BACKS:
        im = Image.open(os.path.join(ART, '..', 'bg', src)); im = im.convert('RGBA' if name == 'lenny' else 'RGB')
        save(im, os.path.join(WEB, 'img', 'bg', name + '.webp'), side, q); n += 1
    print('pictures', n)
print('nodes', len(nodes), 'items', len(items), 'sets', len(sets), 'tattoo texts', len(tattoos))
print('problems:', bad or 'none')
