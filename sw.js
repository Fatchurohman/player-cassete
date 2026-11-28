const CACHE_NAME = 'vintage-tape-v2';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './kaset.png'
];

// Simpan file inti ke cache saat instalasi
self.addEventListener('install', (e) => {
    self.skipWaiting();
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

// Hapus cache versi lama secara otomatis
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            )
        )
    );
});

// Ambil dari cache untuk file lokal, dan langsung dari internet untuk API GitHub & lagu
self.addEventListener('fetch', (e) => {
    if (!e.request.url.startsWith(self.location.origin)) {
        return;
    }
    e.respondWith(
        caches.match(e.request).then((res) => res || fetch(e.request))
    );
});
