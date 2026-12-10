/* Maps a catalogue item to a Google product taxonomy node (numeric id).
 * Rules look at the product title and return the most specific node that the words actually support.
 * When nothing specific matches, the item gets the broad ancestor of its own store category and is listed for review (confidence "broad").
 * Taxonomy file: https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt (kept at data/google-product-taxonomy.en-US.txt). */
import fs from 'node:fs'; import path from 'node:path';

export function loadTaxonomy(file) {
  const byPath = new Map(), byId = new Map();
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^(\d+) - (.+)$/); if (!m) continue;
    byPath.set(m[2], Number(m[1])); byId.set(Number(m[1]), m[2]);
  }
  return { byPath, byId };
}

const A = 'Apparel & Accessories', C = A + ' > Clothing', J = A + ' > Jewelry', H = 'Health & Beauty', P = H + ' > Personal Care', CO = P + ' > Cosmetics', E = 'Electronics', EC = E + ' > Electronics Accessories', HG = 'Home & Garden', KD = HG + ' > Kitchen & Dining';

// [regex on lower-cased title, taxonomy path]; first match wins, so specific rules come before general ones.
export const RULES = [
  [/\b(lipstick|lip ?gloss|lip ?liner|lip ?tint|lip ?balm|lip ?stick)\b/, CO + ' > Makeup > Lip Makeup'],
  [/\b(mascara|eye ?liner|eyeliner|eye ?shadow|eyeshadow|eyebrow|eye ?brow|false eyelash|eyelashes)\b/, CO + ' > Makeup > Eye Makeup'],
  [/\b(foundation|concealer|compact powder|face powder|primer|blush|highlighter|bronzer|contour)\b/, CO + ' > Makeup > Face Makeup'],
  [/\b(nail polish|nail gel|nail art|nail glitter|nail dryer|nail sticker)\b/, CO + ' > Nail Care'],
  [/\b(makeup brush|make-up brush|brush set|makeup sponge|beauty blender)\b/, CO + ' > Cosmetic Tools > Makeup Tools > Makeup Brushes'],
  [/\b(perfume|fragrance|body mist|eau de|attar|deodorant)\b/, CO + ' > Perfume & Cologne'],
  [/\b(sunscreen|sunblock|sun block|spf)\b/, CO + ' > Skin Care > Sunscreen'],
  [/\b(face wash|facewash|cleanser|face scrub|facial cleanser)\b/, CO + ' > Skin Care > Facial Cleansers'],
  [/\b(serum|moisturi[sz]er|face cream|night cream|day cream|face mask|sheet mask|toner|whitening cream|brightening|anti.?aging|eye cream|skin care|skincare|lotion)\b/, CO + ' > Skin Care'],
  [/\b(shampoo|conditioner|hair oil|hair mask|hair serum|hair color|hair dye|hair spray|hair treatment)\b/, P + ' > Hair Care'],
  [/\b(hair dryer|straightener|curling iron|hair curler|hair crimper|hair trimmer|hair clipper|trimmer|shaver|epilator)\b/, P + ' > Hair Care > Hair Styling Tools'],
  [/\b(toothpaste|toothbrush|mouthwash|teeth whitening)\b/, P + ' > Oral Care'],
  [/\b(soap|body wash|shower gel|body scrub|body lotion|body butter|hand wash)\b/, CO + ' > Bath & Body'],
  [/\b(massager|massage gun|massage)\b/, P + ' > Massage & Relaxation'],
  [/\b(thermometer|blood pressure|glucometer|pulse oximeter|nebuli[sz]er)\b/, H + ' > Health Care > Biometric Monitors'],
  [/\b(knee|ankle|wrist|back|waist|elbow) (support|brace|belt)|posture corrector\b/, H + ' > Health Care'],
  [/\b(vitamin|supplement|capsules|protein powder)\b/, H + ' > Health Care > Fitness & Nutrition > Vitamins & Supplements'],

  [/\b(iphone|samsung|galaxy|redmi|xiaomi|huawei|oppo|vivo|realme|infinix|tecno)\b.*\b(case|cover|pouch)\b|\b(phone case|mobile case|phone cover|mobile cover)\b/, E + ' > Communications > Telephony > Mobile Phone Accessories > Mobile Phone Cases'],
  [/\b(screen protector|tempered glass)\b/, E + ' > Communications > Telephony > Mobile Phone Accessories'],
  [/\b(power ?bank)\b/, EC + ' > Power'],
  [/\b(earbuds|earphones|earphone|airpods|headphones|headset|handsfree|hands.?free|neckband)\b/, E + ' > Audio > Audio Components > Headphones & Headsets'],
  [/\b(bluetooth speaker|speaker|soundbar|sound bar)\b/, E + ' > Audio > Audio Components > Speakers'],
  [/\b(microphone|wireless mic|lavalier)\b/, E + ' > Audio > Audio Components > Microphones'],
  [/\b(charger|charging cable|usb cable|data cable|type.?c cable|lightning cable|adapter|adaptor)\b/, EC + ' > Power'],
  [/\b(smart ?watch|smartwatch|fitness band|smart band)\b/, E + ' > Electronics Accessories'],
  [/\b(cctv|security camera|wifi camera|ip camera|dash cam|action camera|camera)\b/, 'Cameras & Optics > Cameras'],
  [/\b(led (bulb|light|strip|lamp)|bulb|night light|lamp|chandelier|string lights|fairy lights|ring light)\b/, HG + ' > Lighting'],
  [/\b(fan|air cooler|heater|humidifier|air purifier|steam iron|garment steamer|vacuum cleaner)\b/, HG + ' > Household Appliances'],

  [/\b(pajama|pyjama|nightwear|night suit|nightgown|sleepwear|robe|loungewear)\b/, C + ' > Sleepwear & Loungewear'],
  [/\b(wrist ?watch|watch|watches)\b/, J + ' > Watches'],
  [/\b(tracksuit|track suit|hoodie|sweatshirt|sweater|cardigan|fleece|jacket|coat|blazer|waistcoat|poncho|shawl|jumper)\b/, C + ' > Outerwear'],
  [/\b(t-?shirt|tee|shirt|kurta|kameez|top|blouse|polo)\b/, C + ' > Shirts & Tops'],
  [/\b(trouser|trousers|jeans|pants|pant|shorts|leggings|jogger|palazzo|capri|cargo)\b/, C + ' > Pants'],
  [/\b(dress|gown|frock|abaya|maxi|jumpsuit|romper)\b/, C + ' > Dresses'],
  [/\b(bra|panty|panties|lingerie|underwear|brief|boxer|shapewear|vest|singlet|undershirt)\b/, C + ' > Underwear & Socks'],
  [/\b(socks|sock|stockings|tights)\b/, C + ' > Underwear & Socks'],
  [/\b(scarf|hijab|stole|dupatta|muffler|shawl)\b/, A + ' > Clothing Accessories'],
  [/\b(cap|hat|beanie|balaclava)\b/, A + ' > Clothing Accessories > Hats'],
  [/\b(gloves|mittens)\b/, A + ' > Clothing Accessories > Gloves & Mittens'],
  [/\b(belt|suspender|tie|bow tie|cufflink)\b/, A + ' > Clothing Accessories'],
  [/\b(earrings?|necklace|pendant|bracelet|bangle|ring|anklet|jewelry|jewellery|brooch|choker|chain)\b/, J],
  [/\b(sunglasses|glasses|spectacles|eyewear)\b/, A + ' > Clothing Accessories > Sunglasses'],
  [/\b(handbag|purse|tote|clutch|crossbody|shoulder bag|satchel)\b/, A + ' > Handbags, Wallets & Cases > Handbags'],
  [/\b(wallet|card holder|cardholder)\b/, A + ' > Handbags, Wallets & Cases > Wallets & Money Clips'],
  [/\b(backpack|school bag|laptop bag|duffel|luggage|suitcase|trolley bag|travel bag)\b/, 'Luggage & Bags'],
  [/\b(shoes|sneakers|sandals|slippers|boots|heels|loafers|flip flops|chappal|khussa|joggers|footwear)\b/, 'Apparel & Accessories > Shoes'],

  [/\b(wall (art|decor|decoration|sticker|stickers|painting|hanging|clock)|canvas|calligraphy|wallpaper|photo frame|frames?|poster)\b/, HG + ' > Decor'],
  [/\b(cushion|pillow|bed ?sheet|bedsheet|comforter|blanket|quilt|curtain|rug|carpet|foot mat|towel|mattress)\b/, HG + ' > Linens & Bedding'],
  [/\b(lunch box|water bottle|tumbler|flask|thermos|mug|knife|cutlery|spoon|spatula|plate|bowl|kettle|chopper|grater|peeler|blender|cooker|colander|strainer|juicer|cookware|frying pan)\b/, KD],
  [/\b(organizer|organiser|storage rack|storage box|shelf|hanger|basket|drawer|container)\b/, HG + ' > Household Supplies > Storage & Organization'],
  [/\b(cleaning|cleaner|mop|broom|brush|duster|sponge|detergent|dustbin|trash)\b/, HG + ' > Household Supplies'],
  [/\b(toy|toys|doll|puzzle|lego|building blocks|rc car|remote control car|stuffed|plush|teddy)\b/, 'Toys & Games > Toys'],
  [/\b(baby|infant|newborn|diaper|nappy|stroller|pacifier|toddler)\b/, 'Baby & Toddler'],
  [/\b(pencil|notebook|diary|stationery|eraser|sharpener|file folder|stapler|sticky notes)\b/, 'Office Supplies'],
  [/\b(car|vehicle|motorcycle|dashboard|steering|seat cover|windshield|tyre|tire|bumper|headlight|turn signal)\b/, 'Vehicles & Parts > Vehicle Parts & Accessories'],
  [/\b(screwdriver|drill|pliers|wrench|hammer|spanner|soldering|multimeter|voltage tester|tape measure|toolbox|power tool)\b/, 'Hardware > Tools'],
  [/\b(paint|spray paint|primer paint|adhesive|glue|sealant|tape)\b/, 'Hardware'],
  [/\b(dumbbell|yoga|gym|fitness|exercise|resistance band|skipping rope|sports|football|cricket|badminton|treadmill)\b/, 'Sporting Goods'],
  [/\b(camping|hiking|tent|sleeping bag|fishing|outdoor)\b/, 'Sporting Goods > Outdoor Recreation'],
  [/\b(pet|dog|cat|puppy|kitten|aquarium|fish tank|bird cage|collar|leash)\b/, 'Animals & Pet Supplies > Pet Supplies'],
  [/\b(prayer mat|janamaz|tasbeeh|tasbih|quran|islamic|hijab|ramadan|eid)\b/, 'Religious & Ceremonial'],
  [/\b(party|balloon|birthday decoration|candle)\b/, 'Arts & Entertainment > Party & Celebration'],
];

// Broad fallback: the ancestor that is true for every item in the store category. These are flagged for review.
export const BROAD = {
  'Home & Living': HG, 'Home': HG, 'Home Decor': HG + ' > Decor', 'Kitchen & Dining': KD, 'Furniture': 'Furniture', 'Home Appliances': HG + ' > Household Appliances', 'Bedding & Linen': HG + ' > Linens & Bedding', 'Cleaning & Organization': HG + ' > Household Supplies', 'Plumbing Fixtures': HG, 'Baking and Cooking': KD, 'Seasonal Items': HG + ' > Decor > Seasonal & Holiday Decorations',
  'Fashion & Apparel': A, "Women's Fashion": A, "Men's Fashion": A, 'Apparel & Clothing': C, 'Bags & Handbags': 'Luggage & Bags',
  'Health & Beauty': H, 'Personal Care & Beauty': H, 'Beauty & Cosmetics': CO, 'Personal Care': P, 'Health & Wellness': H + ' > Health Care', 'Skincare': CO + ' > Skin Care', 'Haircare': P + ' > Hair Care', 'Perfume & Fragrances': CO + ' > Perfume & Cologne', 'Grooming Products': P, 'Safety & Care': H,
  'Electronics & Appliances': E, 'Smart Gadgets': E, 'Gadgets': E, 'Airpods & Headsets': E + ' > Audio > Audio Components > Headphones & Headsets', 'Smart Watches': A + ' > Jewelry > Watches', 'Mobile & Accessories': E + ' > Communications > Telephony > Mobile Phone Accessories', 'Cameras & Photography': 'Cameras & Optics', 'Audio & Entertainment': E + ' > Audio',
  'Automotive': 'Vehicles & Parts', 'Car Accessories': 'Vehicles & Parts > Vehicle Parts & Accessories', 'Motorbike Accessories': 'Vehicles & Parts > Vehicle Parts & Accessories',
  'Tools & DIY': 'Hardware', 'Paint & Renovation': 'Hardware', 'Oils & Lubricants': 'Vehicles & Parts > Vehicle Parts & Accessories', 'Chemicals & Raw Materials': 'Business & Industrial',
  'Books & Stationery': 'Office Supplies', 'Events & Gifting': 'Arts & Entertainment > Party & Celebration', 'Personalized Gifts': 'Arts & Entertainment > Party & Celebration',
  'Toys & Games': 'Toys & Games', 'Kids & Gaming': 'Toys & Games', 'Dolls & Action Figures': 'Toys & Games > Toys', 'Outdoor & Sports Toys': 'Toys & Games > Outdoor Play Equipment',
  'Kids Accessories': 'Baby & Toddler', 'Baby & Kids Accessories': 'Baby & Toddler', 'Kids & Baby Wear': 'Baby & Toddler',
  'Pets & Animals': 'Animals & Pet Supplies', 'Pet Toys & Beds': 'Animals & Pet Supplies > Pet Supplies',
  'Islamic & Cultural': 'Religious & Ceremonial', 'Islamic Essentials': 'Religious & Ceremonial',
  'Groceries': 'Food, Beverages & Tobacco', 'Packaging Material': 'Business & Industrial',
  'Travel & Outdoor': 'Sporting Goods', 'Travel Accessories': 'Luggage & Bags', 'Backpacks & Duffel Bags': 'Luggage & Bags', 'Fitness Gear': 'Sporting Goods > Exercise & Fitness', 'Educational & Creative': 'Toys & Games',
};

// A title rule only applies when its taxonomy branch fits the item's own store category; otherwise the item keeps the broad parent
// (valid and true) and is listed for review. This stops words such as "gloves", "watch" or "tablet" from crossing store categories.
const FASHION = ['Apparel & Accessories', 'Luggage & Bags', 'Baby & Toddler', 'Toys & Games', 'Health & Beauty', 'Religious & Ceremonial', 'Arts & Entertainment'];
const ALLOW = {
  'Home & Living': ['Home & Garden', 'Furniture', 'Hardware', 'Office Supplies', 'Arts & Entertainment', 'Religious & Ceremonial', 'Animals & Pet Supplies', 'Toys & Games'],
  'Travel & Outdoor': ['Sporting Goods', 'Luggage & Bags', 'Home & Garden', 'Baby & Toddler', 'Toys & Games'],
  'Automotive': ['Vehicles & Parts', 'Hardware'],
  'Tools & DIY': ['Hardware', 'Vehicles & Parts', 'Office Supplies'],
  'Fashion & Apparel': FASHION, "Women's Fashion": FASHION, "Men's Fashion": FASHION, 'Apparel & Clothing': FASHION, 'Bags & Handbags': FASHION,
  'Kids Accessories': FASHION, 'Baby & Kids Accessories': FASHION, 'Kids & Baby Wear': FASHION, 'Events & Gifting': FASHION.concat(['Home & Garden']), 'Islamic & Cultural': FASHION.concat(['Home & Garden']), 'Islamic Essentials': FASHION.concat(['Home & Garden']),
  'Health & Beauty': ['Health & Beauty', 'Apparel & Accessories'], 'Personal Care & Beauty': ['Health & Beauty'], 'Beauty & Cosmetics': ['Health & Beauty'], 'Personal Care': ['Health & Beauty'], 'Health & Wellness': ['Health & Beauty'],
  'Electronics & Appliances': ['Electronics', 'Cameras & Optics', 'Home & Garden', 'Health & Beauty', 'Vehicles & Parts'], 'Smart Gadgets': ['Electronics', 'Cameras & Optics', 'Home & Garden', 'Health & Beauty', 'Vehicles & Parts', 'Apparel & Accessories'], 'Gadgets': ['Electronics', 'Cameras & Optics', 'Home & Garden', 'Health & Beauty', 'Vehicles & Parts'],
  'Smart Watches': ['Electronics', 'Apparel & Accessories'], 'Mobile & Accessories': ['Electronics'], 'Airpods & Headsets': ['Electronics'], 'Cameras & Photography': ['Electronics', 'Cameras & Optics'],
  'Video': ['Electronics', 'Cameras & Optics', 'Home & Garden'],
};
const OPEN = new Set(['Uncategorized', 'Home', 'Kitchen & Dining', 'Home Decor', 'Cleaning & Organization']);
function rootAllowed(root, top) {
  if (OPEN.has(top)) return ['Home & Garden', 'Hardware', 'Office Supplies', 'Arts & Entertainment', 'Health & Beauty', 'Electronics', 'Apparel & Accessories', 'Toys & Games', 'Baby & Toddler', 'Animals & Pet Supplies', 'Furniture', 'Vehicles & Parts', 'Sporting Goods', 'Luggage & Bags', 'Cameras & Optics'].includes(root);
  const base = BROAD[top]; const baseRoot = base ? base.split(' > ')[0] : null;
  return root === baseRoot || (ALLOW[top] || []).includes(root);
}

export function classify(title, topCategory, tax) {
  const t = String(title || '').toLowerCase();
  const accessory = /\b(rack|holder|strap|stand|organi[sz]er|storage|case|stencil|box|toy|toys|weight gainer|mass gainer|gloves|brush)\b/.test(t);
  for (const [re, p] of RULES) {
    if (!re.test(t)) continue;
    const id = tax.byPath.get(p); if (!id) continue;
    const root = p.split(' > ')[0];
    if (accessory && (root === 'Health & Beauty' || root === 'Apparel & Accessories') && !/Mobile Phone Cases/.test(p)) continue;
    if (!rootAllowed(root, topCategory)) continue;
    return { id, path: p, confidence: 'title-rule' };
  }
  const b = BROAD[topCategory];
  if (b && tax.byPath.get(b)) return { id: tax.byPath.get(b), path: b, confidence: 'broad' };
  return null;
}
