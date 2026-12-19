// Red primero, para que lleguen las actualizaciones; copia local si no hay señal.
// Al cambiar la app, aumenta la versión: pase-v6 -> pase-v7.
const ID='pase', CACHE=ID+'-v6';
const BASE=['./','app.js','guias.js','figuras.js','contenido/rutas.json','contenido/novedades.json','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
// Solo se copian la app y bibliotecas públicas. Nunca respuestas de otros servicios: pueden traer datos privados.
const EXTERNOS=['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com','cdn.jsdelivr.net'];

self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
// El dominio se comparte con otras apps: borra solo versiones viejas de esta.
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(ks=>Promise.all(ks.filter(k=>k.startsWith(ID+'-v')&&k!==CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range')||/\.(mp4|webm|mp3|m3u8|ts|m4s)$/.test(u.pathname))return;
  if(u.origin!==location.origin&&!EXTERNOS.includes(u.hostname))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{
      const x=await fetch(r);
      if(x.ok||x.type==='opaque')e.waitUntil(c.put(r,x.clone()));
      return x;
    }catch(err){
      const x=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'&&await c.match('./'));
      if(x)return x;
      throw err;
    }
  })());
});
