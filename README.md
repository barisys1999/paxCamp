# PaxCamp Bildirim Sunucusu — Render Deploy Rehberi

## Dosyalar
- `index.js` → Sunucu kodu
- `package.json` → Bağımlılıklar
- `createNotification_snippet.kt` → Android'de değiştirilecek tek fonksiyon

---

## 1. GitHub'a Yükle

1. GitHub'da yeni bir repo oluştur (örn. `paxcamp-notify`)
2. Bu klasördeki `index.js` ve `package.json` dosyalarını repoya yükle
   - `.kt` dosyasını yükleme, o sadece senin için not

---

## 2. Render'da Servis Oluştur

1. [render.com](https://render.com) → ücretsiz hesap aç
2. **"New +"** → **"Web Service"**
3. GitHub repoyu bağla
4. Ayarlar:
   - **Name:** paxcamp-notify
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
   - **Instance Type:** Free

---

## 3. Environment Variable Ekle (ÖNEMLİ)

Render → servis sayfası → **"Environment"** sekmesi → **"Add Environment Variable"**

- **Key:** `FIREBASE_SERVICE_ACCOUNT`
- **Value:** Service account JSON dosyasının tüm içeriğini buraya yapıştır
  (indirdiğin `pax-camp-firebase-adminsdk-....json` dosyasını not defteri ile aç, tümünü kopyala)

---

## 4. Deploy Et

Render otomatik deploy başlatır. 2-3 dakika bekle.
Logs sekmesinde `"Sunucu port 3000 üzerinde dinleniyor."` yazısını görünce hazır.

---

## 5. Android Tarafında Tek Değişiklik

`CommunityRepositoryImpl.kt` içindeki `createNotification` fonksiyonunu
`createNotification_snippet.kt` içindeki ile değiştir.

Tek fark: `"pushed" to false` satırının eklenmesi.

---

## Nasıl Çalışır?

1. Birisi beğeni/yorum yapar → Firestore'a `pushed: false` ile bildirim yazılır
2. Render sunucusu bunu anında görür (Firestore'u sürekli dinliyor)
3. Alıcının `fcmToken`'ını Firestore'dan alır
4. FCM üzerinden telefona push gönderir
5. Bildirimi `pushed: true` yapar (tekrar işlenmez)
