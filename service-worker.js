// Service Worker для Gamidov Store PWA
const CACHE_NAME = 'gamidov-store-v3.0';
const OFFLINE_URL = '/offline.html';

// Ресурсы для кэширования при установке
const PRECACHE_RESOURCES = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/manifest.json',
  'https://unpkg.com/@phosphor-icons/web',
  'https://i.postimg.cc/dQxXFRM8/PXL-20260203-154741725.jpg',
  'https://placehold.co/400x400/222/fff?text=No+Photo',
  'https://placehold.co/400x400/333/fff?text=Error'
];

// Установка Service Worker
self.addEventListener('install', event => {
  console.log('[Service Worker] Установка');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[Service Worker] Кэширование основных ресурсов');
        return cache.addAll(PRECACHE_RESOURCES)
          .catch(error => {
            console.error('[Service Worker] Ошибка при кэшировании:', error);
          });
      })
      .then(() => {
        console.log('[Service Worker] Установка завершена');
        return self.skipWaiting();
      })
  );
});

// Активация Service Worker
self.addEventListener('activate', event => {
  console.log('[Service Worker] Активация');
  
  // Очистка старых кэшей
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] Удаление старого кэша:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
      console.log('[Service Worker] Теперь готов обрабатывать события');
      return self.clients.claim();
    })
  );
});

// Перехват запросов
self.addEventListener('fetch', event => {
  // Пропускаем запросы, которые не являются GET
  if (event.request.method !== 'GET') return;
  
  // Пропускаем запросы к внешним API (Telegram, например)
  if (event.request.url.includes('t.me') || 
      event.request.url.includes('api.telegram.org')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        // Возвращаем кэшированный ответ, если он есть
        if (cachedResponse) {
          console.log('[Service Worker] Использую кэш для:', event.request.url);
          return cachedResponse;
        }
        
        // Иначе делаем сетевой запрос
        return fetch(event.request)
          .then(networkResponse => {
            // Проверяем валидность ответа
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }
            
            // Клонируем ответ для кэширования
            const responseToCache = networkResponse.clone();
            
            // Открываем кэш и сохраняем ответ
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            
            return networkResponse;
          })
          .catch(error => {
            console.log('[Service Worker] Ошибка сети:', error);
            
            // Если запрос HTML-страницы и мы офлайн, показываем offline страницу
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match(OFFLINE_URL);
            }
            
            // Для изображений возвращаем placeholder
            if (event.request.url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
              return caches.match('https://placehold.co/400x400/222/fff?text=No+Photo');
            }
            
            // Для других запросов возвращаем простой ответ
            return new Response('Офлайн режим. Пожалуйста, проверьте подключение к интернету.', {
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
          });
      })
  );
});

// Фоновые задачи (если нужно)
self.addEventListener('sync', event => {
  if (event.tag === 'sync-cart') {
    event.waitUntil(syncCartData());
  }
});

// Функция синхронизации корзины (пример)
async function syncCartData() {
  console.log('[Service Worker] Синхронизация данных корзины');
  // Здесь можно реализовать синхронизацию с сервером
}

// Обработка push-уведомлений
self.addEventListener('push', event => {
  console.log('[Service Worker] Push уведомление получено:', event);
  
  const options = {
    body: event.data ? event.data.text() : 'Новое уведомление от Gamidov Store',
    icon: 'icon-192x192.png',
    badge: 'icon-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      { action: 'explore', title: 'Открыть магазин' },
      { action: 'close', title: 'Закрыть' }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('Gamidov Store', options)
  );
});

// Обработка кликов по уведомлениям
self.addEventListener('notificationclick', event => {
  console.log('[Service Worker] Клик по уведомлению:', event.notification.tag);
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Сообщения от основного скрипта
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});