const CACHE='jcar-CACHE_TAG',files=/*paths*/
const essential=files.filter(f=>!/^characters\/(?:rear\/)?\d\//.test(f)||f.endsWith('/1.webp'))
// All six walk loops changed after v0.22. Refresh those even on existing installs.
const sharedPoses=['jcar-c186d8547723','jcar-9b3202d7950e','jcar-ed0696012c10','jcar-650767e69094']
const previous=['jcar-2bad5e52d3f5','jcar-49adaeb351d0','jcar-992637b475d3','jcar-7d1b73faaffe','jcar-b55787c4ac42','jcar-8aac070985b3','jcar-8517f3f68a0c','jcar-5b9eec67858f','jcar-522a71f4585e','jcar-b91bfdc3678f','jcar-504a0842f2a2','jcar-c7423eaaad97','jcar-d32e01542dd7','jcar-1839c53f20e6','jcar-766c99d3a615','jcar-d78c3422e331','jcar-e84b3dd12a76']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 await c.addAll(essential.map(f=>new Request(f,{cache:'reload'})))
 const keys=await caches.keys(),legacy=[...sharedPoses,...previous].find(k=>k!==CACHE&&keys.includes(k))
 if(legacy){
  const old=await caches.open(legacy)
  const poses=sharedPoses.includes(legacy)?/^characters\/(?:rear\/)?[0-5]\/\d+\.webp$/:/^characters\/(?:rear\/)?[1-5]\/\d+\.webp$/
  const keep=new Set(files.filter(path=>poses.test(path)&&!path.endsWith('/1.webp')).map(path=>new URL(path,self.registration.scope).href))
  const queue=(await old.keys()).filter(request=>keep.has(request.url))
  await Promise.all(Array.from({length:6},async()=>{
   while(queue.length){
    const request=queue.shift()
    if(/\/characters\/[0-5]\/\d+\.webp$/.test(request.url)||/\/characters\/rear\/[0-5]\/(5[4-9]|6\d)\.webp$/.test(request.url)){
     await c.add(new Request(request,{cache:'reload'}))
     continue
    }
    const response=await old.match(request)
    if(response)await c.put(request,response)
   }
  }))
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('jcar-')&&k!==CACHE)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(!e.request.url.startsWith(self.registration.scope)||e.request.method!=='GET')return
 const relative=new URL(e.request.url).pathname.slice(new URL(self.registration.scope).pathname.length)
 const path=e.request.mode==='navigate'?(relative.startsWith('field/')?'field/index.html':'index.html'):e.request
 e.respondWith((async()=>{
 const c=await caches.open(CACHE),old=await c.match(path)
 if(old)return old
 const r=await fetch(e.request,/^characters\/(?:rear\/)?0\//.test(relative)?{cache:'reload'}:{})
 if(r.ok&&r.type==='basic')try{await c.put(path,r.clone())}catch{/* Full device storage must not hide a valid online response. */}
 return r
 })())
})
async function cacheFile(cache,path){
 if(await cache.match(path))return
 for(let attempt=0;attempt<2;attempt++){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),20000)
  try{
   const response=await fetch(path,{signal:controller.signal,cache:'reload'})
   if(!response.ok||response.type!=='basic')throw Error('resource missing')
   await cache.put(path,response)
   return
  }catch(error){
   if(attempt||error.name==='QuotaExceededError')throw error
   await new Promise(resolve=>setTimeout(resolve,350))
  }finally{clearTimeout(timeout)}
 }
}
self.addEventListener('message',e=>{
 if(e.data!=='download')return
 e.waitUntil((async()=>{
 const c=await caches.open(CACHE),queue=files.slice()
 let done=0,failed=0
 const send=()=>{try{e.source?.postMessage({done,failed,total:files.length})}catch{/* Tab closed mid-download. */}}
 await Promise.all(Array.from({length:6},async()=>{
  while(queue.length){
   const path=queue.shift()
   try{await cacheFile(c,path)}catch{failed++}
   if(++done%10===0)send()
  }
 }))
 send()
 })())
})
