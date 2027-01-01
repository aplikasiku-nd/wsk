#!/usr/bin/env python3
"""
build.py — AND-MKT-001 (Warung Sayur Kita) build script.
Menggabungkan src/ (HTML template + CSS modular + JS modular) menjadi
dist/index.html — satu file HTML self-contained yang bisa dibuka langsung
tanpa server. Struktur sumber tetap modular sesuai standar Aplikasiku.ND.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
DIST.mkdir(exist_ok=True)

CSS_ORDER = [
    "css/base.css",
    "css/storefront.css",
    "css/admin.css",
]
JS_ORDER = [
    "js/core/util.js",
    "js/core/qr.js",
    "js/core/config.js",
    "js/core/db.js",
    "js/core/seed.js",
    "js/core/auth.js",
    "js/core/ui.js",
    "js/core/cart.js",
    "js/core/orders.js",
    "js/core/subscriptions.js",
    "js/core/sync.js",
    "js/core/router.js",
    "js/storefront/chrome.js",
    "js/storefront/pcard.js",
    "js/storefront/home.js",
    "js/storefront/recipes.js",
    "js/storefront/catalog.js",
    "js/storefront/cart.js",
    "js/storefront/checkout.js",
    "js/storefront/orders.js",
    "js/storefront/helpers.js",
    "js/storefront/account.js",
    "js/admin/layout.js",
    "js/admin/dashboard.js",
    "js/admin/orders.js",
    "js/admin/products.js",
    "js/admin/inventory.js",
    "js/admin/customers.js",
    "js/admin/promotions.js",
    "js/admin/recipes.js",
    "js/admin/reports.js",
    "js/admin/keuangan.js",
    "js/admin/pembelian.js",
    "js/admin/gudang.js",
    "js/admin/settings.js",
    "js/admin/users.js",
    "js/admin/pos.js",
    "js/admin/integrasi.js",
    "js/admin/website.js",
    "js/admin/vendor.js",
    "js/admin/settlement.js",
    "js/admin/langganan.js",
    "js/storefront/mitra.js",
    "js/storefront/langganan.js",
    "js/main.js",
]

def read(rel: str) -> str:
    p = SRC / rel
    if not p.exists():
        sys.exit(f"MISSING: {p}")
    return p.read_text(encoding="utf-8") + "\n"

def main():
    template = read("index.template.html")
    css_block = "<style>\n" + "\n".join(f"/* ===== src/{p} ===== */\n" + read(p) for p in CSS_ORDER) + "\n</style>"
    js_block = "<script>\n" + "\n".join(f"// ===== src/{p} =====\n" + read(p) for p in JS_ORDER) + "\n</script>"
    out = template.replace("<!--INJECT:CSS-->", css_block).replace("<!--INJECT:JS-->", js_block)
    (DIST / "index.html").write_text(out, encoding="utf-8")
    size = (DIST / "index.html").stat().st_size
    print(f"OK dist/index.html ({size/1024:.1f} KB) — {len(CSS_ORDER)} CSS + {len(JS_ORDER)} JS modul")

def copy_pwa():
    import shutil
    src = ROOT / "pwa"
    if src.exists():
        for f in src.iterdir():
            if f.is_file():
                shutil.copy(f, DIST / f.name)
        print(f"OK copied {len(list(src.iterdir()))} PWA files -> dist/")

if __name__ == "__main__":
    main()
    copy_pwa()
