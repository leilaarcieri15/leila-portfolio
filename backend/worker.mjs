const MAX_IMAGE=350000;
const bytes=new TextEncoder();
async function constantEqual(a,b){
 if(!a||!b)return false;
 const [x,y]=await Promise.all([crypto.subtle.digest('SHA-256',bytes.encode(a)),crypto.subtle.digest('SHA-256',bytes.encode(b))]);
 let diff=0;const aa=new Uint8Array(x),bb=new Uint8Array(y);for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];return diff===0;
}
function clean(value,max){return typeof value==='string'?value.trim().slice(0,max):''}
function jpeg(data){
 if(typeof data!=='string'||data.length>MAX_IMAGE||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data))return false;
 try{const d=atob(data.slice(23));return d.charCodeAt(0)===255&&d.charCodeAt(1)===216&&d.charCodeAt(d.length-2)===255&&d.charCodeAt(d.length-1)===217}catch{return false}
}
async function readBounded(request){const reader=request.body?.getReader();if(!reader)throw Error('Missing request body.');let size=0,buf=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_IMAGE+4096){await reader.cancel();throw Error('Painting is too large.')}buf.push(value)}const merged=new Uint8Array(size);let offset=0;for(const b of buf){merged.set(b,offset);offset+=b.length}return JSON.parse(new TextDecoder().decode(merged))}
export async function gallery(request,env,mode='sites'){
 const url=new URL(request.url), path=url.pathname.replace(/^\/api\/gallery\/?/,'');
 const page=Math.max(0,Math.min(49,Number.parseInt(url.searchParams.get('page')||'0',10)||0));
 const origin=request.headers.get('Origin'),allowed=mode==='sites'?url.origin:env.ALLOWED_ORIGIN;
 const h={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 if(origin&&origin===allowed){h['Access-Control-Allow-Origin']=origin;h['Access-Control-Allow-Methods']='GET, POST, PATCH, DELETE, OPTIONS';h['Access-Control-Allow-Headers']='Content-Type, Authorization'}
 const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:h});
 if(origin&&origin!==allowed)return json({error:'This website is not authorized to use the gallery.'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:h});
 if(!env.DB)return json({error:'Gallery database is not configured.'},503);
 const isAdmin=async()=>constantEqual(request.headers.get('Authorization')?.replace(/^Bearer /,''),env.ADMIN_KEY);
 try{
  if(path===''&&request.method==='GET'){
   const r=await env.DB.prepare("SELECT id,title,name,image,status,created_at FROM paintings WHERE status='approved' ORDER BY created_at DESC LIMIT 21 OFFSET ?").bind(page*20).all();return json({items:r.results.slice(0,20),more:r.results.length>20});
  }
  if(path===''&&request.method==='POST'){
   let b;try{b=await readBounded(request)}catch{return json({error:'Invalid or oversized submission. Try a simpler painting.'},400)}
   const title=clean(b?.title,80),name=clean(b?.name,40);if(!title||b?.consent!==true||!jpeg(b?.image))return json({error:'Provide a title, a valid painting and permission to display it.'},400);
   // One-way hourly pseudonym for rate limiting; no raw IP or email is stored.
   const ip=request.headers.get('cf-connecting-ip')||request.headers.get('oai-authenticated-user-id')||'anonymous';
   const hour=Math.floor(Date.now()/3600000);const hash=await crypto.subtle.digest('SHA-256',bytes.encode(ip+'|'+hour+'|gallery'));
   const rate=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
   const id=crypto.randomUUID(),created=new Date().toISOString();
   const r=await env.DB.prepare("INSERT INTO paintings(id,title,name,image,status,created_at,rate_key) SELECT ?,?,?,?,'pending',?,? WHERE (SELECT count(*) FROM paintings WHERE status='pending')<100 AND (SELECT count(*) FROM paintings)<1000 AND (SELECT count(*) FROM paintings WHERE rate_key=?)<8").bind(id,title,name,b.image,created,rate,rate).run();
   if(!r.meta?.changes)return json({error:'The gallery is temporarily full or has received several submissions from you. Please try later.'},429);
   return json({id,status:'pending'},201);
  }
  if(path==='admin'||path.startsWith('admin/')){
   if(!(await isAdmin()))return json({error:'Only authorized gallery moderators can review submissions.'},403);
   if(path==='admin'&&request.method==='GET'){const r=await env.DB.prepare("SELECT id,title,name,image,status,created_at FROM paintings ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 21 OFFSET ?").bind(page*20).all();return json({items:r.results.slice(0,20),more:r.results.length>20})}
   const id=path.slice(6);if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:'Invalid painting ID.'},400);
   if(request.method==='PATCH'){const r=await env.DB.prepare("UPDATE paintings SET status='approved' WHERE id=? AND status='pending'").bind(id).run();if(!r.meta?.changes)return json({error:'Painting not found or already approved.'},404);return json({ok:true})}
   if(request.method==='DELETE'){const r=await env.DB.prepare('DELETE FROM paintings WHERE id=?').bind(id).run();if(!r.meta?.changes)return json({error:'Painting not found.'},404);return json({ok:true})}
  }
  return json({error:'Not found.'},404);
 }catch(e){console.error('Gallery database operation failed',e?.message);return json({error:'Gallery service unavailable. Please try again later.'},503)}
}
export default {fetch:(request,env)=>gallery(request,env,'portable')};
