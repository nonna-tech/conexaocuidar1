const CACHE='cuidando-cache-v1';
const ASSETS=['./','./index.html','./estilo.css','./roteiro.js','./firebase.js','./manifest.json','./favicon.ico','./assets/icon-192.png','./assets/icon-512.png','./assets/beep.wav'];
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))); self.skipWaiting();});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>k!==CACHE&&caches.delete(k))))); self.clients.claim();});
self.addEventListener('fetch',(e)=>{const r=e.request; const isHTML=r.headers.get('accept')?.includes('text/html'); if(isHTML){ e.respondWith(fetch(r).then(res=>{const cp=res.clone(); caches.open(CACHE).then(c=>c.put(r,cp)); return res;}).catch(()=>caches.match(r))); } else { e.respondWith(caches.match(r).then(c=>c||fetch(r))); }});
