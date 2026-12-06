import React, { useState } from 'react';
import { Droplets, Minus, Plus, Search, ShoppingBag, CheckCircle2 } from 'lucide-react';
import type { Order, Product } from '../types';
import { formatDateTime, formatRupiah, ORDER_STATUS_META } from '../utils/format';

interface OrderPortalViewProps {
  products: Product[];
  onOrderCreated: (order: Order) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_cooking_oil_1796457530608.jpg';

export const OrderPortalView: React.FC<OrderPortalViewProps> = ({ products, onOrderCreated }) => {
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [customerName, setCustomerName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const [trackCode, setTrackCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);

  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredProducts =
    categoryFilter === 'Semua'
      ? products
      : products.filter((p) => p.category === categoryFilter);

  const selectedItems = products
    .filter((p) => (quantities[p.id] || 0) > 0)
    .map((p) => ({
      product: p,
      qty: quantities[p.id] || 0,
      subtotal: (quantities[p.id] || 0) * p.price,
      liters: (quantities[p.id] || 0) * p.liters,
    }));

  const totalAmount = selectedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalLiters = selectedItems.reduce((sum, item) => sum + item.liters, 0);
  const totalQty = selectedItems.reduce((sum, item) => sum + item.qty, 0);

  const adjustQty = (productId: number, maxStock: number, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, Math.min(maxStock, (prev[productId] || 0) + delta));
      return { ...prev, [productId]: next };
    });
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (selectedItems.length === 0) {
      setErrorMsg('Pilih minimal 1 kemasan minyak goreng sebelum mengirim pesanan.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          store_name: storeName,
          phone,
          address,
          payment_method: paymentMethod,
          notes,
          items: selectedItems.map((i) => ({ product_id: i.product.id, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim order');
      }
      setCreatedOrder(data);
      setQuantities({});
      setCustomerName('');
      setStoreName('');
      setPhone('');
      setAddress('');
      setNotes('');
      onOrderCreated(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackCode.trim().toUpperCase();
    if (!clean) return;
    setTrackLoading(true);
    setTrackError(null);
    setTrackedOrder(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order tidak ditemukan');
      }
      setTrackedOrder(data);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order tidak ditemukan');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* Hero Split */}
      <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-3">
              Portal Order Minyak Goreng · Python Flask HTML
            </p>
            <h1
              className="font-display font-bold text-stone-900 tracking-tight leading-[1.12] mb-4"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)', textWrap: 'balance' }}
            >
              Pasokan Minyak Goreng Jernih untuk Rumah Tangga hingga Usaha
            </h1>
            <p className="text-stone-600 text-base leading-relaxed mb-8 max-w-xl">
              Pesan kemasan pouch 1L, botol keluarga 2L, hingga jerigen 18L langsung dari gudang. Setiap pesanan langsung tercatat dan muncul di aplikasi Flutter Android untuk diproses dan direkap setorannya.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#katalog-minyak"
                className="px-5 py-3 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Pilih Kemasan Minyak
              </a>
              <a
                href="#lacak-pesanan"
                className="px-5 py-3 border border-stone-200 hover:bg-stone-50 text-stone-700 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Lacak Kode Order
              </a>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[380px] bg-stone-100 relative">
            {!brokenImages[HERO_IMAGE] ? (
              <img
                src={HERO_IMAGE}
                alt="Minyak goreng sawit jernih dituang ke wadah kaca"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((p) => ({ ...p, [HERO_IMAGE]: true }))}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50 text-amber-800 p-8">
                <Droplets className="w-12 h-12 mb-3" />
                <span className="font-display font-bold text-lg">Minyak Goreng Sawit Murni</span>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-column Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-stone-200 divide-y lg:divide-y-0 lg:divide-x divide-stone-200 bg-[#FAFAF8]">
          <div className="px-6 py-4">
            <div className="text-xs text-stone-500">Varian Kemasan</div>
            <div className="text-sm font-semibold text-stone-900 mt-0.5">1 Liter hingga 18 Liter</div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-stone-500">Opsi Pembayaran</div>
            <div className="text-sm font-semibold text-stone-900 mt-0.5">COD · Transfer · QRIS · Tempo</div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-stone-500">Pengiriman Harian</div>
            <div className="text-sm font-semibold text-stone-900 mt-0.5">Armada Gudang Terjadwal</div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-stone-500">Integrasi Mobile</div>
            <div className="text-sm font-semibold text-stone-900 mt-0.5">Sinkron Langsung ke Android</div>
          </div>
        </div>
      </section>

      {/* Catalog + Checkout Split */}
      <section id="katalog-minyak" className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Grid */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-stone-900">Katalog Minyak Goreng</h2>
              <p className="text-sm text-stone-500 mt-0.5">
                Atur jumlah pesanan tiap kemasan, lalu isi data pengiriman di formulir sebelah.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
              {['Semua', 'Eceran', 'UMKM', 'Grosir'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2">
              <Droplets className="w-8 h-8 text-amber-600 mx-auto" />
              <div className="text-base font-bold text-stone-900">
                Belum ada produk minyak goreng pada kategori ini
              </div>
              <p className="text-sm text-stone-500">
                Tambahkan produk melalui menu Pantau Android atau Kelola Produk agar muncul di formulir order.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((p) => {
                const qty = quantities[p.id] || 0;
                return (
                  <div
                    key={p.id}
                    className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-[#F4F3EF] overflow-hidden">
                        {!brokenImages[p.image] ? (
                          <img
                            src={p.image}
                            alt={`${p.name} ${p.variant}`}
                            referrerPolicy="no-referrer"
                            onError={() => setBrokenImages((prev) => ({ ...prev, [p.image]: true }))}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-amber-700 p-4">
                            <Droplets className="w-8 h-8 mb-2" />
                            <span className="text-xs font-semibold text-center">{p.variant}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                          <span>{p.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Stok {p.stock}</span>
                        </div>
                        <h3 className="text-base font-bold text-stone-900 leading-snug">{p.name}</h3>
                        <p className="text-sm text-stone-500 mt-1">
                          {p.variant} · {p.liters} Liter
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                      <span className="text-base font-bold text-stone-900 tabular-nums">
                        {formatRupiah(p.price)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Kurangi ${p.name}`}
                          onClick={() => adjustQty(p.id, p.stock, -1)}
                          className="w-9 h-9 rounded-lg border border-stone-200 hover:bg-stone-100 flex items-center justify-center text-stone-700 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-stone-900 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${p.name}`}
                          onClick={() => adjustQty(p.id, p.stock, 1)}
                          className="w-9 h-9 rounded-lg border border-stone-200 hover:bg-stone-100 flex items-center justify-center text-stone-700 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Contiguous Checkout Module */}
        <aside id="formulir-order" className="lg:col-span-5 xl:col-span-4 bg-white border border-stone-200 rounded-2xl p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-100 mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900">Ringkasan &amp; Checkout</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                {totalQty > 0 ? `${totalQty} kemasan · ${totalLiters} Liter` : 'Belum ada item dipilih'}
              </p>
            </div>
            <ShoppingBag className="w-5 h-5 text-amber-700 shrink-0" />
          </div>

          {createdOrder && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Order Terkirim: {createdOrder.order_code}</span>
              </div>
              <p className="text-xs text-emerald-700">
                Total {createdOrder.total_liters} Liter ({formatRupiah(createdOrder.total_amount)}). Pesanan sudah masuk ke menu Pantau Orderan Android.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {selectedItems.length > 0 && (
            <div className="mb-5 pb-4 border-b border-stone-100 space-y-2">
              {selectedItems.map((i) => (
                <div key={i.product.id} className="flex items-center justify-between text-xs gap-3">
                  <span className="text-stone-700 truncate">
                    {i.product.variant} × {i.qty}
                  </span>
                  <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                    {formatRupiah(i.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitOrder} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Pemesan *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Ibu Dewi Lestari"
                className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Toko / Warung</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Warung Sejahtera"
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">No. WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Alamat Pengiriman *</label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah/toko, patokan"
                className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Metode Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-600"
              >
                <option value="COD">COD (Bayar Tunai saat Terima)</option>
                <option value="Transfer Bank">Transfer Bank (BCA / BRI)</option>
                <option value="QRIS">QRIS Kurir</option>
                <option value="Tempo 7 Hari">Tempo 7 Hari (Mitra)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Catatan</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jam kirim atau patokan kurir"
                className="w-full px-3.5 py-2.5 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div className="pt-3 border-t border-stone-200 space-y-1.5 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Total Volume</span>
                <span className="font-semibold tabular-nums">{totalLiters} Liter</span>
              </div>
              <div className="flex justify-between text-base font-bold text-stone-900">
                <span>Total Tagihan</span>
                <span className="tabular-nums">{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {submitting ? 'Mengirim Order...' : 'Kirim Order Minyak Goreng'}
            </button>
          </form>
        </aside>
      </section>

      {/* Order Tracking Section */}
      <section id="lacak-pesanan" className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5">
            <h2 className="font-display text-lg font-bold text-stone-900">Lacak Status Order</h2>
            <p className="text-sm text-stone-500 mt-1">
              Masukkan kode order (misal <span className="font-mono text-stone-700">ORD-261205-A9F2</span>) untuk melihat progres pengiriman.
            </p>
          </div>
          <div className="md:col-span-7">
            <form onSubmit={handleTrackOrder} className="flex gap-3">
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Masukkan kode order..."
                className="flex-1 px-4 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-amber-600 font-mono"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>{trackLoading ? 'Mencari...' : 'Lacak'}</span>
              </button>
            </form>

            {trackError && <p className="text-xs text-red-600 mt-2">{trackError}</p>}

            {trackedOrder && (
              <div className="mt-4 p-4 bg-[#FAFAF8] border border-stone-200 rounded-xl flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <div className="font-bold text-stone-900 font-mono">{trackedOrder.order_code}</div>
                  <div className="text-xs text-stone-500">
                    {trackedOrder.customer_name} · {formatDateTime(trackedOrder.created_at)}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-xs font-bold ${ORDER_STATUS_META[trackedOrder.status].textClass}`}>
                    {ORDER_STATUS_META[trackedOrder.status].label}
                  </div>
                  <div className="text-sm font-bold text-stone-900 tabular-nums">
                    {trackedOrder.total_liters} L · {formatRupiah(trackedOrder.total_amount)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
