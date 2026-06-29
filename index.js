const admin = require("firebase-admin");

// Render'da environment variable olarak tanımlayacağız
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const messaging = admin.messaging();

console.log("PaxCamp bildirim sunucusu başlatılıyor...");

// Tüm kullanıcıların notifications koleksiyonunu dinle
// users/{userId}/notifications/{notiId}
db.collectionGroup("notifications")
  .where("pushed", "==", false)
  .onSnapshot(async (snapshot) => {
    if (snapshot.empty) return;

    for (const change of snapshot.docChanges()) {
      // Sadece yeni eklenen dokümanları işle
      if (change.type !== "added") continue;

      const data = change.doc.data();
      const docRef = change.doc.ref;

      // Kendi kendine bildirim gönderme
      if (data.senderId === data.recipientId) {
        await docRef.update({ pushed: true });
        continue;
      }

      // Alıcının FCM token'ını al
      const userSnap = await db.collection("users").doc(data.recipientId).get();
      const fcmToken = userSnap.data()?.fcmToken;

      if (!fcmToken) {
        console.log(`FCM token yok: ${data.recipientId}`);
        await docRef.update({ pushed: true });
        continue;
      }

      // Bildirim metnini oluştur
      const senderName = data.senderName ?? "Bir kullanıcı";
      let body = "";
      switch (data.type) {
        case "LIKE":
          body = `${senderName} gönderini beğendi ❤️`;
          break;
        case "COMMENT":
          const preview = data.content ? `: "${data.content}"` : "";
          body = `${senderName} gönderine yorum yaptı 💬${preview}`;
          break;
        case "FOLLOW":
          body = `${senderName} seni takip etmeye başladı 🌲`;
          break;
        default:
          body = `${senderName} ile yeni bir etkileşim`;
      }

      try {
        await messaging.send({
          token: fcmToken,
          notification: {
            title: "PaxCamp",
            body: body,
          },
          data: {
            postId: data.postId ?? "",
            type: data.type ?? "LIKE",
          },
          android: {
            priority: "high",
            notification: {
              channelId: "paxcamp_notifications",
              sound: "default",
            },
          },
        });

        console.log(`Push gönderildi → ${data.recipientId} (${data.type})`);
      } catch (err) {
        console.error(`Push gönderilemedi: ${err.message}`);

        // Geçersiz token ise Firestore'dan temizle
        if (
          err.code === "messaging/invalid-registration-token" ||
          err.code === "messaging/registration-token-not-registered"
        ) {
          await db.collection("users").doc(data.recipientId).update({ fcmToken: null });
          console.log(`Geçersiz token temizlendi: ${data.recipientId}`);
        }
      }

      // pushed = true yaparak aynı bildirimi tekrar işleme
      await docRef.update({ pushed: true });
    }
  });

// Render HTTP health check için basit bir port dinle
const http = require("http");
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end("PaxCamp bildirim sunucusu çalışıyor.");
}).listen(PORT, () => {
  console.log(`Sunucu port ${PORT} üzerinde dinleniyor.`);
});
