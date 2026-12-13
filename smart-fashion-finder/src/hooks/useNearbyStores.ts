import { useMemo } from 'react';
import inventoryData from '@/data/inventory.json';
import type {
  GarmentAnalysis,
  InventoryItem,
  SearchFilters,
  Store,
  StoreMatch,
} from '@/types';
import { haversineKm, type Coordinates } from '@/utils/distance';
import { hasSizeInStock } from '@/utils/storeMeta';

const stores = inventoryData.stores as Store[];
const inventory = inventoryData.inventory as InventoryItem[];

function colorTokens(color: string): string[] {
  return color
    .toLowerCase()
    .split(/[\s\-/]+/)
    .filter((t) => t.length > 2);
}

/** קירוב צבעים בין קטלוג למלאי (Blue↔Indigo וכו׳) */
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

function matchesAnalysis(
  item: InventoryItem,
  analysis: GarmentAnalysis,
  mode: 'strict' | 'category' = 'strict',
): boolean {
  const categoryOk = item.category === analysis.category;
  const genderOk =
    item.gender === 'Unisex' ||
    analysis.gender === 'Unisex' ||
    item.gender === analysis.gender;
  if (!categoryOk || !genderOk) return false;
  if (mode === 'category') return true;
  return colorsOverlap(item.color, analysis.color);
}

function matchesFilters(item: InventoryItem, filters: SearchFilters): boolean {
  const categoryOk =
    filters.category === 'All' || item.category === filters.category;
  const genderOk =
    filters.gender === 'All' ||
    item.gender === 'Unisex' ||
    item.gender === filters.gender;
  return categoryOk && genderOk;
}

export function useNearbyStores(
  userCoords: Coordinates,
  options: {
    analysis?: GarmentAnalysis | null;
    filters?: SearchFilters;
    /** כשפועל — מציגים רק חנויות שיש בהן את המידה */
    onlyMySize?: boolean;
    /** על הדרך — מרחיב מעט את הרדיוס (דמו פיילוט) */
    onTheWay?: boolean;
  } = {},
): StoreMatch[] {
  const { analysis, filters, onlyMySize = false, onTheWay = false } = options;

  return useMemo(() => {
    const preferredSize = filters?.preferredSize ?? 'All';
    const radiusBoost = onTheWay ? 1.5 : 1;

    const collect = (mode: 'strict' | 'category') => {
      const rows: StoreMatch[] = [];
      for (const item of inventory) {
        if (analysis && !matchesAnalysis(item, analysis, mode)) continue;
        if (filters && !matchesFilters(item, filters)) continue;

        const store = stores.find((s) => s.id === item.storeId);
        if (!store) continue;

        const distanceKm = haversineKm(userCoords, {
          latitude: store.latitude,
          longitude: store.longitude,
        });

        if (filters && distanceKm > filters.distanceKm * radiusBoost) continue;

        const sizeMatch = hasSizeInStock(item, preferredSize);
        if (onlyMySize && preferredSize !== 'All' && !sizeMatch) continue;

        rows.push({
          store,
          item,
          distanceKm,
          hasPreferredSize: preferredSize === 'All' ? true : sizeMatch,
        });
      }
      return rows;
    };

    // קודם התאמת צבע מדויקת; אם אין תוצאות — קטגוריה בלבד (מעבר מחנות/צ׳אט לא נשאר ריק)
    let matches = collect('strict');
    if (analysis && matches.length === 0) {
      matches = collect('category');
    }

    return matches.sort((a, b) => {
      if (a.hasPreferredSize !== b.hasPreferredSize) {
        return a.hasPreferredSize ? -1 : 1;
      }
      const boutiqueBoost =
        Number(Boolean(b.store.isBoutique)) - Number(Boolean(a.store.isBoutique));
      if (boutiqueBoost !== 0 && a.item.stockStatus !== 'out_of_stock') {
        return boutiqueBoost > 0 ? 1 : -1;
      }
      const stockRank = (s: string) =>
        s === 'in_stock' ? 0 : s === 'low_stock' ? 1 : 2;
      const byStock = stockRank(a.item.stockStatus) - stockRank(b.item.stockStatus);
      if (byStock !== 0) return byStock;
      return a.distanceKm - b.distanceKm;
    });
  }, [userCoords, analysis, filters, onlyMySize, onTheWay]);
}

export function getStoreById(id: string): Store | undefined {
  return stores.find((s) => s.id === id);
}
