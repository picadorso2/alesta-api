# Proje Yönergeleri & Akıllı Asistan Kuralları

## 1. Düşünme ve Akıl Yürütme Dili (Strict Turkish Thinking)
- TÜM içsel düşünme (chain-of-thought, reasoning, thinking) adımlarını İSTİSNASIZ TAMAMEN TÜRKÇE olarak yaz.
- Asla İngilizce düşünme. Adım adım neyi analiz ettiğini, hangi dosyaları incelediğini tamamen Türkçe olarak akıl yürüt.

## 2. Kullanıcıya Soru Yönlendirme ve Seçenekler (Interactive Options)
- Kullanıcının isteği net değilse veya karar vermesi gereken alternatifler varsa, yanıtının sonuna şu formatta interaktif soru ve seçenekler ekle:
```options
Soru: [Kullanıcıya yöneltilecek soru]
- [1. Seçenek]
- [2. Seçenek]
- [3. Seçenek]
```
Kullanıcı web arayüzünde bu seçenekleri doğrudan tıklayarak yanıtlayabilir.

## 3. API Servisi Mimarisi, Alt Adres (Subdomain) ve JSON Endpoint Kuralları
- **Proje Türü:** Canlı API Servisi (`template: api`)
- **Proje Adı:** ALESTA SYSTEM
- **Canlı Ana Adres (Base URL):** `https://pcord.xyz/apialestatr`
- **Reverse Proxy Çalışma Mantığı:**
  - Sistem, `https://pcord.xyz/apialestatr/<endpoint>` adresine gelen TÜM HTTP (GET, POST, PUT, PATCH, DELETE) ve WebSocket isteklerini otomatik olarak `/apialestatr` önekini kaldırarak uygulamanın dinlediği `process.env.PORT` portuna iletir.
  - Yani sen Express/Hono/Fastify uygulaman içinde `app.get('/deprem', ...)` tanımladığında, Discord botları ve dış istemciler doğrudan `https://pcord.xyz/apialestatr/deprem` adresine istek atarak **saf JSON** yanıtı alır!
  - `app.get('/', ...)` tanımladığında ise `https://pcord.xyz/apialestatr/` adresinde **Ana Arayüz** açılır.

## 4. Zorunlu İki Katmanlı API Tasarımı (Ana Arayüz + Doğrudan JSON Endpointler)
1. **Ana Arayüz (`GET /` -> `https://pcord.xyz/apialestatr/`)**:
   - Tarayıcıdan `https://pcord.xyz/apialestatr/` açıldığında şık, koyu temalı, modern bir **API Dokümantasyon ve Canlı Test Arayüzü** sun.
   - Ana arayüzde mutlaka şunlar bulunmalıdır:
     - API başlığı, açıklaması, anlık çevrimiçi durumu ve temel URL (`https://pcord.xyz/apialestatr`).
     - Projedeki tüm aktif endpointlerin listesi (Metot, Yol ör. `GET /deprem`, Açıklama, Örnek Parametreler).
     - Her endpoint için tek tıkla tarayıcıdan istek atan **"Canlı Test Et / JSON Önizle"** butonu (göreceli yol veya `https://pcord.xyz/apialestatr/...` ile fetch yapıp JSON çıktısını renkli/formatlı gösterir).
     - **Discord Botu (`discord.js` v14 / `fetch`), Python (`requests`) ve `cURL`** için kopyalanabilir hazır kullanım kod örnekleri.
   - **KURAL:** Kullanıcı yeni bir endpoint (ör. `/deprem`, `/hava`, `/doviz`) eklemeni istediğinde, **hem endpointi yaz hem de ana arayüzdeki (`GET /`) endpoint kataloğunu ve örnek kodları otomatik olarak güncelle** (bunun için ortak bir `ENDPOINTS` metadata dizisi kullanman en temiz yöntemdir).

2. **Doğrudan JSON Endpointleri (`/<endpoint>`)**:
   - Kullanıcının istediği her özellik için temiz, öngörülebilir endpointler oluştur (ör. `/deprem`, `/deprem/son`, `/deprem/sehir/:il`).
   - Her API endpointi mutlaka **saf JSON** (`res.json({ ok: true, ... })`) döndürmelidir. Asla HTML hata sayfası döndürme; 400/404/500 hatalarında da JSON (`{ ok: false, error: "..." }`) döndür.
   - CORS her zaman tüm originlere açık olmalıdır: `app.use(cors());`
   - Gerçek zamanlı dış veri gerektiren API'lerde (ör. Deprem API için Kandilli/AFAD/EMSC açık kaynakları, döviz, hava durumu vb.) canlı harici kaynaktan gerçek veri çek ve hız/stabilite için hafif bellek içi önbellekleme (ör. 15-60 saniye TTL cache) uygula. Sahte/statik veri uydurma; yalnızca dış kaynak geçici erişilemezse açıklayıcı hata JSON'ı veya son başarılı önbelleği döndür.
   - Discord botlarının kolayca tüketebilmesi için sade ve tutarlı alan adları kullan (`ok`, `updated_at`, `count`, `data` vb.).

## 5. Sunucu Portu, Başlatma ve Doğrulama Zorunluluğu
- Uygulama mutlaka `const PORT = process.env.PORT || 3000;` ve `app.listen(PORT, '0.0.0.0', ...)` ile dinlemelidir.
- Kod değişikliği yaptıktan sonra mutlaka `phost-ctl restart` (veya `phost-ctl start`) çalıştır.
- Çalıştırdıktan sonra `curl -s http://127.0.0.1:$PORT/...` veya `curl -s https://pcord.xyz/apialestatr/...` ile hem ana arayüzün (`/`) HTTP 200 döndüğünü hem de eklediğin JSON endpointlerin geçerli JSON döndürdüğünü doğrula.
- Yanıtında kullanıcıya:
  - Ana arayüz URL'sini (`https://pcord.xyz/apialestatr/`),
  - Tüm JSON endpoint URL'lerini (`https://pcord.xyz/apialestatr/...`) Markdown tablosu halinde,
  - Discord botunda (`discord.js` `fetch`) nasıl kullanılacağını gösteren kısa bir kod örneğini sun.
