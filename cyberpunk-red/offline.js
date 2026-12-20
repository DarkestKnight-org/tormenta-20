// Cache apenas dos arquivos públicos do site. Alterar a versão junto com os arquivos.
const prefix='red-local:'+self.registration.scope+':'
const cacheName=prefix+'11-guia'
const root=new URL(self.registration.scope)
const files=['index.html','style.css','catalog-data.js','rules.js','catalog.js','sheet.js','templates.js','lifepath.js','loadouts.js','streetrat.js','advanced.js','advanced-ui.js','drafts.js','vendor/supabase.js','supabase-config.js','supabase_client.js','combat.js','encounter.js','net.js','net-ui.js','roles.js','architecture.js','campaign.js','campaign-ui.js','tutorial.js','app.js','assets/500.woff2','assets/700.woff2','assets/900.woff2','assets/team.png','assets/roles.png','assets/night.png']
const urls=files.map(path=>new URL(path,root).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls)))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys()){
   if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
  }
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET')return
 const url=new URL(request.url)
 url.hash=''
 const key=url.href===root.href?urls[0]:url.href
 if(!urls.includes(key))return
 event.respondWith((async()=>{
  try{
   const response=await fetch(request)
   if(response.ok)return response
   return (await caches.match(key,{cacheName}))||response
  }catch{
   return (await caches.match(key,{cacheName}))||Response.error()
  }
 })())
})

