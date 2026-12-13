import { ImageSourcePropType } from 'react-native';
import type { GarmentCategory } from '@/types';
import inventoryData from '@/data/inventory.json';
import { COLORWAY_PRODUCTS } from '@/data/catalogColorways.generated';

export type ProductCard = {
  id: string;
  title: string;
  price?: number;
  image: ImageSourcePropType;
  category: GarmentCategory;
  color: string;
  subcategory: string;
  badge?: string;
  /** מזהה שכבה להלבשת הבובה (אופציונלי) */
  layerId?: string;
  brand?: string;
  /** מזהה מותג מדויק (תואם BRANDS.id) */
  brandId?: string;
  /**
   * משפחת סגנון בתוך מותג — אותו קפוצ׳ון/טי־שירט בצבעים שונים.
   * קפוצ׳ון שחור Zara ≠ קפוצ׳ון שחור Adidas (familyId שונה).
   */
  familyId?: string;
  storeName?: string;
  storeId?: string;
  /** כתובת חנות לתצוגה */
  storeAddress?: string;
  storeArea?: string;
  latitude?: number;
  longitude?: number;
};

const BRAND_NAME_TO_ID: Record<string, string> = {
  zara: 'zara',
  castro: 'castro',
  'h&m': 'hm',
  bershka: 'bershka',
  mango: 'mango',
  renuar: 'renuar',
  'american eagle': 'ae',
  adidas: 'adidas',
  nike: 'nike',
  fox: 'fox',
  golf: 'golf',
  'pull&bear': 'pullbear',
  'foot locker': 'footlocker',
  victoria: 'victoria',
  'אלי וגדי': 'eli-gadi',
  רמי: 'rami',
  'terminal x': 'fox',
  'atelier carmel': 'atelier',
  atelier: 'atelier',
};

export function brandIdForName(brand?: string): string | undefined {
  if (!brand) return undefined;
  return BRAND_NAME_TO_ID[brand.toLowerCase()] ?? BRAND_NAME_TO_ID[brand];
}

type InvStore = {
  id: string;
  name: string;
  mall: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
};

const INV_STORES = inventoryData.stores as InvStore[];

function storeFields(storeId: string): Pick<
  ProductCard,
  'storeId' | 'storeName' | 'storeAddress' | 'storeArea' | 'latitude' | 'longitude'
> {
  const s = INV_STORES.find((x) => x.id === storeId);
  if (!s) {
    return {
      storeId,
      storeName: 'חנות',
      storeAddress: 'חיפה',
      storeArea: 'חיפה',
      latitude: 32.794,
      longitude: 34.9896,
    };
  }
  return {
    storeId: s.id,
    storeName: `${s.name} · ${s.mall}`,
    storeAddress: `${s.address}, ${s.city}`,
    storeArea: s.mall,
    latitude: s.latitude,
    longitude: s.longitude,
  };
}

/** קטלוג הלבשה — לכל פריט חנות + קואורדינטות מפוזרות בחיפה */
export const PRODUCTS: ProductCard[] = [
  {
    id: 'p-tshirt',
    title: 'טי שירט שחורה',
    price: 89,
    image: require('../../assets/images/product-tshirt-black.png'),
    category: 'Shirts',
    color: 'Black',
    subcategory: 'טי שירט',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:tshirt',
    layerId: 'w-black-shirt',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-hoodie',
    title: 'קפוצ׳ון אוברסייז בז׳',
    price: 179,
    image: require('../../assets/images/product-hoodie-beige.png'),
    category: 'Shirts',
    color: 'Beige',
    subcategory: 'אוברסייז',
    brand: 'Castro',
    brandId: 'castro',
    familyId: 'castro:hoodie',
    ...storeFields('store-castro-kiryat'),
  },
  {
    id: 'p-oxford',
    title: 'אוקספורד לבן',
    price: 149,
    image: require('../../assets/images/product-oxford-white.png'),
    category: 'Shirts',
    color: 'White',
    subcategory: 'אוקספורד',
    brand: 'H&M',
    brandId: 'hm',
    familyId: 'hm:oxford',
    layerId: 'w-white-oxford',
    ...storeFields('store-hm-technion'),
  },
  {
    id: 'p-turtleneck',
    title: 'חולצת גולף',
    price: 129,
    image: require('../../assets/images/product-turtleneck-navy.png'),
    category: 'Shirts',
    color: 'Navy',
    subcategory: 'גולף',
    brand: 'Golf',
    brandId: 'golf',
    familyId: 'golf:turtleneck',
    ...storeFields('store-golf-checkpost'),
  },
  {
    id: 'p-polo',
    title: 'פולו זית',
    price: 119,
    image: require('../../assets/images/product-polo-olive.png'),
    category: 'Shirts',
    color: 'Olive Green',
    subcategory: 'פולו',
    brand: 'Castro',
    brandId: 'castro',
    familyId: 'castro:polo',
    ...storeFields('store-castro-gc'),
  },
  {
    id: 'p-linen',
    title: 'חולצת פשתן',
    price: 169,
    image: require('../../assets/images/product-linen-beige.png'),
    category: 'Shirts',
    color: 'Beige',
    subcategory: 'פשתן',
    brand: 'H&M',
    brandId: 'hm',
    familyId: 'hm:linen',
    ...storeFields('store-hm-lev'),
  },
  {
    id: 'p-jeans',
    title: 'ג׳ינס כחול',
    price: 219,
    image: require('../../assets/images/product-jeans-blue.png'),
    category: 'Pants',
    color: 'Blue',
    subcategory: 'ג׳ינס',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:jeans',
    layerId: 'w-blue-jeans',
    ...storeFields('store-zara-gc'),
  },
  {
    id: 'p-shorts',
    title: 'ג׳ינס קצר',
    price: 159,
    image: require('../../assets/images/product-shorts-light.png'),
    category: 'Pants',
    color: 'Light Wash',
    subcategory: 'ג׳ינס קצר',
    brand: 'Pull&Bear',
    brandId: 'pullbear',
    familyId: 'pullbear:shorts',
    ...storeFields('store-pullbear-ck'),
  },
  {
    id: 'p-cargo',
    title: 'קרגו זית',
    price: 199,
    image: require('../../assets/images/product-cargo-olive.png'),
    category: 'Pants',
    color: 'Olive Green',
    subcategory: 'קרגו',
    brand: 'Terminal X',
    brandId: 'fox',
    familyId: 'fox:cargo',
    layerId: 'w-olive-cargo',
    ...storeFields('store-terminal-x'),
  },
  {
    id: 'p-sport',
    title: 'מכנס ספורט',
    price: 139,
    image: require('../../assets/images/product-sport-navy.png'),
    category: 'Pants',
    color: 'Navy',
    subcategory: 'מכנס ספורט',
    brand: 'Adidas',
    brandId: 'adidas',
    familyId: 'adidas:sport',
    ...storeFields('store-adidas-carmel'),
  },
  {
    id: 'p-chinos',
    title: 'צ׳ינו חאקי',
    price: 189,
    image: require('../../assets/images/product-chinos-khaki.png'),
    category: 'Pants',
    color: 'Khaki',
    subcategory: 'צ׳ינו',
    brand: 'Fox',
    brandId: 'fox',
    familyId: 'fox:chinos',
    ...storeFields('store-fox-city'),
  },
  {
    id: 'p-swim',
    title: 'בגד ים',
    price: 99,
    image: require('../../assets/images/product-swim-navy.png'),
    category: 'Pants',
    color: 'Navy',
    subcategory: 'בגד ים',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:swim',
    ...storeFields('store-nike-batgalim'),
  },
  {
    id: 'p-denim-jkt',
    title: 'ג׳קט ג׳ינס',
    price: 279,
    image: require('../../assets/images/product-denim-jkt-light.png'),
    category: 'Outerwear',
    color: 'Light Wash',
    subcategory: 'ג׳קט ג׳ינס',
    brand: 'Castro',
    brandId: 'castro',
    familyId: 'castro:denim-jkt',
    layerId: 'w-denim-jacket',
    ...storeFields('store-castro-gc'),
  },
  {
    id: 'p-leather',
    title: 'ז׳קט עור',
    price: 350,
    image: require('../../assets/images/product-leather-brown.png'),
    category: 'Outerwear',
    color: 'Brown',
    subcategory: 'ז׳קט עור',
    brand: 'Atelier Carmel',
    brandId: 'atelier',
    familyId: 'atelier:leather',
    ...storeFields('store-local-atelier'),
  },
  {
    id: 'p-bomber',
    title: 'בומבר שחור',
    price: 299,
    image: require('../../assets/images/product-bomber-black.png'),
    category: 'Outerwear',
    color: 'Black',
    subcategory: 'בומבר',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:bomber',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-dress',
    title: 'שמלה חומה',
    price: 199,
    image: require('../../assets/images/product-dress-brown.png'),
    category: 'Dresses',
    color: 'Brown',
    subcategory: 'שמלה',
    brand: 'Victoria',
    brandId: 'victoria',
    familyId: 'victoria:dress',
    ...storeFields('store-victoria-carmel'),
  },
  {
    id: 'p-sneakers',
    title: 'סניקרס לבנות',
    price: 329,
    image: require('../../assets/images/product-sneakers-white.png'),
    category: 'Shoes',
    color: 'White',
    subcategory: 'סניקרס',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:sneakers',
    layerId: 'w-sneakers',
    ...storeFields('store-footlocker-lev'),
  },
  {
    id: 'p-sneakers-black',
    title: 'סניקרס שחורות',
    price: 329,
    image: require('../../assets/images/product-sneakers-black.png'),
    category: 'Shoes',
    color: 'Black',
    subcategory: 'סניקרס',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:sneakers',
    ...storeFields('store-nike-batgalim'),
  },
  {
    id: 'p-boots',
    title: 'מגפוני עור',
    price: 379,
    image: require('../../assets/images/product-boots-brown.png'),
    category: 'Shoes',
    color: 'Brown',
    subcategory: 'מגפיים',
    brand: 'רמי',
    brandId: 'rami',
    familyId: 'rami:boots',
    ...storeFields('store-rami-hadar'),
  },
  {
    id: 'p-hat',
    title: 'כובע שחור',
    price: 79,
    image: require('../../assets/images/product-hat-black.png'),
    category: 'Hats',
    color: 'Black',
    subcategory: 'כובע',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:hat',
    layerId: 'w-hat',
    ...storeFields('store-eli-neve'),
  },
  {
    id: 'p-underwear',
    title: 'תחתון בוקסר',
    price: 59,
    image: require('../../assets/images/product-underwear-charcoal.png'),
    category: 'Underwear',
    color: 'Charcoal',
    subcategory: 'הלבשה תחתונה',
    brand: 'Fox',
    brandId: 'fox',
    familyId: 'fox:underwear',
    ...storeFields('store-fox-city'),
  },
  {
    id: 'p-socks',
    title: 'גרביים לבנות',
    price: 39,
    image: require('../../assets/images/product-socks-white.png'),
    category: 'Socks',
    color: 'White',
    subcategory: 'גרביים',
    brand: 'Adidas',
    brandId: 'adidas',
    familyId: 'adidas:socks',
    ...storeFields('store-adidas-carmel'),
  },
  // ——— הרחבת קטלוג ———
  {
    id: 'p-tshirt-white',
    title: 'טי שירט לבנה',
    price: 79,
    image: require('../../assets/images/product-tshirt-white.png'),
    category: 'Shirts',
    color: 'White',
    subcategory: 'טי שירט',
    brand: 'Bershka',
    brandId: 'bershka',
    familyId: 'bershka:tshirt',
    ...storeFields('store-pullbear-ck'),
  },
  {
    id: 'p-tshirt-navy',
    title: 'טי שירט נייבי',
    price: 95,
    image: require('../../assets/images/product-tshirt-navy.png'),
    category: 'Shirts',
    color: 'Navy',
    subcategory: 'טי שירט',
    brand: 'Mango',
    brandId: 'mango',
    familyId: 'mango:tshirt',
    ...storeFields('store-fox-city'),
  },
  {
    id: 'p-hoodie-black',
    title: 'קפוצ׳ון שחור',
    price: 199,
    image: require('../../assets/images/product-hoodie-black.png'),
    category: 'Shirts',
    color: 'Black',
    subcategory: 'אוברסייז',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:hoodie',
    ...storeFields('store-nike-batgalim'),
  },
  {
    id: 'p-hoodie-zara-black',
    title: 'קפוצ׳ון שחור',
    price: 189,
    image: require('../../assets/images/product-hoodie-black.png'),
    category: 'Shirts',
    color: 'Black',
    subcategory: 'אוברסייז',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:hoodie',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-hoodie-zara-beige',
    title: 'קפוצ׳ון בז׳',
    price: 189,
    image: require('../../assets/images/product-hoodie-beige.png'),
    category: 'Shirts',
    color: 'Beige',
    subcategory: 'אוברסייז',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:hoodie',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-hoodie-adidas-black',
    title: 'קפוצ׳ון שחור',
    price: 219,
    image: require('../../assets/images/product-hoodie-black.png'),
    category: 'Shirts',
    color: 'Black',
    subcategory: 'אוברסייז',
    brand: 'Adidas',
    brandId: 'adidas',
    familyId: 'adidas:hoodie',
    ...storeFields('store-adidas-carmel'),
  },
  {
    id: 'p-hoodie-castro-black',
    title: 'קפוצ׳ון שחור',
    price: 189,
    image: require('../../assets/images/product-hoodie-black.png'),
    category: 'Shirts',
    color: 'Black',
    subcategory: 'אוברסייז',
    brand: 'Castro',
    brandId: 'castro',
    familyId: 'castro:hoodie',
    ...storeFields('store-castro-kiryat'),
  },
  {
    id: 'p-hoodie-nike-navy',
    title: 'קפוצ׳ון נייבי',
    price: 199,
    image: require('../../assets/images/product-hoodie-navy.png'),
    category: 'Shirts',
    color: 'Navy',
    subcategory: 'אוברסייז',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:hoodie',
    ...storeFields('store-nike-batgalim'),
  },
  {
    id: 'p-tshirt-zara-white',
    title: 'טי שירט לבנה',
    price: 89,
    image: require('../../assets/images/product-tshirt-white.png'),
    category: 'Shirts',
    color: 'White',
    subcategory: 'טי שירט',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:tshirt',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-tshirt-zara-navy',
    title: 'טי שירט נייבי',
    price: 89,
    image: require('../../assets/images/product-tshirt-navy.png'),
    category: 'Shirts',
    color: 'Navy',
    subcategory: 'טי שירט',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:tshirt',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-tee-stripe',
    title: 'חולצת פסים',
    price: 109,
    image: require('../../assets/images/product-polo-navy.png'),
    category: 'Shirts',
    color: 'Navy',
    subcategory: 'חולצת פסים',
    brand: 'Renuar',
    brandId: 'renuar',
    familyId: 'renuar:stripe',
    ...storeFields('store-golf-checkpost'),
  },
  {
    id: 'p-cardigan',
    title: 'קרדיגן רך',
    price: 159,
    image: require('../../assets/images/product-turtleneck-beige.png'),
    category: 'Shirts',
    color: 'Beige',
    subcategory: 'קרדיגן',
    brand: 'Mango',
    brandId: 'mango',
    familyId: 'mango:cardigan',
    ...storeFields('store-terminal-x'),
  },
  {
    id: 'p-jeans-black',
    title: 'ג׳ינס שחור',
    price: 229,
    image: require('../../assets/images/product-jeans-black.png'),
    category: 'Pants',
    color: 'Black',
    subcategory: 'ג׳ינס',
    brand: 'American Eagle',
    brandId: 'ae',
    familyId: 'ae:jeans',
    ...storeFields('store-zara-german'),
  },
  {
    id: 'p-jeans-zara-black',
    title: 'ג׳ינס שחור',
    price: 219,
    image: require('../../assets/images/product-jeans-black.png'),
    category: 'Pants',
    color: 'Black',
    subcategory: 'ג׳ינס',
    brand: 'Zara',
    brandId: 'zara',
    familyId: 'zara:jeans',
    ...storeFields('store-zara-gc'),
  },
  {
    id: 'p-jeans-light',
    title: 'ג׳ינס בהיר',
    price: 209,
    image: require('../../assets/images/product-jeans-light.png'),
    category: 'Pants',
    color: 'Light Wash',
    subcategory: 'ג׳ינס',
    brand: 'Bershka',
    brandId: 'bershka',
    familyId: 'bershka:jeans',
    ...storeFields('store-castro-kiryat'),
  },
  {
    id: 'p-joggers',
    title: 'ג׳וגרס אפור',
    price: 149,
    image: require('../../assets/images/product-sport-charcoal.png'),
    category: 'Pants',
    color: 'Charcoal',
    subcategory: 'מכנס ספורט',
    brand: 'Adidas',
    brandId: 'adidas',
    familyId: 'adidas:sport',
    ...storeFields('store-adidas-carmel'),
  },
  {
    id: 'p-suit',
    title: 'חליפת שלושה חלקים שחורה',
    price: 899,
    image: require('../../assets/images/product-suit-black.png'),
    category: 'Outerwear',
    color: 'Black',
    subcategory: 'חליפה',
    brand: 'Renuar',
    brandId: 'renuar',
    familyId: 'renuar:suit',
    ...storeFields('store-golf-gc'),
  },
  {
    id: 'p-blazer',
    title: 'בלייזר כחול',
    price: 329,
    image: require('../../assets/images/product-blazer-navy.png'),
    category: 'Outerwear',
    color: 'Navy',
    subcategory: 'בלייזר',
    brand: 'Renuar',
    brandId: 'renuar',
    familyId: 'renuar:blazer',
    ...storeFields('store-golf-gc'),
  },
  {
    id: 'p-coat',
    title: 'מעיל חורף',
    price: 399,
    image: require('../../assets/images/product-coat-black.png'),
    category: 'Outerwear',
    color: 'Black',
    subcategory: 'מעיל',
    brand: 'Mango',
    brandId: 'mango',
    familyId: 'mango:coat',
    ...storeFields('store-fox-city'),
  },
  {
    id: 'p-skirt',
    title: 'חצאית מידי',
    price: 179,
    image: require('../../assets/images/product-dress-black.png'),
    category: 'Dresses',
    color: 'Black',
    subcategory: 'חצאית',
    brand: 'Victoria',
    brandId: 'victoria',
    familyId: 'victoria:skirt',
    ...storeFields('store-victoria-carmel'),
  },
  {
    id: 'p-dress-black',
    title: 'שמלה שחורה',
    price: 219,
    image: require('../../assets/images/product-dress-black.png'),
    category: 'Dresses',
    color: 'Black',
    subcategory: 'שמלה',
    brand: 'Victoria',
    brandId: 'victoria',
    familyId: 'victoria:dress',
    ...storeFields('store-victoria-carmel'),
  },
  {
    id: 'p-cap',
    title: 'כובע מצחייה',
    price: 89,
    image: require('../../assets/images/product-hat-navy.png'),
    category: 'Hats',
    color: 'Navy',
    subcategory: 'כובע מצחייה',
    brand: 'Nike',
    brandId: 'nike',
    familyId: 'nike:cap',
    ...storeFields('store-nike-batgalim'),
  },
  {
    id: 'p-sandals',
    title: 'סנדלים',
    price: 199,
    image: require('../../assets/images/product-sandals-beige.png'),
    category: 'Shoes',
    color: 'Beige',
    subcategory: 'סנדלים',
    brand: 'H&M',
    brandId: 'hm',
    familyId: 'hm:sandals',
    ...storeFields('store-hm-technion'),
  },
  ...COLORWAY_PRODUCTS,
];

export type MenuCategory = {
  id: GarmentCategory;
  label: string;
  subs: string[];
};

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'Shirts',
    label: 'חולצות',
    subs: [
      'טי שירט',
      'אוברסייז',
      'גולף',
      'אוקספורד',
      'פולו',
      'פשתן',
      'חולצת פסים',
      'קרדיגן',
    ],
  },
  {
    id: 'Pants',
    label: 'מכנסיים',
    subs: ['ג׳ינס', 'ג׳ינס קצר', 'בגד ים', 'מכנס ספורט', 'קרגו', 'צ׳ינו'],
  },
  {
    id: 'Outerwear',
    label: 'עליוניות',
    subs: ['ג׳קט ג׳ינס', 'ז׳קט עור', 'בומבר', 'בלייזר', 'מעיל'],
  },
  {
    id: 'Underwear',
    label: 'הלבשה תחתונה',
    subs: ['הלבשה תחתונה'],
  },
  {
    id: 'Dresses',
    label: 'שמלות',
    subs: ['שמלה', 'חצאית'],
  },
  {
    id: 'Shoes',
    label: 'נעליים',
    subs: ['סניקרס', 'מגפיים', 'סנדלים'],
  },
  {
    id: 'Hats',
    label: 'כובעים',
    subs: ['כובע', 'כובע מצחייה'],
  },
  {
    id: 'Socks',
    label: 'גרביים',
    subs: ['גרביים'],
  },
];

export type BrandCircle = {
  id: string;
  name: string;
  /** רקע כרטיס הלוגו */
  color: string;
  /** צבע טקסט הלוגו */
  ink: string;
  /** מילה/סימן מותג על הכרטיס */
  wordmark: string;
  initials: string;
};

export const BRANDS: BrandCircle[] = [
  { id: 'zara', name: 'Zara', color: '#111111', ink: '#FFFFFF', wordmark: 'ZARA', initials: 'ZA' },
  { id: 'castro', name: 'Castro', color: '#F4EDE4', ink: '#C45C26', wordmark: 'CASTRO', initials: 'CA' },
  { id: 'hm', name: 'H&M', color: '#E50010', ink: '#FFFFFF', wordmark: 'H&M', initials: 'HM' },
  { id: 'bershka', name: 'Bershka', color: '#FFFFFF', ink: '#111111', wordmark: 'BERSHKA', initials: 'BE' },
  { id: 'mango', name: 'Mango', color: '#F7F1E6', ink: '#8A6A2F', wordmark: 'MANGO', initials: 'MG' },
  { id: 'renuar', name: 'Renuar', color: '#1F2A36', ink: '#F2E8D5', wordmark: 'RENUAR', initials: 'RE' },
  { id: 'ae', name: 'American Eagle', color: '#B22222', ink: '#FFFFFF', wordmark: 'AE', initials: 'AE' },
  { id: 'adidas', name: 'Adidas', color: '#000000', ink: '#FFFFFF', wordmark: 'adidas', initials: 'AD' },
  { id: 'nike', name: 'Nike', color: '#111111', ink: '#FFFFFF', wordmark: 'NIKE', initials: 'NK' },
  { id: 'fox', name: 'Fox', color: '#FFF5ED', ink: '#E85D04', wordmark: 'FOX', initials: 'FX' },
  { id: 'golf', name: 'Golf', color: '#EAF3EE', ink: '#1B4332', wordmark: 'GOLF', initials: 'GO' },
  { id: 'pullbear', name: 'Pull&Bear', color: '#2B2B2B', ink: '#F5F5F5', wordmark: 'P&B', initials: 'PB' },
  { id: 'footlocker', name: 'Foot Locker', color: '#E31837', ink: '#FFFFFF', wordmark: 'FL', initials: 'FL' },
  { id: 'victoria', name: 'Victoria', color: '#F8EEF1', ink: '#8B4557', wordmark: 'Victoria', initials: 'VI' },
  { id: 'eli-gadi', name: 'אלי וגדי', color: '#E8F0EA', ink: '#2E5A3C', wordmark: 'אלי וגדי', initials: 'אג' },
  { id: 'rami', name: 'רמי', color: '#E8EEF5', ink: '#1E3A5F', wordmark: 'רמי', initials: 'רמ' },
  { id: 'atelier', name: 'Atelier Carmel', color: '#2C241B', ink: '#F5EDE3', wordmark: 'Atelier', initials: 'AC' },
];

export const PILOT_AREAS = [
  { id: 'grand-canyon', label: 'גרנד קניון', subtitle: 'חיפה · קניון' },
  { id: 'neot-peres', label: 'נאות פרס', subtitle: 'חיפה · שכונה' },
  { id: 'hadar', label: 'הדר', subtitle: 'חיפה · מרכז' },
  { id: 'all-haifa', label: 'כל חיפה', subtitle: 'פיילוט מלא' },
] as const;

export type PilotAreaId = (typeof PILOT_AREAS)[number]['id'];

export function areaLabelForId(id: string | undefined): string {
  const found = PILOT_AREAS.find((a) => a.id === id);
  return found?.label ?? 'אזור';
}

export function filterProducts(opts: {
  category?: GarmentCategory | 'All' | null;
  subcategory?: string | null;
}): ProductCard[] {
  const { category, subcategory } = opts;
  return PRODUCTS.filter((p) => {
    if (category && category !== 'All' && p.category !== category) return false;
    if (subcategory && p.subcategory !== subcategory) return false;
    return true;
  });
}

export function productById(id: string): ProductCard | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
