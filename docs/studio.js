'use strict';
const $ = s=>document.querySelector(s), $$ = s=>Array.from(document.querySelectorAll(s));
const portfolio=window.PORTFOLIO;
document.title=portfolio.name+' | The Studio';
$('#year').textContent=new Date().getFullYear();
let view='home', lampOn=true, toastTimer;
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2800)}
function go(id){if(!['home','books','paint','gallery'].includes(id))return;view=id;$$('.view').forEach(el=>{el.hidden=el.id!==id;el.classList.toggle('active',el.id===id)});$$('nav [data-go]').forEach(el=>el.dataset.go===id?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current'));window.scrollTo({top:0,behavior:'instant'});document.dispatchEvent(new CustomEvent('studio:view',{detail:id}))}
$$('[data-go]').forEach(el=>el.addEventListener('click',()=>go(el.dataset.go)));
go('home');
$$('.lamp').forEach(el=>el.addEventListener('click',()=>{lampOn=!lampOn;document.body.classList.toggle('lamp-off',!lampOn);$$('.lamp').forEach(b=>{b.setAttribute('aria-pressed',String(lampOn));b.setAttribute('aria-label',lampOn?'Turn the lamp off':'Turn the lamp on');b.querySelector('.hint').textContent=lampOn?'Lamp on':'Lamp off'});toast(lampOn?'A little warm light.':'Lamp switched off.')}));
let audioCtx;
function meow(){
  // Gentle, original synthesized feline chirp. No network or audio asset needed.
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    audioCtx ||= new Audio();audioCtx.resume().catch(()=>{});
    const t=audioCtx.currentTime, voice=audioCtx.createOscillator(), harmonic=audioCtx.createOscillator(), gain=audioCtx.createGain(), soft=audioCtx.createBiquadFilter(), harmonicGain=audioCtx.createGain();
    voice.type='triangle';harmonic.type='sine';soft.type='lowpass';soft.frequency.value=1800;harmonicGain.gain.value=.12;
    const points=[[0,480],[.08,660],[.19,580],[.33,340],[.48,220]];
    points.forEach(([dt,hz],i)=>{if(i===0){voice.frequency.setValueAtTime(hz,t);harmonic.frequency.setValueAtTime(hz*2,t)}else{voice.frequency.exponentialRampToValueAtTime(hz,t+dt);harmonic.frequency.exponentialRampToValueAtTime(hz*2,t+dt)}});
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.065);gain.gain.exponentialRampToValueAtTime(.025,t+.28);gain.gain.exponentialRampToValueAtTime(.0001,t+.52);
    voice.connect(soft);harmonic.connect(harmonicGain).connect(soft);soft.connect(gain).connect(audioCtx.destination);voice.start(t);harmonic.start(t);voice.stop(t+.54);harmonic.stop(t+.54);
  }catch(e){console.warn('Audio unavailable',e)}
}
$$('.cat').forEach(el=>el.addEventListener('click',()=>{meow();toast('Meow ♡')}));
const sound=$('#sound');
let music=null;
if(portfolio.music){music=new Audio(portfolio.music);music.loop=true;music.volume=.18}
sound.addEventListener('click',async()=>{
  if(!music){toast('A soundtrack is coming soon.');return}
  if(!music.paused){music.pause();sound.setAttribute('aria-pressed','false');$('#sound-label').textContent='Music off';return}
  try{await music.play();sound.setAttribute('aria-pressed','true');$('#sound-label').textContent='Music on'}catch{toast('Music could not start. Please try again.')}
});
// The rectangles match the exact natural-pixel coordinates of the eight books.
const bookRects=[[262,322,30,136],[292,312,35,146],[327,292,38,166],[366,292,37,166],[403,277,39,181],[442,277,32,181],[475,305,36,153],[511,305,30,153]];
const shortTitles=['The Designer','Designer Ethics','Hand Drafting','Detailed Drawings','O’Neil Residence','Café Design','Artwork','Contests'];
const reader=$('#reader');let activeBook=null,page=0,returnFocus=null;
portfolio.books.forEach((book,i)=>{
  const [x,y,w,h]=bookRects[i];
  const el=document.createElement('button');el.className='spine';el.dataset.coming=String(!book.pages.length);el.style.cssText='left:'+x/667*100+'%;top:'+y/835*100+'%;width:'+w/667*100+'%;height:'+h/835*100+'%';el.setAttribute('aria-label',book.title+(book.pages.length?'':', coming soon'));el.title=book.title;
  const label=document.createElement('span');label.textContent=shortTitles[i]||book.title;el.append(label);el.addEventListener('click',()=>openBook(book,i,el));$('#spines').append(el);
  const index=document.createElement('button');index.className='index-book';
  const num=document.createElement('span');num.className='num';num.textContent=String(i+1).padStart(2,'0');
  const name=document.createElement('span');name.className='book-name';name.textContent=book.title;
  const status=document.createElement('span');status.className='availability';status.textContent=book.pages.length?book.pages.length+' pages':'Coming soon';
  index.append(num,name,status);index.addEventListener('click',()=>openBook(book,i,index));$('#book-index').append(index);
});
function openBook(book,i,button){
 activeBook=book;page=0;returnFocus=button;reader.classList.remove('reader-expanded');$('#zoom').textContent='Enlarge page';$('#reader-title').textContent=book.title;$('#volume').textContent='VOLUME '+String(i+1).padStart(2,'0')+' · LEILA ARCIERI';$('#pdf-link').hidden=!book.pdf;if(book.pdf)$('#pdf-link').href=book.pdf;
 $('#reader-controls').hidden=!book.pages.length;$('#zoom').hidden=!book.pages.length;renderPage();reader.showModal();document.body.classList.add('modal-open');
}
function renderPage(){
 const body=$('#reader-body');body.replaceChildren();body.scrollTop=0;
 if(!activeBook.pages.length){const content=document.createElement('div');content.className='coming';const symbol=document.createElement('div');symbol.textContent='✧';symbol.style.fontSize='28px';const h=document.createElement('h3');h.textContent='Coming soon';const p=document.createElement('p');p.textContent='This volume is still in the making. Check back for new pages from the studio.';content.append(symbol,h,p);body.append(content);return}
 const image=document.createElement('img');image.className='page-image';image.src=activeBook.pages[page];image.alt=activeBook.title+' — page '+(page+1);body.append(image);
 $('#page-count').textContent='Page '+(page+1)+' of '+activeBook.pages.length;$('#prev').disabled=page===0;$('#next').disabled=page===activeBook.pages.length-1;
 if(page+1<activeBook.pages.length){const next=new Image();next.src=activeBook.pages[page+1]}
}
function turn(delta){if(!activeBook?.pages.length)return;const number=page+delta;if(number>=0&&number<activeBook.pages.length){page=number;renderPage()}}
$('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);$('#zoom').onclick=()=>{$('#zoom').textContent=reader.classList.toggle('reader-expanded')?'Fit page':'Enlarge page';$('#reader-body').scrollTop=0};
$('#close-reader').onclick=$('#close-bottom').onclick=()=>reader.close();reader.addEventListener('close',()=>{document.body.classList.remove('modal-open');returnFocus?.focus()});
reader.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();turn(-1)}if(e.key==='ArrowRight'){e.preventDefault();turn(1)}});
reader.addEventListener('click',e=>{if(e.target===reader){const r=reader.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)reader.close()}});
// Painting: keep a transparent overlay so the original canvas texture remains visible.
const canvas=$('#canvas'),ctx=canvas.getContext('2d'),colors=['#f3eee6','#e7ded1','#b8a99a','#6b5140','#3b3029','#8a7868','#aa5f53','#c49b4b','#62745d','#596b8a','#80677f','#231c18'];
let color='#6b5140',width=12,erase=false,drawing=false,last=null,history=[],cursor={x:500,y:560},activePointer=null;
function selectColor(c){color=c;erase=false;$('#custom-color').value=c;$$('.swatch').forEach(s=>s.setAttribute('aria-pressed',String(s.dataset.color===c)));updateTool()}
colors.forEach(c=>{const b=document.createElement('button');b.className='swatch';b.style.background=c;b.dataset.color=c;b.setAttribute('aria-label','Paint colour '+c);b.setAttribute('aria-pressed',String(c===color));b.onclick=()=>selectColor(c);$('#swatches').append(b)});
$('#custom-color').oninput=e=>selectColor(e.target.value);
$('#brush-size').oninput=e=>{width=+e.target.value;$('#size-label').textContent=width};
function updateTool(){$('#brush').setAttribute('aria-pressed',String(!erase));$('#eraser').setAttribute('aria-pressed',String(erase))}
$('#brush').onclick=()=>{erase=false;updateTool()};$('#eraser').onclick=()=>{erase=true;updateTool()};
function snapshot(){history.push(ctx.getImageData(0,0,canvas.width,canvas.height));if(history.length>15)history.shift();$('#undo').disabled=false}
function stroke(a,b){ctx.save();ctx.globalCompositeOperation=erase?'destination-out':'source-over';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.beginPath();if(a.x===b.x&&a.y===b.y){ctx.arc(a.x,a.y,width/2,0,2*Math.PI);ctx.fill()}else{ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}ctx.restore()}
function position(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*canvas.width,y:(e.clientY-r.top)/r.height*canvas.height}}
canvas.addEventListener('pointerdown',e=>{if(activePointer!==null||e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);activePointer=e.pointerId;snapshot();drawing=true;last=position(e);stroke(last,last)});
canvas.addEventListener('pointermove',e=>{if(!drawing||e.pointerId!==activePointer)return;const next=position(e);stroke(last,next);last=next});
function end(e){if(e.pointerId===activePointer){drawing=false;last=null;activePointer=null}}
canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
canvas.addEventListener('keydown',e=>{const directions={ArrowUp:[0,-16],ArrowDown:[0,16],ArrowLeft:[-16,0],ArrowRight:[16,0]};if(directions[e.key]){e.preventDefault();const [dx,dy]=directions[e.key];const next={x:Math.max(0,Math.min(canvas.width,cursor.x+dx)),y:Math.max(0,Math.min(canvas.height,cursor.y+dy))};if(e.shiftKey){snapshot();stroke(cursor,next)}cursor=next}else if(e.code==='Space'){e.preventDefault();snapshot();stroke(cursor,cursor)}});
$('#undo').onclick=()=>{if(history.length){ctx.putImageData(history.pop(),0,0);$('#undo').disabled=!history.length}};
$('#clear').onclick=()=>{snapshot();ctx.clearRect(0,0,canvas.width,canvas.height);toast('A fresh canvas.')};
$('#save-paint').onclick=()=>{const art=document.createElement('canvas');art.width=canvas.width;art.height=canvas.height;const ac=art.getContext('2d');ac.fillStyle='#eee7db';ac.fillRect(0,0,art.width,art.height);ac.drawImage(canvas,0,0);art.toBlob(blob=>{if(!blob){toast('Could not save artwork.');return}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='my-studio-artwork.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Your artwork is ready to save.')},'image/png')};
