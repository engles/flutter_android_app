import type { OrderStatus } from '../types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; textClass: string; bgClass: string }
> = {
  baru: {
    label: 'Order Baru',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
  },
  diproses: {
    label: 'Diproses',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-50',
  },
  dikirim: {
    label: 'Dikirim',
    textClass: 'text-violet-700',
    bgClass: 'bg-violet-50',
  },
  selesai: {
    label: 'Selesai',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
  },
};
