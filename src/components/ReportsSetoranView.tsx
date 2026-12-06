import React, { useState } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import type { OrderReport, Setoran } from '../types';
import { formatRupiah } from '../utils/format';

interface ReportsSetoranViewProps {
  report: OrderReport | null;
  period: string;
  onChangePeriod: (period: string) => void;
  setoranList: Setoran[];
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
}

export const ReportsSetoranView: React.FC<ReportsSetoranViewProps> = ({
  report,
  period,
  onChangePeriod,
  setoranList,
  onCreateSetoran,
  onVerifySetoran,
  onDeleteSetoran,
  onClearSetoran,
}) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Transfer BCA');
  const [depositorName, setDepositorName] = useState('');
  const [depositDate, setDepositDate] = useState(new Date().toISOString().slice(0, 10));
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0 || !depositorName.trim()) return;
    setSubmitting(true);
    try {
      await onCreateSetoran({
        amount: numeric,
        method,
        depositor_name: depositorName.trim(),
        deposit_date: depositDate,
        reference_no: referenceNo.trim(),
        notes: notes.trim(),
      });
      setAmount('');
      setDepositorName('');
      setReferenceNo('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const maxDailyRevenue = Math.max(
    1,
    ...(report?.daily_series.map((d) => d.revenue) || [1])
  );

  return (
    <div className="space-y-8">
      {/* Header + Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Laporan Orderan &amp; Menu Setoran
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Rekapitulasi penjualan minyak goreng, rincian metode bayar, dan pencatatan setoran kas atau transfer.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
          {[
            { key: 'hari_ini', label: 'Hari Ini' },
            { key: 'minggu_ini', label: '7 Hari' },
            { key: 'bulan_ini', label: 'Bulan Ini' },
            { key: 'semua', label: 'Semua' },
          ].map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onChangePeriod(p.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                period === p.key
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5 KPI Summary Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Total Omzet (Harga Jual)</div>
          <div className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {formatRupiah(report?.total_revenue || 0)}
          </div>
          <div className="text-xs text-stone-500 mt-1 tabular-nums">
            Order selesai: {formatRupiah(report?.completed_revenue || 0)}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Laba (Order Selesai)</div>
          <div
            className={`text-xl font-bold mt-1 tabular-nums ${
              (report?.completed_profit || 0) >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatRupiah(report?.completed_profit || 0)}
          </div>
          <div className="text-xs text-stone-500 mt-1 tabular-nums">
            Jual {formatRupiah(report?.completed_revenue || 0)} − Beli{' '}
            {formatRupiah(report?.completed_buy_amount || 0)}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Total Volume Minyak</div>
          <div className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {report?.total_liters || 0} Liter
          </div>
          <div className="text-xs text-stone-500 mt-1 tabular-nums">
            Dari {report?.total_orders || 0} transaksi aktif
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Setoran Terverifikasi</div>
          <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatRupiah(report?.total_setoran_verified || 0)}
          </div>
          <div className="text-xs text-stone-500 mt-1 tabular-nums">
            Menunggu verifikasi: {formatRupiah(report?.total_setoran_pending || 0)}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Belum Disetor (Harga Beli)</div>
          <div className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
            {formatRupiah(report?.belum_disetor || 0)}
          </div>
          <div className="text-xs text-stone-500 mt-1 tabular-nums">
            Wajib setor selesai: {formatRupiah(report?.completed_buy_amount || 0)}
          </div>
        </div>
      </div>

      {/* Analytics Row: Daily Chart + Form Menu Setoran */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6">
          <h2 className="font-display text-base font-bold text-stone-900 mb-1">
            Tren Omzet Harian
          </h2>
          <p className="text-xs text-stone-500 mb-6">
            Perbandingan nilai transaksi dan liter terjual per tanggal.
          </p>

          {report && report.daily_series.length > 0 ? (
            <div className="space-y-4">
              <div className="h-44 flex items-end gap-4 pt-4 border-b border-stone-200 pb-2">
                {report.daily_series.map((d) => {
                  const pct = Math.max(10, Math.round((d.revenue / maxDailyRevenue) * 100));
                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-semibold text-stone-700 tabular-nums">
                        {formatRupiah(d.revenue)}
                      </span>
                      <div
                        className="w-full max-w-[64px] bg-amber-500 rounded-t-lg transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-xs text-stone-500 tabular-nums">{d.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <h3 className="text-xs font-bold text-stone-700 mb-2">Per Metode Pembayaran</h3>
                  <div className="space-y-1.5">
                    {report.payment_breakdown.map((pm) => (
                      <div key={pm.method} className="flex justify-between text-xs">
                        <span className="text-stone-600">
                          {pm.method} · {pm.count} order
                        </span>
                        <span className="font-semibold text-stone-900 tabular-nums">
                          {formatRupiah(pm.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold text-stone-700 mb-2">Per Produk Terlaris</h3>
                  <div className="space-y-1.5">
                    {report.product_breakdown.slice(0, 4).map((prod) => (
                      <div key={prod.name} className="flex justify-between text-xs gap-3">
                        <span className="text-stone-600 truncate">
                          {prod.name} ({prod.qty})
                        </span>
                        <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                          {formatRupiah(prod.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-stone-500">
              Belum ada data transaksi pada periode ini.
            </div>
          )}
        </div>

        {/* Form Menu Setoran */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-stone-900">Catat Setoran Baru</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Nominal tagihan setoran dihitung dari harga beli order selesai.
              </p>
            </div>
            {report && report.belum_disetor > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(report.belum_disetor))}
                className="text-xs font-semibold text-amber-700 hover:underline whitespace-nowrap shrink-0"
              >
                Isi Sisa Harga Beli
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Nominal Setoran - Harga Beli (Rp) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="141000"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal Setoran</label>
                <input
                  type="date"
                  required
                  value={depositDate}
                  onChange={(e) => setDepositDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Metode Setoran</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-600"
                >
                  <option value="Tunai">Tunai ke Kasir</option>
                  <option value="Transfer BCA">Transfer BCA</option>
                  <option value="Transfer BRI">Transfer BRI</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Penyetor / Kurir *</label>
                <input
                  type="text"
                  required
                  value={depositorName}
                  onChange={(e) => setDepositorName(e.target.value)}
                  placeholder="Rudi Hartono"
                  className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">No. Referensi / Bukti</label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="Contoh: BCA-992014"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Catatan</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Setoran COD rute Bandung Timur"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Data Setoran'}
            </button>
          </form>
        </div>
      </div>

      {/* Ledger Setoran with Hapus & Bersihkan Setoran */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-bold text-stone-900">
            Riwayat &amp; Verifikasi Setoran ({setoranList.length})
          </h2>
          {setoranList.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl text-xs">
                  <span className="font-semibold text-red-800">Bersihkan semua setoran?</span>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      setBusyAction(true);
                      try {
                        await onClearSetoran();
                        setConfirmClearAll(false);
                      } finally {
                        setBusyAction(false);
                      }
                    }}
                    className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg"
                  >
                    Ya, Bersihkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2.5 py-1 text-stone-700 hover:bg-stone-200 rounded-lg font-semibold"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="px-3.5 py-2 border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bersihkan Setoran</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-xs text-stone-500">
                <th className="py-3 pr-4 font-semibold">Kode &amp; Tanggal</th>
                <th className="py-3 pr-4 font-semibold">Penyetor</th>
                <th className="py-3 pr-4 font-semibold">Metode &amp; Referensi</th>
                <th className="py-3 pr-4 font-semibold text-right">Nominal</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {setoranList.map((s) => (
                <tr key={s.id} className="hover:bg-stone-50/70">
                  <td className="py-3.5 pr-4">
                    <div className="font-mono font-semibold text-xs text-stone-900">{s.deposit_code}</div>
                    <div className="text-xs text-stone-500 tabular-nums">{s.deposit_date}</div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-stone-900">{s.depositor_name}</div>
                    {s.notes && <div className="text-xs text-stone-500">{s.notes}</div>}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-stone-700">
                    <div>{s.method}</div>
                    {s.reference_no && <div className="font-mono text-stone-500">{s.reference_no}</div>}
                  </td>
                  <td className="py-3.5 pr-4 text-right font-bold text-stone-900 tabular-nums">
                    {formatRupiah(s.amount)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={`text-xs font-bold ${
                        s.status === 'terverifikasi' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {s.status === 'terverifikasi' ? 'Terverifikasi' : 'Menunggu'}
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {s.status === 'menunggu' && (
                        <button
                          type="button"
                          onClick={() => onVerifySetoran(s.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verifikasi</span>
                        </button>
                      )}
                      {confirmDeleteId === s.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={async () => {
                              setBusyAction(true);
                              try {
                                await onDeleteSetoran(s.id);
                                setConfirmDeleteId(null);
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-stone-600 hover:bg-stone-200 rounded-lg"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(s.id)}
                          aria-label={`Hapus setoran ${s.deposit_code}`}
                          className="px-2.5 py-1.5 border border-stone-200 hover:bg-red-50 hover:border-red-200 text-red-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {setoranList.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-stone-500">
                    Belum ada catatan setoran.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
