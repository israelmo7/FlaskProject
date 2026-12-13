import type { ImageSourcePropType } from 'react-native';
import type {
  AvatarPersona,
  OutfitLayers,
  OutfitPiece,
  OutfitSlot,
} from '@/types';
import { usesPaintedAdultLooks } from '@/constants/avatar';
import {
  garmentFitTransform,
  slotLayoutFor,
  type GarmentTransform,
} from '@/constants/garmentLayout';
import { shouldUseOpenFrontOuter } from '@/constants/outerwearAlignment';
import { outfitPresentationMode } from '@/constants/outfitPresentation';

export const PERSONA_BASE_IMAGES: Record<AvatarPersona, ImageSourcePropType> = {
  woman: require('../../assets/images/bases/woman.png'),
  man: require('../../assets/images/bases/man.png'),
  teenGirl: require('../../assets/images/bases/teenGirl.png'),
  teenBoy: require('../../assets/images/bases/teenBoy.png'),
  girl: require('../../assets/images/bases/girl.png'),
  boy: require('../../assets/images/bases/boy.png'),
};

/** פריימי סיבוב 180° (קדמי → אחורי) */
export const TURN_YAWS = [0, 45, 90, 135, 180] as const;
export type TurnYaw = (typeof TURN_YAWS)[number];

const MAN_TURN: Record<TurnYaw, ImageSourcePropType> = {
  0: require('../../assets/images/bases/turn/man_0.png'),
  45: require('../../assets/images/bases/turn/man_45.png'),
  90: require('../../assets/images/bases/turn/man_90.png'),
  135: require('../../assets/images/bases/turn/man_135.png'),
  180: require('../../assets/images/bases/turn/man_180.png'),
};

const WOMAN_TURN: Record<TurnYaw, ImageSourcePropType> = {
  0: require('../../assets/images/bases/turn/woman_0.png'),
  45: require('../../assets/images/bases/turn/woman_45.png'),
  90: require('../../assets/images/bases/turn/woman_90.png'),
  135: require('../../assets/images/bases/turn/woman_135.png'),
  180: require('../../assets/images/bases/turn/woman_180.png'),
};

/** פריימי סיבוב פוטוריאליסטיים — ילדה/ילד/נער (0 / 90 / 180) */
const GIRL_TURN: Partial<Record<TurnYaw, ImageSourcePropType>> = {
  0: require('../../assets/images/bases/turn/girl_0.png'),
  90: require('../../assets/images/bases/turn/girl_90.png'),
  180: require('../../assets/images/bases/turn/girl_180.png'),
};
const BOY_TURN: Partial<Record<TurnYaw, ImageSourcePropType>> = {
  0: require('../../assets/images/bases/turn/boy_0.png'),
  90: require('../../assets/images/bases/turn/boy_90.png'),
  180: require('../../assets/images/bases/turn/boy_180.png'),
};
const TEEN_GIRL_TURN: Partial<Record<TurnYaw, ImageSourcePropType>> = {
  0: require('../../assets/images/bases/turn/teenGirl_0.png'),
  90: require('../../assets/images/bases/turn/teenGirl_90.png'),
  180: require('../../assets/images/bases/turn/teenGirl_180.png'),
};
const TEEN_BOY_TURN: Partial<Record<TurnYaw, ImageSourcePropType>> = {
  0: require('../../assets/images/bases/turn/teenBoy_0.png'),
  90: require('../../assets/images/bases/turn/teenBoy_90.png'),
  180: require('../../assets/images/bases/turn/teenBoy_180.png'),
};

function pickTurnFrame(
  table: Partial<Record<TurnYaw, ImageSourcePropType>>,
  yaw: number,
  fallback: ImageSourcePropType,
): ImageSourcePropType {
  const frame = nearestTurnYaw(yaw);
  if (table[frame]) return table[frame]!;
  if (frame <= 45) return table[0] ?? fallback;
  if (frame <= 135) return table[90] ?? table[0] ?? fallback;
  return table[180] ?? table[90] ?? table[0] ?? fallback;
}

/**
 * Fitted Looks — גבר (חזית).
 *
 * קובץ זה: `src/constants/avatarAssets.ts`
 *
 * ## איך מוסיפים PNG חדש אחרי העלאה ל־assets
 * 1. שמרו קובץ ב־`assets/images/fit/man/<id>.png` (480×900, גוף+בגד)
 * 2. הוסיפו שורה כאן, למשל:
 *    `'p-tshirt-white': require('../../assets/images/fit/man/p-tshirt-white.png'),`
 * 3. אם היה alias ב־`CATALOG_ALIASES` לאותו id — מחקו את ה־alias
 *    כדי שהלוק החדש ייטען במקום ה־placeholder.
 *
 * ## Placeholders בינתיים (בלי PNG חדש)
 * וריאנטים כמו `p-tshirt-white` ממופים ב־`CATALOG_ALIASES` ללוק קיים
 * (למשל `p-tshirt`). אין צורך בשורה נפרדת כאן עד שיש asset ייעודי.
 */
export const FITTED_LOOKS_MAN: Record<string, ImageSourcePropType> = {
  'p-tshirt': require('../../assets/images/fit/man/p-tshirt.png'),
  'p-hoodie': require('../../assets/images/fit/man/p-hoodie.png'),
  'p-oxford': require('../../assets/images/fit/man/p-oxford.png'),
  'p-turtleneck': require('../../assets/images/fit/man/p-turtleneck.png'),
  'p-polo': require('../../assets/images/fit/man/p-polo.png'),
  'p-linen': require('../../assets/images/fit/man/p-linen.png'),
  'p-jeans': require('../../assets/images/fit/man/p-jeans.png'),
  'p-shorts': require('../../assets/images/fit/man/p-shorts.png'),
  'p-cargo': require('../../assets/images/fit/man/p-cargo.png'),
  'p-sport': require('../../assets/images/fit/man/p-sport.png'),
  'p-chinos': require('../../assets/images/fit/man/p-chinos.png'),
  'p-swim': require('../../assets/images/fit/man/p-swim.png'),
  'p-denim-jkt': require('../../assets/images/fit/man/p-denim-jkt.png'),
  'p-leather': require('../../assets/images/fit/man/p-leather.png'),
  'p-bomber': require('../../assets/images/fit/man/p-bomber.png'),
  // placeholder — עד שיהיה fit/man/p-suit.png ייעודי
  'p-suit': require('../../assets/images/fit/turn/man_suit_0.png'),
  'p-sneakers': require('../../assets/images/fit/man/p-sneakers.png'),
  'p-boots': require('../../assets/images/fit/man/p-boots.png'),
  'p-hat': require('../../assets/images/fit/man/p-hat.png'),
  'p-underwear': require('../../assets/images/bases/turn/man_0.png'),
  'p-socks': require('../../assets/images/bases/turn/man_0.png'),
  // ——— aliases as explicit placeholders (same files; safe direct lookup) ———
  'p-tshirt-white': require('../../assets/images/fit/man/p-tshirt-white.png'),
  'p-tshirt-navy': require('../../assets/images/fit/man/p-tshirt-navy.png'),
  'p-hoodie-black': require('../../assets/images/fit/man/p-hoodie.png'),
  'p-tee-stripe': require('../../assets/images/fit/man/p-polo.png'),
  'p-cardigan': require('../../assets/images/fit/man/p-turtleneck.png'),
  'p-jeans-black': require('../../assets/images/fit/man/p-jeans-black.png'),
  'p-jeans-light': require('../../assets/images/fit/man/p-jeans-light.png'),
  'p-joggers': require('../../assets/images/fit/man/p-sport.png'),
  'p-blazer': require('../../assets/images/fit/man/p-blazer.png'),
  'p-coat': require('../../assets/images/fit/man/p-coat.png'),
  'p-skirt': require('../../assets/images/fit/woman/p-skirt.png'),
  'p-dress': require('../../assets/images/fit/woman/p-dress.png'),
  'p-cap': require('../../assets/images/fit/man/p-hat.png'),
  'p-sandals': require('../../assets/images/fit/man/p-sneakers.png'),
  'p-tank': require('../../assets/images/fit/man/p-tank.png'),
  'p-heels': require('../../assets/images/fit/man/p-heels.png'),
  'p-flipflops': require('../../assets/images/fit/man/p-flipflops.png'),
  'p-boxers': require('../../assets/images/fit/man/p-boxers.png'),
  'p-bra': require('../../assets/images/fit/man/p-bra.png'),
  'p-beanie': require('../../assets/images/fit/man/p-beanie.png'),
  'p-glasses': require('../../assets/images/fit/man/p-glasses.png'),
};

/**
 * Fitted Looks — אישה (רק נכסי אישה / בסיס אישה+cutout).
 * אין נפילה לגוף גבר — כל מזהה ארון מכוסה כדי שבגדים לא ייעלמו.
 */
export const FITTED_LOOKS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-dress': require('../../assets/images/fit/woman/p-dress.png'),
  'p-skirt': require('../../assets/images/fit/woman/p-skirt.png'),
  'p-suit': require('../../assets/images/fit/turn/woman_suit_0.png'),
  'p-linen': require('../../assets/images/fit/woman/p-linen.png'),
  'p-tshirt': require('../../assets/images/fit/woman/p-tshirt.png'),
  'p-tshirt-navy': require('../../assets/images/fit/woman/p-tshirt-navy.png'),
  'p-oxford': require('../../assets/images/fit/woman/p-oxford.png'),
  'p-tshirt-white': require('../../assets/images/fit/woman/p-tshirt-white.png'),
  'p-jeans': require('../../assets/images/fit/woman/p-jeans.png'),
  'p-jeans-black': require('../../assets/images/fit/woman/p-jeans-black.png'),
  'p-jeans-light': require('../../assets/images/fit/woman/p-jeans-light.png'),
  'p-hoodie': require('../../assets/images/fit/woman/p-hoodie.png'),
  'p-hoodie-black': require('../../assets/images/fit/woman/p-hoodie-black.png'),
  'p-turtleneck': require('../../assets/images/fit/woman/p-turtleneck.png'),
  'p-polo': require('../../assets/images/fit/woman/p-polo.png'),
  'p-cardigan': require('../../assets/images/fit/woman/p-turtleneck.png'),
  'p-tee-stripe': require('../../assets/images/fit/woman/p-polo.png'),
  'p-shorts': require('../../assets/images/fit/woman/p-shorts.png'),
  'p-cargo': require('../../assets/images/fit/woman/p-cargo.png'),
  'p-sport': require('../../assets/images/fit/woman/p-sport.png'),
  'p-chinos': require('../../assets/images/fit/woman/p-chinos.png'),
  'p-swim': require('../../assets/images/fit/woman/p-swim.png'),
  'p-joggers': require('../../assets/images/fit/woman/p-joggers.png'),
  'p-denim-jkt': require('../../assets/images/fit/woman/p-denim-jkt.png'),
  'p-leather': require('../../assets/images/fit/woman/p-leather.png'),
  'p-bomber': require('../../assets/images/fit/woman/p-bomber.png'),
  'p-blazer': require('../../assets/images/fit/woman/p-blazer.png'),
  'p-coat': require('../../assets/images/fit/woman/p-coat.png'),
  'p-sneakers': require('../../assets/images/fit/woman/p-sneakers.png'),
  'p-sandals': require('../../assets/images/fit/woman/p-sneakers.png'),
  'p-boots': require('../../assets/images/fit/woman/p-boots.png'),
  'p-hat': require('../../assets/images/fit/woman/p-hat.png'),
  'p-cap': require('../../assets/images/fit/woman/p-hat.png'),
  'p-underwear': require('../../assets/images/bases/turn/woman_0.png'),
  'p-socks': require('../../assets/images/bases/turn/woman_0.png'),
  'p-tank': require('../../assets/images/fit/woman/p-tank.png'),
  'p-heels': require('../../assets/images/fit/woman/p-heels.png'),
  'p-flipflops': require('../../assets/images/fit/woman/p-flipflops.png'),
  'p-boxers': require('../../assets/images/fit/woman/p-boxers.png'),
  'p-bra': require('../../assets/images/fit/woman/p-bra.png'),
  'p-beanie': require('../../assets/images/fit/woman/p-beanie.png'),
  'p-glasses': require('../../assets/images/fit/woman/p-glasses.png'),
};

/** מזהים שיש להם Fitted Look אמיתי לאישה (לא placeholder מגבר) */
export const WOMAN_OWNED_FITTED_IDS = new Set(Object.keys(FITTED_LOOKS_WOMAN));

/** קומבואים מצוירים — גבר. מפתח topId|bottomId או outerId|bottomId */
export const FITTED_COMBOS: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans': require('../../assets/images/fit/man/combo-tshirt-jeans_0.png'),
  'p-hoodie|p-jeans': require('../../assets/images/fit/man/combo-hoodie-jeans.png'),
  'p-turtleneck|p-jeans': require('../../assets/images/fit/man/combo-turtleneck-jeans.png'),
  'p-oxford|p-jeans': require('../../assets/images/fit/man/combo-oxford-jeans.png'),
  'p-tshirt|p-cargo': require('../../assets/images/fit/man/combo-tshirt-cargo.png'),
  'p-denim-jkt|p-jeans': require('../../assets/images/fit/man/combo-denim-jkt-jeans.png'),
  'p-leather|p-jeans': require('../../assets/images/fit/man/combo-leather-jeans.png'),
  'p-bomber|p-jeans': require('../../assets/images/fit/man/combo-bomber-jeans.png'),
  'p-oxford|p-chinos': require('../../assets/images/fit/man/combo-oxford-chinos.png'),
  'p-polo|p-jeans': require('../../assets/images/fit/man/combo-polo-jeans.png'),
  'p-hoodie|p-chinos': require('../../assets/images/fit/man/combo-hoodie-jeans.png'),
  'p-tshirt|p-shorts': require('../../assets/images/fit/man/combo-tshirt-shorts.png'),
  'p-linen|p-jeans': require('../../assets/images/fit/man/combo-oxford-jeans.png'),
  'p-blazer|p-jeans': require('../../assets/images/fit/man/combo-blazer-jeans.png'),
  'p-coat|p-jeans': require('../../assets/images/fit/man/combo-coat-jeans.png'),
  // צבעים — טי לבנה + ג׳ינס שחור (מונע שכבת cutout שבורה על לוק מלא)
  'p-tshirt-white|p-jeans-black': require('../../assets/images/fit/man/combo-tshirt-white-jeans-black.png'),
  'p-tshirt-white|p-jeans': require('../../assets/images/fit/man/p-tshirt-white.png'),
};

/** קומבואים מצוירים — אישה בלבד */
export const FITTED_COMBOS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans.png'),
  'p-oxford|p-jeans': require('../../assets/images/fit/woman/combo-oxford-jeans.png'),
  'p-tshirt-white|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans.png'),
  'p-linen|p-jeans': require('../../assets/images/fit/woman/combo-linen-jeans.png'),
  'p-hoodie|p-jeans': require('../../assets/images/fit/woman/combo-hoodie-jeans.png'),
  'p-hoodie-black|p-jeans': require('../../assets/images/fit/woman/combo-hoodie-jeans.png'),
  'p-turtleneck|p-jeans': require('../../assets/images/fit/woman/combo-turtleneck-jeans.png'),
  'p-polo|p-jeans': require('../../assets/images/fit/woman/combo-polo-jeans.png'),
  'p-oxford|p-chinos': require('../../assets/images/fit/woman/combo-oxford-chinos.png'),
  'p-tshirt|p-cargo': require('../../assets/images/fit/woman/combo-tshirt-cargo.png'),
  'p-denim-jkt|p-jeans': require('../../assets/images/fit/woman/combo-denim-jkt-jeans.png'),
  'p-leather|p-jeans': require('../../assets/images/fit/woman/combo-leather-jeans.png'),
  'p-bomber|p-jeans': require('../../assets/images/fit/woman/combo-bomber-jeans.png'),
  'p-hoodie|p-chinos': require('../../assets/images/fit/woman/combo-hoodie-chinos.png'),
  'p-tshirt|p-shorts': require('../../assets/images/fit/woman/combo-tshirt-shorts.png'),
  'p-blazer|p-jeans': require('../../assets/images/fit/woman/combo-blazer-jeans.png'),
  'p-coat|p-jeans': require('../../assets/images/fit/woman/combo-coat-jeans.png'),
};

/**
 * קומבו תלת־שכבתי מצויר — גבר. מפתח outerId|topId|bottomId
 */
export const FITTED_TRIPLE_COMBOS: Record<string, ImageSourcePropType> = {
  'p-bomber|p-tshirt|p-jeans': require('../../assets/images/fit/man/combo-tshirt-jeans-bomber.png'),
  'p-denim-jkt|p-tshirt|p-jeans': require('../../assets/images/fit/man/combo-tshirt-jeans-denim.png'),
  'p-leather|p-tshirt|p-jeans': require('../../assets/images/fit/man/combo-tshirt-cargo-leather.png'),
  'p-leather|p-tshirt|p-cargo': require('../../assets/images/fit/man/combo-tshirt-cargo-leather.png'),
  'p-denim-jkt|p-oxford|p-chinos': require('../../assets/images/fit/man/combo-oxford-chinos-denim.png'),
  'p-blazer|p-oxford|p-chinos': require('../../assets/images/fit/man/combo-blazer-oxford-chinos.png'),
  'p-blazer|p-oxford|p-jeans': require('../../assets/images/fit/man/combo-blazer-oxford-jeans.png'),
  // מעילים בלי triple מצויר מדויק → combo top|bottom + open-front overlay (לא מחליפים בומבר בג׳ינס ג׳קט)
};

/** תלת־שכבתי — אישה */
export const FITTED_TRIPLE_COMBOS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-bomber|p-tshirt|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans-bomber.png'),
  'p-leather|p-tshirt|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans-leather.png'),
  'p-denim-jkt|p-tshirt|p-jeans': require('../../assets/images/fit/woman/combo-tshirt-jeans-denim.png'),
  'p-denim-jkt|p-oxford|p-chinos': require('../../assets/images/fit/woman/combo-oxford-chinos-denim.png'),
  'p-blazer|p-oxford|p-chinos': require('../../assets/images/fit/woman/combo-blazer-oxford-chinos.png'),
  'p-blazer|p-oxford|p-jeans': require('../../assets/images/fit/woman/combo-blazer-oxford-jeans.png'),
  'p-bomber|p-oxford|p-jeans': require('../../assets/images/fit/woman/combo-oxford-jeans-bomber.png'),
  'p-leather|p-tshirt|p-cargo': require('../../assets/images/fit/woman/combo-tshirt-jeans-leather.png'),
};

/**
 * קומבואים מצוירים בלי נעליים — מאפשרים החלפת cutout נעליים נקייה.
 * בשימוש כש־layers.shoes מוגדר (לא גרביים).
 */
export const FITTED_COMBOS_SHOELESS: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans': require('../../assets/images/fit/shoeless/man/combo-tshirt-jeans.png'),
  'p-hoodie|p-jeans': require('../../assets/images/fit/shoeless/man/combo-hoodie-jeans.png'),
  'p-turtleneck|p-jeans': require('../../assets/images/fit/shoeless/man/combo-turtleneck-jeans.png'),
  'p-oxford|p-jeans': require('../../assets/images/fit/shoeless/man/combo-oxford-jeans.png'),
  'p-oxford|p-chinos': require('../../assets/images/fit/shoeless/man/combo-oxford-chinos.png'),
  'p-polo|p-jeans': require('../../assets/images/fit/shoeless/man/combo-polo-jeans.png'),
  'p-linen|p-jeans': require('../../assets/images/fit/shoeless/man/combo-oxford-jeans.png'),
  'p-tee-stripe|p-jeans': require('../../assets/images/fit/shoeless/man/combo-polo-jeans.png'),
  'p-tshirt|p-cargo': require('../../assets/images/fit/shoeless/man/combo-tshirt-cargo.png'),
  'p-tshirt|p-shorts': require('../../assets/images/fit/shoeless/man/combo-tshirt-shorts.png'),
  'p-blazer|p-jeans': require('../../assets/images/fit/shoeless/man/combo-blazer-jeans.png'),
  'p-leather|p-jeans': require('../../assets/images/fit/shoeless/man/combo-leather-jeans.png'),
  'p-coat|p-jeans': require('../../assets/images/fit/shoeless/man/p-coat.png'),
  'p-tshirt-white|p-jeans-black': require('../../assets/images/fit/shoeless/man/combo-tshirt-white-jeans-black.png'),
  'p-tshirt-white|p-jeans': require('../../assets/images/fit/shoeless/man/combo-tshirt-jeans.png'),
};

export const FITTED_COMBOS_SHOELESS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-tshirt-jeans.png'),
  'p-hoodie|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-hoodie-jeans.png'),
  'p-turtleneck|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-turtleneck-jeans.png'),
  'p-oxford|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-oxford-jeans.png'),
  'p-oxford|p-chinos': require('../../assets/images/fit/shoeless/woman/combo-oxford-chinos.png'),
  'p-polo|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-polo-jeans.png'),
  'p-linen|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-linen-jeans.png'),
  'p-tee-stripe|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-polo-jeans.png'),
  'p-tshirt|p-cargo': require('../../assets/images/fit/shoeless/woman/combo-tshirt-cargo.png'),
  'p-tshirt|p-shorts': require('../../assets/images/fit/shoeless/woman/combo-tshirt-shorts.png'),
  'p-blazer|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-blazer-jeans.png'),
  'p-leather|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-leather-jeans.png'),
  'p-coat|p-jeans': require('../../assets/images/fit/shoeless/woman/p-coat.png'),
};

export const FITTED_TRIPLE_SHOELESS: Record<string, ImageSourcePropType> = {
  'p-bomber|p-tshirt|p-jeans': require('../../assets/images/fit/shoeless/man/combo-tshirt-jeans-bomber.png'),
  'p-denim-jkt|p-tshirt|p-jeans': require('../../assets/images/fit/shoeless/man/combo-tshirt-jeans-denim.png'),
  'p-leather|p-tshirt|p-cargo': require('../../assets/images/fit/shoeless/man/combo-tshirt-cargo-leather.png'),
  'p-blazer|p-oxford|p-jeans': require('../../assets/images/fit/shoeless/man/combo-blazer-oxford-jeans.png'),
  'p-blazer|p-oxford|p-chinos': require('../../assets/images/fit/shoeless/man/combo-blazer-oxford-chinos.png'),
};

export const FITTED_TRIPLE_SHOELESS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-bomber|p-tshirt|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-tshirt-jeans-bomber.png'),
  'p-blazer|p-oxford|p-jeans': require('../../assets/images/fit/shoeless/woman/combo-blazer-oxford-jeans.png'),
  'p-blazer|p-oxford|p-chinos': require('../../assets/images/fit/shoeless/woman/combo-blazer-oxford-chinos.png'),
};

/** שמלה / חצאית בלי נעליים — אישה */
export const FITTED_DRESS_SHOELESS_WOMAN: ImageSourcePropType = require('../../assets/images/fit/shoeless/woman/p-dress.png');
export const FITTED_SKIRT_SHOELESS_WOMAN: ImageSourcePropType = require('../../assets/images/fit/shoeless/woman/p-skirt.png');

/**
 * קומבואים מצוירים עם נעל ספציפית (עקבים/מגפיים) — עדיפים על shoeless+cutout.
 * מפתח: topId|bottomId|shoeId
 */
export const FITTED_SHOE_COMBOS: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans|p-boots': require('../../assets/images/fit/man/combo-tshirt-jeans-boots.png'),
  'p-tshirt|p-jeans|p-sneakers': require('../../assets/images/fit/man/combo-tshirt-jeans_0.png'),
  'p-tshirt-white|p-jeans|p-sneakers': require('../../assets/images/fit/man/combo-tshirt-jeans_0.png'),
  'p-polo|p-jeans|p-sneakers': require('../../assets/images/fit/man/combo-polo-jeans.png'),
  'p-hoodie|p-jeans|p-sneakers': require('../../assets/images/fit/man/combo-hoodie-jeans.png'),
  'p-tshirt|p-cargo|p-sneakers': require('../../assets/images/fit/man/combo-tshirt-cargo.png'),
  'p-tshirt|p-shorts|p-sneakers': require('../../assets/images/fit/man/combo-tshirt-shorts.png'),
};

export const FITTED_SHOE_COMBOS_WOMAN: Record<string, ImageSourcePropType> = {
  'p-tshirt|p-jeans|p-heels': require('../../assets/images/fit/woman/combo-tshirt-jeans-heels.png'),
  'p-tshirt-white|p-jeans|p-heels': require('../../assets/images/fit/woman/combo-tshirt-jeans-heels.png'),
  'p-tshirt|p-jeans|p-sneakers': require('../../assets/images/fit/woman/combo-tshirt-jeans.png'),
  'p-tshirt-white|p-jeans|p-sneakers': require('../../assets/images/fit/woman/combo-tshirt-jeans.png'),
  'p-polo|p-jeans|p-sneakers': require('../../assets/images/fit/woman/combo-polo-jeans.png'),
  'p-tshirt|p-cargo|p-sneakers': require('../../assets/images/fit/woman/combo-tshirt-cargo.png'),
};

/** קומבו טי+ג׳ינס עם פריימי 180° */
export const COMBO_TSHIRT_JEANS: Partial<Record<TurnYaw, ImageSourcePropType>> = {
  0: require('../../assets/images/fit/man/combo-tshirt-jeans_0.png'),
  90: require('../../assets/images/fit/man/combo-tshirt-jeans_90.png'),
  180: require('../../assets/images/fit/man/combo-tshirt-jeans_180.png'),
};

/**
 * לוקים מצוירים Perfect-Fit על גוף פוטוריאליסטי — לפי persona + מפתח לוק + yaw.
 * כוללים גוף+בגד בהתאמה מדויקת (בלי רווחים).
 */
const FITTED_TURN_LOOKS: Record<
  string,
  Partial<Record<TurnYaw, ImageSourcePropType>>
> = {
  'man|p-suit': {
    0: require('../../assets/images/fit/turn/man_suit_0.png'),
    45: require('../../assets/images/fit/turn/man_suit_45.png'),
    90: require('../../assets/images/fit/turn/man_suit_90.png'),
    135: require('../../assets/images/fit/turn/man_suit_135.png'),
    180: require('../../assets/images/fit/turn/man_suit_180.png'),
  },
  'woman|p-suit': {
    0: require('../../assets/images/fit/turn/woman_suit_0.png'),
    45: require('../../assets/images/fit/turn/woman_suit_45.png'),
    90: require('../../assets/images/fit/turn/woman_suit_90.png'),
    135: require('../../assets/images/fit/turn/woman_suit_135.png'),
    180: require('../../assets/images/fit/turn/woman_suit_180.png'),
  },
  'man|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/man_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_tshirt_jeans_180.png'),
  },
  'woman|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_tshirt_jeans_180.png'),
  },
  'woman|p-linen|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_linen_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_linen_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_linen_jeans_180.png'),
  },
  'man|p-linen|p-jeans': {
    0: require('../../assets/images/fit/turn/man_linen_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_linen_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_linen_jeans_180.png'),
  },
  'man|p-polo|p-jeans': {
    0: require('../../assets/images/fit/turn/man_polo_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_polo_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_polo_jeans_180.png'),
  },
  'woman|p-polo|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_polo_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_polo_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_polo_jeans_180.png'),
  },
  'man|p-blazer|p-oxford|p-jeans': {
    0: require('../../assets/images/fit/turn/man_blazer_oxford_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_blazer_oxford_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_blazer_oxford_jeans_180.png'),
  },
  'woman|p-blazer|p-oxford|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_blazer_oxford_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_blazer_oxford_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_blazer_oxford_jeans_180.png'),
  },
  'man|p-hoodie|p-jeans': {
    0: require('../../assets/images/fit/turn/man_hoodie_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_hoodie_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_hoodie_jeans_180.png'),
  },
  'woman|p-hoodie|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_hoodie_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_hoodie_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_hoodie_jeans_180.png'),
  },
  'man|p-turtleneck|p-jeans': {
    0: require('../../assets/images/fit/turn/man_turtleneck_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_turtleneck_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_turtleneck_jeans_180.png'),
  },
  'woman|p-turtleneck|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_turtleneck_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_turtleneck_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_turtleneck_jeans_180.png'),
  },
  'man|p-oxford|p-chinos': {
    0: require('../../assets/images/fit/turn/man_oxford_chinos_0.png'),
    90: require('../../assets/images/fit/turn/man_oxford_chinos_90.png'),
    180: require('../../assets/images/fit/turn/man_oxford_chinos_180.png'),
  },
  'woman|p-oxford|p-chinos': {
    0: require('../../assets/images/fit/turn/woman_oxford_chinos_0.png'),
    90: require('../../assets/images/fit/turn/woman_oxford_chinos_90.png'),
    180: require('../../assets/images/fit/turn/woman_oxford_chinos_180.png'),
  },
  'man|p-tshirt|p-cargo': {
    0: require('../../assets/images/fit/turn/man_tshirt_cargo_0.png'),
  },
  'woman|p-tshirt|p-cargo': {
    0: require('../../assets/images/fit/turn/woman_tshirt_cargo_0.png'),
  },
  'man|p-tshirt|p-shorts': {
    0: require('../../assets/images/fit/turn/man_tshirt_shorts_0.png'),
  },
  'woman|p-tshirt|p-shorts': {
    0: require('../../assets/images/fit/turn/woman_tshirt_shorts_0.png'),
  },
  'man|p-coat': {
    0: require('../../assets/images/fit/turn/man_coat_0.png'),
  },
  'woman|p-coat': {
    0: require('../../assets/images/fit/turn/woman_coat_0.png'),
  },
  'man|p-blazer|p-oxford|p-chinos': {
    0: require('../../assets/images/fit/turn/man_blazer_oxford_chinos_0.png'),
  },
  'woman|p-blazer|p-oxford|p-chinos': {
    0: require('../../assets/images/fit/turn/woman_blazer_oxford_chinos_0.png'),
  },
  'woman|p-dress': {
    0: require('../../assets/images/fit/turn/woman_dress_0.png'),
    90: require('../../assets/images/fit/turn/woman_dress_90.png'),
    180: require('../../assets/images/fit/turn/woman_dress_180.png'),
  },
  'woman|p-skirt': {
    0: require('../../assets/images/fit/woman/p-skirt.png'),
  },
  // —— תלת־שכבתי עם מעיל (פריימי סיבוב) ——
  'man|p-bomber|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/man_bomber_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_bomber_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_bomber_tshirt_jeans_180.png'),
  },
  'woman|p-bomber|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_bomber_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_bomber_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_bomber_tshirt_jeans_180.png'),
  },
  'man|p-denim-jkt|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/man_denim_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_denim_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_denim_tshirt_jeans_180.png'),
  },
  'woman|p-denim-jkt|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_denim_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_denim_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_denim_tshirt_jeans_180.png'),
  },
  'man|p-leather|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/man_leather_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/man_leather_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/man_leather_tshirt_jeans_180.png'),
  },
  'woman|p-leather|p-tshirt|p-jeans': {
    0: require('../../assets/images/fit/turn/woman_leather_tshirt_jeans_0.png'),
    90: require('../../assets/images/fit/turn/woman_leather_tshirt_jeans_90.png'),
    180: require('../../assets/images/fit/turn/woman_leather_tshirt_jeans_180.png'),
  },
};

function fittedTurnKey(
  persona: AvatarPersona,
  layers: OutfitLayers,
): string | null {
  const topId = pieceCatalogId(layers.top);
  const bottomId = pieceCatalogId(layers.bottom);
  const outerId = pieceCatalogId(layers.outer);
  const dressId = pieceCatalogId(layers.dress);
  // שמלה / חצאית עם פריימי סיבוב (אישה)
  if (dressId === 'p-dress') {
    return `${persona}|p-dress`;
  }
  if (dressId === 'p-skirt') {
    return `${persona}|p-skirt`;
  }
  if (dressId) return null;
  if (outerId === 'p-suit') return `${persona}|p-suit`;

  const top = catalogAliasTarget(topId ?? '') || topId;
  const bottom = catalogAliasTarget(bottomId ?? '') || bottomId;
  // outer: שומרים id אמיתי לבלייזר/מעיל; alias רק לגיבוי turn
  const outerRaw = outerId;
  const outer = outerRaw ? catalogAliasTarget(outerRaw) : null;

  // תלת־שכבתי עם מעיל — פריימי סיבוב מצוירים
  if (outerRaw && top === 'p-tshirt' && bottom === 'p-jeans') {
    if (
      outerRaw === 'p-bomber' ||
      outerRaw === 'p-denim-jkt' ||
      outerRaw === 'p-leather' ||
      outer === 'p-bomber' ||
      outer === 'p-denim-jkt' ||
      outer === 'p-leather'
    ) {
      const oKey =
        outerRaw === 'p-bomber' ||
        outerRaw === 'p-denim-jkt' ||
        outerRaw === 'p-leather'
          ? outerRaw
          : outer!;
      return `${persona}|${oKey}|p-tshirt|p-jeans`;
    }
  }
  // בלייזר + אוקספורד + ג׳ינס / צ׳ינו
  if (outerRaw === 'p-blazer' || outer === 'p-blazer') {
    if (top === 'p-oxford' && bottom === 'p-jeans') {
      return `${persona}|p-blazer|p-oxford|p-jeans`;
    }
    if (top === 'p-oxford' && bottom === 'p-chinos') {
      return `${persona}|p-blazer|p-oxford|p-chinos`;
    }
  }
  if (outerRaw === 'p-coat' || outer === 'p-coat') {
    return `${persona}|p-coat`;
  }

  // מעיל אחר מעל שכבות — בלי turn frames ייעודיים
  if (outerId) return null;

  if (
    (topId === 'p-tshirt' ||
      topId === 'p-tshirt-white' ||
      topId === 'p-tshirt-navy' ||
      top === 'p-tshirt') &&
    bottom === 'p-jeans'
  ) {
    return `${persona}|p-tshirt|p-jeans`;
  }
  if (
    (topId === 'p-tshirt' ||
      topId === 'p-tshirt-white' ||
      topId === 'p-tshirt-navy' ||
      top === 'p-tshirt') &&
    bottom === 'p-cargo'
  ) {
    return `${persona}|p-tshirt|p-cargo`;
  }
  if (
    (topId === 'p-tshirt' ||
      topId === 'p-tshirt-white' ||
      topId === 'p-tshirt-navy' ||
      top === 'p-tshirt') &&
    bottom === 'p-shorts'
  ) {
    return `${persona}|p-tshirt|p-shorts`;
  }
  if (
    (topId === 'p-hoodie' || topId === 'p-hoodie-black' || top === 'p-hoodie') &&
    bottom === 'p-jeans'
  ) {
    return `${persona}|p-hoodie|p-jeans`;
  }
  if ((top === 'p-turtleneck' || topId === 'p-cardigan') && bottom === 'p-jeans') {
    return `${persona}|p-turtleneck|p-jeans`;
  }
  if (top === 'p-oxford' && bottom === 'p-chinos') {
    return `${persona}|p-oxford|p-chinos`;
  }
  if (top === 'p-linen' && bottom === 'p-jeans') {
    return `${persona}|p-linen|p-jeans`;
  }
  if ((top === 'p-polo' || topId === 'p-tee-stripe') && bottom === 'p-jeans') {
    return `${persona}|p-polo|p-jeans`;
  }
  return null;
}

function fittedTurnLook(
  persona: AvatarPersona,
  layers: OutfitLayers,
  yaw: number,
): ImageSourcePropType | null {
  const key = fittedTurnKey(persona, layers);
  if (!key) return null;
  const table = FITTED_TURN_LOOKS[key];
  if (!table) return null;
  return pickTurnFrame(table, yaw, table[0] ?? Object.values(table)[0]!);
}

/** שכבות בגד (אזור גוף מהלוק המצויר) */
export const FITTED_OVERLAYS_MAN: Record<string, ImageSourcePropType> = {
  'p-tshirt': require('../../assets/images/fit/man/overlay/p-tshirt.png'),
  'p-hoodie': require('../../assets/images/fit/man/overlay/p-hoodie.png'),
  'p-oxford': require('../../assets/images/fit/man/overlay/p-oxford.png'),
  'p-turtleneck': require('../../assets/images/fit/man/overlay/p-turtleneck.png'),
  'p-polo': require('../../assets/images/fit/man/overlay/p-polo.png'),
  'p-linen': require('../../assets/images/fit/man/overlay/p-linen.png'),
  'p-jeans': require('../../assets/images/fit/man/overlay/p-jeans.png'),
  'p-shorts': require('../../assets/images/fit/man/overlay/p-shorts.png'),
  'p-cargo': require('../../assets/images/fit/man/overlay/p-cargo.png'),
  'p-sport': require('../../assets/images/fit/man/overlay/p-sport.png'),
  'p-chinos': require('../../assets/images/fit/man/overlay/p-chinos.png'),
  'p-swim': require('../../assets/images/fit/man/overlay/p-swim.png'),
  'p-denim-jkt': require('../../assets/images/fit/man/overlay/p-denim-jkt.png'),
  'p-leather': require('../../assets/images/fit/man/overlay/p-leather.png'),
  'p-bomber': require('../../assets/images/fit/man/overlay/p-bomber.png'),
  'p-sneakers': require('../../assets/images/fit/man/overlay/p-sneakers.png'),
  'p-boots': require('../../assets/images/fit/man/overlay/p-boots.png'),
  'p-hat': require('../../assets/images/fit/man/overlay/p-hat.png'),
};

/**
 * שכבות בגד נקיות בלבד (בלי ידיים/עור), רשומות על קנבס 480×900.
 */
export const GARMENT_LAYER_IMAGES: Record<string, ImageSourcePropType> = {
  'w-black-shirt': require('../../assets/images/layers/cutouts/tshirt.png'),
  'w-white-oxford': require('../../assets/images/layers/cutouts/oxford.png'),
  'w-olive-cargo': require('../../assets/images/layers/cutouts/cargo.png'),
  'w-blue-jeans': require('../../assets/images/layers/cutouts/jeans.png'),
  'w-denim-jacket': require('../../assets/images/layers/cutouts/denim-jkt.png'),
  'w-hat': require('../../assets/images/layers/cutouts/hat.png'),
  'w-sneakers': require('../../assets/images/layers/cutouts/sneakers.png'),
  'p-tshirt': require('../../assets/images/layers/cutouts/tshirt.png'),
  'p-hoodie': require('../../assets/images/layers/cutouts/hoodie.png'),
  'p-oxford': require('../../assets/images/layers/cutouts/oxford.png'),
  'p-turtleneck': require('../../assets/images/layers/cutouts/turtleneck.png'),
  'p-polo': require('../../assets/images/layers/cutouts/polo.png'),
  'p-linen': require('../../assets/images/layers/cutouts/linen.png'),
  'p-jeans': require('../../assets/images/layers/cutouts/jeans.png'),
  'p-shorts': require('../../assets/images/layers/cutouts/shorts.png'),
  'p-cargo': require('../../assets/images/layers/cutouts/cargo.png'),
  'p-sport': require('../../assets/images/layers/cutouts/sport.png'),
  'p-chinos': require('../../assets/images/layers/cutouts/chinos.png'),
  'p-swim': require('../../assets/images/layers/cutouts/swim.png'),
  'p-denim-jkt': require('../../assets/images/layers/cutouts/denim-jkt.png'),
  'p-leather': require('../../assets/images/layers/cutouts/leather.png'),
  'p-bomber': require('../../assets/images/layers/cutouts/bomber.png'),
  // Open-front cutouts — מרכז חזה שקוף כשיש Top מתחת (Outerwear Alignment)
  'p-bomber-open': require('../../assets/images/layers/cutouts/bomber-open.png'),
  'p-denim-jkt-open': require('../../assets/images/layers/cutouts/denim-jkt-open.png'),
  'p-leather-open': require('../../assets/images/layers/cutouts/leather-open.png'),
  'p-hoodie-open': require('../../assets/images/layers/cutouts/hoodie-open.png'),
  'p-dress': require('../../assets/images/layers/cutouts/dress.png'),
  'p-skirt': require('../../assets/images/layers/cutouts/skirt.png'),
  'p-sneakers': require('../../assets/images/layers/cutouts/sneakers.png'),
  'p-sandals': require('../../assets/images/layers/cutouts/sandals.png'),
  'p-boots': require('../../assets/images/layers/cutouts/boots.png'),
  'p-heels': require('../../assets/images/layers/cutouts/heels.png'),
  'p-flipflops': require('../../assets/images/layers/cutouts/flipflops.png'),
  'p-hat': require('../../assets/images/layers/cutouts/hat.png'),
  'p-cap': require('../../assets/images/layers/cutouts/hat.png'),
  'p-beanie': require('../../assets/images/layers/cutouts/beanie.png'),
  'p-glasses': require('../../assets/images/layers/cutouts/glasses.png'),
  'p-suit': require('../../assets/images/fit/turn/man_suit_0.png'),
  'p-blazer': require('../../assets/images/layers/cutouts/blazer.png'),
  'p-blazer-open': require('../../assets/images/layers/cutouts/blazer-open.png'),
  'p-coat': require('../../assets/images/layers/cutouts/coat.png'),
  'p-coat-open': require('../../assets/images/layers/cutouts/coat-open.png'),
  'p-joggers': require('../../assets/images/layers/cutouts/sport.png'),
  'p-cardigan': require('../../assets/images/layers/cutouts/turtleneck.png'),
  'p-tee-stripe': require('../../assets/images/layers/cutouts/polo.png'),
  'p-tank': require('../../assets/images/layers/cutouts/tank.png'),
  'p-tshirt-white': require('../../assets/images/layers/cutouts/tshirt-white.png'),
  'p-tshirt-navy': require('../../assets/images/layers/cutouts/tshirt-navy.png'),
  'p-hoodie-black': require('../../assets/images/layers/cutouts/hoodie.png'),
  'p-hoodie-black-open': require('../../assets/images/layers/cutouts/hoodie-open.png'),
  'p-jeans-black': require('../../assets/images/layers/cutouts/jeans-black.png'),
  'p-jeans-light': require('../../assets/images/layers/cutouts/jeans-light.png'),
  'p-boxers': require('../../assets/images/layers/cutouts/boxers.png'),
  'p-bra': require('../../assets/images/layers/cutouts/bra.png'),
};

/**
 * Cutouts מיושרים לפרופורציות אישה (כתפיים/מותן/רגליים) — לא מתיחה של גבר.
 * מפתחות זהים ל־GARMENT_LAYER_IMAGES; חסר → נפילה לגבר.
 */
export const GARMENT_LAYER_IMAGES_WOMAN: Record<string, ImageSourcePropType> = {
  'p-tshirt': require('../../assets/images/layers/cutouts/woman/tshirt.png'),
  'p-hoodie': require('../../assets/images/layers/cutouts/woman/hoodie.png'),
  'p-hoodie-open': require('../../assets/images/layers/cutouts/woman/hoodie-open.png'),
  'p-oxford': require('../../assets/images/layers/cutouts/woman/oxford.png'),
  'p-turtleneck': require('../../assets/images/layers/cutouts/woman/turtleneck.png'),
  'p-polo': require('../../assets/images/layers/cutouts/woman/polo.png'),
  'p-linen': require('../../assets/images/layers/cutouts/woman/linen.png'),
  'p-tank': require('../../assets/images/layers/cutouts/woman/tank.png'),
  'p-jeans': require('../../assets/images/layers/cutouts/woman/jeans.png'),
  'p-shorts': require('../../assets/images/layers/cutouts/woman/shorts.png'),
  'p-cargo': require('../../assets/images/layers/cutouts/woman/cargo.png'),
  'p-sport': require('../../assets/images/layers/cutouts/woman/sport.png'),
  'p-chinos': require('../../assets/images/layers/cutouts/woman/chinos.png'),
  'p-swim': require('../../assets/images/layers/cutouts/woman/swim.png'),
  'p-denim-jkt': require('../../assets/images/layers/cutouts/woman/denim-jkt.png'),
  'p-denim-jkt-open': require('../../assets/images/layers/cutouts/woman/denim-jkt-open.png'),
  'p-leather': require('../../assets/images/layers/cutouts/woman/leather.png'),
  'p-leather-open': require('../../assets/images/layers/cutouts/woman/leather-open.png'),
  'p-bomber': require('../../assets/images/layers/cutouts/woman/bomber.png'),
  'p-bomber-open': require('../../assets/images/layers/cutouts/woman/bomber-open.png'),
  'p-blazer': require('../../assets/images/layers/cutouts/woman/blazer.png'),
  'p-blazer-open': require('../../assets/images/layers/cutouts/woman/blazer-open.png'),
  'p-coat': require('../../assets/images/layers/cutouts/woman/coat.png'),
  'p-coat-open': require('../../assets/images/layers/cutouts/woman/coat-open.png'),
  'p-dress': require('../../assets/images/layers/cutouts/woman/dress.png'),
  'p-skirt': require('../../assets/images/layers/cutouts/woman/skirt.png'),
  'p-sneakers': require('../../assets/images/layers/cutouts/woman/sneakers.png'),
  'p-sandals': require('../../assets/images/layers/cutouts/woman/sandals.png'),
  'p-boots': require('../../assets/images/layers/cutouts/woman/boots.png'),
  'p-heels': require('../../assets/images/layers/cutouts/woman/heels.png'),
  'p-flipflops': require('../../assets/images/layers/cutouts/woman/flipflops.png'),
  'p-hat': require('../../assets/images/layers/cutouts/woman/hat.png'),
  'p-cap': require('../../assets/images/layers/cutouts/woman/hat.png'),
  'p-beanie': require('../../assets/images/layers/cutouts/woman/beanie.png'),
  'p-glasses': require('../../assets/images/layers/cutouts/woman/glasses.png'),
  'p-joggers': require('../../assets/images/layers/cutouts/woman/sport.png'),
  'p-cardigan': require('../../assets/images/layers/cutouts/woman/turtleneck.png'),
  'p-tee-stripe': require('../../assets/images/layers/cutouts/woman/polo.png'),
  'p-tshirt-white': require('../../assets/images/layers/cutouts/woman/tshirt-white.png'),
  'p-tshirt-navy': require('../../assets/images/layers/cutouts/woman/tshirt-navy.png'),
  'p-hoodie-black': require('../../assets/images/layers/cutouts/woman/hoodie.png'),
  'p-hoodie-black-open': require('../../assets/images/layers/cutouts/woman/hoodie-open.png'),
  'p-jeans-black': require('../../assets/images/layers/cutouts/woman/jeans-black.png'),
  'p-jeans-light': require('../../assets/images/layers/cutouts/woman/jeans-light.png'),
  'p-boxers': require('../../assets/images/layers/cutouts/woman/boxers.png'),
  'p-bra': require('../../assets/images/layers/cutouts/woman/bra.png'),
};

const LAYER_KEYS_DESC = Object.keys(GARMENT_LAYER_IMAGES).sort(
  (a, b) => b.length - a.length,
);
const LAYER_KEYS_WOMAN_DESC = Object.keys(GARMENT_LAYER_IMAGES_WOMAN).sort(
  (a, b) => b.length - a.length,
);

export function layerImageForPieceId(
  pieceId: string,
  persona: AvatarPersona = 'man',
): ImageSourcePropType | null {
  const female = persona === 'woman' || persona === 'teenGirl' || persona === 'girl';
  if (female) {
    for (const key of LAYER_KEYS_WOMAN_DESC) {
      if (pieceId.includes(key)) return GARMENT_LAYER_IMAGES_WOMAN[key];
    }
  }
  for (const key of LAYER_KEYS_DESC) {
    if (pieceId.includes(key)) return GARMENT_LAYER_IMAGES[key];
  }
  return null;
}

/**
 * Aliases / placeholders — מזהה קטלוג → מפתח ב־FITTED_LOOKS_* הקיים.
 * בלי PNG חדש: וריאנט צבע/סגנון מצביע ללוק הקרוב ביותר שכבר יש.
 * כשמעלים PNG ייעודי — מוסיפים ל־FITTED_LOOKS_* ומוחקים מכאן.
 */
const CATALOG_ALIASES: Record<string, string> = {
  // צבעים / בלייזר / מעיל / חצאית — יש PNG ייעודי; alias רק לגיבוי חסר
  'p-hoodie-black': 'p-hoodie',
  'p-cap': 'p-hat',
  'p-sandals': 'p-sneakers',
  'p-tee-stripe': 'p-polo',
  'p-cardigan': 'p-turtleneck',
  'p-joggers': 'p-sport',
};

/**
 * מזהה קטלוג אמיתי מתוך piece.id (בלי לקרוס ל־alias).
 * Aliases משמשים רק ב־fittedLookForId / combo lookup כשאין נכס ייעודי.
 * אחרת בלייזר→denim וכו׳ מבטלים turn frames / cutouts ייעודיים.
 */
export function catalogIdFromPieceId(pieceId: string): string | null {
  const keys = [
    // ארוכים קודם — וריאנטים לפני הבסיס
    'p-tshirt-white',
    'p-tshirt-navy',
    'p-hoodie-black',
    'p-jeans-black',
    'p-jeans-light',
    'p-tee-stripe',
    'p-denim-jkt',
    'p-turtleneck',
    'p-cardigan',
    'p-flipflops',
    'p-underwear',
    'p-tshirt',
    'p-hoodie',
    'p-oxford',
    'p-polo',
    'p-linen',
    'p-tank',
    'p-jeans',
    'p-shorts',
    'p-cargo',
    'p-sport',
    'p-joggers',
    'p-chinos',
    'p-swim',
    'p-leather',
    'p-bomber',
    'p-blazer',
    'p-coat',
    'p-suit',
    'p-dress',
    'p-skirt',
    'p-sneakers',
    'p-boots',
    'p-heels',
    'p-sandals',
    'p-hat',
    'p-cap',
    'p-beanie',
    'p-glasses',
    'p-boxers',
    'p-bra',
    'p-socks',
    'w-black-shirt',
    'w-white-oxford',
    'w-blue-jeans',
    'w-olive-cargo',
    'w-denim-jacket',
    'w-beige-dress',
    'w-sneakers',
    'w-hat',
  ];
  const sorted = [...keys].sort((a, b) => b.length - a.length);
  for (const k of sorted) {
    if (pieceId.includes(k)) {
      if (k === 'w-black-shirt') return 'p-tshirt';
      if (k === 'w-white-oxford') return 'p-oxford';
      if (k === 'w-blue-jeans') return 'p-jeans';
      if (k === 'w-olive-cargo') return 'p-cargo';
      if (k === 'w-denim-jacket') return 'p-denim-jkt';
      if (k === 'w-beige-dress') return 'p-dress';
      if (k === 'w-sneakers') return 'p-sneakers';
      if (k === 'w-hat') return 'p-hat';
      return k;
    }
  }
  return null;
}

/** Alias לנכס חסר — לא מחליף את מזהה הקטלוג עצמו */
export function catalogAliasTarget(catalogId: string): string {
  return CATALOG_ALIASES[catalogId] ?? catalogId;
}

export function nearestTurnYaw(yaw: number): TurnYaw {
  const clamped = Math.max(0, Math.min(180, yaw));
  let best: TurnYaw = 0;
  let bestDist = Infinity;
  for (const y of TURN_YAWS) {
    const d = Math.abs(y - clamped);
    if (d < bestDist) {
      bestDist = d;
      best = y;
    }
  }
  return best;
}

/** האם לדמות יש פריימי סיבוב ייעודיים */
export function personaHasTurnFrames(_persona: AvatarPersona): boolean {
  return true;
}

/** פריימי סיבוב מצוירים אמיתיים (לא היפוך CSS) — כל ה־personas */
export function personaHasPaintedTurn(_persona: AvatarPersona): boolean {
  return true;
}

/**
 * בסיס הדמות לפי persona + זווית — פריימים פוטוריאליסטיים עקביים.
 */
export function turnBaseForPersona(
  persona: AvatarPersona,
  yaw: number,
): ImageSourcePropType {
  const fallback = PERSONA_BASE_IMAGES[persona];
  switch (persona) {
    case 'man':
      return MAN_TURN[nearestTurnYaw(yaw)];
    case 'woman':
      return WOMAN_TURN[nearestTurnYaw(yaw)];
    case 'girl':
      return pickTurnFrame(GIRL_TURN, yaw, fallback);
    case 'boy':
      return pickTurnFrame(BOY_TURN, yaw, fallback);
    case 'teenGirl':
      return pickTurnFrame(TEEN_GIRL_TURN, yaw, fallback);
    case 'teenBoy':
      return pickTurnFrame(TEEN_BOY_TURN, yaw, fallback);
    default:
      return fallback;
  }
}

/**
 * Fitted Look לפי מזהה קטלוג.
 * אישה: רק נכסי אישה (בלי גוף גבר). גבר: נכסי גבר.
 */
export function fittedLookForId(
  catalogId: string,
  female: boolean,
): ImageSourcePropType | null {
  try {
    const aliased = CATALOG_ALIASES[catalogId] ?? catalogId;
    if (female) {
      return (
        FITTED_LOOKS_WOMAN[catalogId] ??
        FITTED_LOOKS_WOMAN[aliased] ??
        null
      );
    }
    return (
      FITTED_LOOKS_MAN[catalogId] ??
      FITTED_LOOKS_MAN[aliased] ??
      null
    );
  } catch {
    return null;
  }
}

/**
 * שכבות מצוירות של גבר כוללות ידיים/עור — רק על דמות גבר.
 * לשאר הדמויות מחזירים null כדי ליפול לשכבות בגד נקיות (בלי גוף).
 */
export function fittedOverlayForId(
  catalogId: string,
  persona?: AvatarPersona,
): ImageSourcePropType | null {
  if (persona && persona !== 'man') return null;
  return FITTED_OVERLAYS_MAN[catalogId] ?? null;
}

export function frontFacingAmount(yaw: number): number {
  const rad = (Math.max(0, Math.min(180, yaw)) * Math.PI) / 180;
  return Math.max(0, Math.cos(rad));
}

export type ResolvedOverlay = {
  src: ImageSourcePropType;
  /** סקייל רוחב — Anchor / Standard Fit */
  scaleX: number;
  /** סקייל אורך — Anchor / Standard Fit */
  scaleY: number;
  translateY: number;
  translateX: number;
  /** סדר שכבה: bottom < top < outer < shoes < hat */
  zIndex: number;
  /** נקודת עיגון: head | shoulders | hips | feet */
  anchor: 'head' | 'shoulders' | 'hips' | 'feet';
  slot: OutfitSlot;
  key: string;
};

export type ResolvedOutfit = {
  /** תמונת גוף מלאה (לוק / קומבו) */
  hero: ImageSourcePropType | null;
  heroTracksYaw: boolean;
  heroScale: number;
  /** טרנספורם מידה על לוק Perfect-Fit (כתפיים קבועות) */
  heroFit: GarmentTransform | null;
  overlays: ResolvedOverlay[];
  /** true = בסיס persona + שכבות; false = hero מלא */
  overlayOnly: boolean;
};

function pieceCatalogId(
  piece: { id: string } | undefined,
): string | null {
  return piece ? catalogIdFromPieceId(piece.id) : null;
}

/** תחתון בסיס בלבד — בוקסרים/חזיה כן מוצגים כשכבות */
function isUnderwearPiece(piece: OutfitPiece | undefined): boolean {
  if (!piece) return false;
  const id = catalogIdFromPieceId(piece.id);
  if (id === 'p-boxers' || id === 'p-bra') return false;
  return piece.category === 'Underwear' || id === 'p-underwear';
}

function isSocksPiece(piece: OutfitPiece | undefined): boolean {
  if (!piece) return false;
  const id = catalogIdFromPieceId(piece.id);
  return piece.category === 'Socks' || id === 'p-socks';
}

/** סניקרס/סנדלים — כבר מצוירים על רוב הקומבואים; לא מחליפים ל־cutout צף */
function isPaintedDefaultShoe(catalogId: string | null): boolean {
  return catalogId === 'p-sneakers' || catalogId === 'p-sandals';
}

function openFrontLayerForId(
  catalogId: string,
  persona: AvatarPersona = 'man',
): ImageSourcePropType | null {
  return (
    layerImageForPieceId(`${catalogId}-open`, persona) ??
    layerImageForPieceId(catalogId.replace(/^p-/, '') + '-open', persona)
  );
}

function pushOverlayLayer(
  extras: ResolvedOverlay[],
  piece: OutfitPiece | undefined,
  heightCm: number,
  persona: AvatarPersona,
  skipIds?: string[],
  opts?: {
    /** Outerwear מעל Top — cutout פתוח + חוקי יישור גלובליים */
    hasTopUnderOuter?: boolean;
    /**
     * בשכבות מרובות מעדיפים cutout נקי (בלי ידיים/עור כפול מ־baked overlays).
     * Fitted baked נשאר לגיבוי כשאין cutout.
     */
    preferCleanCutout?: boolean;
  },
) {
  if (!piece || isUnderwearPiece(piece) || isSocksPiece(piece)) return;
  const id = pieceCatalogId(piece);
  if (!id || skipIds?.includes(id)) return;

  const slot = piece.slot;
  const hasTopUnder = Boolean(opts?.hasTopUnderOuter && slot === 'outer');
  const useOpenFront = shouldUseOpenFrontOuter(id, hasTopUnder);
  const preferClean = Boolean(opts?.preferCleanCutout);

  const baked = fittedOverlayForId(id, persona);
  const clean =
    layerImageForPieceId(id, persona) ??
    layerImageForPieceId(piece.id, persona) ??
    null;
  const open = useOpenFront ? openFrontLayerForId(id, persona) : null;

  // נעליים: מעדיפים overlay מיושר לרגליים (baked) על cutout מוצר רחב שצף לצדדים
  const preferBakedShoes = slot === 'shoes' && Boolean(baked);

  // P0A: open-front > clean cutout (stack) > baked > clean fallback
  // (shoes: baked first when available)
  const o =
    open ??
    (preferBakedShoes
      ? baked ?? clean
      : preferClean
        ? clean ?? baked
        : baked ?? clean) ??
    null;
  if (!o) return;

  const usedBaked = Boolean(baked && o === baked && !useOpenFront);
  const mode = usedBaked ? 'baked' : 'cutout';
  // Standard Fit + Anchor / Outerwear Alignment — רשת 480×900
  const layout = slotLayoutFor(persona, slot, mode);
  const fit = garmentFitTransform(
    undefined,
    heightCm,
    slot,
    layout,
    persona,
    mode,
    { hasTopUnderOuter: hasTopUnder },
  );
  extras.push({
    src: o,
    scaleX: fit.scaleX,
    scaleY: fit.scaleY,
    translateY: fit.translateY,
    translateX: fit.translateX,
    zIndex: fit.zIndex,
    anchor: fit.anchor,
    slot,
    key: `${id}-anch-${fit.anchor}-${slot}-${useOpenFront ? 'open' : usedBaked ? 'b' : 'c'}`,
  });
}

/** שכבות בגד על בסיס הדמות — בלי להחליף את הגוף */
function resolveOverlayOnlyStack(
  layers: OutfitLayers,
  heightCm: number,
  persona: AvatarPersona,
): ResolvedOutfit {
  const overlays: ResolvedOverlay[] = [];
  const hasTopUnderOuter = Boolean(layers.top && layers.outer);
  const stackOpts = { preferCleanCutout: true as const };
  // סדר ציור / zIndex: מכנסיים → שמלה → חולצה → עליונית → נעליים → כובע → משקפיים
  if (!isUnderwearPiece(layers.bottom)) {
    pushOverlayLayer(overlays, layers.bottom, heightCm, persona, undefined, stackOpts);
  }
  pushOverlayLayer(overlays, layers.dress, heightCm, persona, undefined, stackOpts);
  pushOverlayLayer(overlays, layers.top, heightCm, persona, undefined, stackOpts);
  pushOverlayLayer(overlays, layers.outer, heightCm, persona, undefined, {
    hasTopUnderOuter,
    preferCleanCutout: true,
  });
  // גבר/אישה: בלי cutout נעליים צף (רק לוקים מצוירים). ילדים/נוער — כן שכבה.
  if (!isSocksPiece(layers.shoes) && !usesPaintedAdultLooks(persona)) {
    pushOverlayLayer(overlays, layers.shoes, heightCm, persona, ['p-socks'], stackOpts);
  }
  pushOverlayLayer(overlays, layers.hat, heightCm, persona, undefined, stackOpts);
  pushOverlayLayer(overlays, layers.glasses, heightCm, persona, undefined, stackOpts);
  return {
    hero: null,
    heroTracksYaw: false,
    heroScale: 1,
    heroFit: null,
    overlays,
    overlayOnly: true,
  };
}

/**
 * P0A+: Fitted Look של הפריט הראשי + שכבות נלוות.
 * אישה בלי נכס ייעודי → תמיד בסיס אישה + cutouts (לא גוף גבר).
 */
function resolveFittedHeroWithCompanions(
  layers: OutfitLayers,
  heightCm: number,
  persona: AvatarPersona,
  female: boolean,
): ResolvedOutfit {
  const topId = pieceCatalogId(layers.top);
  const bottomId = pieceCatalogId(layers.bottom);
  const outerId = pieceCatalogId(layers.outer);
  const dressId = pieceCatalogId(layers.dress);
  const realBottom = bottomId && bottomId !== 'p-underwear' ? bottomId : null;

  // אישה: אם אין Fitted Look בבעלותה — רק overlay על בסיס האישה
  if (female) {
    const ownedTop = topId && WOMAN_OWNED_FITTED_IDS.has(topId);
    const ownedBottom = realBottom && WOMAN_OWNED_FITTED_IDS.has(realBottom);
    const ownedOuter = outerId && WOMAN_OWNED_FITTED_IDS.has(outerId);
    const ownedDress = dressId && WOMAN_OWNED_FITTED_IDS.has(dressId);
    if (!ownedTop && !ownedBottom && !ownedOuter && !ownedDress) {
      return resolveOverlayOnlyStack(layers, heightCm, persona);
    }
  }

  const topHero = topId ? fittedLookForId(topId, female) : null;
  const bottomHero =
    realBottom ? fittedLookForId(realBottom, female) : null;
  const outerHero = outerId ? fittedLookForId(outerId, female) : null;
  const dressHero = dressId ? fittedLookForId(dressId, female) : null;

  // עדיפות hero: שמלה → חולצה → מעיל → תחתון
  const hero =
    dressHero ?? topHero ?? outerHero ?? bottomHero ?? null;
  if (!hero) {
    return resolveOverlayOnlyStack(layers, heightCm, persona);
  }

  const heroIsTop = Boolean(topHero && hero === topHero);
  const heroIsBottom = Boolean(bottomHero && hero === bottomHero && !heroIsTop);
  const heroIsOuter = Boolean(outerHero && hero === outerHero && !heroIsTop && !heroIsBottom);
  const heroIsDress = Boolean(dressHero && hero === dressHero);

  const extras: ResolvedOverlay[] = [];
  const stackOpts = { preferCleanCutout: true as const };

  // אל תכפיל את מה שכבר מצויר ב־hero
  if (!heroIsDress && !heroIsBottom && realBottom && layers.bottom) {
    pushOverlayLayer(extras, layers.bottom, heightCm, persona, undefined, stackOpts);
  }
  if (!heroIsDress && !heroIsTop && layers.top) {
    pushOverlayLayer(extras, layers.top, heightCm, persona, undefined, stackOpts);
  }
  if (!heroIsOuter && layers.outer) {
    pushOverlayLayer(extras, layers.outer, heightCm, persona, undefined, {
      hasTopUnderOuter: Boolean(layers.top),
      preferCleanCutout: true,
    });
  }
  // Fitted hero מלא כבר כולל רגליים — נעליים רק ב־overlay-only
  pushOverlayLayer(extras, layers.hat, heightCm, persona, undefined, stackOpts);
  pushOverlayLayer(extras, layers.glasses, heightCm, persona, undefined, stackOpts);

  return {
    hero,
    heroTracksYaw: false,
    heroScale: 1,
    heroFit: null,
    overlays: extras,
    overlayOnly: false,
  };
}

/**
 * בחירת לוק מצויר / קומבו / שכבות — הבגדים נשארים גם בסיבוב 180°.
 * לדמויות ילד/נער: שכבות על בסיס הדמות (בלי להחליף לגוף גבר/אישה).
 */
export function resolveOutfitLook(
  layers: OutfitLayers,
  yaw: number,
  female: boolean,
  heightCm = 165,
  persona: AvatarPersona = 'man',
): ResolvedOutfit {
  const shoeId = pieceCatalogId(layers.shoes);
  const hasRealShoes =
    Boolean(layers.shoes) && !isSocksPiece(layers.shoes);
  /**
   * החלפת נעליים ל־cutout רק לעקבים/מגפיים וכו׳.
   * סניקרס כבר מצוירים על הקומבו — cutout צף שובר את הלוק.
   */
  const wantsShoeSwap =
    hasRealShoes && !isPaintedDefaultShoe(shoeId);

  // Perfect-Fit מצויר (גוף+בגד) עם פריימי סיבוב — כשיש לוק ייעודי.
  // עם נעליים אמיתיות ננעלים לחזית (פריימי סיבוב לרוב בלי אותה נעל).
  const turnHero = hasRealShoes ? null : fittedTurnLook(persona, layers, yaw);
  if (turnHero) {
    const extras: ResolvedOverlay[] = [];
    // P0A: לוק סיבוב מצויר כבר כולל רגליים/נעליים — לא מדביקים cutout נעליים (כפילות)
    // כובע + משקפיים כן מעל הלוק
    pushOverlayLayer(extras, layers.hat, heightCm, persona, undefined, {
      preferCleanCutout: true,
    });
    pushOverlayLayer(extras, layers.glasses, heightCm, persona, undefined, {
      preferCleanCutout: true,
    });
    return {
      hero: turnHero,
      heroTracksYaw: true,
      heroScale: 1,
      heroFit: null,
      overlays: extras,
      overlayOnly: false,
    };
  }

  // בסיס הדמות + שכבות בגד — הגוף לא מוחלף ולא משתנה עם מידה
  if (!usesPaintedAdultLooks(persona)) {
    return resolveOverlayOnlyStack(layers, heightCm, persona);
  }

  const topId = pieceCatalogId(layers.top);
  const bottomId = pieceCatalogId(layers.bottom);
  const outerId = pieceCatalogId(layers.outer);
  const dressId = pieceCatalogId(layers.dress);

  // תחתונים בלבד / בלי בגדים — רק בסיס (בוקסרים/חזיה/משקפיים כן נחשבים לבושים)
  const visibleUnderwear =
    bottomId === 'p-boxers' || topId === 'p-bra';
  if (
    !visibleUnderwear &&
    (!topId && !outerId && !dressId && (!bottomId || bottomId === 'p-underwear')) &&
    (!layers.shoes || isSocksPiece(layers.shoes)) &&
    !layers.hat &&
    !layers.glasses
  ) {
    return {
      hero: null,
      heroTracksYaw: false,
      heroScale: 1,
      heroFit: null,
      overlays: [],
      overlayOnly: true,
    };
  }

  const realBottom = bottomId && bottomId !== 'p-underwear' ? bottomId : null;
  const shoeComboTable = female ? FITTED_SHOE_COMBOS_WOMAN : FITTED_SHOE_COMBOS;

  /** לוק מצויר עם נעל ספציפית (עקבים/מגפיים/סניקרס) */
  const shoeComboFor = (
    upperId: string | null,
    lowerId: string | null,
    shoes: string | null,
  ): ImageSourcePropType | null => {
    if (!upperId || !lowerId || !shoes) return null;
    const u = CATALOG_ALIASES[upperId] ?? upperId;
    const l = CATALOG_ALIASES[lowerId] ?? lowerId;
    const s = CATALOG_ALIASES[shoes] ?? shoes;
    return (
      shoeComboTable[`${upperId}|${lowerId}|${shoes}`] ??
      shoeComboTable[`${u}|${l}|${s}`] ??
      shoeComboTable[`${u}|${lowerId}|${shoes}`] ??
      shoeComboTable[`${upperId}|${l}|${s}`] ??
      null
    );
  };

  /**
   * Fitted / Combo hero מלא — כבר כולל רגליים.
   * ברירת מחדל: בלי cutout נעליים (מונע כפילות סניקרס+עקבים).
   * כובע/משקפיים נשארים כשכבות.
   */
  const withFittedHero = (
    hero: ImageSourcePropType | null,
    heroTracksYaw: boolean,
    _heroPiece: OutfitPiece | undefined,
    opts?: { skipShoes?: boolean },
  ): ResolvedOutfit => {
    const extras: ResolvedOverlay[] = [];
    const safeHero: ImageSourcePropType | null =
      hero ??
      (outerId ? fittedLookForId(outerId, female) : null) ??
      (topId ? fittedLookForId(topId, female) : null) ??
      (bottomId && bottomId !== 'p-underwear'
        ? fittedLookForId(bottomId, female)
        : null) ??
      (dressId ? fittedLookForId(dressId, female) : null) ??
      null;
    if (!safeHero) {
      // Fallback — לא קורסים; בסיס persona + שכבות cutout 1:1
      return resolveOverlayOnlyStack(layers, heightCm, persona);
    }
    /**
     * מדיניות יציבה: אף פעם לא מדביקים cutout נעליים צף.
     * רק לוק מצויר עם הנעל (FITTED_SHOE_COMBOS) — אחרת נשארים על הקומבו
     * (סניקרס מצוירים / יחף) בלי מדבקת מוצר.
     */
    const skipShoes = opts?.skipShoes !== undefined ? opts.skipShoes : true;
    if (!skipShoes && !isSocksPiece(layers.shoes)) {
      pushOverlayLayer(extras, layers.shoes, heightCm, persona, ['p-socks'], {
        preferCleanCutout: true,
      });
    }
    pushOverlayLayer(extras, layers.hat, heightCm, persona, undefined, {
      preferCleanCutout: true,
    });
    pushOverlayLayer(extras, layers.glasses, heightCm, persona, undefined, {
      preferCleanCutout: true,
    });
    return {
      hero: safeHero,
      heroTracksYaw,
      heroScale: 1,
      heroFit: null,
      overlays: extras,
      overlayOnly: false,
    };
  };

  if (dressId) {
    let dressHero = fittedLookForId(dressId, female);
    if (wantsShoeSwap && female) {
      dressHero =
        dressId === 'p-skirt'
          ? FITTED_SKIRT_SHOELESS_WOMAN
          : FITTED_DRESS_SHOELESS_WOMAN;
    }
    return withFittedHero(dressHero, false, layers.dress, {
      // שמלה/חצאית מצוירות — בלי cutout עקבים צף
      skipShoes: true,
    });
  }

  const comboTable = female ? FITTED_COMBOS_WOMAN : FITTED_COMBOS;
  const tripleTable = female ? FITTED_TRIPLE_COMBOS_WOMAN : FITTED_TRIPLE_COMBOS;
  const shoelessComboTable = female
    ? FITTED_COMBOS_SHOELESS_WOMAN
    : FITTED_COMBOS_SHOELESS;
  const shoelessTripleTable = female
    ? FITTED_TRIPLE_SHOELESS_WOMAN
    : FITTED_TRIPLE_SHOELESS;

  const lookupComboTable = (
    table: Record<string, ImageSourcePropType>,
    upperId: string | null,
    lowerId: string | null,
  ): ImageSourcePropType | null => {
    if (!upperId || !lowerId) return null;
    const u = CATALOG_ALIASES[upperId] ?? upperId;
    const l = CATALOG_ALIASES[lowerId] ?? lowerId;
    return (
      table[`${upperId}|${lowerId}`] ??
      table[`${u}|${l}`] ??
      table[`${upperId}|${l}`] ??
      table[`${u}|${lowerId}`] ??
      null
    );
  };

  /** קומבו Fitted לפי persona (+ aliases); עקבים/מגפיים → shoeless קודם */
  const comboFor = (
    upperId: string | null,
    lowerId: string | null,
  ): ImageSourcePropType | null => {
    if (hasRealShoes) {
      const withShoes = shoeComboFor(upperId, lowerId, shoeId);
      if (withShoes) return withShoes;
    }
    if (wantsShoeSwap) {
      const bare = lookupComboTable(shoelessComboTable, upperId, lowerId);
      if (bare) return bare;
    }
    return lookupComboTable(comboTable, upperId, lowerId);
  };

  const lookupTripleTable = (
    table: Record<string, ImageSourcePropType>,
    outer: string | null,
    top: string | null,
    bottom: string | null,
  ): ImageSourcePropType | null => {
    if (!outer || !top || !bottom) return null;
    const o = CATALOG_ALIASES[outer] ?? outer;
    const t = CATALOG_ALIASES[top] ?? top;
    const b = CATALOG_ALIASES[bottom] ?? bottom;
    const keys = [
      `${outer}|${top}|${bottom}`,
      `${o}|${t}|${b}`,
      `${o}|${top}|${bottom}`,
      `${outer}|${t}|${bottom}`,
      `${outer}|${top}|${b}`,
    ];
    for (const k of keys) {
      if (table[k]) return table[k];
    }
    return null;
  };

  const tripleComboFor = (
    outer: string | null,
    top: string | null,
    bottom: string | null,
  ): ImageSourcePropType | null => {
    if (wantsShoeSwap) {
      const bare = lookupTripleTable(shoelessTripleTable, outer, top, bottom);
      if (bare) return bare;
    }
    return lookupTripleTable(tripleTable, outer, top, bottom);
  };

  const hasCombo = (upper: string, lower: string) =>
    Boolean(comboFor(upper, lower));

  // טי+ג׳ינס עם פריימי סיבוב — גבר בלבד (לא מחליפים אישה בגוף גבר)
  // עם נעליים: חזית מצוירת (סניקרס/מגפיים) — בלי כפילות cutout / פריימי ישנים בלי נעל
  if (
    persona === 'man' &&
    !outerId &&
    realBottom === 'p-jeans' &&
    (topId === 'p-tshirt' ||
      CATALOG_ALIASES[topId ?? ''] === 'p-tshirt')
  ) {
    if (hasRealShoes) {
      const shod = comboFor(topId, realBottom);
      if (shod) {
        return withFittedHero(shod, false, layers.top, {
          skipShoes: true,
        });
      }
    }
    const frame = nearestTurnYaw(yaw);
    const hero =
      COMBO_TSHIRT_JEANS[frame] ??
      (frame <= 45
        ? COMBO_TSHIRT_JEANS[0]
        : frame <= 135
          ? COMBO_TSHIRT_JEANS[90]
          : COMBO_TSHIRT_JEANS[180]) ??
      comboFor(topId, realBottom);
    if (hero) return withFittedHero(hero, true, layers.top);
  }

  // צד/גב: לא מחליפים ל־overlay על בסיס מסתובב (נראה כהעלמת בגדים).
  // משאירים את אותו לוק חזית (קומבו / fitted / companions) לשני המינים.
  const yawFrame = nearestTurnYaw(yaw);
  if (yawFrame !== 0) {
    const turnTriple = tripleComboFor(outerId, topId, realBottom);
    if (turnTriple) {
      return withFittedHero(turnTriple, false, layers.outer ?? layers.top);
    }
    const turnCombo =
      comboFor(topId, realBottom) ??
      (!topId ? comboFor(outerId, realBottom) : null);
    if (turnCombo) {
      return withFittedHero(turnCombo, false, layers.top ?? layers.outer);
    }
    // תמיד חזית מצוירת / companions — גם כשאין turn frames
    return resolveFittedHeroWithCompanions(
      layers,
      heightCm,
      persona,
      female,
    );
  }

  // תלת־שכבתי מצויר — חולצה נראית מתחת למעיל
  const triple = tripleComboFor(outerId, topId, realBottom);
  if (triple) {
    return withFittedHero(triple, false, layers.outer ?? layers.top);
  }

  // A1: קומבו לזוג / overlay כשיש כמה שכבות בלי קומבו מלא
  const mode = outfitPresentationMode(
    { topId, bottomId, outerId, dressId },
    hasCombo,
  );

  // בלי קומבו מצויר: Fitted Look ראשי + שכבות נלוות (לא בסיס חשוף שמוחק בגדים)
  if (mode === 'overlay') {
    return resolveFittedHeroWithCompanions(layers, heightCm, persona, female);
  }

  if (mode === 'combo') {
    // קומבו חולצה+תחתון; אם יש מעיל בלי triple — open-front cutout מעל
    const topBottom = comboFor(topId, realBottom);
    if (topBottom) {
      if (outerId && layers.outer) {
        const extras: ResolvedOverlay[] = [];
        pushOverlayLayer(extras, layers.outer, heightCm, persona, undefined, {
          hasTopUnderOuter: true,
          preferCleanCutout: true,
        });
        // בלי cutout נעליים — רק לוקים מצוירים (מונע מדבקות צפות)
        pushOverlayLayer(extras, layers.hat, heightCm, persona, undefined, {
          preferCleanCutout: true,
        });
        pushOverlayLayer(extras, layers.glasses, heightCm, persona, undefined, {
          preferCleanCutout: true,
        });
        return {
          hero: topBottom,
          heroTracksYaw: false,
          heroScale: 1,
          heroFit: null,
          overlays: extras,
          overlayOnly: false,
        };
      }
      return withFittedHero(topBottom, false, layers.top);
    }
    // מעיל+תחתון מצוירים — רק כשאין Top
    const outerBottom = comboFor(outerId, realBottom);
    if (outerBottom && !topId) {
      return withFittedHero(outerBottom, false, layers.outer);
    }
    // אין נכס קומבו בפועל — אל תמחק שכבות עם מעיל בלבד
    return resolveFittedHeroWithCompanions(layers, heightCm, persona, female);
  }

  // מעיל לבד בלבד — לא כשיש שכבות אחרות
  if (mode === 'outer-priority' && outerId && !topId && !realBottom && !dressId) {
    return withFittedHero(
      fittedLookForId(outerId, female),
      false,
      layers.outer,
    );
  }
  if (outerId && (topId || realBottom || dressId)) {
    return resolveFittedHeroWithCompanions(layers, heightCm, persona, female);
  }

  // פריט יחיד — Fitted Look
  if (topId) {
    return withFittedHero(fittedLookForId(topId, female), false, layers.top);
  }
  if (realBottom) {
    return withFittedHero(
      fittedLookForId(realBottom, female),
      false,
      layers.bottom,
    );
  }

  if (layers.shoes || layers.hat || layers.glasses) {
    const piece = isSocksPiece(layers.shoes)
      ? layers.hat || layers.glasses
      : layers.shoes || layers.hat || layers.glasses;
    const heroId = pieceCatalogId(piece);
    return withFittedHero(
      heroId ? fittedLookForId(heroId, female) : null,
      false,
      piece,
    );
  }

  return {
    hero: null,
    heroTracksYaw: false,
    heroScale: 1,
    heroFit: null,
    overlays: [],
    overlayOnly: true,
  };
}
