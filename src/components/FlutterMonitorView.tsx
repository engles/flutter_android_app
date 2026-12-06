import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type { AppNotification, Order, OrderReport, OrderStatus, Product, Setoran } from '../types';
import { formatDateTime, formatRupiah, ORDER_STATUS_META } from '../utils/format';

interface ProductFormPayload {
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

interface FlutterMonitorViewProps {
  products: Product[];
  orders: Order[];
  report: OrderReport | null;
  setoranList: Setoran[];
  notifications: AppNotification[];
  onRefresh: () => void;
  onUpdateStatus: (orderId: number, status: OrderStatus) => Promise<void>;
  onDeleteAllOrders: () => Promise<void>;
  onCreateSetoran: (payload: {
    amount: number;
    method: string;
    depositor_name: string;
    deposit_date: string;
    reference_no: string;
    notes: string;
  }) => Promise<void>;
  onVerifySetoran: (setoranId: number) => Promise<void>;
  onDeleteSetoran: (setoranId: number) => Promise<void>;
  onClearSetoran: () => Promise<void>;
  onCreateProduct: (payload: ProductFormPayload) => Promise<void>;
  onUpdateProduct: (productId: number, payload: ProductFormPayload) => Promise<void>;
  onDeleteProduct: (productId: number) => Promise<void>;
  onDeleteAllProducts: () => Promise<void>;
  onMarkAllNotificationsRead: () => Promise<void>;
  onMarkNotificationRead: (id: number) => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: 'Pouch 1 Liter',
    url: '/src/assets/images/oil_pouch_1l_1796457530970.jpg',
  },
  {
    label: 'Botol 2 Liter',
    url: '/src/assets/images/oil_pouch_2l_1796457530953.jpg',
  },
  {
    label: 'Jerigen 5 Liter',
    url: '/src/assets/images/oil_jerigen_5l_1796457531868.jpg',
  },
  {
    label: 'Jerigen 18 Liter',
    url: '/src/assets/images/oil_jerigen_18l_1796457533752.jpg',
  },
];

export const FlutterMonitorView: React.FC<FlutterMonitorViewProps> = ({
  products,
  orders,
  report,
  setoranList,
  notifications,
  onRefresh,
  onUpdateStatus,
  onDeleteAllOrders,
  onCreateSetoran,
  onVerifySetoran,
  onDeleteSetoran,
  onClearSetoran,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onDeleteAllProducts,
  onMarkAllNotificationsRead,
  onMarkNotificationRead,
}) => {
  const [androidTab, setAndroidTab] = useState<'orders' | 'report' | 'setoran' | 'products'>('orders');
  const [desktopTab, setDesktopTab] = useState<'orders' | 'products'>('orders');
  const [statusFilter, setStatusFilter] = useState<'semua' | OrderStatus>('semua');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showSetoranSheet, setShowSetoranSheet] = useState(false);
  const [showNotifSheet, setShowNotifSheet] = useState(false);
  const [showProductSheet, setShowProductSheet] = useState(false);
  const [dismissedBannerId, setDismissedBannerId] = useState<number | null>(null);

  // Android confirmation overlay state
  const [androidConfirm, setAndroidConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Desktop confirmation state
  const [confirmDeleteAllOrders, setConfirmDeleteAllOrders] = useState(false);
  const [confirmDeleteAllProducts, setConfirmDeleteAllProducts] = useState(false);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<number | null>(null);

  // Setoran form state
  const [setoranAmount, setSetoranAmount] = useState('');
  const [setoranMethod, setSetoranMethod] = useState('Transfer BCA');
  const [depositorName, setDepositorName] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [setoranNotes, setSetoranNotes] = useState('');
  const [submittingSetoran, setSubmittingSetoran] = useState(false);

  // Product form state (supports Add & Edit)
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodVariant, setProdVariant] = useState('');
  const [prodLiters, setProdLiters] = useState('2');
  const [prodBuyPrice, setProdBuyPrice] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('100');
  const [prodCategory, setProdCategory] = useState<'Eceran' | 'UMKM' | 'Grosir'>('Eceran');
  const [prodSku, setProdSku] = useState('');
  const [prodImage, setProdImage] = useState(IMAGE_PRESETS[1].url);
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [productSavedBanner, setProductSavedBanner] = useState<string | null>(null);

  const filteredOrders =
    statusFilter === 'semua' ? orders : orders.filter((o) => o.status === statusFilter);

  const newOrderCount = orders.filter((o) => o.status === 'baru').length;
  const unreadNotifications = notifications.filter((n) => !n.is_read);
  const latestUnread = unreadNotifications[0];

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdVariant('');
    setProdLiters('2');
    setProdBuyPrice('');
    setProdPrice('');
    setProdStock('100');
    setProdCategory('Eceran');
    setProdSku('');
    setProdImage(IMAGE_PRESETS[1].url);
  };

  const populateProductForm = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdVariant(p.variant);
    setProdLiters(String(p.liters));
    setProdBuyPrice(String(p.buy_price));
    setProdPrice(String(p.price));
    setProdStock(String(p.stock));
    setProdCategory(p.category);
    setProdSku(p.sku);
    setProdImage(p.image || IMAGE_PRESETS[1].url);
  };

  const handleOpenSetoranSheet = () => {
    if (report && report.belum_disetor > 0) {
      setSetoranAmount(String(report.belum_disetor));
    } else {
      setSetoranAmount('');
    }
    setShowSetoranSheet(true);
  };

  const handleSubmitSetoran = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(setoranAmount);
    if (!amountNum || amountNum <= 0 || !depositorName.trim()) return;
    setSubmittingSetoran(true);
    try {
      await onCreateSetoran({
        amount: amountNum,
        method: setoranMethod,
        depositor_name: depositorName.trim(),
        deposit_date: new Date().toISOString().slice(0, 10),
        reference_no: referenceNo.trim(),
        notes: setoranNotes.trim(),
      });
      setDepositorName('');
      setReferenceNo('');
      setSetoranNotes('');
      setShowSetoranSheet(false);
    } finally {
      setSubmittingSetoran(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent, fromSheet = false) => {
    e.preventDefault();
    const litersNum = Number(prodLiters);
    const buyPriceNum = Number(prodBuyPrice);
    const priceNum = Number(prodPrice);
    const stockNum = Number(prodStock) || 0;
    if (!prodName.trim() || !prodVariant.trim() || litersNum <= 0 || buyPriceNum <= 0 || priceNum <= 0) {
      return;
    }

    setSubmittingProduct(true);
    try {
      const payload: ProductFormPayload = {
        sku: prodSku.trim(),
        name: prodName.trim(),
        variant: prodVariant.trim(),
        liters: litersNum,
        buy_price: buyPriceNum,
        price: priceNum,
        stock: stockNum,
        category: prodCategory,
        image: prodImage,
      };
      if (editingProductId !== null) {
        await onUpdateProduct(editingProductId, payload);
        setProductSavedBanner(`${payload.name} (${payload.variant}) berhasil diperbarui.`);
      } else {
        await onCreateProduct(payload);
        setProductSavedBanner(`${payload.name} (${payload.variant}) ditambahkan dan tampil di Form Order.`);
      }
      resetProductForm();
      if (fromSheet) setShowProductSheet(false);
    } finally {
      setSubmittingProduct(false);
    }
  };

  const androidTitles: Record<typeof androidTab, string> = {
    orders: 'Orderan Masuk',
    report: 'Laporan Orderan',
    setoran: 'Menu Setoran',
    products: 'Produk Minyak',
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      {/* Left: Interactive Flutter Android Companion Preview */}
      <div className="lg:col-span-5 xl:col-span-4 flex flex-col items-center">
        <div className="w-full max-w-[390px] bg-stone-900 rounded-[36px] p-3 shadow-xl border border-stone-800">
          <div className="bg-[#FAFAF8] rounded-[28px] overflow-hidden flex flex-col h-[700px] relative">
            {/* Android AppBar with Notification Bell */}
            <div className="bg-white border-b border-stone-200 px-4 h-14 flex items-center justify-between shrink-0">
              <div>
                <div className="text-[11px] font-medium text-amber-700">Flutter Android</div>
                <div className="text-sm font-bold text-stone-900">{androidTitles[androidTab]}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowNotifSheet(true)}
                  aria-label="Buka notifikasi order"
                  className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-stone-100 flex items-center justify-center text-stone-700 relative"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifications.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Segarkan data Android"
                  className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-stone-100 flex items-center justify-center text-stone-700"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Heads-up Push Notification Banner inside Android screen */}
            {latestUnread && latestUnread.id !== dismissedBannerId && (
              <div className="mx-3 mt-3 p-3 rounded-2xl bg-stone-900 text-white flex items-start justify-between gap-2.5 shadow-md">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-amber-400">
                    Notifikasi Masuk
                  </div>
                  <div className="text-xs font-bold truncate mt-0.5">{latestUnread.title}</div>
                  <div className="text-[11px] text-stone-300 leading-snug mt-0.5">
                    {latestUnread.message}
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await onMarkNotificationRead(latestUnread.id);
                      setAndroidTab(latestUnread.type === 'produk_baru' ? 'products' : 'orders');
                    }}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-semibold rounded-lg"
                  >
                    Buka
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedBannerId(latestUnread.id)}
                    className="px-2.5 py-1 text-stone-400 hover:text-white text-[10px]"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}

            {/* Android Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {androidTab === 'orders' && (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(['semua', 'baru', 'diproses', 'dikirim', 'selesai'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                          statusFilter === st
                            ? 'bg-amber-600 text-white'
                            : 'bg-white border border-stone-200 text-stone-700'
                        }`}
                      >
                        {st === 'semua' ? 'Semua' : ORDER_STATUS_META[st].label}
                      </button>
                    ))}
                  </div>

                  {orders.length > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-700">
                        {filteredOrders.length} Order Ditampilkan
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAndroidConfirm({
                            title: 'Hapus Semua Order?',
                            message: 'Seluruh data orderan masuk akan dihapus permanen.',
                            confirmLabel: 'Hapus Semua',
                            onConfirm: onDeleteAllOrders,
                          })
                        }
                        className="px-2.5 py-1 border border-red-200 text-red-700 text-[11px] font-semibold rounded-lg"
                      >
                        Hapus Semua
                      </button>
                    </div>
                  )}

                  {filteredOrders.length === 0 ? (
                    <div className="py-16 text-center text-xs text-stone-500">
                      Tidak ada orderan pada filter ini.
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="w-full text-left bg-white border border-stone-200 rounded-2xl p-3.5 hover:border-amber-400 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs mb-1">
                          <span className="font-mono font-semibold text-stone-700">{o.order_code}</span>
                          <span className={`font-bold ${ORDER_STATUS_META[o.status].textClass}`}>
                            {ORDER_STATUS_META[o.status].label}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-stone-900 truncate">
                          {o.customer_name} {o.store_name ? `(${o.store_name})` : ''}
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          {o.total_liters} Liter · {o.payment_method}
                        </div>
                        <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between">
                          <span className="text-sm font-bold text-stone-900 tabular-nums">
                            {formatRupiah(o.total_amount)}
                          </span>
                          <span className="text-xs font-semibold text-amber-700">Proses →</span>
                        </div>
                      </button>
                    ))
                  )}
                </>
              )}

              {androidTab === 'report' && report && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-white border border-stone-200 rounded-2xl p-3.5">
                      <div className="text-[11px] text-stone-500">Total Omzet (Jual)</div>
                      <div className="text-sm font-bold text-stone-900 mt-1 tabular-nums">
                        {formatRupiah(report.total_revenue)}
                      </div>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl p-3.5">
                      <div className="text-[11px] text-stone-500">Volume Minyak</div>
                      <div className="text-sm font-bold text-stone-900 mt-1 tabular-nums">
                        {report.total_liters} Liter
                      </div>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl p-3.5">
                      <div className="text-[11px] text-stone-500">Total Order</div>
                      <div className="text-sm font-bold text-stone-900 mt-1 tabular-nums">
                        {report.total_orders} Transaksi
                      </div>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl p-3.5">
                      <div className="text-[11px] text-stone-500">Belum Disetor (Beli)</div>
                      <div className="text-sm font-bold text-amber-700 mt-1 tabular-nums">
                        {formatRupiah(report.belum_disetor)}
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200 rounded-2xl p-4">
                    <div className="text-[11px] text-stone-500">Laba Order Selesai (Jual − Beli)</div>
                    <div
                      className={`text-base font-bold mt-1 tabular-nums ${
                        report.completed_profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatRupiah(report.completed_profit)}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-1 tabular-nums">
                      Jual {formatRupiah(report.completed_revenue)} − Beli{' '}
                      {formatRupiah(report.completed_buy_amount)}
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5">
                    <div className="text-xs font-bold text-stone-900">Metode Pembayaran</div>
                    {report.payment_breakdown.map((pm) => (
                      <div key={pm.method} className="flex justify-between text-xs">
                        <span className="text-stone-600">
                          {pm.method} ({pm.count})
                        </span>
                        <span className="font-bold text-stone-900 tabular-nums">
                          {formatRupiah(pm.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {androidTab === 'setoran' && (
                <div className="space-y-3 pb-16">
                  <div className="bg-stone-900 text-white rounded-2xl p-4">
                    <div className="text-xs text-stone-300">
                      Kas Belum Disetor (Basis Harga Beli)
                    </div>
                    <div className="text-xl font-bold mt-1 tabular-nums">
                      {formatRupiah(report?.belum_disetor || 0)}
                    </div>
                    <div className="text-[11px] text-stone-400 mt-1 tabular-nums">
                      Wajib setor order selesai: {formatRupiah(report?.completed_buy_amount || 0)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-700">Riwayat Setoran</span>
                    <div className="flex items-center gap-1.5">
                      {setoranList.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setAndroidConfirm({
                              title: 'Bersihkan Setoran?',
                              message: 'Semua catatan setoran akan dihapus permanen.',
                              confirmLabel: 'Bersihkan',
                              onConfirm: onClearSetoran,
                            })
                          }
                          className="px-2.5 py-1.5 border border-red-200 text-red-700 text-xs font-semibold rounded-lg"
                        >
                          Bersihkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleOpenSetoranSheet}
                        className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Setoran</span>
                      </button>
                    </div>
                  </div>

                  {setoranList.length === 0 ? (
                    <div className="py-10 text-center text-xs text-stone-500">
                      Belum ada catatan setoran.
                    </div>
                  ) : (
                    setoranList.map((s) => (
                      <div key={s.id} className="bg-white border border-stone-200 rounded-2xl p-3.5 space-y-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-stone-500 font-mono">
                            {s.deposit_code} · {s.deposit_date}
                          </span>
                          <span
                            className={`font-bold ${
                              s.status === 'terverifikasi' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {s.status === 'terverifikasi' ? 'Terverifikasi' : 'Menunggu'}
                          </span>
                        </div>
                        <div className="text-base font-bold text-stone-900 tabular-nums">
                          {formatRupiah(s.amount)}
                        </div>
                        <div className="text-xs text-stone-600">
                          {s.depositor_name} · {s.method}
                        </div>
                        <div className="flex items-center justify-between pt-1.5">
                          {s.status === 'menunggu' ? (
                            <button
                              type="button"
                              onClick={() => onVerifySetoran(s.id)}
                              className="px-3 py-1.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-xs font-semibold text-stone-700"
                            >
                              Verifikasi
                            </button>
                          ) : (
                            <span className="text-[11px] text-stone-400">Sah</span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setAndroidConfirm({
                                title: 'Hapus Setoran?',
                                message: `Hapus ${s.deposit_code} sebesar ${formatRupiah(s.amount)}?`,
                                confirmLabel: 'Hapus',
                                onConfirm: () => onDeleteSetoran(s.id),
                              })
                            }
                            className="px-2.5 py-1 text-red-700 hover:bg-red-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {androidTab === 'products' && (
                <div className="space-y-3 pb-14">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-700">
                      {products.length} Produk
                    </span>
                    <div className="flex items-center gap-1.5">
                      {products.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setAndroidConfirm({
                              title: 'Hapus Semua Produk?',
                              message: 'Semua produk akan dihapus dari katalog & form order.',
                              confirmLabel: 'Hapus Semua',
                              onConfirm: onDeleteAllProducts,
                            })
                          }
                          className="px-2.5 py-1.5 border border-red-200 text-red-700 text-xs font-semibold rounded-lg"
                        >
                          Hapus Semua
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          resetProductForm();
                          setShowProductSheet(true);
                        }}
                        className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Produk</span>
                      </button>
                    </div>
                  </div>

                  {products.length === 0 ? (
                    <div className="py-10 text-center text-xs text-stone-500">
                      Belum ada produk minyak goreng.
                    </div>
                  ) : (
                    products.map((p) => (
                      <div key={p.id} className="bg-white border border-stone-200 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] text-stone-500 font-mono">
                              {p.category} · {p.sku}
                            </div>
                            <div className="text-sm font-bold text-stone-900 truncate">{p.name}</div>
                            <div className="text-xs text-stone-500">
                              {p.variant} · {p.liters} L · Stok {p.stock}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold text-stone-900 tabular-nums">
                              Jual {formatRupiah(p.price)}
                            </div>
                            <div className="text-[11px] text-stone-500 tabular-nums">
                              Beli {formatRupiah(p.buy_price)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-1 border-t border-stone-100">
                          <button
                            type="button"
                            onClick={() => {
                              populateProductForm(p);
                              setShowProductSheet(true);
                            }}
                            className="px-2.5 py-1 text-stone-700 hover:bg-stone-100 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setAndroidConfirm({
                                title: 'Hapus Produk?',
                                message: `Hapus ${p.name} (${p.variant}) dari form order?`,
                                confirmLabel: 'Hapus',
                                onConfirm: () => onDeleteProduct(p.id),
                              })
                            }
                            className="px-2.5 py-1 text-red-700 hover:bg-red-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Android Bottom NavigationBar (4 Tabs) */}
            <div className="bg-white border-t border-stone-200 grid grid-cols-4 h-16 shrink-0">
              <button
                type="button"
                onClick={() => setAndroidTab('orders')}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                  androidTab === 'orders' ? 'text-amber-700' : 'text-stone-500'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Order ({newOrderCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setAndroidTab('report')}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                  androidTab === 'report' ? 'text-amber-700' : 'text-stone-500'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Laporan</span>
              </button>
              <button
                type="button"
                onClick={() => setAndroidTab('setoran')}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                  androidTab === 'setoran' ? 'text-amber-700' : 'text-stone-500'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>Setoran</span>
              </button>
              <button
                type="button"
                onClick={() => setAndroidTab('products')}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                  androidTab === 'products' ? 'text-amber-700' : 'text-stone-500'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Produk</span>
              </button>
            </div>

            {/* Android Confirmation Dialog Overlay */}
            {androidConfirm && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-5 z-40">
                <div className="bg-white rounded-2xl p-5 w-full space-y-3 shadow-xl">
                  <div className="font-bold text-sm text-stone-900">{androidConfirm.title}</div>
                  <p className="text-xs text-stone-600">{androidConfirm.message}</p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAndroidConfirm(null)}
                      className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await androidConfirm.onConfirm();
                        setAndroidConfirm(null);
                      }}
                      className="px-3.5 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl"
                    >
                      {androidConfirm.confirmLabel}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Android Bottom Sheet: Notifications Feed */}
            {showNotifSheet && (
              <div className="absolute inset-0 bg-black/50 flex items-end z-30">
                <div className="bg-white w-full rounded-t-3xl p-5 max-h-[82%] flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                    <span className="font-bold text-sm text-stone-900">
                      Notifikasi Masuk ({unreadNotifications.length} baru)
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadNotifications.length > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllNotificationsRead}
                          className="text-xs font-semibold text-amber-700 hover:underline"
                        >
                          Tandai Dibaca
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowNotifSheet(false)}
                        className="p-1.5 rounded-lg hover:bg-stone-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="overflow-y-auto py-3 space-y-2.5">
                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-xs text-stone-500">
                        Belum ada notifikasi.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.is_read) await onMarkNotificationRead(n.id);
                            setAndroidTab(n.type === 'produk_baru' ? 'products' : 'orders');
                            setShowNotifSheet(false);
                          }}
                          className={`w-full text-left p-3 rounded-xl border transition-colors ${
                            n.is_read
                              ? 'bg-white border-stone-200'
                              : 'bg-amber-50/80 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-stone-900">{n.title}</span>
                            {!n.is_read && (
                              <span className="text-[10px] font-bold text-amber-700">BARU</span>
                            )}
                          </div>
                          <div className="text-xs text-stone-600 mt-0.5">{n.message}</div>
                          <div className="text-[10px] text-stone-400 mt-1 tabular-nums">
                            {formatDateTime(n.created_at)}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Android Bottom Sheet: Order Detail */}
            {selectedOrder && (
              <div className="absolute inset-0 bg-black/50 flex items-end z-20">
                <div className="bg-white w-full rounded-t-3xl p-5 max-h-[82%] overflow-y-auto space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm text-stone-900">
                      {selectedOrder.order_code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="p-1.5 rounded-lg hover:bg-stone-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-sm font-bold text-stone-900">{selectedOrder.customer_name}</div>
                  <div className="text-xs text-stone-600">{selectedOrder.address}</div>
                  <div className="border-t border-stone-100 pt-2 space-y-1">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs">
                        <span>
                          {item.product_name} × {item.qty}
                        </span>
                        <span className="font-semibold tabular-nums">{formatRupiah(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-stone-200 pt-2 flex justify-between font-bold text-sm">
                    <span>Total ({selectedOrder.total_liters} L)</span>
                    <span className="tabular-nums">{formatRupiah(selectedOrder.total_amount)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {selectedOrder.status === 'baru' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateStatus(selectedOrder.id, 'diproses');
                          setSelectedOrder(null);
                        }}
                        className="flex-1 py-2.5 px-3 bg-amber-600 text-white text-xs font-semibold rounded-xl"
                      >
                        Proses Order
                      </button>
                    )}
                    {selectedOrder.status === 'diproses' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateStatus(selectedOrder.id, 'dikirim');
                          setSelectedOrder(null);
                        }}
                        className="flex-1 py-2.5 px-3 bg-amber-600 text-white text-xs font-semibold rounded-xl"
                      >
                        Kirim Sekarang
                      </button>
                    )}
                    {selectedOrder.status === 'dikirim' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateStatus(selectedOrder.id, 'selesai');
                          setSelectedOrder(null);
                        }}
                        className="flex-1 py-2.5 px-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl"
                      >
                        Tandai Selesai
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Android Bottom Sheet: Create Setoran */}
            {showSetoranSheet && (
              <div className="absolute inset-0 bg-black/50 flex items-end z-20">
                <form
                  onSubmit={handleSubmitSetoran}
                  className="bg-white w-full rounded-t-3xl p-5 space-y-3 max-h-[88%] overflow-y-auto"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-stone-900">Catat Setoran Baru</span>
                    <button
                      type="button"
                      onClick={() => setShowSetoranSheet(false)}
                      className="p-1.5 rounded-lg hover:bg-stone-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Nominal setoran diambil dari harga beli order selesai.
                  </div>
                  <input
                    type="number"
                    required
                    value={setoranAmount}
                    onChange={(e) => setSetoranAmount(e.target.value)}
                    placeholder="Nominal setoran harga beli (Rp)"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg tabular-nums"
                  />
                  <select
                    value={setoranMethod}
                    onChange={(e) => setSetoranMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white"
                  >
                    <option value="Tunai">Tunai ke Kasir</option>
                    <option value="Transfer BCA">Transfer BCA</option>
                    <option value="Transfer BRI">Transfer BRI</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={depositorName}
                    onChange={(e) => setDepositorName(e.target.value)}
                    placeholder="Nama penyetor / kurir"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="No. referensi transfer (opsional)"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={setoranNotes}
                    onChange={(e) => setSetoranNotes(e.target.value)}
                    placeholder="Catatan setoran"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={submittingSetoran}
                    className="w-full py-2.5 bg-amber-600 text-white text-xs font-semibold rounded-xl"
                  >
                    {submittingSetoran ? 'Menyimpan...' : 'Simpan Setoran'}
                  </button>
                </form>
              </div>
            )}

            {/* Android Bottom Sheet: Tambah / Edit Produk */}
            {showProductSheet && (
              <div className="absolute inset-0 bg-black/50 flex items-end z-20">
                <form
                  onSubmit={(e) => handleSubmitProduct(e, true)}
                  className="bg-white w-full rounded-t-3xl p-5 space-y-2.5 max-h-[88%] overflow-y-auto"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-stone-900">
                      {editingProductId !== null ? 'Edit Produk' : 'Tambah Produk Baru'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProductSheet(false);
                        resetProductForm();
                      }}
                      className="p-1.5 rounded-lg hover:bg-stone-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Nama produk (mis. Minyak Goreng Premium)"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={prodVariant}
                    onChange={(e) => setProdVariant(e.target.value)}
                    placeholder="Varian kemasan (mis. Botol 3 Liter)"
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      required
                      value={prodLiters}
                      onChange={(e) => setProdLiters(e.target.value)}
                      placeholder="Isi Liter"
                      className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg tabular-nums"
                    />
                    <input
                      type="number"
                      min="0"
                      required
                      value={prodStock}
                      onChange={(e) => setProdStock(e.target.value)}
                      placeholder="Stok"
                      className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="1000"
                      required
                      value={prodBuyPrice}
                      onChange={(e) => setProdBuyPrice(e.target.value)}
                      placeholder="Harga beli (Rp)"
                      className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg tabular-nums"
                    />
                    <input
                      type="number"
                      min="1000"
                      required
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="Harga jual (Rp)"
                      className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <select
                    value={prodCategory}
                    onChange={(e) =>
                      setProdCategory(e.target.value as 'Eceran' | 'UMKM' | 'Grosir')
                    }
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white"
                  >
                    <option value="Eceran">Eceran</option>
                    <option value="UMKM">UMKM</option>
                    <option value="Grosir">Grosir</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submittingProduct}
                    className="w-full py-2.5 bg-amber-600 text-white text-xs font-semibold rounded-xl"
                  >
                    {submittingProduct
                      ? 'Menyimpan...'
                      : editingProductId !== null
                        ? 'Simpan Perubahan'
                        : 'Simpan ke Form Order'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Desktop Operations Queue + Add/Edit/Delete Product Console */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-6">
        <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setDesktopTab('orders')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              desktopTab === 'orders' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Orderan Masuk ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setDesktopTab('products')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              desktopTab === 'products' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Tambah, Edit &amp; Hapus Produk ({products.length})
          </button>
        </div>

        {desktopTab === 'orders' ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-100">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900">
                  Pantau Orderan Masuk (Live Sync)
                </h2>
                <p className="text-sm text-stone-500 mt-0.5">
                  Order baru otomatis memicu notifikasi lonceng dan banner di aplikasi Android.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 self-start">
                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                  {(['semua', 'baru', 'diproses', 'dikirim', 'selesai'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        statusFilter === st
                          ? 'bg-white text-stone-900 shadow-sm'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {st === 'semua' ? 'Semua' : ORDER_STATUS_META[st].label}
                    </button>
                  ))}
                </div>
                {orders.length > 0 && (
                  confirmDeleteAllOrders ? (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl text-xs">
                      <span className="font-semibold text-red-800">Hapus semua order?</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteAllOrders();
                          setConfirmDeleteAllOrders(false);
                        }}
                        className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg"
                      >
                        Ya, Hapus Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAllOrders(false)}
                        className="px-2 py-1 text-stone-700 hover:bg-stone-200 rounded-lg font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAllOrders(true)}
                      className="px-3.5 py-2 border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Semua Order</span>
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-xs text-stone-500">
                    <th className="py-3 pr-4 font-semibold">Kode &amp; Waktu</th>
                    <th className="py-3 pr-4 font-semibold">Pemesan</th>
                    <th className="py-3 pr-4 font-semibold text-right">Volume</th>
                    <th className="py-3 pr-4 font-semibold text-right">Total</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-stone-50/70">
                      <td className="py-3.5 pr-4 align-top">
                        <div className="font-mono font-semibold text-stone-900 text-xs">{o.order_code}</div>
                        <div className="text-xs text-stone-500 mt-0.5 tabular-nums">
                          {formatDateTime(o.created_at)}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <div className="font-semibold text-stone-900">{o.customer_name}</div>
                        <div className="text-xs text-stone-500">
                          {o.store_name ? `${o.store_name} · ` : ''}
                          {o.payment_method}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 align-top text-right tabular-nums text-stone-700 font-medium">
                        {o.total_liters} L
                      </td>
                      <td className="py-3.5 pr-4 align-top text-right tabular-nums font-bold text-stone-900">
                        {formatRupiah(o.total_amount)}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <span className={`text-xs font-bold ${ORDER_STATUS_META[o.status].textClass}`}>
                          {ORDER_STATUS_META[o.status].label}
                        </span>
                      </td>
                      <td className="py-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {o.status === 'baru' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(o.id, 'diproses')}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                            >
                              Proses
                            </button>
                          )}
                          {o.status === 'diproses' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(o.id, 'dikirim')}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                            >
                              Kirim
                            </button>
                          )}
                          {o.status === 'dikirim' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(o.id, 'selesai')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Selesai</span>
                            </button>
                          )}
                          {o.status === 'selesai' && (
                            <span className="text-xs text-stone-400">Tuntas</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-stone-500">
                        Belum ada orderan untuk status ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-4 mb-1">
                <h2 className="font-display text-xl font-bold text-stone-900">
                  {editingProductId !== null ? 'Edit Produk Minyak Goreng' : 'Tambah Produk Minyak Goreng'}
                </h2>
                {editingProductId !== null && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
              <p className="text-sm text-stone-500 mb-5">
                {editingProductId !== null
                  ? 'Perbarui data produk, lalu simpan agar katalog Form Order ikut berubah.'
                  : 'Produk yang ditambahkan di sini atau lewat aplikasi Flutter Android langsung tampil di katalog Form Order.'}
              </p>

              {productSavedBanner && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3">
                  <span>{productSavedBanner}</span>
                  <button
                    type="button"
                    onClick={() => setProductSavedBanner(null)}
                    className="text-emerald-700 hover:underline shrink-0"
                  >
                    Tutup
                  </button>
                </div>
              )}

              <form onSubmit={(e) => handleSubmitProduct(e, false)} className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Produk *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Contoh: Minyak Goreng Kelapa Murni"
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Varian Kemasan *</label>
                  <input
                    type="text"
                    required
                    value={prodVariant}
                    onChange={(e) => setProdVariant(e.target.value)}
                    placeholder="Contoh: Botol 3 Liter"
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Isi Volume (Liter) *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={prodLiters}
                    onChange={(e) => setProdLiters(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Harga Beli (Rp) *</label>
                  <input
                    type="number"
                    min="1000"
                    required
                    value={prodBuyPrice}
                    onChange={(e) => setProdBuyPrice(e.target.value)}
                    placeholder="42000"
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    min="1000"
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="48000"
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Stok *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Kategori</label>
                  <select
                    value={prodCategory}
                    onChange={(e) =>
                      setProdCategory(e.target.value as 'Eceran' | 'UMKM' | 'Grosir')
                    }
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-600"
                  >
                    <option value="Eceran">Eceran</option>
                    <option value="UMKM">UMKM</option>
                    <option value="Grosir">Grosir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Kode SKU (Opsional)</label>
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="Otomatis jika dikosongkan"
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg font-mono focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Foto Kemasan</label>
                  <select
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-600"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 pt-2 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={submittingProduct}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    {submittingProduct
                      ? 'Menyimpan...'
                      : editingProductId !== null
                        ? 'Simpan Perubahan Produk'
                        : 'Tambah Produk ke Form Order'}
                  </button>
                  {editingProductId !== null && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="px-4 py-2.5 border border-stone-200 hover:bg-stone-50 text-stone-700 text-sm font-semibold rounded-xl"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-base font-bold text-stone-900">
                  Daftar Produk Aktif di Form Order ({products.length})
                </h3>
                {products.length > 0 && (
                  <div className="flex items-center gap-2">
                    {confirmDeleteAllProducts ? (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl text-xs">
                        <span className="font-semibold text-red-800">Hapus semua produk?</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteAllProducts();
                            resetProductForm();
                            setConfirmDeleteAllProducts(false);
                          }}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg"
                        >
                          Ya, Hapus Semua
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAllProducts(false)}
                          className="px-2.5 py-1 text-stone-700 hover:bg-stone-200 rounded-lg font-semibold"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAllProducts(true)}
                        className="px-3.5 py-2 border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Semua Produk</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-xs text-stone-500">
                      <th className="py-2.5 pr-4 font-semibold">SKU &amp; Kategori</th>
                      <th className="py-2.5 pr-4 font-semibold">Produk</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Volume</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Stok</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Harga Beli</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Harga Jual</th>
                      <th className="py-2.5 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/70">
                        <td className="py-3 pr-4">
                          <div className="font-mono text-xs font-semibold text-stone-900">{p.sku}</div>
                          <div className="text-xs text-stone-500">{p.category}</div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-stone-900">{p.name}</div>
                          <div className="text-xs text-stone-500">{p.variant}</div>
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums">{p.liters} L</td>
                        <td className="py-3 pr-4 text-right tabular-nums">{p.stock}</td>
                        <td className="py-3 pr-4 text-right text-stone-600 tabular-nums">{formatRupiah(p.buy_price)}</td>
                        <td className="py-3 pr-4 text-right font-bold tabular-nums">{formatRupiah(p.price)}</td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                populateProductForm(p);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1.5 border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {confirmDeleteProductId === p.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteProduct(p.id);
                                    if (editingProductId === p.id) resetProductForm();
                                    setConfirmDeleteProductId(null);
                                  }}
                                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(null)}
                                  className="px-2 py-1 text-xs text-stone-600 hover:bg-stone-200 rounded-lg"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(p.id)}
                                className="px-2.5 py-1.5 border border-stone-200 hover:bg-red-50 hover:border-red-200 text-red-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-stone-500">
                          Semua produk telah dihapus. Gunakan formulir di atas untuk menambahkan produk baru.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
