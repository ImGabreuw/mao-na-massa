import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const version = readFileSync(".next/BUILD_ID", "utf8").trim();
const assets = readdirSync("out", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.replace(/^out/, "") + "/" + f.name)
  .filter(
    (f) =>
      /\.(css|js|webp|mp4|woff2|svg|png|webmanifest)$/.test(f) &&
      f !== "/sw.js",
  );
writeFileSync(
  "out/sw.js",
  `
const nameOfCache='massa-${version}';
self.addEventListener('install',event=>event.waitUntil(caches.open(nameOfCache).then(cache=>cache.addAll(${JSON.stringify(["/", ...assets])}))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('massa-')&&k!==nameOfCache)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url)
 if(r.method!=='GET'||url.origin!==self.location.origin)return
 event.respondWith((async()=>{
 const res=await (await caches.open(nameOfCache)).match(url.pathname)
 if(!res)return fetch(r)
 const range=r.headers.get('range')
 if(!range||!url.pathname.endsWith('.mp4'))return res
 const bytes=await res.arrayBuffer(),[start,end]=range.replace('bytes=','').split('-'),a=Number(start),b=end?Math.min(Number(end),bytes.byteLength-1):bytes.byteLength-1
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||a>b)return new Response(null,{status:416})
 return new Response(bytes.slice(a,b+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(b-a+1),'Content-Range':'bytes '+a+'-'+b+'/'+bytes.byteLength}})
 })())
})`,
);
