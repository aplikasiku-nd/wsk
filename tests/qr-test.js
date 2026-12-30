/* qr-test.js — verifikasi mandiri encoder QR (Node):
   menghasilkan matriks + SVG per payload → file /tmp/qr-out.json.
   Decode-back dilakukan tests/qr-verify.py (cv2). Jalankan: node tests/qr-test.js */
const fs = require('fs');
global.App = {}; global.window = global; global.TextEncoder = require("util").TextEncoder;
eval(fs.readFileSync('src/js/core/qr.js', 'utf8'));
const payloads = [
  'a b',
  'HELLO-QR-UPPER',
  'Pembayaran Warung Sayur Kita Rp127.500 pesanan WSK-261230-001 terima kasih',
  '000201520854115336035405300005802ID5913Warung Sayur Kita6007JAKARTA62160511WSK-261230-0016304A1B2',
  'X'.repeat(120),
  'https://example.com/pesan/WSK-261230-001?total=102300&via=qris'
];
const out = payloads.map(p => {
  const q = App.qr.make(p);
  return { payload: p, version: q.version, size: q.size, modules: q.modules };
});
fs.writeFileSync('/tmp/qr-out.json', JSON.stringify(out));
console.log(`OK ${payloads.length} QR dibuat:`, out.map(o => `v${o.version}`).join(' '));
