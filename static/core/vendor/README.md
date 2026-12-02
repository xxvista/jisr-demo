# Vendored libraries

## zxing-0.21.3.min.js
- Package: `@zxing/library` 0.21.3, file `umd/index.min.js` (https://github.com/zxing-js/library)
- License: Apache-2.0
- SHA-256 (base64): `18yPad1wvc86wAya5XK/KsufQTK6N5xy34QuTbkYZS0=` (matches jsDelivr's published hash)
- Used by `core/static/core/scan.js` only on phones without the built-in BarcodeDetector (e.g. iPhone).
  Stored here so phones never depend on an outside CDN.
