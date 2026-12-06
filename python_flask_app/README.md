# SawitNiaga — Aplikasi Order Minyak Goreng (Python Flask + HTML)

Aplikasi web pemesanan minyak goreng berbasis **Python Flask**, **HTML (Jinja2 + Tailwind)**, dan **SQLite**, lengkap dengan REST API untuk terhubung langsung ke aplikasi **Flutter Android**.

## Cara Menjalankan

1. Masuk ke folder `python_flask_app`:
   ```bash
   cd python_flask_app
   ```
2. Buat virtual environment dan install dependensi:
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Jalankan server Flask:
   ```bash
   python app.py
   ```
4. Buka browser di `http://localhost:5000`.

## Endpoint REST API untuk Flutter Android

- `GET /api/products`, `POST /api/products`, `PATCH /api/products/<id>`, `DELETE /api/products/<id>`, & `DELETE /api/products` — Kelola, edit, hapus satu, atau hapus semua produk (mendukung `buy_price` harga beli & `price` harga jual)
- `GET /api/orders?status=baru`, `POST /api/orders`, & `DELETE /api/orders` — Pantau, buat (menggunakan harga jual), & hapus semua orderan
- `PATCH /api/orders/<id>/status` — Update status (`baru`, `diproses`, `dikirim`, `selesai`, `dibatalkan`)
- `GET /api/notifications` & `PATCH /api/notifications/read-all` — Feed notifikasi order masuk & produk baru
- `GET /api/reports?period=hari_ini|minggu_ini|bulan_ini|semua` — Laporan orderan (total omzet dari harga jual; kewajiban setoran `belum_disetor` dari harga beli)
- `GET /api/setoran`, `POST /api/setoran`, `DELETE /api/setoran/<id>`, & `DELETE /api/setoran` — Daftar, catat, hapus, & bersihkan setoran kas/transfer
- `PATCH /api/setoran/<id>/verify` — Verifikasi setoran masuk
