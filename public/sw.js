self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "بطاقتك", { body: d.body || "", icon: "/icon-192.png", dir: "rtl", lang: "ar", data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(new URL(e.notification.data.url, self.location.origin).href));
});
