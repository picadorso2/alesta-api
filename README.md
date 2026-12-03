# Alesta API

Geliştiriciler ve Discord botları için REST API, görsel kart oluşturucu (`hg` / `bb` / `card` / `ship`) ve canlı test arayüzü.

## Vercel ile Hızlı Deploy

1. Bu depoyu GitHub hesabınıza pushlayın (`https://github.com/picadorso2/alesta-api`).
2. [Vercel](https://vercel.com) üzerinden **Add New Project** seçip `picadorso2/alesta-api` reposunu bağlayın.
3. Framework Preset: **Other** bırakın (`vercel.json` ve `api/index.js` otomatik olarak Express uygulamasını ve `public/index.html` arayüzünü sunar).
4. İsteğe bağlı olarak Environment Variables kısmına `ALESTA_DEMO_TOKEN` ekleyebilirsiniz (varsayılan demo token arayüzde tanımlıdır).

## Yerel Çalıştırma (Sadece API & Arayüz)

```bash
npm install
npm run start:api
```

Tarayıcıda `http://localhost:3000` adresini açarak arayüzü ve tüm endpointleri test edebilirsiniz.

## Başlıca Endpointler

- `GET /` — Canlı API Dokümantasyon ve Test Arayüzü
- `GET /hg` | `/giris-karti` | `/welcome-card` | `/image/welcome` — Hoş geldin kartı (PNG / JSON base64)
- `GET /bb` | `/cikis-karti` | `/goodbye-card` | `/image/goodbye` — Görüşürüz kartı (PNG / JSON base64)
- `GET /card` | `/profil-karti` | `/rankcard` | `/image/profile` — Profil / seviye kartı
- `GET /ship` | `/image/ship` — Ship kartı
- `GET /qr` | `/tools/qr` — QR kod oluşturucu
- `GET /kripto` | `/doviz` | `/altin` — Finans verileri
- `GET /earthquake` — Deprem verileri
- `GET /tools/havadurumu` | `/tools/namaz` | `/tools/sozluk` | `/tools/atasozu` | `/tools/soz` — Araçlar
