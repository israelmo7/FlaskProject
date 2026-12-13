import { SIZE_OPTIONS_BY_CATEGORY } from '@/constants/avatar';
import type { ProductCard } from '@/data/catalog';
import type { GarmentCategory, SizeStock, StockStatus } from '@/types';

/** מלאי לפי מידה + סטטוס לתצוגה בכניסה לבגד */
export type SizeAvailability = SizeStock & { status: StockStatus };

export type ProductStockSummary = {
  productId: string;
  /** סטטוס רשת (מקסימום זמינות בין המידות) */
  status: StockStatus;
  sizes: SizeAvailability[];
  /** כמה חנויות עם מלאי > 0 (דמו דטרמיניסטי) */
  storesWithStock: number;
  totalQty: number;
};

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function statusForQty(qty: number): StockStatus {
  if (qty <= 0) return 'out_of_stock';
  if (qty <= 2) return 'low_stock';
  return 'in_stock';
}

function rollupStatus(sizes: SizeAvailability[]): StockStatus {
  if (sizes.some((s) => s.status === 'in_stock')) return 'in_stock';
  if (sizes.some((s) => s.status === 'low_stock')) return 'low_stock';
  return 'out_of_stock';
}

function sizesForCategory(category?: GarmentCategory | null): string[] {
  if (category && SIZE_OPTIONS_BY_CATEGORY[category]) {
    return SIZE_OPTIONS_BY_CATEGORY[category];
  }
  return ['XS', 'S', 'M', 'L', 'XL'];
}

/**
 * מלאי דמו דטרמיניסטי לכל פריט קטלוג — מידה+כמות+סטטוס.
 * מבטיח שכל כניסה לבגד מציגה יש / מלאי נמוך / אזל (לא רשימה ריקה).
 * לא מייבא את מערך PRODUCTS (תמונות) — אפשר להריץ ב־smoke/Node.
 */
export function productStockSummary(
  productId: string,
  product?: ProductCard | null,
): ProductStockSummary {
  const sizesOpts = sizesForCategory(product?.category ?? null);

  const seed = hash32(productId);
  const sizes: SizeAvailability[] = sizesOpts.map((size, i) => {
    const r = hash32(`${productId}|${size}|${i}`);
    // ~12% אזל, ~22% מלאי נמוך, השאר יש
    const bucket = r % 100;
    let qty: number;
    if (bucket < 12) qty = 0;
    else if (bucket < 34) qty = 1 + (r % 2); // 1–2
    else qty = 3 + (r % 8); // 3–10
    // מידת M נוטה להיות זמינה יותר (אמון בקנייה)
    if (size === 'M' && qty === 0 && seed % 3 !== 0) qty = 2;
    return { size, qty, status: statusForQty(qty) };
  });

  const totalQty = sizes.reduce((n, s) => n + s.qty, 0);
  const storesWithStock =
    totalQty === 0 ? 0 : 1 + (hash32(`${productId}|stores`) % 4); // 1–4

  return {
    productId,
    status: rollupStatus(sizes),
    sizes,
    storesWithStock,
    totalQty,
  };
}

export function sizeAvailability(
  productId: string,
  size: string,
  product?: ProductCard | null,
): SizeAvailability | null {
  const summary = productStockSummary(productId, product);
  return summary.sizes.find((s) => s.size === size) ?? null;
}

export function isSizeSelectable(
  productId: string,
  size: string,
  product?: ProductCard | null,
): boolean {
  const row = sizeAvailability(productId, size, product);
  return Boolean(row && row.qty > 0);
}
