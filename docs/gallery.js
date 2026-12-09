'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const conf=window.GALLERY_CONFIG||{};
 const base=(conf.apiBase||'').replace(/\/$/,'');
 const endpoint=base+'/api/gallery';
 let moderatorKey='', preview='', busy=false, galleryPage=0, adminPage=0;
 const approved=el('gallery-grid'), admin=el('admin-grid');
 async function request(path='',opt={}){
   if(conf.mode==='portable'&&!base)throw new Error('Gallery setup is not complete. Set the Worker URL in gallery-config.js.');
   const headers={...(opt.headers||{})};if(opt.body)headers['Content-Type']='application/json';if(moderatorKey)headers.Authorization='Bearer '+moderatorKey;
   const r=await fetch(endpoint+path,{...opt,headers,cache:'no-store'});
   let data;try{data=await r.json()}catch{throw new Error('Gallery service is unavailable. Check the hosting configuration.')}
   if(!r.ok)throw new Error(data.error||'Please try again.');
   return data;
 }
 function status(id,message){el(id).textContent=message}
 function card(item,moderate=false){
   const article=document.createElement('article');article.className='art-card';const img=document.createElement('img');img.src=item.image;img.alt=item.title;img.loading='lazy';const title=document.createElement('h3');title.textContent=item.title;const author=document.createElement('p');author.textContent='By '+(item.name||'Anonymous artist');article.append(img,title,author);
   if(moderate){const badge=document.createElement('span');badge.className='art-badge';badge.textContent=item.status==='pending'?'Awaiting review':'On display';article.append(badge);const actions=document.createElement('div');actions.className='art-actions';if(item.status==='pending'){const b=document.createElement('button');b.className='linen';b.textContent='Approve';b.onclick=()=>moderateArt(item.id,'approve');actions.append(b)}const remove=document.createElement('button');remove.className='back';remove.textContent='Remove';remove.onclick=()=>{if(confirm('Remove this painting permanently?'))moderateArt(item.id,'remove')};actions.append(remove);article.append(actions)}
   return article;
 }
 async function loadGallery(){
   status('gallery-status','Loading the collection…');approved.replaceChildren();
   try{const data=await request('?page='+galleryPage);el('gallery-prev').hidden=galleryPage===0;el('gallery-next').hidden=!data.more;for(const a of data.items)approved.append(card(a));status('gallery-status',data.items.length?'':'No paintings on display yet. Be the first to create something! Your submission will appear after approval.')}
   catch(e){status('gallery-status',e.message)}
 }
 async function loadAdmin(){
   admin.replaceChildren();status('admin-status','Checking access…');
   try{const data=await request('/admin?page='+adminPage);el('admin-prev').hidden=adminPage===0;el('admin-next').hidden=!data.more;el('admin-login').hidden=true;el('admin-logout').hidden=conf.mode!=='portable';for(const a of data.items)admin.append(card(a,true));status('admin-status',data.items.length?'Review '+data.items.length+' painting(s).':'No artwork awaits review or is on display.')}
   catch(e){el('admin-login').hidden=conf.mode!=='portable';status('admin-status',conf.mode==='portable'?'Enter your moderator passphrase.':e.message)}
 }
 async function moderateArt(id,action){try{await request('/admin/'+id,{method:action==='remove'?'DELETE':'PATCH'});await loadAdmin();await loadGallery()}catch(e){status('admin-status',e.message)}}
 function makePreview(){
   const source=el('canvas');const c=document.createElement('canvas');c.width=720;c.height=Math.round(720*source.height/source.width);const ctx=c.getContext('2d');ctx.fillStyle='#eee7db';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height);let image=c.toDataURL('image/jpeg',.82);for(let q=.7;image.length>340000&&q>=.3;q-=.1)image=c.toDataURL('image/jpeg',q);return image;
 }
 function hasPaint(){const c=el('canvas');const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;return false}
 el('submit-art').onclick=()=>{if(!hasPaint()){toast('Make a mark on the canvas first.');return}preview=makePreview();el('submit-preview').src=preview;el('submit-form').reset();status('submit-status','');el('submission').showModal()};
 el('close-submission').onclick=()=>el('submission').close();
 el('submit-form').onsubmit=async(e)=>{e.preventDefault();if(busy)return;busy=true;el('send-art').disabled=true;status('submit-status','Sending your painting…');try{await request('',{method:'POST',body:JSON.stringify({title:el('art-title').value.trim(),name:el('art-name').value.trim(),image:preview,consent:el('art-consent').checked})});el('submission').close();toast('Submitted! Your artwork is awaiting Leila’s approval.');go('gallery')}catch(err){status('submit-status',err.message)}finally{busy=false;el('send-art').disabled=false}};
 el('refresh-gallery').onclick=()=>{galleryPage=0;loadGallery()};
 el('gallery-prev').onclick=()=>{galleryPage--;loadGallery()};el('gallery-next').onclick=()=>{galleryPage++;loadGallery()};el('admin-prev').onclick=()=>{adminPage--;loadAdmin()};el('admin-next').onclick=()=>{adminPage++;loadAdmin()};
 el('moderation-toggle').onclick=()=>{const panel=el('moderation');panel.hidden=!panel.hidden;if(!panel.hidden){adminPage=0;loadAdmin()}};
 el('admin-login').onsubmit=e=>{e.preventDefault();moderatorKey=el('admin-key').value;el('admin-key').value='';loadAdmin()};
 el('admin-logout').onclick=()=>{moderatorKey='';admin.replaceChildren();loadAdmin()};
 document.addEventListener('studio:view',e=>{if(e.detail==='gallery')loadGallery();else{el('moderation').hidden=true;admin.replaceChildren()}});
})();
