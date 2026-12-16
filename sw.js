const CACHE_NAME = 'vintage-tape-v1';
const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './kaset.png',
    './icon-512.jpg'
];

// 1. Install: Simpan aset inti UI agar langsung tampil cepat
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
    );
    self.skipWaiting();
});

// 2. Activate: Bersihkan cache versi lama secara otomatis
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

// 3. Fetch: Pisahkan jalur audio, API GitHub, HTML, dan gambar statis
self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);

    // Abaikan selain GET
    if (req.method !== 'GET') return;

    // Abaikan request lintas domain (termasuk api.github.com)
    // Daftar lagu sudah dikelola oleh cache localStorage + tombol 🔄 SYNC di index.html
    if (url.origin !== self.location.origin) return;

    // WAJIB BYPASS: File audio & Range Request (HTTP 206)
    // Mencegah seekbar/drag kaset macet dan memori HP membengkak oleh file MP3
    if (
        req.headers.has('range') ||
        req.destination === 'audio' ||
        /\.(mp3|m4a|wav|ogg|flac)$/i.test(url.pathname)
    ) {
        return;
    }

    // Halaman utama (termasuk link share WA ?lagu=...): Network-First
    // Selalu ambil index.html terbaru saat online, fallback ke cache saat offline
    if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.status === 200) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
                    }
                    return res;
                })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }

    // Aset statis lokal (kaset.png, icon-512.jpg, manifest.json): Stale-While-Revalidate
    // Tampil instan dari cache sambil diam-diam memperbarui file di latar belakang
    event.respondWith(
        caches.match(req).then((cached) => {
            const networkFetch = fetch(req)
                .then((res) => {
                    if (res && res.status === 200) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
                    }
                    return res;
                })
                .catch(() => cached || new Response('', { status: 504 }));

            return cached || networkFetch;
        })
    );
});
