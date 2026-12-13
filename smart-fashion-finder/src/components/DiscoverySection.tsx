import { useMemo } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { StockBadge } from '@/components/StockBadge';
import { BRANDS, PRODUCTS, type ProductCard } from '@/data/catalog';
import { he } from '@/i18n/he';
import type { GarmentCategory } from '@/types';
import { productStockSummary } from '@/utils/catalogStock';
import { familyColorVariants } from '@/utils/productFamily';
import { formatPriceILS } from '@/utils/stock';

type BrandRowProps = {
  selectedId?: string | null;
  onSelect?: (brandId: string) => void;
};

/** שורת מותגים — כרטיסי לוגו מלבניים */
export function BrandCircles({ selectedId, onSelect }: BrandRowProps) {
  return (
    <View className="mt-4">
      <Text className="mb-2 px-4 text-right font-bodyMedium text-[11px] text-ink-muted">
        {he.brandsRow}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2.5 px-4 pb-1"
      >
        {BRANDS.map((brand) => {
          const active = selectedId === brand.id;
          return (
            <Pressable
              key={brand.id}
              onPress={() => onSelect?.(brand.id)}
              accessibilityLabel={brand.name}
              className="items-center"
            >
              <View
                style={{
                  width: 92,
                  height: 48,
                  borderRadius: 10,
                  backgroundColor: brand.color,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 8,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? '#E07A4F' : 'rgba(40,30,20,0.12)',
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    color: brand.ink,
                    fontFamily: 'Fraunces_600SemiBold',
                    fontSize: brand.wordmark.length > 6 ? 12 : 14,
                    letterSpacing: brand.wordmark.length <= 4 ? 1.2 : 0.4,
                    textAlign: 'center',
                  }}
                >
                  {brand.wordmark}
                </Text>
              </View>
              <Text
                className="mt-1 max-w-[92px] text-center font-body text-[9px] text-ink-muted"
                numberOfLines={1}
              >
                {brand.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

type ProductGridProps = {
  onSelect: (product: ProductCard) => void;
  category?: GarmentCategory | 'All' | null;
  subcategory?: string | null;
  query?: string;
  brandId?: string | null;
};

export function ProductGrid({
  onSelect,
  category = null,
  subcategory = null,
  query = '',
  brandId = null,
}: ProductGridProps) {
  const q = query.trim().toLowerCase();

  const items = useMemo(() => {
    const filtered = PRODUCTS.filter((p) => {
      if (category && category !== 'All' && p.category !== category) return false;
      if (subcategory && p.subcategory !== subcategory) return false;
      // התאמת מותג מדויקת לפי brandId (לא partial string)
      if (brandId) {
        const pid = (p as ProductCard & { brandId?: string }).brandId;
        if (pid) {
          if (pid !== brandId) return false;
        } else {
          const brandName = BRANDS.find((b) => b.id === brandId)?.name.toLowerCase();
          const pb = (p.brand ?? '').toLowerCase();
          if (!brandName || (pb !== brandName && !pb.includes(brandName))) {
            return false;
          }
        }
      }
      if (q) {
        const blob = `${p.title} ${p.subcategory} ${p.color} ${p.brand ?? ''} ${p.storeName ?? ''}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    // בגלישה כללית (בלי חיפוש/מותג) — כרטיס אחד למשפחה; צבעים נוספים בפרטי הפריט
    const browsing = !q && !brandId;
    if (!browsing) return filtered;

    const rank = (c: string) =>
      c === 'Black' ? 0 : c === 'Navy' ? 1 : c === 'Blue' ? 2 : c === 'White' ? 3 : 4;
    const sorted = [...filtered].sort((a, b) => rank(a.color) - rank(b.color));
    const seen = new Set<string>();
    const collapsed: ProductCard[] = [];
    for (const p of sorted) {
      const key = p.familyId || p.id;
      if (seen.has(key)) continue;
      seen.add(key);
      collapsed.push(p);
    }
    return collapsed;
  }, [category, subcategory, brandId, q]);

  return (
    <View className="mt-4">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3.5 px-4 pb-12"
      >
        {items.length === 0 ? (
          <Text className="px-2 font-body text-sm text-ink-muted">
            {brandId ? he.noProductsInBrand : he.noProductsInCategory}
          </Text>
        ) : (
          items.map((product) => {
            const stock = productStockSummary(product.id, product);
            const colorCount = familyColorVariants(product).length;
            return (
              <Pressable
                key={product.id}
                onPress={() => onSelect(product)}
                className="overflow-hidden rounded-2xl border border-[#EDE8E0] bg-white"
                style={{ width: 158 }}
              >
                <View
                  className="relative items-center justify-center bg-[#FAF8F5]"
                  style={{ height: 200 }}
                >
                  <Image
                    source={product.image}
                    style={{ width: '90%', height: '90%' }}
                    resizeMode="contain"
                  />
                  <View className="absolute right-2 top-2">
                    <StockBadge status={stock.status} compact />
                  </View>
                  {typeof product.price === 'number' ? (
                    <View className="absolute bottom-2 left-2 rounded-full bg-ink/90 px-2.5 py-1">
                      <Text className="font-bodyBold text-xs text-white">
                        {formatPriceILS(product.price)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View className="px-2.5 py-2.5">
                  <Text
                    className="text-center font-bodyMedium text-xs text-ink"
                    numberOfLines={2}
                  >
                    {product.title}
                  </Text>
                  {product.brand ? (
                    <Text
                      className="mt-0.5 text-center font-body text-[10px] text-ink-muted"
                      numberOfLines={1}
                    >
                      {product.brand}
                      {colorCount > 1
                        ? ` · ${he.colorsCount.replace('{n}', String(colorCount))}`
                        : ''}
                    </Text>
                  ) : null}
                  {product.storeArea ? (
                    <Text
                      className="mt-1 text-center font-body text-[10px] text-ink-muted"
                      numberOfLines={1}
                    >
                      {product.storeArea}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
