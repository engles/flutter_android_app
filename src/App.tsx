import { useCallback, useEffect, useState } from 'react';
import { OrderPortalView } from './components/OrderPortalView';
import { FlutterMonitorView } from './components/FlutterMonitorView';
import { ReportsSetoranView } from './components/ReportsSetoranView';
import { SourceCodeView } from './components/SourceCodeView';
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

  const loadAll = useCallback(async (periodOverride?: string) => {
    const activePeriod = periodOverride ?? reportPeriod;
    try {
      const [prodRes, ordRes, repRes, setRes, notifRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch(`/api/reports?period=${encodeURIComponent(activePeriod)}`),
        fetch('/api/setoran'),
        fetch('/api/notifications'),
      ]);
      const [prodData, ordData, repData, setData, notifData] = await Promise.all([
        prodRes.json(),
        ordRes.json(),
        repRes.json(),
        setRes.json(),
        notifRes.json(),
      ]);
      setProducts(prodData);
      setOrders(ordData);
      setReport(repData);
      setSetoranList(setData);
      setNotifications(notifData);
    } finally {
      setLoading(false);
    }
  }, [reportPeriod]);

  useEffect(() => {
    loadAll();
    const timer = setInterval(() => {
      loadAll();
    }, 10000);
    return () => clearInterval(timer);
  }, [loadAll]);

  const handleOrderCreated = async () => {
    await loadAll();
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const handleDeleteAllOrders = async () => {
    await fetch('/api/orders', { method: 'DELETE' });
    await loadAll();
  };

  const handleCreateSetoran = async (payload: {
    amount: number;
    method: string;
    depositor_name: string;
    deposit_date: string;
    reference_no: string;
    notes: string;
  }) => {
    await fetch('/api/setoran', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await loadAll();
  };

  const handleVerifySetoran = async (setoranId: number) => {
    await fetch(`/api/setoran/${setoranId}/verify`, { method: 'PATCH' });
    await loadAll();
  };

  const handleDeleteSetoran = async (setoranId: number) => {
    await fetch(`/api/setoran/${setoranId}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleClearSetoran = async () => {
    await fetch('/api/setoran', { method: 'DELETE' });
    await loadAll();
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
    await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await loadAll();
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
    await fetch(`/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await loadAll();
  };

  const handleDeleteProduct = async (productId: number) => {
    await fetch(`/api/products/${productId}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleDeleteAllProducts = async () => {
    await fetch('/api/products', { method: 'DELETE' });
    await loadAll();
  };

  const handleMarkAllNotificationsRead = async () => {
    await fetch('/api/notifications/read-all', { method: 'PATCH' });
    await loadAll();
  };

  const handleMarkNotificationRead = async (id: number) => {
    await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await loadAll();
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
