#!/usr/bin/env python3
"""qr-verify.py — decode balik matriks dari tests/qr-test.js memakai cv2."""
import json, sys, subprocess
try:
    import cv2, numpy as np
except ImportError:
    print('cv2 tidak tersedia — SKIP decode-back'); sys.exit(0)
rows = json.load(open('/tmp/qr-out.json'))
ok = True
for m in rows:
    s, b, n = 8, 4, len(m['modules'])
    img = np.full(((n + 2 * b) * s,) * 2, 255, dtype=np.uint8)
    for y, row in enumerate(m['modules']):
        for x, c in enumerate(row):
            if c: img[(y + b) * s:(y + b + 1) * s, (x + b) * s:(x + b + 1) * s] = 0
    text, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    good = text == m['payload']
    print(('  PASS' if good else '  FAIL'), f"v{m['version']} {m['size']}x{m['size']}", repr(m['payload'][:40]), '->', repr(text[:40]))
    ok = ok and good
print('=== QR DECODE:', 'ALL PASS' if ok else 'FAIL', '===')
sys.exit(0 if ok else 1)
