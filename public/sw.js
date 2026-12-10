const C='td-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/config.js','/theme.css','/logo.jpg']))));
self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname.startsWith('/api'))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
