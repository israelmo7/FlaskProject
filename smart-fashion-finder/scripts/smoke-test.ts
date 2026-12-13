/**
 * Lightweight smoke tests for inventory matching + distance helpers.
 * Run: npx tsx scripts/smoke-test.ts
 */
import inventoryData from '../src/data/inventory.json';
import { haversineKm } from '../src/utils/distance';
import type { GarmentAnalysis, InventoryItem, Store } from '../src/types';

const stores = inventoryData.stores as Store[];
const inventory = inventoryData.inventory as InventoryItem[];
const user = inventoryData.userDefaultLocation;

let failed = 0;

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error('FAIL:', message);
    failed += 1;
  } else {
    console.log('PASS:', message);
  }
}

const analysis: GarmentAnalysis = {
  id: 't1',
  category: 'Pants',
  subcategory: 'Cargo Pants',
  color: 'Olive Green',
  pattern: 'Solid',
  fit: 'Relaxed',
  gender: 'Unisex',
  estimatedPriceMin: 150,
  estimatedPriceMax: 300,
  confidence: 0.9,
  boundingBoxes: [],
  source: 'upload',
};

const oliveCargos = inventory.filter(
  (i) => i.category === 'Pants' && i.color.includes('Olive'),
);
assert(oliveCargos.length >= 5, `expected >=5 olive cargo inventory rows, got ${oliveCargos.length}`);

const withStores = oliveCargos.map((item) => {
  const store = stores.find((s) => s.id === item.storeId)!;
  const distanceKm = haversineKm(user, {
    latitude: store.latitude,
    longitude: store.longitude,
  });
  return { item, store, distanceKm };
});

assert(
  withStores.every((m) => m.distanceKm >= 0 && m.distanceKm < 20),
  'all Haifa demo stores within 20km of default user location',
);

const within5 = withStores.filter((m) => m.distanceKm <= 5);
assert(within5.length >= 3, `expected >=3 matches within 5km, got ${within5.length}`);

const inStock = withStores.filter((m) => m.item.stockStatus === 'in_stock');
assert(inStock.length >= 1, 'at least one in-stock olive cargo match');

assert(analysis.category === 'Pants', 'analysis fixture category is Pants');

const boutiques = stores.filter((s) => s.isBoutique);
assert(boutiques.length >= 2, `expected >=2 boutiques, got ${boutiques.length}`);

const sizeM = oliveCargos.filter((i) =>
  (i.sizeStock || []).some((s) => s.size === 'M' && s.qty > 0),
);
assert(sizeM.length >= 1, 'at least one olive cargo with size M in stock');

const missingSizeXL = oliveCargos.filter(
  (i) => !(i.sizeStock || []).some((s) => s.size === 'XL' && s.qty > 0),
);
assert(missingSizeXL.length >= 1, 'some stores lack XL (size-gap demo)');

const withPhone = stores.filter((s) => Boolean(s.phone));
assert(withPhone.length >= 3, 'stores have phone numbers for pilot');

const withHours = stores.filter((s) => Array.isArray(s.hours) && s.hours.length > 0);
assert(withHours.length >= 3, 'stores have opening hours');

// Size / height fit helpers
import {
  heightScale,
  sizeFitScale,
  sizeRelativeToHeight,
} from '../src/constants/avatar';
import { extractIntent, colorMatches } from '../src/services/fashionChatIntent';

import {
  PERSONA_OPTIONS,
  categoryToSlot,
  garmentFitOnBody,
  normalizeAdultPersona,
  parseHeightInput,
  wardrobeItemSlot,
  wearPiece,
} from '../src/constants/avatar';
import { garmentHang, garmentFitTransform } from '../src/constants/garmentLayout';
import {
  CANONICAL_ANCHORS,
  overlayLayoutFor,
  SLOT_ANCHOR,
  SLOT_Z_INDEX,
  STANDARD_FIT,
} from '../src/constants/overlayAnchors';
import {
  OUTERWEAR_NECKLINE_MIN_Y,
  outerwearRulesFor,
  shouldUseOpenFrontOuter,
} from '../src/constants/outerwearAlignment';
import { outfitPresentationMode } from '../src/constants/outfitPresentation';
import type { OutfitPiece } from '../src/types';

// Standard Fit — גובה/מידה לא משנים סקייל ויזואלי
assert(heightScale(140, 'woman') === 1, 'standard fit: heightScale always 1');
assert(heightScale(190, 'man') === 1, 'standard fit: tall heightScale still 1');
assert(sizeFitScale('S') === 1 && sizeFitScale('XL') === 1, 'standard fit: sizeFitScale always 1');
assert(sizeRelativeToHeight('S', 178) === 1, 'standard fit: sizeRelativeToHeight always 1');
assert(garmentFitOnBody('L', 165) === 1, 'standard fit: garmentFitOnBody always 1');
assert(parseHeightInput('1.78', 'man') === 178, '1.78 meters parses to 178cm');
assert(parseHeightInput('178', 'man') === 178, '178 cm parses as 178');

// Adult personas only — ילד/נער מוסתרים מה־UI
assert(PERSONA_OPTIONS.length === 2, 'persona options: man + woman only');
assert(
  PERSONA_OPTIONS.every((p) => p.id === 'man' || p.id === 'woman'),
  'persona options ids are adult-only',
);
assert(normalizeAdultPersona('boy') === 'man', 'legacy boy → man');
assert(normalizeAdultPersona('teenGirl') === 'woman', 'legacy teenGirl → woman');
assert(normalizeAdultPersona('girl') === 'woman', 'legacy girl → woman');
assert(normalizeAdultPersona('man') === 'man', 'man stays man');

const hangL = garmentHang('L', 140, 'top');
const hangS = garmentHang('S', 178, 'top');
assert(hangL.scaleY === hangS.scaleY, 'standard fit: hang scaleY ignores size');
assert(hangL.translateY === hangS.translateY, 'standard fit: hang ignore size/height');

const fitS = garmentFitTransform('S', 170, 'top', { bodyScale: 1, y: 0, x: 0 });
const fitL = garmentFitTransform('L', 190, 'top', { bodyScale: 1, y: 0, x: 0 });
assert(fitL.scaleX === fitS.scaleX && fitL.scaleY === fitS.scaleY, 'standard fit: L == S visually');
assert(fitL.translateY === fitS.translateY, 'standard fit: no hem shift by size');
assert(fitS.zIndex === SLOT_Z_INDEX.top, 'anchor: top zIndex');
assert(fitS.anchor === 'shoulders', 'anchor: top → shoulders');

// Anchor Points — רשת 480×900 + מיפוי סלוטים
assert(STANDARD_FIT.width === 480 && STANDARD_FIT.height === 900, 'standard fit canvas 480×900');
assert(SLOT_ANCHOR.hat === 'head', 'anchor: hat → head');
assert(SLOT_ANCHOR.top === 'shoulders' && SLOT_ANCHOR.outer === 'shoulders', 'anchor: tops/outer → shoulders');
assert(SLOT_ANCHOR.bottom === 'hips', 'anchor: bottom → hips');
assert(SLOT_ANCHOR.shoes === 'feet', 'anchor: shoes → feet');
assert(
  SLOT_Z_INDEX.bottom < SLOT_Z_INDEX.top &&
    SLOT_Z_INDEX.top < SLOT_Z_INDEX.outer &&
    SLOT_Z_INDEX.outer < SLOT_Z_INDEX.hat,
  'anchor: zIndex bottom < top < outer < hat',
);
assert(CANONICAL_ANCHORS.hips.y > CANONICAL_ANCHORS.shoulders.y, 'anchor: hips below shoulders');

const bottomBaked = overlayLayoutFor('man', 'bottom', 'baked');
assert(bottomBaked.translateY < 0, 'anchor: bottoms shift up to cover boxers');
assert(bottomBaked.scaleY > 1, 'anchor: bottoms slightly enlarged for waist cover');
const outerBaked = overlayLayoutFor('man', 'outer', 'baked', {
  hasTopUnderOuter: true,
});
assert(outerBaked.translateY === 0, 'anchor: baked outer identity (Fitted Look on body)');
assert(outerBaked.scaleX === 1 && outerBaked.scaleY === 1, 'anchor: baked outer no scale');
const outerCut = overlayLayoutFor('man', 'outer', 'cutout', {
  hasTopUnderOuter: true,
});
assert(outerCut.translateY >= 0 && outerCut.translateY <= 0.02, 'anchor: adult outer cutout near Standard Fit grid');
assert(outerCut.scaleX >= 1 && outerCut.scaleX <= 1.08, 'anchor: outer cutout slight sleeve coverage scale');
assert(outerCut.scaleY >= 1 && outerCut.scaleY <= 1.03, 'anchor: outer cutout mild vertical scale');
const hatLayout = overlayLayoutFor('woman', 'hat', 'cutout');
assert(hatLayout.anchor === 'head' && hatLayout.zIndex === SLOT_Z_INDEX.hat, 'anchor: woman hat → head');

// Outerwear Alignment — baked = identity; open-front כבוי (Fitted Look עדיף)
const personas = ['man', 'woman', 'teenBoy', 'teenGirl', 'boy', 'girl'] as const;
for (const p of personas) {
  const baked = outerwearRulesFor(p, 'baked', true);
  assert(baked.translateY === 0, `outerwear baked identity Y ${p}`);
  assert(baked.scaleX === 1 && baked.scaleY === 1, `outerwear baked identity scale ${p}`);
  const cutout = outerwearRulesFor(p, 'cutout', true);
  const isKid = p === 'boy' || p === 'girl' || p === 'teenBoy' || p === 'teenGirl';
  if (isKid) {
    assert(cutout.translateY >= OUTERWEAR_NECKLINE_MIN_Y, `outerwear cutout neckline ${p}`);
  } else {
    assert(cutout.translateY >= 0 && cutout.translateY <= 0.02, `adult outerwear cutout near-grid ${p}`);
    assert(cutout.scaleX >= 1 && cutout.scaleX <= 1.08, `adult outerwear sleeve scale ${p}`);
    assert(cutout.preferOpenFrontCutout === true, `adult open-front preferred ${p}`);
  }
  const layout = overlayLayoutFor(p, 'outer', 'cutout', { hasTopUnderOuter: true });
  assert(layout.translateY >= cutout.translateY - 0.001, `outerwear layout uses rules ${p}`);
}
assert(shouldUseOpenFrontOuter('p-bomber', true), 'open-front when top under bomber');
assert(!shouldUseOpenFrontOuter('p-bomber', false), 'open-front off without top');
assert(shouldUseOpenFrontOuter('p-coat', true), 'open-front when top under coat');
assert(!shouldUseOpenFrontOuter('p-jeans', true), 'open-front only for outerwear ids');
const boyOuter = outerwearRulesFor('boy', 'cutout', true);
const manOuter = outerwearRulesFor('man', 'cutout', true);
assert(boyOuter.scaleX >= 1.02, 'kids outerwear wider sleeve coverage');
assert(manOuter.scaleX >= 1, 'adult outerwear at least identity sleeve scale');

// Fitted Look key coverage — parse avatarAssets.ts (avoid require() of PNGs in Node)
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __smokeDir = dirname(fileURLToPath(import.meta.url));

const CATALOG_IDS = [
  'p-tshirt',
  'p-hoodie',
  'p-oxford',
  'p-turtleneck',
  'p-polo',
  'p-linen',
  'p-jeans',
  'p-shorts',
  'p-cargo',
  'p-sport',
  'p-chinos',
  'p-swim',
  'p-denim-jkt',
  'p-leather',
  'p-bomber',
  'p-dress',
  'p-sneakers',
  'p-boots',
  'p-hat',
  'p-underwear',
  'p-socks',
  'p-tshirt-white',
  'p-tshirt-navy',
  'p-hoodie-black',
  'p-tee-stripe',
  'p-cardigan',
  'p-jeans-black',
  'p-jeans-light',
  'p-joggers',
  'p-suit',
  'p-blazer',
  'p-coat',
  'p-skirt',
  'p-cap',
  'p-sandals',
  'p-tank',
  'p-heels',
  'p-flipflops',
  'p-boxers',
  'p-bra',
  'p-beanie',
  'p-glasses',
] as const;

const avatarAssetsSrc = readFileSync(
  join(process.cwd(), 'src/constants/avatarAssets.ts'),
  'utf8',
);
const manBlock = avatarAssetsSrc.slice(
  avatarAssetsSrc.indexOf('export const FITTED_LOOKS_MAN'),
  avatarAssetsSrc.indexOf('export const FITTED_LOOKS_WOMAN'),
);
const womanBlock = avatarAssetsSrc.slice(
  avatarAssetsSrc.indexOf('export const FITTED_LOOKS_WOMAN'),
  avatarAssetsSrc.indexOf('export const WOMAN_OWNED_FITTED_IDS'),
);
for (const id of CATALOG_IDS) {
  if (id === 'p-dress') continue; // dress is woman-owned; man uses skirt alias / woman asset
  const inMan = manBlock.includes(`'${id}'`);
  assert(inMan, `man Fitted Look key for ${id}`);
}
// אישה: כיסוי Fitted לכל מזהי הקטלוג (בלי גוף גבר) — מונע העלמת בגדים
for (const id of CATALOG_IDS) {
  assert(womanBlock.includes(`'${id}'`), `woman owned Fitted Look ${id}`);
}
assert(
  !womanBlock.includes("fit/man/"),
  'woman Fitted Looks must not reference man body PNGs',
);
assert(
  avatarAssetsSrc.includes("FITTED_COMBOS_WOMAN") &&
    avatarAssetsSrc.includes("combo-hoodie-jeans.png") &&
    avatarAssetsSrc.includes("combo-tshirt-jeans-leather.png"),
  'woman combos/triples cover multi-layer looks',
);
assert(
  avatarAssetsSrc.includes(
    'תמיד חזית מצוירת / companions — גם כשאין turn frames',
  ),
  'yaw≠0 keeps front fitted look (no vanish on rotate)',
);
assert(
  avatarAssetsSrc.includes("'woman|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'man|p-oxford|p-chinos'") &&
    avatarAssetsSrc.includes("'woman|p-hoodie|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-dress'"),
  'painted turn frames wired for main man+woman combos',
);
assert(
  avatarAssetsSrc.includes("'man|p-bomber|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-bomber|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'man|p-denim-jkt|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-denim-jkt|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'man|p-leather|p-tshirt|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-leather|p-tshirt|p-jeans'"),
  'painted turn frames wired for outerwear triples man+woman',
);
assert(
  avatarAssetsSrc.includes("'man|p-turtleneck|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-turtleneck|p-jeans'"),
  'painted turn frames wired for turtleneck+jeans man+woman',
);
assert(
  avatarAssetsSrc.includes("'man|p-polo|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-polo|p-jeans'") &&
    avatarAssetsSrc.includes("'man|p-linen|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-linen|p-jeans'") &&
    avatarAssetsSrc.includes("'man|p-blazer|p-oxford|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-blazer|p-oxford|p-jeans'") &&
    avatarAssetsSrc.includes("'woman|p-oxford|p-chinos'") &&
    avatarAssetsSrc.includes("'man|p-blazer|p-oxford|p-chinos'") &&
    avatarAssetsSrc.includes("'man|p-tshirt|p-cargo'") &&
    avatarAssetsSrc.includes("'man|p-coat'"),
  'painted turn frames wired for polo/linen/blazer/chinos/cargo/coat',
);
assert(
  avatarAssetsSrc.includes("fit/man/p-blazer.png") &&
    avatarAssetsSrc.includes("fit/woman/p-skirt.png") &&
    avatarAssetsSrc.includes("fit/man/p-tshirt-white.png") &&
    avatarAssetsSrc.includes("fit/man/p-jeans-black.png") &&
    avatarAssetsSrc.includes("cutouts/blazer.png") &&
    avatarAssetsSrc.includes("cutouts/woman/skirt.png") &&
    !avatarAssetsSrc.includes("'p-blazer': 'p-denim-jkt'") &&
    !avatarAssetsSrc.includes("'p-skirt': 'p-dress'"),
  'dedicated blazer/skirt/color PNGs (no denim/dress aliases)',
);
assert(
  avatarAssetsSrc.includes('GARMENT_LAYER_IMAGES_WOMAN') &&
    avatarAssetsSrc.includes("cutouts/woman/tshirt.png") &&
    avatarAssetsSrc.includes("cutouts/woman/bomber-open.png"),
  'woman-specific cutouts wired separately from man alignment',
);
assert(
  avatarAssetsSrc.includes('FITTED_COMBOS_SHOELESS') &&
    avatarAssetsSrc.includes('FITTED_COMBOS_SHOELESS_WOMAN') &&
    avatarAssetsSrc.includes('wantsShoeSwap'),
  'shoeless painted looks enable clean footwear overlay swap',
);
assert(
  avatarAssetsSrc.includes('FITTED_SHOE_COMBOS') &&
    avatarAssetsSrc.includes('FITTED_SHOE_COMBOS_WOMAN') &&
    avatarAssetsSrc.includes('isPaintedDefaultShoe') &&
    avatarAssetsSrc.includes("combo-tshirt-jeans-heels.png") &&
    avatarAssetsSrc.includes("combo-tshirt-jeans-boots.png") &&
    avatarAssetsSrc.includes("combo-tshirt-shorts.png") &&
    avatarAssetsSrc.includes(
      "'p-tshirt-white|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans.png')",
    ) &&
    avatarAssetsSrc.includes('אף פעם לא מדביקים cutout נעליים צף'),
  'painted sneaker/heel/boot/shorts combos; no floating shoe cutouts',
);
assert(
  existsSync(
    join(__smokeDir, '../assets/images/fit/man/combo-polo-jeans.png'),
  ) &&
    existsSync(
      join(__smokeDir, '../assets/images/fit/woman/combo-tshirt-jeans.png'),
    ) &&
    existsSync(
      join(
        __smokeDir,
        '../assets/images/fit/woman/combo-tshirt-jeans-heels.png',
      ),
    ) &&
    existsSync(
      join(__smokeDir, '../assets/images/fit/man/combo-tshirt-jeans-boots.png'),
    ),
  'painted shod combo PNGs on disk (sneakers/heels/boots)',
);
assert(
  existsSync(
    join(__smokeDir, '../assets/images/layers/cutouts/woman/tshirt.png'),
  ) &&
    existsSync(
      join(
        __smokeDir,
        '../assets/images/fit/shoeless/woman/combo-tshirt-jeans.png',
      ),
    ) &&
    existsSync(
      join(__smokeDir, '../assets/images/fit/turn/man_polo_jeans_90.png'),
    ) &&
    existsSync(
      join(
        __smokeDir,
        '../assets/images/fit/turn/woman_blazer_oxford_jeans_180.png',
      ),
    ),
  'woman cutouts + shoeless + polo/blazer turn PNGs on disk',
);
assert(
  avatarAssetsSrc.includes('בלי לקרוס ל־alias') &&
    avatarAssetsSrc.includes("'p-blazer'") &&
    avatarAssetsSrc.includes('catalogAliasTarget') &&
    !/for \(const k of aliasKeys\) \{\s*if \(pieceId\.includes\(k\)\) return CATALOG_ALIASES\[k\];/m.test(
      avatarAssetsSrc,
    ),
  'catalogIdFromPieceId keeps real ids (blazer not collapsed to denim)',
);

const shirtA: OutfitPiece = {
  id: 'p-tshirt-M',
  label: 'טי א',
  category: 'Shirts',
  subcategory: 'טי שירט',
  color: 'Black',
  size: 'M',
  slot: categoryToSlot('Shirts'),
};
const shirtB: OutfitPiece = {
  id: 'p-hoodie-L',
  label: 'קפוצ׳ון',
  category: 'Shirts',
  subcategory: 'אוברסייז',
  color: 'Beige',
  size: 'L',
  slot: categoryToSlot('Shirts'),
};
const jeans: OutfitPiece = {
  id: 'p-jeans-M',
  label: 'ג׳ינס',
  category: 'Pants',
  subcategory: 'ג׳ינס',
  color: 'Blue',
  size: 'M',
  slot: categoryToSlot('Pants'),
};
const jeans2: OutfitPiece = {
  id: 'p-jeans-black-M',
  label: 'ג׳ינס שחור',
  category: 'Pants',
  subcategory: 'ג׳ינס',
  color: 'Black',
  size: 'M',
  slot: categoryToSlot('Pants'),
};
let outfit = wearPiece({}, shirtA);
outfit = wearPiece(outfit, jeans);
assert(Boolean(outfit.top && outfit.bottom), 'shirt + jeans both stay');
outfit = wearPiece(outfit, shirtB);
assert(outfit.top?.id === shirtB.id && outfit.bottom?.id === jeans.id, 'new shirt replaces old; jeans stay');
outfit = wearPiece(outfit, jeans2);
assert(outfit.bottom?.id === jeans2.id && outfit.top?.id === shirtB.id, 'new jeans replace old; shirt stays');

const outer: OutfitPiece = {
  id: 'p-bomber-M',
  label: 'בומבר',
  category: 'Outerwear',
  subcategory: 'ג׳קט',
  color: 'Black',
  size: 'M',
  slot: categoryToSlot('Outerwear'),
};
outfit = wearPiece(outfit, outer);
assert(
  Boolean(outfit.top && outfit.bottom && outfit.outer),
  'A1 wearPiece: top+bottom+outer all stay',
);

assert(wardrobeItemSlot({ id: 'p-bra', category: 'Underwear' }) === 'top', 'bra → top slot');
assert(wardrobeItemSlot({ id: 'p-glasses', category: 'Accessories' }) === 'glasses', 'glasses slot');
assert(wardrobeItemSlot({ id: 'p-boxers', category: 'Underwear' }) === 'bottom', 'boxers → bottom');
const glasses: OutfitPiece = {
  id: 'p-glasses-One Size',
  label: 'משקפיים',
  category: 'Accessories',
  subcategory: 'משקפיים',
  color: 'Black',
  size: 'One Size',
  slot: 'glasses',
};
const withGlasses = wearPiece(outfit, glasses);
assert(Boolean(withGlasses.glasses && withGlasses.outer), 'glasses stack with outerwear');
const boxers: OutfitPiece = {
  id: 'p-boxers-M',
  label: 'בוקסרים',
  category: 'Underwear',
  subcategory: 'בוקסר',
  color: 'Black',
  size: 'M',
  slot: 'bottom',
};
const boxersLook = wearPiece(withGlasses, boxers);
assert(
  boxersLook.bottom?.id === boxers.id && Boolean(boxersLook.glasses) && !boxersLook.top,
  'boxers clear clothes but keep glasses',
);

// Presentation — Fitted Look / Combo קודם כדי שהמעיל ישב על הגוף
const comboKeys = new Set([
  'p-tshirt|p-jeans',
  'p-hoodie|p-jeans',
  'p-bomber|p-jeans',
  'p-tshirt|p-cargo',
  'p-oxford|p-chinos',
]);
const hasCombo = (a: string, b: string) => comboKeys.has(`${a}|${b}`);
assert(
  outfitPresentationMode(
    { topId: 'p-tshirt', bottomId: 'p-jeans', outerId: null, dressId: null },
    hasCombo,
  ) === 'combo',
  'A1: top+bottom with combo → combo',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-hoodie',
      bottomId: 'p-jeans',
      outerId: 'p-bomber',
      dressId: null,
    },
    hasCombo,
  ) === 'combo',
  'P0A: top|bottom combo + outer → combo hero + open-front jacket',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-tshirt',
      bottomId: 'p-jeans',
      outerId: 'p-bomber',
      dressId: null,
    },
    hasCombo,
  ) === 'combo',
  'P0A: tee|jeans + bomber → combo + open-front',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-polo',
      bottomId: 'p-shorts',
      outerId: null,
      dressId: null,
    },
    hasCombo,
  ) === 'overlay',
  'A1: top+bottom without combo → overlay',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-oxford',
      bottomId: 'p-chinos',
      outerId: null,
      dressId: null,
    },
    hasCombo,
  ) === 'combo',
  'P0A+: oxford+chinos → painted combo (no erase)',
);
assert(
  outfitPresentationMode(
    {
      topId: null,
      bottomId: 'p-jeans',
      outerId: 'p-bomber',
      dressId: null,
    },
    hasCombo,
  ) === 'combo',
  'A1: outer+bottom with combo (no top) → combo',
);
assert(
  outfitPresentationMode(
    {
      topId: null,
      bottomId: null,
      outerId: 'p-bomber',
      dressId: null,
    },
    hasCombo,
  ) === 'outer-priority',
  'A1: outer alone → outer-priority Fitted Look',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-polo',
      bottomId: 'p-shorts',
      outerId: 'p-leather',
      dressId: null,
    },
    hasCombo,
  ) === 'overlay',
  'P0A: outer without combo + other layers → overlay (all layers visible)',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-oxford',
      bottomId: 'p-chinos',
      outerId: 'p-denim-jkt',
      dressId: null,
    },
    hasCombo,
  ) === 'combo',
  'P0A+: oxford+chinos+denim → combo path (triple painted)',
);

assert(
  outfitPresentationMode(
    {
      topId: 'p-tshirt',
      bottomId: null,
      outerId: 'p-bomber',
      dressId: null,
    },
    hasCombo,
  ) === 'overlay',
  'P0A: outer+top only → overlay open-front',
);
assert(
  outfitPresentationMode(
    {
      topId: 'p-tshirt',
      bottomId: 'p-underwear',
      outerId: null,
      dressId: null,
    },
    hasCombo,
  ) === 'single',
  'A1: top only (underwear bottom) → single',
);

// Vision catalog ranking (server module — zero-click visual search)
import {
  mockAttributesFromImage,
  rankCatalogMatches,
  scoreProduct,
} from '../server/vision-match.mjs';

const visionAttrs = mockAttributesFromImage('abc123bomber', {
  category: 'Outerwear',
  color: 'Black',
});
assert(visionAttrs.category === 'Outerwear', 'vision mock hint → Outerwear');
const visionMatches = rankCatalogMatches(visionAttrs, { minCount: 3, limit: 8 });
assert(visionMatches.length >= 3, `vision matches >=3, got ${visionMatches.length}`);
assert(
  visionMatches.every((m, i, arr) => i === 0 || arr[i - 1].score >= m.score),
  'vision matches sorted by score desc',
);
const bomberRow = visionMatches.find((m) => m.productId === 'p-bomber');
assert(Boolean(bomberRow), 'vision ranks p-bomber for black outerwear');
assert(
  scoreProduct(
    {
      id: 'p-bomber',
      title: 'בומבר',
      category: 'Outerwear',
      color: 'Black',
      subcategory: 'בומבר',
      fit: 'Regular',
    },
    visionAttrs,
  ) >= 0.7,
  'bomber scores high vs black outerwear attrs',
);

// Phase D search intent — שפה חופשית
const buttonDown = extractIntent('חולצה לבנה מכופתרת');
assert(buttonDown.category === 'Shirts', 'chat: מכופתרת → Shirts');
assert(buttonDown.color === 'White', 'chat: מכופתרת → White');
assert(
  buttonDown.subcategoryHint === 'אוקספורד',
  'chat: מכופתרת → hint אוקספורד',
);
const coatIntent = extractIntent('מעיל חורף שחור');
assert(coatIntent.category === 'Outerwear', 'chat: מעיל → Outerwear');
assert(coatIntent.color === 'Black', 'chat: מעיל → Black');
assert(coatIntent.subcategoryHint === 'מעיל', 'chat: מעיל → subcategory hint');
assert(coatIntent.occasion === 'winter', 'chat: חורף → winter');

const blackShirtIntent = extractIntent('חולצה שחורה עד 150');
assert(blackShirtIntent.category === 'Shirts', 'chat intent category Shirts');
assert(blackShirtIntent.color === 'Black', 'chat intent color Black');
assert(blackShirtIntent.maxPrice === 150, 'chat intent maxPrice 150');

const jeansIntent = extractIntent('ג׳ינס כחול');
assert(jeansIntent.category === 'Pants', 'chat intent jeans → Pants');
assert(jeansIntent.color === 'Blue', 'chat intent jeans color Blue');

assert(colorMatches('Black', 'Black'), 'exact black matches');
assert(!colorMatches('Charcoal', 'Black'), 'charcoal is not black');
assert(!colorMatches('Beige', 'Black'), 'beige is not black');
assert(colorMatches('Blue', 'Blue'), 'exact blue matches');
assert(!colorMatches('Light Wash', 'Blue'), 'light wash is not blue');

// סימולציית match קשיח (בלי טעינת תמונות מהקטלוג)
const demoCatalog = [
  { id: 'p-tshirt', category: 'Shirts', color: 'Black', price: 89 },
  { id: 'p-hoodie', category: 'Shirts', color: 'Beige', price: 179 },
  { id: 'p-bomber', category: 'Outerwear', color: 'Black', price: 299 },
  { id: 'p-jeans', category: 'Pants', color: 'Blue', price: 219 },
  { id: 'p-shorts', category: 'Pants', color: 'Light Wash', price: 159 },
];
const hardMatch = demoCatalog.filter(
  (p) =>
    (!blackShirtIntent.category || p.category === blackShirtIntent.category) &&
    (!blackShirtIntent.color || colorMatches(p.color, blackShirtIntent.color)) &&
    (typeof blackShirtIntent.maxPrice !== 'number' ||
      p.price <= blackShirtIntent.maxPrice),
);
assert(hardMatch.length === 1 && hardMatch[0].id === 'p-tshirt', 'hard match only black shirt');

const jeansHard = demoCatalog.filter(
  (p) =>
    (!jeansIntent.category || p.category === jeansIntent.category) &&
    (!jeansIntent.color || colorMatches(p.color, jeansIntent.color)),
);
assert(jeansHard.length === 1 && jeansHard[0].id === 'p-jeans', 'hard match only blue jeans');

// P0C — מלאי דטרמיניסטי (בלי לטעון תמונות מהקטלוג)
import {
  productStockSummary,
  sizeAvailability,
  isSizeSelectable,
} from '../src/utils/catalogStock';
import { stockLabel } from '../src/utils/stock';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const catalogSrc = readFileSync(
  join(__dirname, '../src/data/catalog.ts'),
  'utf8',
);
const productIds = [...catalogSrc.matchAll(/^\s*id:\s*'([^']+)'/gm)].map(
  (m) => m[1],
);
assert(productIds.length >= 20, `catalog declares products, got ${productIds.length}`);
const productBlocks = catalogSrc.split(/\n\s*\{\s*\n/).slice(1);
const missingBrandId: string[] = [];
for (const block of productBlocks) {
  const id = (block.match(/id:\s*'([^']+)'/) || [])[1];
  if (!id || !id.startsWith('p-')) continue;
  const body = block.slice(0, 600);
  if (!/brandId:/.test(body)) missingBrandId.push(id);
}
assert(
  missingBrandId.length === 0,
  `every product has brandId (missing: ${missingBrandId.join(',') || 'none'})`,
);

const stockSample = productStockSummary('p-tshirt');
assert(
  stockSample.sizes.length >= 3,
  `p-tshirt has size rows, got ${stockSample.sizes.length}`,
);
assert(
  ['in_stock', 'low_stock', 'out_of_stock'].includes(stockSample.status),
  `rollup status valid: ${stockSample.status}`,
);
assert(
  stockSample.sizes.every((s) =>
    ['in_stock', 'low_stock', 'out_of_stock'].includes(s.status),
  ),
  'each size has stock status',
);
assert(
  stockLabel('in_stock') === 'יש' &&
    stockLabel('low_stock') === 'מלאי נמוך' &&
    stockLabel('out_of_stock') === 'אזל',
  'Hebrew stock labels: יש / מלאי נמוך / אזל',
);

const allHaveSizes = productIds
  .filter((id) => id.startsWith('p-'))
  .every((id) => productStockSummary(id).sizes.length > 0);
assert(allHaveSizes, 'every catalog product id has size+stock summary');

const mRow = sizeAvailability('p-tshirt', 'M');
assert(Boolean(mRow), 'sizeAvailability returns M for tshirt');
if (mRow && mRow.qty > 0) {
  assert(isSizeSelectable('p-tshirt', 'M'), 'selectable when qty > 0');
}

// דטרמיניזם — אותן קריאות מחזירות אותו מלאי
const a = productStockSummary('p-bomber');
const b = productStockSummary('p-bomber');
assert(
  JSON.stringify(a.sizes) === JSON.stringify(b.sizes) && a.status === b.status,
  'catalog stock is deterministic',
);

// fashionChat stock-enriched reply (בלי תמונות — ייבוא דינמי עם mock דל)
assert(
  catalogSrc.includes("brandId: 'atelier'"),
  'Atelier leather jacket has exact brandId',
);

// מלאי מיושר לקטלוג — חולצות שחורות למעבר מחנות/צ׳אט
const blackShirts = inventory.filter(
  (i) => i.category === 'Shirts' && /black/i.test(i.color),
);
assert(blackShirts.length >= 3, `black shirts in inventory for store handoff, got ${blackShirts.length}`);
const blueJeans = inventory.filter(
  (i) => i.category === 'Pants' && /blue/i.test(i.color),
);
assert(blueJeans.length >= 1, `blue jeans inventory rows, got ${blueJeans.length}`);

// Intent polish — plurals, sneakers≠winter, white shoes
const whiteShoes = extractIntent('נעליים לבנות');
assert(whiteShoes.category === 'Shoes', 'נעליים לבנות → Shoes');
assert(whiteShoes.color === 'White', 'נעליים לבנות → White');
const sneakersIntent = extractIntent('סניקרס');
assert(sneakersIntent.occasion !== 'winter', 'סניקרס is not winter (no /קר/ false positive)');
assert(sneakersIntent.category === 'Shoes', 'סניקרס → Shoes');
const dressesPlural = extractIntent('שמלות שחורות');
assert(dressesPlural.category === 'Dresses', 'שמלות → Dresses');
assert(dressesPlural.color === 'Black', 'שחורות → Black');

// Product family + color-correct images (parse catalog source — no PNG require)
assert(
  catalogSrc.includes("familyId: 'zara:hoodie'") &&
    catalogSrc.includes("familyId: 'adidas:hoodie'") &&
    catalogSrc.includes("familyId: 'nike:hoodie'"),
  'hoodie families exist per brand (Zara/Adidas/Nike)',
);
assert(
  catalogSrc.includes('product-hoodie-black.png') &&
    catalogSrc.includes('product-hoodie-beige.png'),
  'hoodie black/beige use distinct image files',
);
const blackHoodieIntent = extractIntent('קפוצ׳ון שחור');
assert(blackHoodieIntent.color === 'Black', 'קפוצ׳ון שחור → Black');
assert(
  blackHoodieIntent.subcategoryHint === 'אוברסייז' ||
    blackHoodieIntent.category === 'Shirts',
  'קפוצ׳ון שחור → hoodie/shirts',
);
const zaraBlackHoodie = extractIntent('קפוצ׳ון שחור zara');
assert(zaraBlackHoodie.color === 'Black', 'קפוצ׳ון שחור zara → Black');
assert(
  (zaraBlackHoodie.brand || '').toLowerCase().includes('zara'),
  'קפוצ׳ון שחור zara → brand Zara',
);

const colorwaysSrc = readFileSync(
  join(__dirname, '../src/data/catalogColorways.generated.ts'),
  'utf8',
);
const colorwayIds = [...colorwaysSrc.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
assert(colorwayIds.length >= 80, `colorway products >=80, got ${colorwayIds.length}`);
assert(
  colorwaysSrc.includes("familyId: 'fox:chinos'") &&
    colorwaysSrc.includes("familyId: 'victoria:dress'") &&
    colorwaysSrc.includes("familyId: 'renuar:blazer'"),
  'colorways cover pants/dresses/outerwear families',
);
const familyBlocks = [...catalogSrc.matchAll(/familyId:\s*'([^']+)'/g)].map((m) => m[1]);
const familyBlocks2 = [...colorwaysSrc.matchAll(/familyId:\s*'([^']+)'/g)].map((m) => m[1]);
const families = new Set([...familyBlocks, ...familyBlocks2]);
assert(families.size >= 25, `unique families >=25, got ${families.size}`);


if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log('\nAll smoke tests passed.');
