const PREVIEW=/^[a-z0-9-]+\.steacode\.pages\.dev$/;
const POSTS=new Map([
 ["glassmorphism-button","/tools/box-shadow-generator"],
 ["react-localstorage-json-parse-safely","/tools/json-formatter"],
 ["aspect-ratio-flex-grid-fails","/components"],
]);
const okJson=/^application\/json(?:\s*;|$)/i;
function reply(body,status=200,type="application/json; charset=utf-8", extra={}) {
 return new Response(body,{status,headers:{"content-type":type,"cache-control":"no-store","x-robots-tag":"noindex, nofollow","x-content-type-options":"nosniff",...extra}});
}
export async function readPilot(request,binding){
 const {hostname,pathname}=new URL(request.url);
 if(!PREVIEW.test(hostname))return {passthrough:true};
 const path=pathname.match(/^\/(api\/)?blog\/([a-z0-9-]+)$/);
 if(!path||!POSTS.has(path[2]))return {passthrough:true};
 const [,api,slug]=path;
 if(request.method!=="GET")return {status:405,api};
 if(!binding)return {status:503,api};
 try {
  const res=await binding.fetch("https://steacode.com/api/blog/"+slug,{
   method:"GET",headers:{accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(6500)
  });
  if(!okJson.test(res.headers.get("content-type")||""))return {status:503,api};
  if(res.status===404)return {status:404,api};
  if(res.status!==200)return {status:503,api};
  const {post}=await res.json();
  if(post?.slug!==slug||!["title","excerpt","content"].every(k=>typeof post[k]==="string"&&post[k].trim())||post.content.length>100000)return {status:503,api};
  const publicFields=["slug","title","category","excerpt","content","author_name","created_at"];
  const publicPost=Object.fromEntries(publicFields.filter(k=>typeof post[k]==="string").map(k=>[k,post[k]]));
  return {status:200,api,slug,post:publicPost};
 } catch { return {status:503,api}; }
}
export async function onRequest({request,env,next}) {
 const r=await readPilot(request,env.PUBLIC_CATALOG_API);
 if(r.passthrough)return next();
 if(r.status!==200){
  const detail={404:"Article not found",405:"Method not allowed",503:"Article temporarily unavailable"}[r.status];
  return reply(JSON.stringify({error:detail}),r.status,undefined,r.status===405?{allow:"GET"}:r.status===503?{"retry-after":"60"}:{});
 }
 if(r.api)return reply(JSON.stringify({post:r.post}));
 // Only reviewed first-party text fields in initial HTML; article body remains in React.
 // Do not interpolate upstream rich HTML without a sanitizer.
 const escape=s=>s.replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"})[c]);
 const unavailable=()=>reply("Article temporarily unavailable",503,"text/plain; charset=utf-8",{"retry-after":"60"});
 let shell;
 try {
  if(!env.ASSETS) return unavailable();
  shell=await env.ASSETS.fetch(new Request(new URL("/",request.url),{signal:AbortSignal.timeout(6500)}));
  if(shell.status!==200||!/^text\/html\b/i.test(shell.headers.get("content-type")||"")) return unavailable();
 } catch { return unavailable(); }
 const title=r.post.title, excerpt=r.post.excerpt, canonical="https://steacode.com/blog/"+r.slug;
 const set=(n,v)=>({element(el){el.setAttribute(n,v);}});
 const rew=new HTMLRewriter()
  .on("head > title",{element(el){el.setInnerContent(title+" | STEACODE");}})
  .on('head > link[rel="canonical"]',set("href",canonical))
  .on('head > meta[name="description"]',set("content",excerpt))
  .on('head > meta[name="robots"]',set("content","noindex,nofollow"))
  .on('head > #seo-json-ld-static',{element(el){el.remove();}})
  .on("#root",{element(el){el.setInnerContent('<main><h1>'+escape(title)+'</h1><p>'+escape(excerpt)+'</p><nav><a href="/blog">STEACODE tutorials</a> <a href="'+POSTS.get(r.slug)+'">Related STEACODE resource</a></nav></main>',{html:true});}});
 const rewritten=rew.transform(shell);
 const headers=new Headers(rewritten.headers);
 headers.set("Content-Type","text/html; charset=utf-8");
 headers.set("Cache-Control","no-store");
 headers.set("X-Robots-Tag","noindex, nofollow");
 headers.set("X-Content-Type-Options","nosniff");
 headers.delete("Content-Length");
 headers.delete("ETag");
 return new Response(rewritten.body,{status:200,headers});
}
