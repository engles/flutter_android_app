import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import type {
  AppNotification,
  Order,
  OrderStatus,
  Product,
  Setoran,
  SourceFileEntry,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface StoreSchema {
  nextProductId: number;
  nextOrderId: number;
  nextItemId: number;
  nextSetoranId: number;
  nextNotifId: number;
  products: Product[];
  orders: Order[];
  setoran: Setoran[];
  notifications: AppNotification[];
}

function createInitialStore(): StoreSchema {
  const now = Date.now();
  const isoAgo = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();
  const todayStr = new Date(now).toISOString().slice(0, 10);
  const yesterdayStr = new Date(now - 86_400_000).toISOString().slice(0, 10);

  const products: Product[] = [
    {
      id: 1,
      sku: 'MG-1L-PCH',
      name: 'Minyak Goreng Sawit Refill',
      variant: 'Pouch 1 Liter',
      liters: 1,
      buy_price: 14500,
      price: 16500,
      stock: 320,
      category: 'Eceran',
      image: '/src/assets/images/oil_pouch_1l_1796457530970.jpg',
    },
    {
      id: 2,
      sku: 'MG-2L-BTL',
      name: 'Minyak Goreng Keluarga',
      variant: 'Botol 2 Liter',
      liters: 2,
      buy_price: 28500,
      price: 32500,
      stock: 240,
      category: 'Eceran',
      image: '/src/assets/images/oil_pouch_2l_1796457530953.jpg',
    },
    {
      id: 3,
      sku: 'MG-5L-JRG',
      name: 'Minyak Goreng Usaha',
      variant: 'Jerigen 5 Liter',
      liters: 5,
      buy_price: 71000,
      price: 79000,
      stock: 150,
      category: 'UMKM',
      image: '/src/assets/images/oil_jerigen_5l_1796457531868.jpg',
    },
    {
      id: 4,
      sku: 'MG-18L-JRG',
      name: 'Minyak Goreng Industri',
      variant: 'Jerigen 18 Liter',
      liters: 18,
      buy_price: 248000,
      price: 275000,
      stock: 85,
      category: 'Grosir',
      image: '/src/assets/images/oil_jerigen_18l_1796457533752.jpg',
    },
    {
      id: 5,
      sku: 'MG-12L-KTN',
      name: 'Karton Hemat Warung (12 x 1L)',
      variant: '1 Karton (12 Liter)',
      liters: 12,
      buy_price: 172000,
      price: 192000,
      stock: 90,
      category: 'Grosir',
      image: '/src/assets/images/oil_pouch_1l_1796457530970.jpg',
    },
    {
      id: 6,
      sku: 'MG-12B-KTN',
      name: 'Karton Keluarga (6 x 2L)',
      variant: '1 Karton (12 Liter)',
      liters: 12,
      buy_price: 169000,
      price: 189000,
      stock: 75,
      category: 'Grosir',
      image: '/src/assets/images/oil_pouch_2l_1796457530953.jpg',
    },
  ];

  const orders: Order[] = [
    {
      id: 4,
      order_code: 'ORD-261205-A9F2',
      customer_name: 'Koperasi Makmur Jaya',
      store_name: 'Toko Sembako Makmur',
      phone: '085611223344',
      address: 'Pasar Baru Blok C-12, Bandung',
      payment_method: 'COD',
      notes: 'Antar ke pintu gudang belakang',
      total_liters: 23,
      total_amount: 367000,
      total_buy_amount: 327000,
      status: 'baru',
      created_at: isoAgo(18),
      items: [
        {
          id: 5,
          product_id: 3,
          product_name: 'Minyak Goreng Usaha (Jerigen 5 Liter)',
          qty: 3,
          unit_price: 79000,
          unit_buy_price: 71000,
          liters_per_unit: 5,
          subtotal: 237000,
          buy_subtotal: 213000,
        },
        {
          id: 6,
          product_id: 2,
          product_name: 'Minyak Goreng Keluarga (Botol 2 Liter)',
          qty: 4,
          unit_price: 32500,
          unit_buy_price: 28500,
          liters_per_unit: 2,
          subtotal: 130000,
          buy_subtotal: 114000,
        },
      ],
    },
    {
      id: 3,
      order_code: 'ORD-261205-K41B',
      customer_name: 'Bapak Hendra Wijaya',
      store_name: 'RM Padang Sederhana',
      phone: '081398765432',
      address: 'Jl. Sudirman No. 45, Bandung',
      payment_method: 'Transfer Bank',
      notes: 'Titip ke kasir dapur',
      total_liters: 36,
      total_amount: 550000,
      total_buy_amount: 496000,
      status: 'dikirim',
      created_at: isoAgo(115),
      items: [
        {
          id: 4,
          product_id: 4,
          product_name: 'Minyak Goreng Industri (Jerigen 18 Liter)',
          qty: 2,
          unit_price: 275000,
          unit_buy_price: 248000,
          liters_per_unit: 18,
          subtotal: 550000,
          buy_subtotal: 496000,
        },
      ],
    },
    {
      id: 2,
      order_code: 'ORD-261205-C20E',
      customer_name: 'Ibu Sari Rahmawati',
      store_name: 'Warung Berkah',
      phone: '081234567890',
      address: 'Jl. Merdeka No. 18, Bandung',
      payment_method: 'COD',
      notes: 'Kirim sebelum jam 10 pagi',
      total_liters: 24,
      total_amount: 381000,
      total_buy_amount: 341000,
      status: 'selesai',
      created_at: isoAgo(320),
      items: [
        {
          id: 2,
          product_id: 5,
          product_name: 'Karton Hemat Warung (12 x 1L)',
          qty: 1,
          unit_price: 192000,
          unit_buy_price: 172000,
          liters_per_unit: 12,
          subtotal: 192000,
          buy_subtotal: 172000,
        },
        {
          id: 3,
          product_id: 6,
          product_name: 'Karton Keluarga (6 x 2L)',
          qty: 1,
          unit_price: 189000,
          unit_buy_price: 169000,
          liters_per_unit: 12,
          subtotal: 189000,
          buy_subtotal: 169000,
        },
      ],
    },
    {
      id: 1,
      order_code: 'ORD-261204-R81M',
      customer_name: 'Pak Agus Santoso',
      store_name: 'Ayam Goreng Karawaci',
      phone: '081776543210',
      address: 'Jl. Buah Batu No. 102, Bandung',
      payment_method: 'QRIS',
      notes: '',
      total_liters: 36,
      total_amount: 550000,
      total_buy_amount: 496000,
      status: 'selesai',
      created_at: isoAgo(1680),
      items: [
        {
          id: 1,
          product_id: 4,
          product_name: 'Minyak Goreng Industri (Jerigen 18 Liter)',
          qty: 2,
          unit_price: 275000,
          unit_buy_price: 248000,
          liters_per_unit: 18,
          subtotal: 550000,
          buy_subtotal: 496000,
        },
      ],
    },
  ];

  const setoran: Setoran[] = [
    {
      id: 2,
      deposit_code: 'STR-261205-7B2C',
      deposit_date: todayStr,
      amount: 200000,
      method: 'Transfer BCA',
      depositor_name: 'Rudi Hartono (Kurir 1)',
      reference_no: 'BCA-882910',
      notes: 'Setoran modal COD Warung Berkah (cicilan harga beli)',
      status: 'menunggu',
      created_at: isoAgo(180),
    },
    {
      id: 1,
      deposit_code: 'STR-261204-1A9D',
      deposit_date: yesterdayStr,
      amount: 496000,
      method: 'QRIS',
      depositor_name: 'Dian Pratama (Kurir 2)',
      reference_no: 'QRIS-440219',
      notes: 'Setoran modal QRIS Ayam Goreng Karawaci (harga beli)',
      status: 'terverifikasi',
      created_at: isoAgo(1500),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 1,
      title: 'Order Baru ORD-261205-A9F2',
      message: 'Koperasi Makmur Jaya memesan 23 Liter (Rp 367.000)',
      type: 'order_baru',
      ref_code: 'ORD-261205-A9F2',
      is_read: false,
      created_at: isoAgo(18),
    },
  ];

  return {
    nextProductId: 7,
    nextOrderId: 5,
    nextItemId: 7,
    nextSetoranId: 3,
    nextNotifId: 2,
    products,
    orders,
    setoran,
    notifications,
  };
}

const SEED_BUY_PRICE_BY_SKU: Record<string, number> = {
  'MG-1L-PCH': 14500,
  'MG-2L-BTL': 28500,
  'MG-5L-JRG': 71000,
  'MG-18L-JRG': 248000,
  'MG-12L-KTN': 172000,
  'MG-12B-KTN': 169000,
};

function readStore(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf-8');
  let parsed: Partial<StoreSchema>;
  try {
    if (!raw.trim()) {
      throw new Error('Empty store.json');
    }
    parsed = JSON.parse(raw) as Partial<StoreSchema>;
  } catch (err) {
    console.warn('Recovering invalid store.json with initial store:', err);
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }
  const products: Product[] = (parsed.products || []).map((p) => {
    const fallbackBuy = SEED_BUY_PRICE_BY_SKU[p.sku] ?? Math.round(p.price * 0.88);
    return {
      ...p,
      buy_price: p.buy_price && p.buy_price > 0 ? p.buy_price : fallbackBuy,
    };
  });
  const productBuyMap = new Map(products.map((p) => [p.id, p.buy_price]));

  const orders: Order[] = (parsed.orders || []).map((o) => {
    const items = (o.items || []).map((item) => {
      const unitBuy =
        item.unit_buy_price && item.unit_buy_price > 0
          ? item.unit_buy_price
          : productBuyMap.get(item.product_id) ?? Math.round(item.unit_price * 0.88);
      const buySub =
        item.buy_subtotal && item.buy_subtotal > 0 ? item.buy_subtotal : item.qty * unitBuy;
      return {
        ...item,
        unit_buy_price: unitBuy,
        buy_subtotal: buySub,
      };
    });
    const computedBuy = items.reduce((s, i) => s + i.buy_subtotal, 0);
    return {
      ...o,
      items,
      total_buy_amount:
        o.total_buy_amount && o.total_buy_amount > 0 ? o.total_buy_amount : computedBuy,
    };
  });

  const hasNotificationsKey = Array.isArray(parsed.notifications);
  const notifications: AppNotification[] = hasNotificationsKey
    ? parsed.notifications!
    : [
        {
          id: 1,
          title: 'Order Baru ORD-261205-A9F2',
          message: 'Koperasi Makmur Jaya memesan 23 Liter (Rp 367.000)',
          type: 'order_baru',
          ref_code: 'ORD-261205-A9F2',
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ];
  return {
    nextProductId: parsed.nextProductId || products.length + 1,
    nextOrderId: parsed.nextOrderId || 1,
    nextItemId: parsed.nextItemId || 1,
    nextSetoranId: parsed.nextSetoranId || 1,
    nextNotifId: parsed.nextNotifId || notifications.length + 1,
    products,
    orders,
    setoran: parsed.setoran || [],
    notifications,
  };
}

function writeStore(store: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function collectProjectFiles(dirPath: string, rootDir: string, project: 'flask' | 'flutter'): SourceFileEntry[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  let files: SourceFileEntry[] = [];
  for (const entry of entries) {
    if (
      entry.name === '__pycache__' ||
      entry.name === '.env' ||
      entry.name.endsWith('.pyc') ||
      entry.name.endsWith('.db') ||
      entry.name.endsWith('.db-wal') ||
      entry.name.endsWith('.db-shm')
    ) {
      continue;
    }
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(collectProjectFiles(full, rootDir, project));
    } else {
      const rel = path.relative(rootDir, full).replace(/\\/g, '/');
      files.push({
        path: rel,
        project,
        content: fs.readFileSync(full, 'utf-8'),
      });
    }
  }
  return files;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Initialize store on startup
  readStore();

  // ==================== API ROUTES ====================

  app.get('/api/products', (_req, res) => {
    const store = readStore();
    res.json(store.products);
  });

  app.post('/api/products', (req, res) => {
    const store = readStore();
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const variant = String(body.variant || '').trim();
    const liters = Number(body.liters) || 0;
    const price = Math.floor(Number(body.price) || 0);
    const buyPriceRaw = body.buy_price;
    const buyPrice =
      buyPriceRaw !== undefined && buyPriceRaw !== null && String(buyPriceRaw).trim() !== ''
        ? Math.floor(Number(buyPriceRaw) || 0)
        : price;
    const stock = Math.max(0, Math.floor(Number(body.stock) ?? 50));
    const categoryRaw = String(body.category || 'Eceran').trim();
    const category: Product['category'] =
      categoryRaw === 'UMKM' || categoryRaw === 'Grosir' ? categoryRaw : 'Eceran';
    const skuInput = String(body.sku || '').trim().toUpperCase();
    const sku = skuInput || `MG-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    if (!name || !variant || liters <= 0 || price <= 0 || buyPrice <= 0) {
      return res.status(400).json({
        error: 'Nama produk, varian, isi liter (>0), harga beli (>0), dan harga jual (>0) wajib diisi.',
      });
    }

    let image = String(body.image || '').trim();
    if (!image) {
      if (liters <= 1) {
        image = '/src/assets/images/oil_pouch_1l_1796457530970.jpg';
      } else if (liters <= 2.5) {
        image = '/src/assets/images/oil_pouch_2l_1796457530953.jpg';
      } else if (liters <= 8) {
        image = '/src/assets/images/oil_jerigen_5l_1796457531868.jpg';
      } else {
        image = '/src/assets/images/oil_jerigen_18l_1796457533752.jpg';
      }
    }

    const newProduct: Product = {
      id: store.nextProductId++,
      sku,
      name,
      variant,
      liters,
      buy_price: buyPrice,
      price,
      stock,
      category,
      image,
    };

    store.products.push(newProduct);
    store.notifications.unshift({
      id: store.nextNotifId++,
      title: `Produk Baru: ${name}`,
      message: `${variant} (${liters}L) ditambahkan ke katalog form order.`,
      type: 'produk_baru',
      ref_code: sku,
      is_read: false,
      created_at: new Date().toISOString(),
    });
    writeStore(store);
    return res.status(201).json(newProduct);
  });

  app.delete('/api/products', (_req, res) => {
    const store = readStore();
    store.products = [];
    writeStore(store);
    res.json({ ok: true, message: 'Semua produk berhasil dihapus' });
  });

  const updateProductHandler = (req: express.Request, res: express.Response) => {
    const store = readStore();
    const id = Number(req.params.id);
    const product = store.products.find((p) => p.id === id);
    if (!product) {
      return res.status(404).json({ error: 'Produk tidak ditemukan' });
    }
    const body = req.body || {};
    const name = String(body.name ?? product.name).trim();
    const variant = String(body.variant ?? product.variant).trim();
    const liters = Number(body.liters ?? product.liters);
    const price = Math.floor(Number(body.price ?? product.price));
    const buyPrice = Math.floor(Number(body.buy_price ?? product.buy_price ?? price));
    const stock = Math.max(0, Math.floor(Number(body.stock ?? product.stock)));
    const categoryRaw = String(body.category ?? product.category).trim();
    const category: Product['category'] =
      categoryRaw === 'UMKM' || categoryRaw === 'Grosir' ? categoryRaw : 'Eceran';
    const sku = String(body.sku ?? product.sku).trim().toUpperCase() || product.sku;
    const image = String(body.image ?? product.image).trim() || product.image;

    if (!name || !variant || liters <= 0 || price <= 0 || buyPrice <= 0) {
      return res.status(400).json({
        error: 'Nama produk, varian, isi liter (>0), harga beli (>0), dan harga jual (>0) wajib diisi.',
      });
    }

    product.sku = sku;
    product.name = name;
    product.variant = variant;
    product.liters = liters;
    product.buy_price = buyPrice;
    product.price = price;
    product.stock = stock;
    product.category = category;
    product.image = image;

    writeStore(store);
    return res.json(product);
  };

  app.patch('/api/products/:id', updateProductHandler);
  app.put('/api/products/:id', updateProductHandler);

  app.delete('/api/products/:id', (req, res) => {
    const store = readStore();
    const id = Number(req.params.id);
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Produk tidak ditemukan' });
    }
    store.products.splice(idx, 1);
    writeStore(store);
    return res.json({ ok: true });
  });

  app.get('/api/orders', (req, res) => {
    const store = readStore();
    const status = String(req.query.status || 'semua').toLowerCase();
    const filtered =
      status === 'semua'
        ? store.orders
        : store.orders.filter((o) => o.status === status);
    res.json(filtered);
  });

  app.delete('/api/orders', (_req, res) => {
    const store = readStore();
    store.orders = [];
    store.notifications = store.notifications.filter((n) => n.type !== 'order_baru');
    writeStore(store);
    res.json({ ok: true, message: 'Semua order berhasil dihapus' });
  });

  app.get('/api/orders/track/:code', (req, res) => {
    const store = readStore();
    const code = String(req.params.code || '').trim().toUpperCase();
    const found = store.orders.find((o) => o.order_code.toUpperCase() === code);
    if (!found) {
      return res.status(404).json({ error: 'Kode order tidak ditemukan' });
    }
    return res.json(found);
  });

  app.post('/api/orders', (req, res) => {
    const store = readStore();
    const body = req.body || {};
    const customerName = String(body.customer_name || '').trim();
    const storeName = String(body.store_name || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim();
    const paymentMethod = String(body.payment_method || 'COD').trim();
    const notes = String(body.notes || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || !address || rawItems.length === 0) {
      return res.status(400).json({ error: 'Lengkapi nama pemesan, nomor WhatsApp, alamat, dan minimal 1 produk.' });
    }

    const orderItems = [];
    let totalAmount = 0;
    let totalBuyAmount = 0;
    let totalLiters = 0;

    for (const item of rawItems) {
      const pid = Number(item.product_id);
      const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
      if (qty <= 0) continue;
      const product = store.products.find((p) => p.id === pid);
      if (!product) continue;

      const subtotal = qty * product.price;
      const buyPrice = product.buy_price > 0 ? product.buy_price : product.price;
      const buySubtotal = qty * buyPrice;
      totalAmount += subtotal;
      totalBuyAmount += buySubtotal;
      totalLiters += qty * product.liters;
      product.stock = Math.max(0, product.stock - qty);

      orderItems.push({
        id: store.nextItemId++,
        product_id: product.id,
        product_name: `${product.name} (${product.variant})`,
        qty,
        unit_price: product.price,
        unit_buy_price: buyPrice,
        liters_per_unit: product.liters,
        subtotal,
        buy_subtotal: buySubtotal,
      });
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ error: 'Pilih minimal 1 produk dengan jumlah valid.' });
    }

    const now = new Date();
    const yymmdd = now.toISOString().slice(2, 10).replace(/-/g, '');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();

    const newOrder: Order = {
      id: store.nextOrderId++,
      order_code: `ORD-${yymmdd}-${rand}`,
      customer_name: customerName,
      store_name: storeName,
      phone,
      address,
      payment_method: paymentMethod,
      notes,
      total_liters: Number(totalLiters.toFixed(2)),
      total_amount: totalAmount,
      total_buy_amount: totalBuyAmount,
      status: 'baru',
      created_at: now.toISOString(),
      items: orderItems,
    };

    store.orders.unshift(newOrder);
    const formattedTotal = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(totalAmount);

    store.notifications.unshift({
      id: store.nextNotifId++,
      title: `Order Baru ${newOrder.order_code}`,
      message: `${customerName} memesan ${newOrder.total_liters} Liter (${formattedTotal})`,
      type: 'order_baru',
      ref_code: newOrder.order_code,
      is_read: false,
      created_at: now.toISOString(),
    });

    writeStore(store);
    return res.status(201).json(newOrder);
  });

  app.patch('/api/orders/:id/status', (req, res) => {
    const store = readStore();
    const id = Number(req.params.id);
    const nextStatus = String(req.body?.status || '').toLowerCase() as OrderStatus;
    const allowed: OrderStatus[] = ['baru', 'diproses', 'dikirim', 'selesai', 'dibatalkan'];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({ error: 'Status order tidak valid' });
    }
    const order = store.orders.find((o) => o.id === id);
    if (!order) {
      return res.status(404).json({ error: 'Order tidak ditemukan' });
    }
    order.status = nextStatus;
    writeStore(store);
    return res.json(order);
  });

  app.get('/api/reports', (req, res) => {
    const store = readStore();
    const period = String(req.query.period || 'semua').toLowerCase();
    const now = new Date();

    const activeOrders = store.orders.filter((o) => o.status !== 'dibatalkan');
    const filtered = activeOrders.filter((o) => {
      const dt = new Date(o.created_at);
      if (period === 'hari_ini') {
        return dt.toDateString() === now.toDateString();
      }
      if (period === 'minggu_ini') {
        return now.getTime() - dt.getTime() <= 7 * 86_400_000;
      }
      if (period === 'bulan_ini') {
        return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth();
      }
      return true;
    });

    const totalOrders = filtered.length;
    const totalRevenue = filtered.reduce((sum, o) => sum + o.total_amount, 0);
    const totalBuyAmount = filtered.reduce((sum, o) => sum + o.total_buy_amount, 0);
    const totalLiters = Number(filtered.reduce((sum, o) => sum + o.total_liters, 0).toFixed(2));
    const completedRevenue = filtered
      .filter((o) => o.status === 'selesai')
      .reduce((sum, o) => sum + o.total_amount, 0);
    const completedBuyAmount = filtered
      .filter((o) => o.status === 'selesai')
      .reduce((sum, o) => sum + o.total_buy_amount, 0);
    const completedProfit = completedRevenue - completedBuyAmount;

    const paymentMap = new Map<string, { amount: number; count: number }>();
    const productMap = new Map<string, { qty: number; liters: number; revenue: number }>();
    const dailyMap = new Map<string, { revenue: number; liters: number; orders: number }>();

    for (const o of filtered) {
      const pm = paymentMap.get(o.payment_method) || { amount: 0, count: 0 };
      pm.amount += o.total_amount;
      pm.count += 1;
      paymentMap.set(o.payment_method, pm);

      const dateKey = o.created_at.slice(0, 10);
      const dayEntry = dailyMap.get(dateKey) || { revenue: 0, liters: 0, orders: 0 };
      dayEntry.revenue += o.total_amount;
      dayEntry.liters += o.total_liters;
      dayEntry.orders += 1;
      dailyMap.set(dateKey, dayEntry);

      for (const item of o.items) {
        const pEntry = productMap.get(item.product_name) || { qty: 0, liters: 0, revenue: 0 };
        pEntry.qty += item.qty;
        pEntry.liters += item.qty * item.liters_per_unit;
        pEntry.revenue += item.subtotal;
        productMap.set(item.product_name, pEntry);
      }
    }

    const totalSetoranVerified = store.setoran
      .filter((s) => s.status === 'terverifikasi')
      .reduce((sum, s) => sum + s.amount, 0);
    const totalSetoranPending = store.setoran
      .filter((s) => s.status === 'menunggu')
      .reduce((sum, s) => sum + s.amount, 0);

    const allCompletedBuy = activeOrders
      .filter((o) => o.status === 'selesai')
      .reduce((sum, o) => sum + o.total_buy_amount, 0);

    const belumDisetor = Math.max(0, allCompletedBuy - (totalSetoranVerified + totalSetoranPending));

    const dailySeries = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date,
        label: new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        revenue: val.revenue,
        liters: val.liters,
        orders: val.orders,
      }));

    res.json({
      period,
      total_orders: totalOrders,
      total_revenue: totalRevenue,
      total_buy_amount: totalBuyAmount,
      total_liters: totalLiters,
      completed_revenue: completedRevenue,
      completed_buy_amount: completedBuyAmount,
      completed_profit: completedProfit,
      belum_disetor: belumDisetor,
      total_setoran_verified: totalSetoranVerified,
      total_setoran_pending: totalSetoranPending,
      payment_breakdown: Array.from(paymentMap.entries()).map(([method, v]) => ({
        method,
        amount: v.amount,
        count: v.count,
      })),
      product_breakdown: Array.from(productMap.entries())
        .map(([name, v]) => ({ name, ...v }))
        .sort((a, b) => b.revenue - a.revenue),
      daily_series: dailySeries,
    });
  });

  app.get('/api/setoran', (_req, res) => {
    const store = readStore();
    res.json(store.setoran);
  });

  app.post('/api/setoran', (req, res) => {
    const store = readStore();
    const body = req.body || {};
    const amount = Math.floor(Number(body.amount) || 0);
    const method = String(body.method || 'Tunai').trim();
    const depositorName = String(body.depositor_name || '').trim();
    const depositDate = String(body.deposit_date || new Date().toISOString().slice(0, 10)).trim();
    const referenceNo = String(body.reference_no || '').trim();
    const notes = String(body.notes || '').trim();

    if (amount <= 0 || !depositorName) {
      return res.status(400).json({ error: 'Nominal setoran dan nama penyetor wajib diisi.' });
    }

    const now = new Date();
    const yymmdd = now.toISOString().slice(2, 10).replace(/-/g, '');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();

    const newSetoran: Setoran = {
      id: store.nextSetoranId++,
      deposit_code: `STR-${yymmdd}-${rand}`,
      deposit_date: depositDate,
      amount,
      method,
      depositor_name: depositorName,
      reference_no: referenceNo,
      notes,
      status: 'menunggu',
      created_at: now.toISOString(),
    };

    store.setoran.unshift(newSetoran);
    writeStore(store);
    return res.status(201).json(newSetoran);
  });

  app.patch('/api/setoran/:id/verify', (req, res) => {
    const store = readStore();
    const id = Number(req.params.id);
    const target = store.setoran.find((s) => s.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Data setoran tidak ditemukan' });
    }
    target.status = 'terverifikasi';
    writeStore(store);
    return res.json(target);
  });

  app.delete('/api/setoran', (_req, res) => {
    const store = readStore();
    store.setoran = [];
    writeStore(store);
    return res.json({ ok: true, message: 'Semua data setoran berhasil dibersihkan' });
  });

  app.delete('/api/setoran/:id', (req, res) => {
    const store = readStore();
    const id = Number(req.params.id);
    const idx = store.setoran.findIndex((s) => s.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Data setoran tidak ditemukan' });
    }
    store.setoran.splice(idx, 1);
    writeStore(store);
    return res.json({ ok: true });
  });

  app.get('/api/notifications', (_req, res) => {
    const store = readStore();
    res.json(store.notifications.slice(0, 50));
  });

  app.patch('/api/notifications/read-all', (_req, res) => {
    const store = readStore();
    store.notifications = store.notifications.map((n) => ({ ...n, is_read: true }));
    writeStore(store);
    res.json({ ok: true });
  });

  app.patch('/api/notifications/:id/read', (req, res) => {
    const store = readStore();
    const id = Number(req.params.id);
    const target = store.notifications.find((n) => n.id === id);
    if (target) {
      target.is_read = true;
      writeStore(store);
    }
    res.json({ ok: true });
  });

  // ==================== SOURCE TREE & ZIP EXPORT ====================

  app.get('/api/sources', (_req, res) => {
    const flaskRoot = path.join(__dirname, 'python_flask_app');
    const flutterRoot = path.join(__dirname, 'flutter_android_app');
    const flaskFiles = collectProjectFiles(flaskRoot, flaskRoot, 'flask');
    const flutterFiles = collectProjectFiles(flutterRoot, flutterRoot, 'flutter');
    res.json([...flaskFiles, ...flutterFiles]);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/download/:project', async (req, res, next) => {
    try {
      const project = req.params.project;
      if (project !== 'flask' && project !== 'flutter') {
        return res.status(400).json({ error: 'Invalid project type' });
      }

      const folderName = project === 'flask' ? 'python_flask_app' : 'flutter_android_app';
      const rootDir = path.join(__dirname, folderName);
      const files = collectProjectFiles(rootDir, rootDir, project);

      const zip = new JSZip();
      const rootFolder = zip.folder(folderName);
      for (const file of files) {
        rootFolder?.file(file.path, file.content);
      }

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${folderName}.zip"`);
      return res.send(buffer);
    } catch (err) {
      return next(err);
    }
  });

  // Ensure unmatched /api/* endpoints always return JSON instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan' });
  });

  // Ensure API errors always return JSON instead of HTML error pages
  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('API Error:', err);
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan internal pada server';
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      }
    }
  );

  // ==================== VITE / STATIC SERVING ====================

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SawitNiaga server listening on http://localhost:${PORT}`);
  });
}

startServer();
