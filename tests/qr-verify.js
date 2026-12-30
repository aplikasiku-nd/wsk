/* qr-verify.js — verifikasi encoder QR App.qr (dijalankan dengan Node):
   1) bandingkan matriks dengan python-qrcode (mask 0, ECC L)
   2) render PNG + decode balik via cv2.QRCodeDetector */
const fs = require('fs');
global.window = { App: {} }; global.TextEncoder = require('util').TextEncoder;
const App = global.window.App;
eval(fs.readFileSync('src/js/core/qr.js', 'utf8'));

const payloads = [
  '00020152089954115360360540530005802ID5913Warung Sayur Kita6007JAKARTA62160511WSK-261230-0016304A1B2',
  'HELLO-QR',
  'https://example.com/pesan/WSK-261230-001?total=102300',
  'X'.repeat(100),
  'Pembayaran Warung Sayur Kita Rp127.500 pesanan WSK-261230-001 terima kasih'
];
const out = payloads.map((p, i) => {
  const q = App.qr.make(p);
  return { i, payload: p, version: q.version, size: q.size, modules: q.modules };
});
fs.writeFileSync('/tmp/qr-mine.json', JSON.stringify(out));
console.log('generated:', out.map(o => `#${o.i} v${o.version} ${o.size}x${o.size}`).join(' | '));
