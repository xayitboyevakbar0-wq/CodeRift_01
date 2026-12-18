// Online multiplayer. Never cache navigations, JS, room state or player data.
const cacheName='rift-icons-1'
const fixed=['/rift192.png','/rift512.png','/rift180.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(fixed))))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===self.location.origin&&e.request.method==='GET'&&fixed.includes(u.pathname)){
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))
 }
})
