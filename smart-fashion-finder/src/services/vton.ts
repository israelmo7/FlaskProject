import type { AvatarPersona, GarmentCategory } from '@/types';

/** קטגוריות חנות שמתאימות ל־VTON (לא נעליים/כובע/אקססוריז) */
const VTON_CATEGORIES: readonly GarmentCategory[] = [
  'Shirts',
  'Outerwear',
  'Pants',
  'Dresses',
] as const;

/** POC + הרחבה — מזהי קטלוג עם נכס מקומי בשרת */
export const VTON_POC_GARMENT_IDS = [
  'p-tshirt',
  'p-denim-jkt',
  'p-hoodie',
  'p-oxford',
  'p-polo',
  'p-linen',
  'p-turtleneck',
  'p-jeans',
  'p-cargo',
  'p-chinos',
  'p-shorts',
  'p-bomber',
  'p-leather',
  'p-blazer',
  'p-coat',
  'p-dress',
  'p-skirt',
  'p-suit',
  'p-tank',
  'p-tee-stripe',
  'p-sport',
  'p-swim',
  'p-joggers',
] as const;
export type VtonPocGarmentId = (typeof VTON_POC_GARMENT_IDS)[number];

export function isVtonPocGarment(catalogId: string | null | undefined): boolean {
  if (!catalogId) return false;
  return (VTON_POC_GARMENT_IDS as readonly string[]).includes(catalogId);
}

/** פריט חנות מחוץ לארון הסטודיו / כל בגד עליון־תחתון־שמלה */
export function isVtonShopGarment(opts: {
  catalogId?: string | null;
  category?: GarmentCategory | null;
}): boolean {
  if (opts.category && VTON_CATEGORIES.includes(opts.category)) return true;
  return isVtonPocGarment(opts.catalogId);
}

export type VtonRequest = {
  persona: AvatarPersona;
  garmentId: VtonPocGarmentId | string;
  category?: 'upper_body' | 'lower_body' | 'dresses';
  garmentDes?: string;
  yaw?: number;
  /** URL ציבורי / static לתמונת מוצר חנות (מעבר לארון הסטודיו) */
  garmentImageUrl?: string;
};

export type VtonResponse = {
  imageUrl: string;
  mode: 'live' | 'mock';
  message?: string;
  model?: string;
  error?: string;
};

const DEFAULT_BASE =
  (typeof process !== 'undefined' &&
    process.env?.EXPO_PUBLIC_VTON_API_URL) ||
  'http://127.0.0.1:8787';

export function vtonApiBase(): string {
  return DEFAULT_BASE.replace(/\/$/, '');
}

export function vtonCategoryForGarment(
  category: GarmentCategory | undefined,
): 'upper_body' | 'lower_body' | 'dresses' {
  if (category === 'Dresses') return 'dresses';
  if (category === 'Pants') return 'lower_body';
  return 'upper_body';
}

/**
 * Calls the local VTON proxy (never send Replicate token from the client).
 */
export async function requestVtonTryOn(
  body: VtonRequest,
  signal?: AbortSignal,
): Promise<VtonResponse> {
  const res = await fetch(`${vtonApiBase()}/api/vton`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = (await res.json()) as VtonResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `VTON HTTP ${res.status}`);
  }
  if (!data.imageUrl) {
    throw new Error(data.error || 'VTON returned no imageUrl');
  }
  return data;
}

export async function vtonHealth(): Promise<{
  ok: boolean;
  live: boolean;
}> {
  const res = await fetch(`${vtonApiBase()}/health`);
  if (!res.ok) throw new Error(`VTON health ${res.status}`);
  return res.json();
}
