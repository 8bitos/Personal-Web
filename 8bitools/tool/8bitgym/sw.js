const CACHE_NAME = '8bitgym-v63';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './firebase-config.js',
  './firebase-sync.js',
  './i18n.js',
  './exercises-data.js',
  './exercise-map.js',
  './exercise-library.js',
  './exercise-animator.js',
  './exercise-media.js',
  './exercise-cues.js',
  './three.min.js',
  './exercise-3d.js',
  './training.js',
  './awards.js',
  './award-icons.js',
  './app.js',
  './manifest.webmanifest',
  './dumbbell.svg',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key.startsWith('8bitgym-') && key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});

// --- Background Rest Timer Notification Support ---
let swRestTimeout = null;

function clearSwRestTimeout() {
  if (swRestTimeout) {
    clearTimeout(swRestTimeout);
    swRestTimeout = null;
  }
}

async function closeRestNotifications() {
  try {
    const list = await self.registration.getNotifications({ tag: '8bitgym-rest-timer' });
    list.forEach((n) => n.close());
  } catch (_) {}
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'REST_TIMER_SCHEDULE') {
    clearSwRestTimeout();
    const delayMs = Math.max(0, (data.endTime || 0) - Date.now());
    const isEn = data.lang === 'en';
    const doneTitle = isEn ? 'Rest Complete! — 8BitGym' : 'Istirahat Selesai! — 8BitGym';
    const doneBody = isEn ? 'Time for your next set!' : 'Waktunya lanjut set berikutnya!';
    if (delayMs > 0) {
      swRestTimeout = setTimeout(() => {
        swRestTimeout = null;
        self.registration.showNotification(doneTitle, {
          body: doneBody,
          icon: './icon.svg',
          badge: './icon.svg',
          tag: '8bitgym-rest-timer',
          renotify: true,
          silent: false,
          vibrate: [200, 100, 200]
        }).catch(() => {});
      }, delayMs);
    }
  } else if (data.type === 'REST_TIMER_CANCEL') {
    clearSwRestTimeout();
    event.waitUntil(closeRestNotifications());
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = event.action;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (action === 'skip') {
        clearSwRestTimeout();
        clients.forEach((c) => c.postMessage({ type: 'SKIP_REST_TIMER' }));
      }
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./index.html');
    })
  );
});
