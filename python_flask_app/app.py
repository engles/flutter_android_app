import os
import sqlite3
import uuid
from datetime import datetime, timedelta
from flask import Flask, render_template, request, redirect, url_for, jsonify, g
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

DB_PATH = os.environ.get("SAWITNIAGA_DB_PATH") or os.path.join(BASE_DIR, "sawitniaga.db")
os.makedirs(os.path.dirname(DB_PATH) or BASE_DIR, exist_ok=True)

app = Flask(__name__, template_folder=os.path.join(BASE_DIR, "templates"))
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)
app.config["SECRET_KEY"] = os.environ.get("FLASK_SECRET_KEY") or "sawitniaga-secret-2026"
CORS(app, resources={r"/api/*": {"origins": os.environ.get("CORS_ORIGINS") or "*"}})

_db_initialized = False


def _connect_sqlite():
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 15000")
    return conn


def get_db():
    if "db" not in g:
        g.db = _connect_sqlite()
    return g.db


@app.teardown_appcontext
def close_db(exception=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    global _db_initialized
    db = _connect_sqlite()
    db.execute("PRAGMA journal_mode = WAL")
    cur = db.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            variant TEXT NOT NULL,
            liters REAL NOT NULL,
            buy_price INTEGER NOT NULL DEFAULT 0,
            price INTEGER NOT NULL,
            stock INTEGER NOT NULL DEFAULT 100,
            category TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_code TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            store_name TEXT DEFAULT '',
            phone TEXT NOT NULL,
            address TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            notes TEXT DEFAULT '',
            total_liters REAL NOT NULL,
            total_amount INTEGER NOT NULL,
            total_buy_amount INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'baru',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            product_name TEXT NOT NULL,
            qty INTEGER NOT NULL,
            unit_price INTEGER NOT NULL,
            unit_buy_price INTEGER NOT NULL DEFAULT 0,
            liters_per_unit REAL NOT NULL,
            subtotal INTEGER NOT NULL,
            buy_subtotal INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        );

        CREATE TABLE IF NOT EXISTS setoran (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            deposit_code TEXT UNIQUE NOT NULL,
            deposit_date TEXT NOT NULL,
            amount INTEGER NOT NULL,
            method TEXT NOT NULL,
            depositor_name TEXT NOT NULL,
            reference_no TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'menunggu',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            notif_type TEXT NOT NULL DEFAULT 'order_baru',
            ref_code TEXT DEFAULT '',
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        """
    )

    # Safe column migrations for existing databases
    for alter_sql in [
        "ALTER TABLE products ADD COLUMN buy_price INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN total_buy_amount INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE order_items ADD COLUMN unit_buy_price INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE order_items ADD COLUMN buy_subtotal INTEGER NOT NULL DEFAULT 0",
    ]:
        try:
            cur.execute(alter_sql)
        except sqlite3.OperationalError:
            pass

    cur.execute("UPDATE products SET buy_price = CAST(ROUND(price * 0.88) AS INTEGER) WHERE buy_price IS NULL OR buy_price <= 0")
    cur.execute("UPDATE order_items SET unit_buy_price = CAST(ROUND(unit_price * 0.88) AS INTEGER), buy_subtotal = qty * CAST(ROUND(unit_price * 0.88) AS INTEGER) WHERE unit_buy_price IS NULL OR unit_buy_price <= 0")
    cur.execute("UPDATE orders SET total_buy_amount = COALESCE((SELECT SUM(buy_subtotal) FROM order_items WHERE order_items.order_id = orders.id), 0) WHERE total_buy_amount IS NULL OR total_buy_amount <= 0")

    product_count = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if product_count == 0:
        seed_products = [
            ("MG-1L-PCH", "Minyak Goreng Sawit Refill", "Pouch 1 Liter", 1.0, 14500, 16500, 320, "Eceran"),
            ("MG-2L-BTL", "Minyak Goreng Keluarga", "Botol 2 Liter", 2.0, 28500, 32500, 240, "Eceran"),
            ("MG-5L-JRG", "Minyak Goreng Usaha", "Jerigen 5 Liter", 5.0, 71000, 79000, 150, "UMKM"),
            ("MG-18L-JRG", "Minyak Goreng Industri", "Jerigen 18 Liter", 18.0, 248000, 275000, 85, "Grosir"),
            ("MG-12L-KTN", "Karton Hemat Warung (12 x 1L)", "1 Karton (12 Liter)", 12.0, 172000, 192000, 90, "Grosir"),
            ("MG-12B-KTN", "Karton Keluarga (6 x 2L)", "1 Karton (12 Liter)", 12.0, 169000, 189000, 75, "Grosir"),
        ]
        cur.executemany(
            "INSERT INTO products (sku, name, variant, liters, buy_price, price, stock, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            seed_products,
        )

    order_count = cur.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
    if order_count == 0:
        now = datetime.now()
        sample_orders = [
            ("ORD-202601", "Ibu Sari Rahmawati", "Warung Berkah", "081234567890", "Jl. Merdeka No. 18, Bandung", "COD", "Kirim pagi sebelum jam 10", 24.0, 381000, 341000, "selesai", (now - timedelta(hours=5)).isoformat()),
            ("ORD-202602", "Bapak Hendra Wijaya", "RM Padang Sederhana", "081398765432", "Jl. Sudirman No. 45, Bandung", "Transfer Bank", "Titip ke kasir dapur", 36.0, 550000, 496000, "dikirim", (now - timedelta(hours=2)).isoformat()),
            ("ORD-202603", "Koperasi Makmur", "Toko Sembako Makmur", "085611223344", "Pasar Baru Blok C-12", "COD", "", 15.0, 237000, 213000, "baru", (now - timedelta(minutes=25)).isoformat()),
        ]
        for o in sample_orders:
            cur.execute(
                """
                INSERT INTO orders (order_code, customer_name, store_name, phone, address, payment_method, notes, total_liters, total_amount, total_buy_amount, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                o,
            )
            oid = cur.lastrowid
            if o[0] == "ORD-202601":
                cur.execute(
                    "INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal) VALUES (?, 5, 'Karton Hemat Warung (12 x 1L)', 1, 192000, 172000, 12.0, 192000, 172000)",
                    (oid,),
                )
                cur.execute(
                    "INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal) VALUES (?, 6, 'Karton Keluarga (6 x 2L)', 1, 189000, 169000, 12.0, 189000, 169000)",
                    (oid,),
                )
            elif o[0] == "ORD-202602":
                cur.execute(
                    "INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal) VALUES (?, 4, 'Minyak Goreng Industri', 2, 275000, 248000, 18.0, 550000, 496000)",
                    (oid,),
                )
            else:
                cur.execute(
                    "INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal) VALUES (?, 3, 'Minyak Goreng Usaha', 3, 79000, 71000, 5.0, 237000, 213000)",
                    (oid,),
                )

        cur.execute(
            """
            INSERT INTO setoran (deposit_code, deposit_date, amount, method, depositor_name, reference_no, notes, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ("STR-202601", now.strftime("%Y-%m-%d"), 341000, "Transfer BCA", "Rudi Hartono (Kurir 1)", "BCA-882910", "Setoran modal COD Warung Berkah (harga beli)", "terverifikasi", now.isoformat()),
        )

    db.commit()
    db.close()
    _db_initialized = True


@app.before_request
def ensure_db_ready():
    if not _db_initialized:
        init_db()


def format_rupiah(value):
    return f"Rp {value:,.0f}".replace(",", ".")


app.jinja_env.filters["rupiah"] = format_rupiah


def serialize_order(db, row):
    items = db.execute(
        "SELECT id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal FROM order_items WHERE order_id = ?",
        (row["id"],),
    ).fetchall()
    return {
        "id": row["id"],
        "order_code": row["order_code"],
        "customer_name": row["customer_name"],
        "store_name": row["store_name"],
        "phone": row["phone"],
        "address": row["address"],
        "payment_method": row["payment_method"],
        "notes": row["notes"],
        "total_liters": row["total_liters"],
        "total_amount": row["total_amount"],
        "total_buy_amount": row["total_buy_amount"],
        "status": row["status"],
        "created_at": row["created_at"],
        "items": [dict(i) for i in items],
    }


# ==================== HTML ROUTES (Web Order Minyak Goreng) ====================

@app.route("/", methods=["GET"])
def index():
    db = get_db()
    products = db.execute("SELECT * FROM products ORDER BY liters ASC").fetchall()
    return render_template("index.html", products=products, error=None)


@app.route("/order", methods=["POST"])
def submit_order_html():
    db = get_db()
    customer_name = request.form.get("customer_name", "").strip()
    store_name = request.form.get("store_name", "").strip()
    phone = request.form.get("phone", "").strip()
    address = request.form.get("address", "").strip()
    payment_method = request.form.get("payment_method", "COD").strip()
    notes = request.form.get("notes", "").strip()

    products = db.execute("SELECT * FROM products ORDER BY liters ASC").fetchall()
    selected_items = []
    total_amount = 0
    total_buy_amount = 0
    total_liters = 0.0

    for p in products:
        qty_raw = request.form.get(f"qty_{p['id']}", "0").strip()
        try:
            qty = int(qty_raw) if qty_raw else 0
        except ValueError:
            qty = 0
        if qty > 0:
            subtotal = qty * p["price"]
            buy_price = p["buy_price"] if p["buy_price"] > 0 else p["price"]
            buy_subtotal = qty * buy_price
            total_amount += subtotal
            total_buy_amount += buy_subtotal
            total_liters += qty * p["liters"]
            selected_items.append((p, qty, subtotal, buy_price, buy_subtotal))

    if not customer_name or not phone or not address or len(selected_items) == 0:
        return render_template(
            "index.html",
            products=products,
            error="Lengkapi nama, nomor HP, alamat pengiriman, dan pilih minimal 1 produk minyak goreng.",
        ), 400

    order_code = f"ORD-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    created_at = datetime.now().isoformat()

    cur = db.cursor()
    cur.execute(
        """
        INSERT INTO orders (order_code, customer_name, store_name, phone, address, payment_method, notes, total_liters, total_amount, total_buy_amount, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'baru', ?)
        """,
        (order_code, customer_name, store_name, phone, address, payment_method, notes, total_liters, total_amount, total_buy_amount, created_at),
    )
    order_id = cur.lastrowid

    for p, qty, subtotal, buy_price, buy_subtotal in selected_items:
        cur.execute(
            """
            INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (order_id, p["id"], f"{p['name']} ({p['variant']})", qty, p["price"], buy_price, p["liters"], subtotal, buy_subtotal),
        )
        cur.execute("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (qty, p["id"]))

    cur.execute(
        """
        INSERT INTO notifications (title, message, notif_type, ref_code, is_read, created_at)
        VALUES (?, ?, 'order_baru', ?, 0, ?)
        """,
        (
            f"Order Baru {order_code}",
            f"{customer_name} memesan {total_liters} Liter ({format_rupiah(total_amount)})",
            order_code,
            created_at,
        ),
    )

    db.commit()
    return redirect(url_for("order_success", order_code=order_code))


@app.route("/sukses/<order_code>", methods=["GET"])
def order_success(order_code):
    db = get_db()
    row = db.execute("SELECT * FROM orders WHERE order_code = ?", (order_code,)).fetchone()
    if not row:
        return redirect(url_for("index"))
    order = serialize_order(db, row)
    return render_template("order_success.html", order=order)


@app.route("/lacak", methods=["GET"])
def track_order():
    code = request.args.get("kode", "").strip().upper()
    order = None
    if code:
        db = get_db()
        row = db.execute("SELECT * FROM orders WHERE order_code = ?", (code,)).fetchone()
        if row:
            order = serialize_order(db, row)
    return render_template("track.html", code=code, order=order)


# ==================== REST API (Untuk Aplikasi Flutter Android) ====================

@app.route("/api/products", methods=["GET", "POST"])
def api_products():
    db = get_db()
    if request.method == "GET":
        rows = db.execute("SELECT * FROM products ORDER BY liters ASC, id DESC").fetchall()
        return jsonify([dict(r) for r in rows])

    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    variant = str(data.get("variant", "")).strip()
    category = str(data.get("category", "Eceran")).strip() or "Eceran"
    try:
        liters = float(data.get("liters", 0))
        price = int(data.get("price", 0))
        raw_buy = data.get("buy_price")
        buy_price = int(raw_buy) if raw_buy is not None and str(raw_buy).strip() != "" else price
        stock = int(data.get("stock", 50))
    except (ValueError, TypeError):
        return jsonify({"error": "Format liter, harga beli, harga jual, atau stok tidak valid"}), 400

    sku = str(data.get("sku", "")).strip().upper() or f"MG-{uuid.uuid4().hex[:6].upper()}"
    if not name or not variant or liters <= 0 or price <= 0 or buy_price <= 0:
        return jsonify({"error": "Nama produk, varian, liter (>0), harga beli (>0), dan harga jual (>0) wajib diisi"}), 400

    cur = db.cursor()
    cur.execute(
        """
        INSERT INTO products (sku, name, variant, liters, buy_price, price, stock, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (sku, name, variant, liters, buy_price, price, max(0, stock), category),
    )
    cur.execute(
        """
        INSERT INTO notifications (title, message, notif_type, ref_code, is_read, created_at)
        VALUES (?, ?, 'produk_baru', ?, 0, ?)
        """,
        (
            f"Produk Ditambahkan: {name}",
            f"{variant} ({liters}L) tersedia di form order dengan harga jual {format_rupiah(price)}",
            sku,
            datetime.now().isoformat(),
        ),
    )
    db.commit()
    row = db.execute("SELECT * FROM products WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify(dict(row)), 201


@app.route("/api/products", methods=["DELETE"])
def api_delete_all_products():
    db = get_db()
    db.execute("DELETE FROM products")
    db.commit()
    return jsonify({"ok": True, "message": "Semua produk berhasil dihapus"})


@app.route("/api/products/<int:product_id>", methods=["PATCH", "PUT", "DELETE"])
def api_product_detail(product_id):
    db = get_db()
    row = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if not row:
        return jsonify({"error": "Produk tidak ditemukan"}), 404

    if request.method == "DELETE":
        db.execute("DELETE FROM products WHERE id = ?", (product_id,))
        db.commit()
        return jsonify({"ok": True})

    data = request.get_json(silent=True) or {}
    name = str(data.get("name", row["name"])).strip()
    variant = str(data.get("variant", row["variant"])).strip()
    category = str(data.get("category", row["category"])).strip() or row["category"]
    sku = str(data.get("sku", row["sku"])).strip().upper() or row["sku"]
    try:
        liters = float(data.get("liters", row["liters"]))
        price = int(data.get("price", row["price"]))
        buy_price = int(data.get("buy_price", row["buy_price"] or row["price"]))
        stock = int(data.get("stock", row["stock"]))
    except (ValueError, TypeError):
        return jsonify({"error": "Format liter, harga beli, harga jual, atau stok tidak valid"}), 400

    if not name or not variant or liters <= 0 or price <= 0 or buy_price <= 0:
        return jsonify({"error": "Nama produk, varian, liter (>0), harga beli (>0), dan harga jual (>0) wajib diisi"}), 400

    db.execute(
        """
        UPDATE products
        SET sku = ?, name = ?, variant = ?, liters = ?, buy_price = ?, price = ?, stock = ?, category = ?
        WHERE id = ?
        """,
        (sku, name, variant, liters, buy_price, price, max(0, stock), category, product_id),
    )
    db.commit()
    updated = db.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    return jsonify(dict(updated))


@app.route("/api/orders", methods=["GET", "POST", "DELETE"])
def api_orders():
    db = get_db()
    if request.method == "GET":
        status = request.args.get("status", "semua").lower()
        if status and status != "semua":
            rows = db.execute("SELECT * FROM orders WHERE status = ? ORDER BY id DESC", (status,)).fetchall()
        else:
            rows = db.execute("SELECT * FROM orders ORDER BY id DESC").fetchall()
        return jsonify([serialize_order(db, r) for r in rows])

    if request.method == "DELETE":
        db.execute("DELETE FROM order_items")
        db.execute("DELETE FROM orders")
        db.execute("DELETE FROM notifications WHERE notif_type = 'order_baru'")
        db.commit()
        return jsonify({"ok": True, "message": "Semua order berhasil dihapus"})

    data = request.get_json(silent=True) or {}
    customer_name = str(data.get("customer_name", "")).strip()
    store_name = str(data.get("store_name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    address = str(data.get("address", "")).strip()
    payment_method = str(data.get("payment_method", "COD")).strip()
    notes = str(data.get("notes", "")).strip()
    items_input = data.get("items", [])

    if not customer_name or not phone or not address or not items_input:
        return jsonify({"error": "Data pemesan dan item order wajib diisi"}), 400

    total_amount = 0
    total_buy_amount = 0
    total_liters = 0.0
    resolved_items = []

    for item in items_input:
        pid = item.get("product_id")
        qty = int(item.get("qty", 0))
        if qty <= 0:
            continue
        p = db.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        if not p:
            continue
        subtotal = qty * p["price"]
        buy_price = p["buy_price"] if p["buy_price"] > 0 else p["price"]
        buy_subtotal = qty * buy_price
        total_amount += subtotal
        total_buy_amount += buy_subtotal
        total_liters += qty * p["liters"]
        resolved_items.append((p, qty, subtotal, buy_price, buy_subtotal))

    if not resolved_items:
        return jsonify({"error": "Minimal pilih 1 produk dengan jumlah > 0"}), 400

    order_code = f"ORD-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    created_at = datetime.now().isoformat()

    cur = db.cursor()
    cur.execute(
        """
        INSERT INTO orders (order_code, customer_name, store_name, phone, address, payment_method, notes, total_liters, total_amount, total_buy_amount, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'baru', ?)
        """,
        (order_code, customer_name, store_name, phone, address, payment_method, notes, total_liters, total_amount, total_buy_amount, created_at),
    )
    order_id = cur.lastrowid

    for p, qty, subtotal, buy_price, buy_subtotal in resolved_items:
        cur.execute(
            """
            INSERT INTO order_items (order_id, product_id, product_name, qty, unit_price, unit_buy_price, liters_per_unit, subtotal, buy_subtotal)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (order_id, p["id"], f"{p['name']} ({p['variant']})", qty, p["price"], buy_price, p["liters"], subtotal, buy_subtotal),
        )
        cur.execute("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (qty, p["id"]))

    cur.execute(
        """
        INSERT INTO notifications (title, message, notif_type, ref_code, is_read, created_at)
        VALUES (?, ?, 'order_baru', ?, 0, ?)
        """,
        (
            f"Order Baru {order_code}",
            f"{customer_name} memesan {total_liters} Liter ({format_rupiah(total_amount)})",
            order_code,
            created_at,
        ),
    )

    db.commit()
    row = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return jsonify(serialize_order(db, row)), 201

@app.route("/api/orders/<int:order_id>", methods=["DELETE"])
def api_delete_order(order_id):
    db = get_db()
    row = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if not row:
        return jsonify({"error": "Order tidak ditemukan"}), 404

    restore_stock = request.args.get("restore_stock", "false").lower() in ("1", "true", "yes")
    if restore_stock and row["status"] != "dibatalkan":
        items = db.execute(
            "SELECT product_id, qty FROM order_items WHERE order_id = ?",
            (order_id,),
        ).fetchall()
        for item in items:
            db.execute(
                "UPDATE products SET stock = stock + ? WHERE id = ?",
                (item["qty"], item["product_id"]),
            )

    db.execute("DELETE FROM order_items WHERE order_id = ?", (order_id,))
    db.execute(
        "DELETE FROM notifications WHERE notif_type = 'order_baru' AND ref_code = ?",
        (row["order_code"],),
    )
    db.execute("DELETE FROM orders WHERE id = ?", (order_id,))
    db.commit()

    return jsonify({
        "ok": True,
        "message": f"Order {row['order_code']} berhasil dihapus",
        "deleted_id": order_id,
        "stock_restored": restore_stock and row["status"] != "dibatalkan",
    }), 200

@app.route("/api/orders/<int:order_id>/status", methods=["PATCH", "PUT"])
def api_update_order_status(order_id):
    db = get_db()
    data = request.get_json(silent=True) or {}
    new_status = str(data.get("status", "")).lower().strip()
    allowed = {"baru", "diproses", "dikirim", "selesai", "dibatalkan"}
    if new_status not in allowed:
        return jsonify({"error": "Status tidak valid"}), 400

    row = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if not row:
        return jsonify({"error": "Order tidak ditemukan"}), 404

    db.execute("UPDATE orders SET status = ? WHERE id = ?", (new_status, order_id))
    db.commit()
    updated = db.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    return jsonify(serialize_order(db, updated))


@app.route("/api/reports", methods=["GET"])
def api_reports():
    db = get_db()
    period = request.args.get("period", "semua").lower()
    now = datetime.now()

    all_orders = db.execute("SELECT * FROM orders WHERE status != 'dibatalkan' ORDER BY created_at DESC").fetchall()
    filtered = []
    for o in all_orders:
        dt = datetime.fromisoformat(o["created_at"])
        if period == "hari_ini" and dt.date() != now.date():
            continue
        elif period == "minggu_ini" and (now - dt).days > 7:
            continue
        elif period == "bulan_ini" and (dt.year != now.year or dt.month != now.month):
            continue
        filtered.append(o)

    total_orders = len(filtered)
    total_revenue = sum(o["total_amount"] for o in filtered)
    total_buy_amount = sum(o["total_buy_amount"] for o in filtered)
    total_liters = sum(o["total_liters"] for o in filtered)
    completed_revenue = sum(o["total_amount"] for o in filtered if o["status"] == "selesai")
    completed_buy_amount = sum(o["total_buy_amount"] for o in filtered if o["status"] == "selesai")
    completed_profit = completed_revenue - completed_buy_amount

    by_payment = {}
    for o in filtered:
        pm = o["payment_method"]
        by_payment[pm] = by_payment.get(pm, 0) + o["total_amount"]

    setoran_rows = db.execute("SELECT * FROM setoran").fetchall()
    total_setoran_verified = sum(s["amount"] for s in setoran_rows if s["status"] == "terverifikasi")
    total_setoran_pending = sum(s["amount"] for s in setoran_rows if s["status"] == "menunggu")

    all_completed_buy = sum(o["total_buy_amount"] for o in all_orders if o["status"] == "selesai")
    belum_disetor = max(0, all_completed_buy - (total_setoran_verified + total_setoran_pending))

    return jsonify(
        {
            "period": period,
            "total_orders": total_orders,
            "total_revenue": total_revenue,
            "total_buy_amount": total_buy_amount,
            "total_liters": round(total_liters, 2),
            "completed_revenue": completed_revenue,
            "completed_buy_amount": completed_buy_amount,
            "completed_profit": completed_profit,
            "belum_disetor": belum_disetor,
            "total_setoran_verified": total_setoran_verified,
            "total_setoran_pending": total_setoran_pending,
            "payment_breakdown": [
                {"method": k, "amount": v} for k, v in by_payment.items()
            ],
        }
    )


@app.route("/api/setoran", methods=["GET", "POST", "DELETE"])
def api_setoran():
    db = get_db()
    if request.method == "GET":
        rows = db.execute("SELECT * FROM setoran ORDER BY id DESC").fetchall()
        return jsonify([dict(r) for r in rows])

    if request.method == "DELETE":
        db.execute("DELETE FROM setoran")
        db.commit()
        return jsonify({"ok": True, "message": "Semua data setoran berhasil dibersihkan"})

    data = request.get_json(silent=True) or {}
    amount = int(data.get("amount", 0))
    method = str(data.get("method", "Tunai")).strip()
    depositor_name = str(data.get("depositor_name", "")).strip()
    deposit_date = str(data.get("deposit_date", datetime.now().strftime("%Y-%m-%d"))).strip()
    reference_no = str(data.get("reference_no", "")).strip()
    notes = str(data.get("notes", "")).strip()

    if amount <= 0 or not depositor_name:
        return jsonify({"error": "Nominal setoran dan nama penyetor wajib diisi"}), 400

    deposit_code = f"STR-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    created_at = datetime.now().isoformat()

    cur = db.cursor()
    cur.execute(
        """
        INSERT INTO setoran (deposit_code, deposit_date, amount, method, depositor_name, reference_no, notes, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'menunggu', ?)
        """,
        (deposit_code, deposit_date, amount, method, depositor_name, reference_no, notes, created_at),
    )
    db.commit()
    row = db.execute("SELECT * FROM setoran WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify(dict(row)), 201


@app.route("/api/setoran/<int:setoran_id>", methods=["DELETE"])
def api_delete_setoran(setoran_id):
    db = get_db()
    row = db.execute("SELECT * FROM setoran WHERE id = ?", (setoran_id,)).fetchone()
    if not row:
        return jsonify({"error": "Setoran tidak ditemukan"}), 404
    db.execute("DELETE FROM setoran WHERE id = ?", (setoran_id,))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/setoran/<int:setoran_id>/verify", methods=["PATCH"])
def api_verify_setoran(setoran_id):
    db = get_db()
    row = db.execute("SELECT * FROM setoran WHERE id = ?", (setoran_id,)).fetchone()
    if not row:
        return jsonify({"error": "Setoran tidak ditemukan"}), 404
    db.execute("UPDATE setoran SET status = 'terverifikasi' WHERE id = ?", (setoran_id,))
    db.commit()
    updated = db.execute("SELECT * FROM setoran WHERE id = ?", (setoran_id,)).fetchone()
    return jsonify(dict(updated))


@app.route("/api/notifications", methods=["GET"])
def api_notifications():
    db = get_db()
    rows = db.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 50").fetchall()
    return jsonify([
        {
            "id": r["id"],
            "title": r["title"],
            "message": r["message"],
            "type": r["notif_type"],
            "ref_code": r["ref_code"],
            "is_read": bool(r["is_read"]),
            "created_at": r["created_at"],
        }
        for r in rows
    ])


@app.route("/api/notifications/read-all", methods=["PATCH"])
def api_notifications_read_all():
    db = get_db()
    db.execute("UPDATE notifications SET is_read = 1 WHERE is_read = 0")
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/notifications/<int:notif_id>/read", methods=["PATCH"])
def api_notifications_read_one(notif_id):
    db = get_db()
    db.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notif_id,))
    db.commit()
    return jsonify({"ok": True})


@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "service": "sawitniaga-flask", "db": os.path.basename(DB_PATH)})


if __name__ == "__main__":
    init_db()
    debug_mode = os.environ.get("FLASK_DEBUG", "0") == "1"
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
