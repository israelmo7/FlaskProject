/**
 * החלטת הצגת לוק — Fitted Look / Combo קודם (בגד יושב על הגוף).
 * Overlay stack רק כשאין נכס מצויר מתאים.
 */

export type OutfitPresentationMode =
  | 'empty'
  | 'dress'
  | 'combo'
  | 'outer-priority'
  | 'overlay'
  | 'single';

export type OutfitIds = {
  topId: string | null;
  bottomId: string | null;
  outerId: string | null;
  dressId: string | null;
};

/** תחתון אמיתי (לא תחתונים בלבד) */
export function realBottomId(bottomId: string | null): string | null {
  return bottomId && bottomId !== 'p-underwear' ? bottomId : null;
}

export function garmentSlotCount(ids: OutfitIds): number {
  const bottom = realBottomId(ids.bottomId);
  return [ids.outerId, ids.topId, bottom].filter(Boolean).length;
}

/**
 * סדר עדיפות ויזואלית (P0A — איכות + כל השכבות גלויות):
 * 1) Fitted Combo top|bottom (גם עם מעיל — המעיל מתווסף כ־open-front מעל הקומבו)
 * 2) Fitted Combo outer|bottom כשאין Top
 * 3) Overlay stack — כמה שכבות בלי קומבו מצויר
 * 4) Outerwear Fitted Look — מעיל לבד
 * 5) Fitted Look לפריט יחיד
 */
export function outfitPresentationMode(
  ids: OutfitIds,
  hasCombo: (upperId: string, lowerId: string) => boolean,
): OutfitPresentationMode {
  if (ids.dressId) return 'dress';

  const bottom = realBottomId(ids.bottomId);
  const { topId, outerId } = ids;

  if (!topId && !outerId && !bottom) return 'empty';

  // חולצה+תחתון מצוירים — גם כשיש מעיל (resolve מוסיף open-front מעל)
  if (topId && bottom && hasCombo(topId, bottom)) return 'combo';

  // מעיל+תחתון מצוירים יחד — רק בלי Top (כדי לא להסתיר חולצה)
  if (outerId && bottom && !topId && hasCombo(outerId, bottom)) return 'combo';

  // מעיל עם שכבות נוספות בלי קומבו תחתון מצויר
  if (outerId && (topId || bottom)) return 'overlay';

  // מעיל לבד
  if (outerId) return 'outer-priority';

  // שני פריטים בלי קומבו — שכבות על הבסיס
  if (garmentSlotCount(ids) >= 2) return 'overlay';

  if (topId || bottom) return 'single';
  return 'empty';
}
