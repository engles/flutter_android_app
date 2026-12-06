export type OrderStatus = 'baru' | 'diproses' | 'dikirim' | 'selesai' | 'dibatalkan';
export type SetoranStatus = 'menunggu' | 'terverifikasi';

export interface Product {
  id: number;
  sku: string;
  name: string;
  variant: string;
  liters: number;
  buy_price: number;
  price: number;
  stock: number;
  category: 'Eceran' | 'UMKM' | 'Grosir';
  image: string;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  qty: number;
  unit_price: number;
  unit_buy_price: number;
  liters_per_unit: number;
  subtotal: number;
  buy_subtotal: number;
}

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  store_name: string;
  phone: string;
  address: string;
  payment_method: string;
  notes: string;
  total_liters: number;
  total_amount: number;
  total_buy_amount: number;
  status: OrderStatus;
  created_at: string;
  items: OrderItem[];
}

export interface Setoran {
  id: number;
  deposit_code: string;
  deposit_date: string;
  amount: number;
  method: string;
  depositor_name: string;
  reference_no: string;
  notes: string;
  status: SetoranStatus;
  created_at: string;
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  revenue: number;
  liters: number;
  orders: number;
}

export interface OrderReport {
  period: string;
  total_orders: number;
  total_revenue: number;
  total_buy_amount: number;
  total_liters: number;
  completed_revenue: number;
  completed_buy_amount: number;
  completed_profit: number;
  belum_disetor: number;
  total_setoran_verified: number;
  total_setoran_pending: number;
  payment_breakdown: { method: string; amount: number; count: number }[];
  product_breakdown: { name: string; qty: number; liters: number; revenue: number }[];
  daily_series: DailySeriesPoint[];
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: 'order_baru' | 'produk_baru' | 'status_order';
  ref_code: string;
  is_read: boolean;
  created_at: string;
}

export interface SourceFileEntry {
  path: string;
  project: 'flask' | 'flutter';
  content: string;
}
