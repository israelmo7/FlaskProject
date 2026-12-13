import { SIZE_OPTIONS_BY_CATEGORY } from '@/constants/avatar';
import type { ProductCard } from '@/data/catalog';
import inventoryData from '@/data/inventory.json';
import type {
  GarmentCategory,
  InventoryItem,
  SizeStock,
  StockStatus,
} from '@/types';

/** מלאי לפי מידה + סטטוס לתצוגה בכניסה לבגד */
export type SizeAvailability = SizeStock & { status: StockStatus };

export type ProductStockSummary = {
  productId: string;
  /** סטטוס רשת (מקסימום זמינות בין המידות) */
  status: StockStatus;
  sizes: SizeAvailability[];
  /** כמה חנויות עם מלאי > 0 */
  storesWithStock: number;
  totalQty: number;
  /** האם סוכם מ־inventory אמיתי (ולא רק hash דמו) */
  fromInventory: boolean;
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

function colorTokens(color: string): string[] {
  return color
    .toLowerCase()
    .split(/[\s\-/]+/)
    .filter((t) => t.length > 2);
}

const COLOR_ALIASES: Record<string, string[]> = {
  blue: ['blue', 'indigo', 'denim'],
  indigo: ['indigo', 'blue', 'denim'],
  black: ['black', 'charcoal'],
  charcoal: ['charcoal', 'black', 'grey', 'gray'],
  beige: ['beige', 'cream', 'khaki'],
  cream: ['cream', 'beige'],
  white: ['white', 'cream'],
  brown: ['brown', 'camel', 'cognac'],
  camel: ['camel', 'brown', 'beige'],
};

function colorsOverlap(a: string, b: string): boolean {
  const ta = colorTokens(a);
  const tb = colorTokens(b);
  if (!ta.length || !tb.length) return false;
  if (ta.some((t) => tb.some((u) => t.includes(u) || u.includes(t)))) return true;
  for (const t of ta) {
    const aliases = COLOR_ALIASES[t] ?? [t];
    if (tb.some((u) => aliases.some((al) => u.includes(al) || al.includes(u)))) {
      return true;
    }
  }
  return false;
}

const inventory = inventoryData.inventory as InventoryItem[];

function inventoryRowsForProduct(product: ProductCard): InventoryItem[] {
  const sub = (product.subcategory || '').toLowerCase();
  const strict = inventory.filter(
    (i) =>
      i.category === product.category &&
      colorsOverlap(i.color, product.color) &&
      (!sub ||
        i.subcategory.toLowerCase().includes(sub.slice(0, 4)) ||
        sub.includes(i.subcategory.toLowerCase().slice(0, 4)) ||
        i.name.toLowerCase().includes(sub.slice(0, 4))),
  );
  if (strict.length > 0) return strict;
  return inventory.filter(
    (i) =>
      i.category === product.category && colorsOverlap(i.color, product.color),
  );
}

function summaryFromInventory(
  productId: string,
  product: ProductCard,
  rows: InventoryItem[],
): ProductStockSummary {
  const sizeOpts = sizesForCategory(product.category);
  const qtyBySize = new Map<string, number>();
  for (const s of sizeOpts) qtyBySize.set(s, 0);

  const stores = new Set<string>();
  for (const row of rows) {
    let rowQty = 0;
    for (const sz of row.sizeStock || []) {
      if (!qtyBySize.has(sz.size)) continue;
      qtyBySize.set(sz.size, (qtyBySize.get(sz.size) || 0) + sz.qty);
      rowQty += sz.qty;
    }
    if (rowQty > 0 || row.stockStatus !== 'out_of_stock') {
      stores.add(row.storeId);
    }
  }

  const sizes: SizeAvailability[] = sizeOpts.map((size) => {
    const qty = qtyBySize.get(size) || 0;
    return { size, qty, status: statusForQty(qty) };
  });
  const totalQty = sizes.reduce((n, s) => n + s.qty, 0);
  const storesWithStock =
    stores.size > 0
      ? stores.size
      : totalQty > 0
        ? 1
        : 0;

  return {
    productId,
    status: rollupStatus(sizes),
    sizes,
    storesWithStock,
    totalQty,
    fromInventory: true,
  };
}

function summaryDeterministic(
  productId: string,
  category?: GarmentCategory | null,
): ProductStockSummary {
  const sizesOpts = sizesForCategory(category);
  const seed = hash32(productId);
  const sizes: SizeAvailability[] = sizesOpts.map((size, i) => {
    const r = hash32(`${productId}|${size}|${i}`);
    const bucket = r % 100;
    let qty: number;
    if (bucket < 12) qty = 0;
    else if (bucket < 34) qty = 1 + (r % 2);
    else qty = 3 + (r % 8);
    if (size === 'M' && qty === 0 && seed % 3 !== 0) qty = 2;
    return { size, qty, status: statusForQty(qty) };
  });
  const totalQty = sizes.reduce((n, s) => n + s.qty, 0);
  const storesWithStock =
    totalQty === 0 ? 0 : 1 + (hash32(`${productId}|stores`) % 4);

  return {
    productId,
    status: rollupStatus(sizes),
    sizes,
    storesWithStock,
    totalQty,
    fromInventory: false,
  };
}

/**
 * מלאי לתצוגה בכניסה לבגד — מעדיף סיכום מ־inventory לפי קטגוריה+צבע,
 * אחרת דמו דטרמיניסטי (יש / מלאי נמוך / אזל תמיד מוצגים).
 */
export function productStockSummary(
  productId: string,
  product?: ProductCard | null,
): ProductStockSummary {
  if (product) {
    const rows = inventoryRowsForProduct(product);
    if (rows.length > 0) {
      return summaryFromInventory(productId, product, rows);
    }
    return summaryDeterministic(productId, product.category);
  }
  return summaryDeterministic(productId, null);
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
