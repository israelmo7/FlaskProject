import { PRODUCTS, type ProductCard } from '@/data/catalog';
import { productStockSummary } from '@/utils/catalogStock';

const COLOR_HE: Record<string, string> = {
  Black: 'שחור',
  White: 'לבן',
  Navy: 'נייבי',
  Blue: 'כחול',
  Beige: 'בז׳',
  Brown: 'חום',
  'Olive Green': 'זית',
  Khaki: 'חאקי',
  Charcoal: 'אפור',
  'Light Wash': 'בהיר',
};

export function colorLabelHe(color: string): string {
  return COLOR_HE[color] ?? color;
}

/** כל וריאנטי הצבע באותה משפחה (אותו מותג + סגנון) */
export function familyColorVariants(product: ProductCard): ProductCard[] {
  if (!product.familyId) return [product];
  const list = PRODUCTS.filter((p) => p.familyId === product.familyId);
  return list.length > 0 ? list : [product];
}

/**
 * צבעים לבחירה בפרטי פריט — רק כאלה שיש להם מלאי בחנות/ברשת
 * (סטטוס לא אזל).
 */
export function inStockFamilyColors(product: ProductCard): ProductCard[] {
  return familyColorVariants(product).filter((p) => {
    const stock = productStockSummary(p.id, p);
    return stock.totalQty > 0 && stock.status !== 'out_of_stock';
  });
}
