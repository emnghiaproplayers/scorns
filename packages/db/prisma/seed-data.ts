// Sample catalog. Prices and reheat settings are placeholders for the demo, not real ones.
// Kept free of database code so it can be tested on its own.

type Text = { vi: string; en: string };
type Allergen = 'GLUTEN' | 'DAIRY' | 'EGG' | 'NUTS';

const text = (vi: string, en: string): Text => ({ vi, en });

/** Sample croissant ingredients with made-up prices; the admin enters the real ones. */
export const ingredients = [
  ['Bột mì T55', 'T55 flour', 'G', 550_000, 25_000],
  ['Bơ lạt', 'Unsalted butter', 'G', 250_000, 1000],
  ['Sữa tươi', 'Fresh milk', 'ML', 36_000, 1000],
  ['Đường cát', 'Sugar', 'G', 24_000, 1000],
  ['Muối', 'Salt', 'G', 8000, 1000],
  ['Men khô', 'Dry yeast', 'G', 95_000, 500],
  ['Trứng gà', 'Eggs', 'PCS', 32_000, 10],
  ['Vani', 'Vanilla', 'ML', 85_000, 100],
] as const;

/** A sample recipe with made-up amounts: [ingredient's English name, amount per batch, waste %]. */
export const sampleRecipe = {
  productSlug: 'butter-croissant',
  yieldQty: 24,
  packagingCostVnd: 1500,
  items: [
    ['T55 flour', 1000, 2],
    ['Unsalted butter', 500, 3],
    ['Fresh milk', 500, 2],
    ['Sugar', 120, 0],
    ['Salt', 20, 0],
    ['Dry yeast', 15, 0],
    ['Eggs', 2, 0],
    ['Vanilla', 5, 0],
  ],
} as const;

export const branch = {
  slug: 'da-nang',
  name: 'Scorns Da Nang',
  address: 'Da Nang, Vietnam',
  // Placeholder in the middle of the city until the real shop address is set.
  lat: 16.0544,
  lng: 108.2022,
  openingHours: { open: '06:30', close: '20:00' },
};

/** Delivery rings (docs/plan.md §9.4). Same numbers as DEFAULT_DELIVERY_ZONES in @scorns/domain. */
export const deliveryZones = [
  { fromKm: 0, toKm: 3, feeVnd: 15_000 },
  { fromKm: 3, toKm: 7, feeVnd: 25_000 },
  { fromKm: 7, toKm: 12, feeVnd: 40_000 },
];

/** Defaults from the business rules (docs/plan.md §9). */
export const storeSettings = {
  holdMinutes: 10,
  pickupGraceMinutes: 30,
  noShowVoucherDays: 30,
  vndPerPoint: 10_000,
  pointsExpiryMonths: 12,
  marginWarningPercent: 60,
};

export const categories = [
  { slug: 'croissant', name: text('Bánh sừng bò', 'Croissants') },
  { slug: 'sweet-pastry', name: text('Bánh ngọt', 'Sweet pastries') },
  { slug: 'bread', name: text('Bánh mì', 'Bread') },
  { slug: 'cake', name: text('Bánh kem', 'Cakes') },
  { slug: 'cookie', name: text('Bánh quy', 'Cookies') },
  { slug: 'savory', name: text('Bánh mặn', 'Savoury') },
  { slug: 'popcorn', name: text('Bắp rang', 'Popcorn') },
];

const storage = {
  flaky: text(
    'Để nhiệt độ phòng, ngon nhất trong ngày. Không để tủ lạnh.',
    'Keep at room temperature, best on the day. Do not refrigerate.',
  ),
  bread: text(
    'Bọc kín, để nhiệt độ phòng tối đa 2 ngày.',
    'Wrap and keep at room temperature for up to 2 days.',
  ),
  chilled: text('Bảo quản lạnh, dùng trong 2 ngày.', 'Keep refrigerated and eat within 2 days.'),
  dry: text('Đậy kín, nơi khô mát, dùng trong 7 ngày.', 'Keep sealed and dry for up to 7 days.'),
  popcorn: text(
    'Đậy kín, nơi khô mát, giòn nhất trong 3 ngày.',
    'Keep sealed and dry; crispest within 3 days.',
  ),
};

function product(
  category: string,
  slug: string,
  priceVnd: number,
  allergens: Allergen[],
  storageNotes: Text,
  name: Text,
  description: Text,
  extra: { reservable?: boolean; bakeMinutes?: number; shelfLifeHours?: number } = {},
) {
  return { category, slug, priceVnd, allergens, storageNotes, name, description, ...extra };
}

export const products = [
  product(
    'croissant',
    'butter-croissant',
    45_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.flaky,
    text('Croissant bơ', 'Butter croissant'),
    text('Vỏ giòn nhiều lớp, thơm mùi bơ.', 'Crisp layers with a deep butter aroma.'),
  ),
  product(
    'croissant',
    'almond-croissant',
    55_000,
    ['GLUTEN', 'DAIRY', 'EGG', 'NUTS'],
    storage.flaky,
    text('Croissant hạnh nhân', 'Almond croissant'),
    text('Nhân kem hạnh nhân, phủ hạnh nhân lát.', 'Almond cream inside, flaked almonds on top.'),
  ),
  product(
    'croissant',
    'pain-au-chocolat',
    50_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.flaky,
    text('Croissant sô-cô-la', 'Pain au chocolat'),
    text('Hai thanh sô-cô-la trong lớp bột ngàn lớp.', 'Two chocolate batons in laminated dough.'),
  ),
  product(
    'sweet-pastry',
    'cinnamon-roll',
    40_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.flaky,
    text('Cuộn quế', 'Cinnamon roll'),
    text('Cuộn mềm, đường quế và kem phô mai.', 'Soft swirl with cinnamon sugar and cream cheese.'),
  ),
  product(
    'sweet-pastry',
    'fruit-tart',
    60_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.chilled,
    text('Tart trái cây', 'Fruit tart'),
    text('Đế bơ giòn, kem trứng và trái cây tươi.', 'Butter shell, custard and fresh fruit.'),
  ),
  product(
    'sweet-pastry',
    'apple-danish',
    48_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.flaky,
    text('Danish táo', 'Apple danish'),
    text('Táo nấu quế trên đế ngàn lớp.', 'Cinnamon apples on a laminated base.'),
  ),
  product(
    'bread',
    'sourdough-loaf',
    75_000,
    ['GLUTEN'],
    storage.bread,
    text('Bánh mì men chua', 'Sourdough loaf'),
    text('Lên men chậm, vỏ dày, ruột ẩm.', 'Slow fermented, thick crust, moist crumb.'),
  ),
  product(
    'bread',
    'rye-loaf',
    70_000,
    ['GLUTEN'],
    storage.bread,
    text('Bánh mì lúa mạch đen', 'Rye loaf'),
    text('Đậm vị, hơi chua, chắc ruột.', 'Hearty and tangy with a dense crumb.'),
  ),
  product(
    'bread',
    'baguette',
    25_000,
    ['GLUTEN'],
    storage.bread,
    text('Bánh mì baguette', 'Baguette'),
    text('Vỏ giòn, ruột thoáng.', 'Crackling crust and an open crumb.'),
  ),
  product(
    'cake',
    'tiramisu',
    65_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.chilled,
    text('Tiramisu', 'Tiramisu'),
    text('Mascarpone, cà phê và cacao.', 'Mascarpone, coffee and cocoa.'),
  ),
  product(
    'cake',
    'basque-cheesecake',
    70_000,
    ['DAIRY', 'EGG'],
    storage.chilled,
    text('Phô mai nướng Basque', 'Basque cheesecake'),
    text('Mặt cháy caramel, ruột mềm.', 'Burnt caramel top, soft centre.'),
  ),
  product(
    'cake',
    'chocolate-cake',
    60_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.chilled,
    text('Bánh sô-cô-la', 'Chocolate cake'),
    text('Bạt ẩm, phủ ganache.', 'Moist sponge under ganache.'),
  ),
  product(
    'cookie',
    'butter-cookie-box',
    90_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.dry,
    text('Hộp bánh quy bơ', 'Butter cookie box'),
    text('Hộp quy bơ giòn tan.', 'A box of crumbly butter cookies.'),
  ),
  product(
    'cookie',
    'oat-cookie',
    20_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.dry,
    text('Quy yến mạch', 'Oat cookie'),
    text('Yến mạch giòn rìa, dẻo giữa.', 'Crisp edges, chewy middle.'),
  ),
  product(
    'savory',
    'ham-cheese-croissant',
    60_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.chilled,
    text('Croissant giăm bông phô mai', 'Ham and cheese croissant'),
    text('Giăm bông và phô mai chảy.', 'Ham with melted cheese.'),
  ),
  // Hot flavours: these are the ones that sell out early, so customers may hold them.
  product(
    'croissant',
    'matcha-croissant',
    58_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.flaky,
    text('Croissant matcha', 'Matcha croissant'),
    text('Kem matcha Nhật trong lớp bột ngàn lớp.', 'Japanese matcha cream in laminated dough.'),
    { reservable: true, bakeMinutes: 20, shelfLifeHours: 24 },
  ),
  product(
    'savory',
    'bacon-croissant',
    62_000,
    ['GLUTEN', 'DAIRY', 'EGG'],
    storage.chilled,
    text('Croissant bacon', 'Bacon croissant'),
    text('Bacon giòn và phô mai trong vỏ bơ.', 'Crisp bacon and cheese in a buttery shell.'),
    { reservable: true, bakeMinutes: 22, shelfLifeHours: 24 },
  ),
  product(
    'popcorn',
    'caramel-popcorn',
    45_000,
    [],
    storage.popcorn,
    text('Bắp rang caramel', 'Caramel popcorn'),
    text('Bắp rang phủ caramel bơ giòn.', 'Popcorn coated in crunchy butter caramel.'),
    { shelfLifeHours: 72 },
  ),
  product(
    'popcorn',
    'cheese-popcorn',
    45_000,
    ['DAIRY'],
    storage.popcorn,
    text('Bắp rang phô mai', 'Cheese popcorn'),
    text('Bắp rang rắc bột phô mai đậm vị.', 'Popcorn dusted with rich cheese powder.'),
    { reservable: true, shelfLifeHours: 72 },
  ),
  product(
    'popcorn',
    'salted-butter-popcorn',
    40_000,
    ['DAIRY'],
    storage.popcorn,
    text('Bắp rang bơ mặn', 'Salted butter popcorn'),
    text('Bắp rang bơ và muối biển.', 'Popcorn with butter and sea salt.'),
    { shelfLifeHours: 72 },
  ),
];

const warmSteps = [
  text('Làm nóng trước 3 phút.', 'Preheat for 3 minutes.'),
  text('Xếp bánh thành một lớp, không chồng lên nhau.', 'Place in a single layer, not stacked.'),
  text('Lấy ra, để nguội 1 phút rồi thưởng thức.', 'Take out, rest for a minute and enjoy.'),
];

export const reheatGuides = [
  'butter-croissant',
  'almond-croissant',
  'pain-au-chocolat',
  'ham-cheese-croissant',
].flatMap((slug) => [
  { slug, device: 'AIR_FRYER' as const, temperatureC: 160, durationSec: 180, steps: warmSteps },
  { slug, device: 'OVEN' as const, temperatureC: 170, durationSec: 300, steps: warmSteps },
]);
