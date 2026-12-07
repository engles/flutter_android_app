import { useCallback, useEffect, useState } from 'react';
import { OrderPortalView } from './components/OrderPortalView';
import { FlutterMonitorView } from './components/FlutterMonitorView';
import { ReportsSetoranView } from './components/ReportsSetoranView';
import { SourceCodeView } from './components/SourceCodeView';
import { fetchJson } from './utils/api';
import type {
  AppNotification,
  Order,
  OrderReport,
  OrderStatus,
  Product,
  Setoran,
} from './types';

type AppTab = 'order' | 'android' | 'reports' | 'source';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('order');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [report, setReport] = useState<OrderReport | null>(null);
  const [reportPeriod, setReportPeriod] = useState<string>('semua');
  const [setoranList, setSetoranList] = useState<Setoran[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (periodOverride?: string, attempt = 0) => {
      const activePeriod = periodOverride ?? reportPeriod;
      try {
        const [prodData, ordData, repData, setData, notifData] = await Promise.all([
          fetchJson<Product[]>('/api/products'),
          fetchJson<Order[]>('/api/orders'),
          fetchJson<OrderReport>(`/api/reports?period=${encodeURIComponent(activePeriod)}`),
          fetchJson<Setoran[]>('/api/setoran'),
          fetchJson<AppNotification[]>('/api/notifications'),
        ]);
        setProducts(prodData);
        setOrders(ordData);
        setReport(repData);
        setSetoranList(setData);
        setNotifications(notifData);
        setApiError(null);
      } catch (err) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return loadAll(activePeriod, 1);
        }
        setApiError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dari server. Silakan muat ulang.'
        );
      } finally {
        setLoading(false);
      }
    },
    [reportPeriod]
  );

  useEffect(() => {
    void loadAll();
    const timer = setInterval(() => {
      void loadAll();
    }, 10000);
    return () => clearInterval(timer);
  }, [loadAll]);

  const runMutation = async (url: string, init?: RequestInit) => {
    try {
      await fetchJson(url, init);
      setApiError(null);
      await loadAll();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Gagal memproses permintaan ke server.'
      );
    }
  };

  const handleOrderCreated = async () => {
    await loadAll();
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    await runMutation(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  };

  const handleDeleteAllOrders = async () => {
    await runMutation('/api/orders', { method: 'DELETE' });
  };

  const handleCreateSetoran = async (payload: {
    amount: number;
    method: string;
    depositor_name: string;
    deposit_date: string;
    reference_no: string;
    notes: string;
  }) => {
    await runMutation('/api/setoran', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleVerifySetoran = async (setoranId: number) => {
    await runMutation(`/api/setoran/${setoranId}/verify`, { method: 'PATCH' });
  };

  const handleDeleteSetoran = async (setoranId: number) => {
    await runMutation(`/api/setoran/${setoranId}`, { method: 'DELETE' });
  };

  const handleClearSetoran = async () => {
    await runMutation('/api/setoran', { method: 'DELETE' });
  };

  const handleCreateProduct = async (payload: {
    sku: string;
    name: string;
    variant: string;
    liters: number;
    buy_price: number;
    price: number;
    stock: number;
    category: 'Eceran' | 'UMKM' | 'Grosir';
    image: string;
  }) => {
    await runMutation('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleUpdateProduct = async (
    productId: number,
    payload: {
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
  ) => {
    await runMutation(`/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleDeleteProduct = async (productId: number) => {
    await runMutation(`/api/products/${productId}`, { method: 'DELETE' });
  };

  const handleDeleteAllProducts = async () => {
    await runMutation('/api/products', { method: 'DELETE' });
  };

  const handleMarkAllNotificationsRead = async () => {
    await runMutation('/api/notifications/read-all', { method: 'PATCH' });
  };

  const handleMarkNotificationRead = async (id: number) => {
    await runMutation(`/api/notifications/${id}/read`, { method: 'PATCH' });
  };

  const handleChangePeriod = async (nextPeriod: string) => {
    setReportPeriod(nextPeriod);
    await loadAll(nextPeriod);
  };

  const newOrdersCount = orders.filter((o) => o.status === 'baru').length;
  const unreadNotifCount = notifications.filter((n) => !n.is_read).length;

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'order', label: 'Order Minyak' },
    {
      id: 'android',
      label:
        unreadNotifCount > 0
          ? `Pantau Android (${unreadNotifCount})`
          : newOrdersCount > 0
            ? `Pantau Android (${newOrdersCount})`
            : 'Pantau Android',
    },
    { id: 'reports', label: 'Laporan & Setoran' },
    { id: 'source', label: 'Kode Sumber' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-stone-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('order')}
            className="font-display text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SawitNiaga
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-stone-900 font-semibold border-amber-600'
                      : 'border-transparent hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Unduh Proyek
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky mobile navigation bar */}
      <div className="md:hidden bg-white border-b border-stone-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                active ? 'bg-stone-900 text-white' : 'text-stone-600 bg-stone-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8 sm:py-10">
        {apiError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-sm text-red-800">
            <span>{apiError}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadAll(undefined, 1);
                }}
                className="px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg"
              >
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="h-64 bg-white border border-stone-200 rounded-2xl animate-pulse" />
            <div className="grid sm:grid-cols-3 gap-6">
              <div className="h-72 bg-white border border-stone-200 rounded-xl animate-pulse" />
              <div className="h-72 bg-white border border-stone-200 rounded-xl animate-pulse" />
              <div className="h-72 bg-white border border-stone-200 rounded-xl animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'order' && (
              <OrderPortalView products={products} onOrderCreated={handleOrderCreated} />
            )}
            {activeTab === 'android' && (
              <FlutterMonitorView
                products={products}
                orders={orders}
                report={report}
                setoranList={setoranList}
                notifications={notifications}
                onRefresh={() => loadAll()}
                onUpdateStatus={handleUpdateOrderStatus}
                onDeleteAllOrders={handleDeleteAllOrders}
                onCreateSetoran={handleCreateSetoran}
                onVerifySetoran={handleVerifySetoran}
                onDeleteSetoran={handleDeleteSetoran}
                onClearSetoran={handleClearSetoran}
                onCreateProduct={handleCreateProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onDeleteAllProducts={handleDeleteAllProducts}
                onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
                onMarkNotificationRead={handleMarkNotificationRead}
              />
            )}
            {activeTab === 'reports' && (
              <ReportsSetoranView
                report={report}
                period={reportPeriod}
                onChangePeriod={handleChangePeriod}
                setoranList={setoranList}
                onCreateSetoran={handleCreateSetoran}
                onVerifySetoran={handleVerifySetoran}
                onDeleteSetoran={handleDeleteSetoran}
                onClearSetoran={handleClearSetoran}
              />
            )}
            {activeTab === 'source' && <SourceCodeView />}
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <span>SawitNiaga · Sistem Order Minyak Goreng &amp; Rekonsiliasi Setoran</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('order')}
              className="hover:text-stone-900"
            >
              Portal Order
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className="hover:text-stone-900"
            >
              Pantau Android
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className="hover:text-stone-900"
            >
              Kode Flask &amp; Flutter
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
