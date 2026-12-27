const CACHE = 'tycoon-new-orleans-v1';
const FILES = ["./", "assets/FONT-LICENSE.txt", "assets/bayou.webp", "assets/beignet.webp", "assets/body.woff", "assets/brass.webp", "assets/condensed.woff", "assets/darkwood.webp", "assets/display.woff", "assets/elder.webp", "assets/emma.webp", "assets/felt.webp", "assets/frenchmen.webp", "assets/gus.webp", "assets/hero.webp", "assets/jazz.webp", "assets/kenji.webp", "assets/leather.webp", "assets/level29-logo.png", "assets/linen.webp", "assets/lucia.webp", "assets/marcus.webp", "assets/mardi.webp", "assets/nia.webp", "assets/paper.webp", "assets/poboy.webp", "assets/rae.webp", "assets/serif.woff", "assets/studio.webp", "assets/type.woff", "assets/typebold.woff", "assets/walnut.webp", "credits.html", "engine.js", "favicon.png", "game.js", "index.html", "manifest.webmanifest", "style.css"];
self.addEventListener('install', e => {
 e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
 e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
 const req=e.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 e.respondWith(fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
   return res;
 }).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||caches.match('./'))));
});
