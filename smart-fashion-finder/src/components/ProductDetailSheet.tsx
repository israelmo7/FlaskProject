import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StockBadge } from '@/components/StockBadge';
import { SIZE_OPTIONS_BY_CATEGORY } from '@/constants/avatar';
import type { ProductCard } from '@/data/catalog';
import { he } from '@/i18n/he';
import { isVtonShopGarment } from '@/services/vton';
import {
  isSizeSelectable,
  productStockSummary,
} from '@/utils/catalogStock';
import { openNavigation } from '@/utils/contact';
import {
  colorLabelHe,
  inStockFamilyColors,
} from '@/utils/productFamily';
import { formatPriceILS } from '@/utils/stock';
import { router } from 'expo-router';

type Props = {
  product: ProductCard | null;
  visible: boolean;
  onClose: () => void;
  onDressAvatar: (product: ProductCard, size: string) => void;
  onAddToCart: (product: ProductCard, size: string) => void;
  /** POC: Replicate VTON try-on for supported garments */
  onVtonTryOn?: (product: ProductCard, size: string) => void;
  vtonLoading?: boolean;
  preferredSize?: string;
  /** מעבר לחיפוש מלאי בחנויות למידה שנבחרה */
  onFindStock?: (product: ProductCard, size: string) => void;
  /** החלפת צבע בתוך אותה משפחת מותג+סגנון */
  onSelectVariant?: (product: ProductCard) => void;
};

function pickInitialSize(
  category: ProductCard['category'] | undefined,
  preferredSize: string,
): string {
  const opts = category
    ? SIZE_OPTIONS_BY_CATEGORY[category] ?? ['S', 'M', 'L']
    : ['S', 'M', 'L'];
  if (opts.includes(preferredSize)) return preferredSize;
  if (opts.includes('M')) return 'M';
  return opts[Math.floor(opts.length / 2)];
}

/** כרטיס פריט מלא — מידות, חנות, הלבשה לפי מידה */
export function ProductDetailSheet({
  product,
  visible,
  onClose,
  onDressAvatar,
  onAddToCart,
  onVtonTryOn,
  vtonLoading = false,
  preferredSize = 'M',
  onFindStock,
  onSelectVariant,
}: Props) {
  const { height } = useWindowDimensions();
  const [liked, setLiked] = useState(false);
  const [selectedSize, setSelectedSize] = useState(preferredSize);
  const selectedSizeRef = useRef(selectedSize);
  selectedSizeRef.current = selectedSize;
  const openedProductId = useRef<string | null>(null);

  const sizeOptions = useMemo(() => {
    if (!product) return ['S', 'M', 'L'];
    return SIZE_OPTIONS_BY_CATEGORY[product.category] ?? ['S', 'M', 'L', 'XL'];
  }, [product]);

  const stock = useMemo(
    () => (product ? productStockSummary(product.id, product) : null),
    [product],
  );

  const colorOptions = useMemo(
    () => (product ? inStockFamilyColors(product) : []),
    [product],
  );

  const selectedAvail = useMemo(() => {
    if (!stock) return null;
    return stock.sizes.find((s) => s.size === selectedSize) ?? null;
  }, [stock, selectedSize]);

  // אתחול מידה רק בפתיחת מוצר חדש — לא לדרוס בחירה כש־preferredSize מתעדכן
  useEffect(() => {
    if (!visible || !product) return;
    if (openedProductId.current === product.id) return;
    openedProductId.current = product.id;
    setLiked(false);
    const initial = pickInitialSize(product.category, preferredSize);
    // אם המידה הראשונית אזלה — עבור למידה זמינה
    const summary = productStockSummary(product.id, product);
    if (isSizeSelectable(product.id, initial, product)) {
      setSelectedSize(initial);
    } else {
      const firstIn = summary.sizes.find((s) => s.qty > 0)?.size;
      setSelectedSize(firstIn ?? initial);
    }
  }, [visible, product?.id, product?.category, preferredSize]);

  useEffect(() => {
    if (!visible) openedProductId.current = null;
  }, [visible]);

  if (!product || !stock) return null;

  const canNavigate =
    typeof product.latitude === 'number' && typeof product.longitude === 'number';
  const sizeSoldOut = selectedAvail ? selectedAvail.qty <= 0 : false;

  const onNavigate = () => {
    if (!canNavigate) return;
    openNavigation(
      product.latitude!,
      product.longitude!,
      product.storeName || product.title,
    );
  };

  const goFindStock = () => {
    const size = selectedSizeRef.current;
    if (onFindStock) {
      onFindStock(product, size);
      return;
    }
    onClose();
    router.push({
      pathname: '/stores',
      params: {
        category: product.category,
        color: product.color,
        subcategory: product.subcategory,
        size,
        label: product.title,
      },
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-ink/45">
        <Pressable className="flex-1" onPress={onClose} />
        <View
          className="rounded-t-3xl bg-white px-5 pb-10 pt-3"
          style={{ maxHeight: height * 0.88 }}
        >
          <View className="mb-3 items-center">
            <View className="h-1.5 w-12 rounded-full bg-[#D9D3C9]" />
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="relative mb-4 items-center overflow-hidden rounded-2xl bg-[#FAF8F5]">
              <Image
                source={product.image}
                resizeMode="contain"
                style={{ width: '100%', height: Math.min(340, height * 0.38) }}
              />
              <Pressable
                onPress={() => setLiked((v) => !v)}
                hitSlop={10}
                accessibilityLabel={he.favorite}
                className="absolute right-3 top-3 rounded-full bg-white/95 p-2.5 shadow-sm"
              >
                <Ionicons
                  name={liked ? 'heart' : 'heart-outline'}
                  size={22}
                  color={liked ? '#C45C4A' : '#1A1A1A'}
                />
              </Pressable>
            </View>

            <Text className="text-right font-display text-2xl text-ink">
              {product.title}
            </Text>

            <View className="mt-2 flex-row items-center justify-between">
              <Text className="font-bodyBold text-xl text-teal">
                {typeof product.price === 'number'
                  ? formatPriceILS(product.price)
                  : '—'}
              </Text>
              <StockBadge
                status={selectedAvail?.status ?? stock.status}
                extra={
                  selectedAvail && selectedAvail.qty > 0 && stock.storesWithStock > 0
                    ? he.stockAtStores.replace('{n}', String(stock.storesWithStock))
                    : selectedAvail && selectedAvail.qty <= 0
                      ? undefined
                      : stock.storesWithStock > 0
                        ? he.stockAtStores.replace('{n}', String(stock.storesWithStock))
                        : undefined
                }
              />
            </View>

            {colorOptions.length > 1 ? (
              <View className="mt-4">
                <Text className="mb-2 text-right font-bodyMedium text-xs text-ink-muted">
                  {he.chooseColorHint}
                </Text>
                <View className="flex-row flex-wrap justify-end">
                  {colorOptions.map((variant) => {
                    const active = variant.id === product.id;
                    return (
                      <Pressable
                        key={variant.id}
                        onPress={() => {
                          if (active || !onSelectVariant) return;
                          onSelectVariant(variant);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`${he.colorLabel} ${colorLabelHe(variant.color)}`}
                        style={{
                          marginBottom: 8,
                          marginLeft: 8,
                          borderRadius: 999,
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          backgroundColor: active ? '#1A1A1A' : '#F3F0EB',
                          borderWidth: active ? 0 : 1,
                          borderColor: 'rgba(40,30,20,0.1)',
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: 'DMSans_600SemiBold',
                            fontSize: 13,
                            color: active ? '#fff' : '#1A1A1A',
                          }}
                        >
                          {colorLabelHe(variant.color)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Text className="mb-2 mt-4 text-right font-bodyMedium text-xs text-ink-muted">
              {he.chooseSizeHint}
            </Text>
            <View className="flex-row flex-wrap justify-end">
              {stock.sizes.map((row) => {
                const active = selectedSize === row.size;
                const soldOut = row.qty <= 0;
                const chipBg = soldOut
                  ? '#EDE8E0'
                  : active
                    ? '#1F6B63'
                    : row.status === 'low_stock'
                      ? '#F8E6C8'
                      : row.status === 'in_stock'
                        ? '#D8F0E4'
                        : '#F3F0EB';
                const chipFg = soldOut
                  ? '#8A847C'
                  : active
                    ? '#FFFFFF'
                    : row.status === 'low_stock'
                      ? '#8A5A12'
                      : row.status === 'in_stock'
                        ? '#1B6B45'
                        : '#1A1A1A';
                return (
                  <Pressable
                    key={row.size}
                    disabled={soldOut}
                    onPress={() => setSelectedSize(row.size)}
                    style={{
                      marginBottom: 8,
                      marginLeft: 8,
                      minWidth: 52,
                      alignItems: 'center',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      backgroundColor: chipBg,
                      opacity: soldOut ? 0.55 : 1,
                      borderWidth: active ? 0 : 1,
                      borderColor: 'rgba(40,30,20,0.08)',
                    }}
                    accessibilityState={{ disabled: soldOut, selected: active }}
                    accessibilityLabel={`${row.size} · ${
                      soldOut
                        ? he.outOfStock
                        : row.status === 'low_stock'
                          ? he.lowStock
                          : he.inStock
                    }`}
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSans_700Bold',
                        fontSize: 14,
                        color: chipFg,
                        textDecorationLine: soldOut ? 'line-through' : 'none',
                      }}
                    >
                      {row.size}
                    </Text>
                    <Text
                      style={{
                        marginTop: 2,
                        fontFamily: 'DMSans_400Regular',
                        fontSize: 9,
                        color: active && !soldOut ? 'rgba(255,255,255,0.9)' : chipFg,
                      }}
                    >
                      {soldOut
                        ? he.outOfStock
                        : row.status === 'low_stock'
                          ? he.lowStock
                          : he.inStock}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {selectedAvail ? (
              <Text className="mb-1 text-right font-body text-[11px] text-ink-muted">
                {selectedAvail.qty <= 0
                  ? he.sizeOutOfStock
                  : selectedAvail.status === 'low_stock'
                    ? he.sizeLowStock
                    : he.sizeInStock}
                {selectedAvail.qty > 0 ? ` · ${selectedAvail.qty}` : ''}
              </Text>
            ) : null}

            <View className="mt-2 gap-2 rounded-2xl bg-[#F7F4EF] px-4 py-3">
              <Row label={he.brandLabel} value={product.brand || '—'} />
              <Row label={he.storeLabel} value={product.storeName || '—'} />
              <Row
                label={he.storeLocationLabel}
                value={product.storeArea || product.storeAddress || 'חיפה'}
              />
              <Row
                label={he.addressLabel}
                value={product.storeAddress || '—'}
              />
              <Row label={he.category} value={product.subcategory} />
            </View>

            <Pressable
              onPress={goFindStock}
              className="mt-4 flex-row items-center justify-center rounded-2xl bg-[#E07A4F] py-3.5"
              accessibilityRole="button"
              accessibilityLabel={he.findStockInStores}
            >
              <Ionicons name="storefront-outline" size={18} color="#fff" />
              <Text className="mr-2 font-bodyBold text-[15px] text-white">
                {he.findStockInStores}
              </Text>
            </Pressable>

            {canNavigate ? (
              <Pressable
                onPress={onNavigate}
                className="mt-2 flex-row items-center justify-center rounded-2xl border border-[#E07A4F] bg-white py-3"
                accessibilityRole="button"
                accessibilityLabel={he.navigate}
              >
                <Ionicons name="navigate" size={18} color="#E07A4F" />
                <Text className="mr-2 font-bodyBold text-[15px] text-[#E07A4F]">
                  {he.navigate}
                </Text>
              </Pressable>
            ) : null}

            <View className="mt-3 flex-row gap-3">
              <Pressable
                disabled={sizeSoldOut}
                onPress={() => {
                  if (sizeSoldOut) return;
                  const size = selectedSizeRef.current;
                  onAddToCart(product, size);
                  onClose();
                }}
                className={`flex-1 flex-row items-center justify-center rounded-2xl border border-[#D9D3C9] py-3.5 ${
                  sizeSoldOut ? 'bg-[#F3F0EB] opacity-60' : 'bg-white'
                }`}
              >
                <Ionicons name="cart-outline" size={18} color="#12161C" />
                <Text className="mr-2 font-bodyBold text-sm text-ink">
                  {he.addToCart}
                </Text>
              </Pressable>
              <Pressable
                disabled={sizeSoldOut}
                onPress={() => {
                  if (sizeSoldOut) return;
                  const size = selectedSizeRef.current;
                  onDressAvatar(product, size);
                  onClose();
                }}
                className={`flex-1 flex-row items-center justify-center rounded-2xl py-3.5 ${
                  sizeSoldOut ? 'bg-[#9A9590]' : 'bg-ink'
                }`}
              >
                <Ionicons name="body-outline" size={18} color="#fff" />
                <Text className="mr-2 font-bodyBold text-sm text-white">
                  {he.dressOnAvatar}
                </Text>
              </Pressable>
            </View>

            {onVtonTryOn &&
            isVtonShopGarment({
              catalogId: product.id,
              category: product.category,
            }) ? (
              <View className="mt-3">
                <Pressable
                  disabled={vtonLoading}
                  onPress={() => {
                    const size = selectedSizeRef.current;
                    onVtonTryOn(product, size);
                    onClose();
                  }}
                  className={`flex-row items-center justify-center rounded-2xl py-3.5 ${
                    vtonLoading ? 'bg-[#9BB8B4]' : 'bg-teal'
                  }`}
                >
                  <Ionicons name="sparkles-outline" size={18} color="#fff" />
                  <Text className="mr-2 font-bodyBold text-sm text-white">
                    {vtonLoading ? he.dressVtonLoading : he.dressVtonPrecise}
                  </Text>
                </Pressable>
                <Text className="mt-1.5 text-center font-body text-[11px] text-ink-muted">
                  {he.dressVtonHint}
                </Text>
              </View>
            ) : null}

            <Pressable onPress={onClose} className="mt-4 items-center py-2">
              <Text className="font-bodyMedium text-sm text-ink-muted">
                {he.closeMenu}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="flex-1 text-left font-bodyMedium text-sm text-ink">
        {value}
      </Text>
      <Text className="font-body text-xs text-ink-muted">{label}</Text>
    </View>
  );
}
