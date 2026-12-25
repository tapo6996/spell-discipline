// Chỉ lo thông báo. Không lưu trang, nên app luôn là bản mới nhất.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('push',e=>e.waitUntil(registration.showNotification('Tập xong chưa?',{body:'Bấm kết thúc trước khi rời phòng thì buổi này mới được xác thực.',tag:'end',renotify:true,icon:'icon-192.png',lang:'vi'})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>new URL(x.url).pathname===new URL(registration.scope).pathname);return c?c.focus():clients.openWindow('./')}))});
