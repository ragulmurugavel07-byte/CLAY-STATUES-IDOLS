export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string | null;
  display_order: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category_slug: string;
  deity: string | null;
  price: number;
  discount_price: number | null;
  stock: number;
  size: string;
  weight: string;
  material: string;
  images: string[];
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_festival_special: boolean;
  is_active: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  title: string;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  min_order_value: number;
  max_discount: number | null;
  is_active: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  image_url: string | null;
  unit_price: number;
  quantity: number;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface TrackingEvent {
  status: string;
  note: string;
  updated_at: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface CustomerProfile {
  id: string;
  email?: string;
  phone?: string;
  full_name: string;
  role: 'customer' | 'admin';
  is_active?: boolean;
  addresses: CustomerAddress[];
  created_at?: string;
}

export interface CustomerSummary extends CustomerProfile {
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  coupon_code: string | null;
  payment_method: 'cod' | 'razorpay';
  payment_status: PaymentStatus;
  status: OrderStatus;
  tracking_number?: string | null;
  tracking_carrier?: string | null;
  tracking_note?: string | null;
  estimated_delivery?: string | null;
  tracking_history?: TrackingEvent[];
  created_at: string;
  order_items?: OrderItem[];
}

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface WishlistLine {
  product: Product;
  addedAt: number;
}

export interface ShippingAddress {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
}

export const FREE_SHIPPING_THRESHOLD = 1999;
export const SHIPPING_FEE = 99;

export const formatINR = (value: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

export const effectivePrice = (p: Product): number =>
  p.discount_price != null && p.discount_price < p.price ? p.discount_price : p.price;

export const discountPercent = (p: Product): number | null => {
  if (p.discount_price == null || p.discount_price >= p.price || p.price === 0) return null;
  return Math.round(((p.price - p.discount_price) / p.price) * 100);
};

export const orderStatusFlow: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const orderStatusLabel: Record<OrderStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const getOrderStepIndex = (status: OrderStatus): number => {
  const normalized = status === 'packed' ? 'processing' : status;
  return orderStatusFlow.indexOf(normalized);
};
