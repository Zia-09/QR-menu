export type Language = 'en' | 'ur';

export interface LocalizedText {
  en: string;
  ur: string;
}

export interface AppLimits {
  maxItemQuantity: number;
  maxCartItems: number;
  maxNoteLength: number;
}

export interface RestaurantConfig {
  restaurantName: LocalizedText;
  tagline: LocalizedText;
  logo: string;
  whatsappNumber: string;
  currency: string;
  tables: number[];
  openingHours: LocalizedText;
  isOpen: boolean;
  closedMessage: LocalizedText;
  serviceChargePercent: number;
  themeColor: string;
  defaultLanguage: Language;
  liveUrl: string;
  isSampleMenu: boolean;
  limits: AppLimits;
}

export interface MenuCategory {
  id: string;
  name: LocalizedText;
}

export interface MenuSize {
  id: string;
  name: LocalizedText;
  price: number;
}

export interface MenuAddOn {
  id: string;
  name: LocalizedText;
  price: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number;
  image: string;
  popular: boolean;
  spicy: boolean;
  soldOut: boolean;
  sizes: MenuSize[];
  addOns: MenuAddOn[];
}

export interface MenuData {
  _note?: string;
  categories: MenuCategory[];
  items: MenuItem[];
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  name: LocalizedText;
  sizeId: string | null;
  sizeName: LocalizedText | null;
  unitPrice: number;
  addOns: MenuAddOn[];
  quantity: number;
  note: string;
}

export interface OrderSummary {
  orderRef: string;
  tableNumber: number;
  items: CartItem[];
  subtotal: number;
  serviceCharge: number;
  serviceChargePercent: number;
  total: number;
  createdAt: Date;
}
