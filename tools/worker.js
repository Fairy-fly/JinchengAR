const CACHE='jcar-CACHE_TAG',files=/*paths*/
const essential=files.filter(f=>!/^characters\/\d\//.test(f)||f.endsWith('/1.webp'))
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 await c.addAll(essential.map(f=>new Request(f,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('jcar-')&&k!==CACHE)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(!e.request.url.startsWith(self.registration.scope)||e.request.method!=='GET')return
 const path=e.request.mode==='navigate'?'index.html':e.request
 e.respondWith((async()=>{
 const c=await caches.open(CACHE),old=await c.match(path)
 if(old)return old
 const r=await fetch(e.request)
 if(r.ok&&r.type==='basic')await c.put(path,r.clone())
 return r
 })())
})
self.addEventListener('message',e=>{
 if(e.data!=='download')return
 e.waitUntil((async()=>{
 const c=await caches.open(CACHE),queue=files.slice()
 let done=0,failed=0
 const send=()=>e.source.postMessage({done,failed,total:files.length})
 await Promise.all(Array.from({length:6},async()=>{
  while(queue.length){
   const path=queue.shift()
   try{if(!await c.match(path))await c.add(path)}catch{failed++}
   if(++done%15===0)send()
  }
 }))
 send()
 })())
})

