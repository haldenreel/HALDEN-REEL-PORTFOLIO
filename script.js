(function(){
'use strict';
var ENDPOINT=''; /* a form service URL that accepts JSON. Leave empty until you have one. */
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* pixel field: about 60,000 small square pixels. Near the pointer they scatter away and turn lighter grey,
   then spring back. The grid is drawn once; only pixels that are moving or lit are redrawn each frame. */
(function(){
  var cb=$('#dots'),cg=$('#glow'),xb=cb.getContext('2d'),xg=cg.getContext('2d'),TARGET=60000,L=32,W,H,D,st,sz,R,N=0,
      px,py,ox,oy,vx,vy,ca,sa,br,act,col=[],bgc,mx=-9999,my=-9999,tx=-9999,ty=-9999,kt=0,on=false,lt=0,
      still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(n){n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)}
  function palette(){
    var l=document.documentElement.getAttribute('data-theme')==='light',B=l?[214,214,217]:[18,18,18],E=l?[70,70,76]:[110,110,116];
    bgc=l?'#f7f7f5':'#000';col=[];
    for(var q=0;q<=L;q++){var t=q/L;col.push('rgb('+Math.round(B[0]+(E[0]-B[0])*t)+','+Math.round(B[1]+(E[1]-B[1])*t)+','+Math.round(B[2]+(E[2]-B[2])*t)+')')}
  }
  function base(){palette();xb.clearRect(0,0,W,H);xb.fillStyle=col[0];for(var i=0;i<N;i++)xb.fillRect(px[i],py[i],sz,sz)}
  function size(){
    D=Math.min(devicePixelRatio||1,2);W=Math.round(innerWidth*D);H=Math.round(innerHeight*D);
    cb.width=cg.width=W;cb.height=cg.height=H;
    sz=Math.round(2*D);st=Math.max(Math.round(Math.sqrt(W*H/TARGET)),sz+Math.round(D),2);R=Math.round(155*D);
    var cols=Math.ceil(W/st),rows=Math.ceil(H/st),j=st*.28,n=0;N=cols*rows;
    px=new Float32Array(N);py=new Float32Array(N);ox=new Float32Array(N);oy=new Float32Array(N);vx=new Float32Array(N);vy=new Float32Array(N);
    ca=new Float32Array(N);sa=new Float32Array(N);br=new Float32Array(N);act=new Int32Array(N);
    for(var a=0;a<cols;a++)for(var b=0;b<rows;b++){
      var r=a*73856+b*19349+1,g=(rnd(r+.3)-.5)*1.4;
      px[n]=Math.round(a*st+(rnd(r)-.5)*2*j);py[n]=Math.round(b*st+(rnd(r+.5)-.5)*2*j);ca[n]=Math.cos(g);sa[n]=Math.sin(g);n++;
    }
    base();frame(.016);
  }
  function frame(dt){
    xg.clearRect(0,0,W,H);
    var s=Math.min(dt*60,3),R2=R*R,damp=Math.pow(.84,s),k=.07*s,P=(still?0:2.4)*D*s,m=0,i,T=performance.now()/1000;
    for(i=0;i<N;i++){
      var X=ox[i],Y=oy[i],dx=px[i]+X-mx,dy=py[i]+Y-my,d2=dx*dx+dy*dy,tg=0,u=vx[i],w=vy[i];
      if(kt>0&&d2<R2){
        var d=Math.sqrt(d2)||1,q=1-d/R,f=P*q*q,ux=dx/d,uy=dy/d;
        var wv=still?1:1+.9*Math.sin(T*4-d/(16*D)+ca[i]*2),sw=f*.45;
        f*=wv;u+=f*(ux*ca[i]-uy*sa[i])-sw*uy;w+=f*(ux*sa[i]+uy*ca[i])+sw*ux;tg=q*q*(.55+.45*wv);
      }
      u=(u-X*k)*damp;w=(w-Y*k)*damp;X+=u;Y+=w;
      var b=br[i];b+=(tg-b)*(tg>b?.4:.07);
      if(Math.abs(X)+Math.abs(Y)+Math.abs(u)+Math.abs(w)<.1&&b<.01){ox[i]=oy[i]=vx[i]=vy[i]=br[i]=0;continue}
      ox[i]=X;oy[i]=Y;vx[i]=u;vy[i]=w;br[i]=b;act[m++]=i;
    }
    xg.fillStyle=bgc;
    for(i=0;i<m;i++){var n=act[i];xg.fillRect(px[n],py[n],sz,sz)}
    var last=-1;
    for(i=0;i<m;i++){
      var n2=act[i],l=Math.round(br[n2]*L);if(l!==last){xg.fillStyle=col[l];last=l}
      xg.fillRect(Math.round(px[n2]+ox[n2]),Math.round(py[n2]+oy[n2]),sz,sz);
    }
    return m>0;
  }
  function loop(t){
    var dt=Math.min(.05,(t-lt)/1000||.016),a=1-Math.exp(-dt*25);lt=t;
    mx+=(tx-mx)*a;my+=(ty-my)*a;
    if(frame(dt)||Math.abs(tx-mx)>.5||Math.abs(ty-my)>.5)requestAnimationFrame(loop);else on=false;
  }
  function go(){if(!on){on=true;lt=performance.now();requestAnimationFrame(loop)}}
  addEventListener('pointermove',function(e){var x=e.clientX*D,y=e.clientY*D;if(kt===0){mx=x;my=y}tx=x;ty=y;kt=1;go()},{passive:true});
  document.documentElement.addEventListener('mouseleave',function(){kt=0;go()});
  addEventListener('blur',function(){kt=0;go()});
  ['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(e){if(e.pointerType==='touch'){kt=0;go()}},{passive:true})});
  document.addEventListener('themechange',function(){base();frame(.016)});
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(size,150)});size();
})();

/* hero title: bold, gently arched, letters light up under the pointer */
(function(){var h=$('#title'),t=h.textContent.split(''),n=t.length-1;
  h.innerHTML=t.map(function(c,i){if(c===' ')return'<span class="sp"></span>';var u=i/n*2-1;
    return'<span class="ch" aria-hidden="true" style="transform:translateY('+(u*u*.13).toFixed(3)+'em) rotate('+(u*4.5).toFixed(2)+'deg)">'+c+'</span>'}).join('')})();

/* hero title: letters rise toward the pointer, a click spins one */
(function(){
  var h=$('#title'),L=$$('.ch',h);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  h.addEventListener('pointermove',function(e){
    var r=h.getBoundingClientRect(),R=r.height*1.1;
    L.forEach(function(c){
      var dx=e.clientX-r.left-c.offsetLeft-c.offsetWidth/2,q=Math.max(0,1-Math.abs(dx)/R);q*=q;
      c.style.translate='0 '+(-q*.28).toFixed(3)+'em';c.style.scale=(1+q*.22).toFixed(3);
    });
  });
  function rest(){L.forEach(function(c){c.style.translate=c.style.scale=''})}
  h.addEventListener('pointerleave',rest);h.addEventListener('pointercancel',rest);
  h.addEventListener('click',function(e){
    var c=e.target.closest('.ch');if(!c)return;
    c.dataset.turn=(+c.dataset.turn||0)+1;c.style.rotate='y '+c.dataset.turn*360+'deg';
  });
})();

/* smooth mouse-wheel scrolling; touch and trackpads keep their native feel */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var to=0,pos=0,raf=0,last=0,set=0;
  function end(){cancelAnimationFrame(raf);raf=0}
  function step(now){
    if(Math.abs(scrollY-set)>4)return end();
    pos+=(to-pos)*(1-Math.exp(-(now-last)/110));last=now;
    var done=Math.abs(to-pos)<.6;if(done)pos=to;
    scrollTo({top:pos,behavior:'instant'});set=scrollY;
    raf=done?0:requestAnimationFrame(step);
  }
  addEventListener('wheel',function(e){
    var d=e.deltaY*(e.deltaMode===1?40:1);
    if(e.ctrlKey||e.defaultPrevented||Math.abs(d)<50||Math.abs(e.deltaX)>Math.abs(d)||document.documentElement.classList.contains('lock'))return end();
    e.preventDefault();
    if(!raf){pos=to=set=scrollY;last=performance.now();raf=requestAnimationFrame(step)}
    to=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,to+d));
  },{passive:false});
  ['pointerdown','keydown','touchstart','hashchange'].forEach(function(n){addEventListener(n,end)});
})();

/* process timeline */
(function(){
  var CLIP='assets/clip.mp4';
  var list=$('#process .steps');if(!list)return;
  var S=$$('li',list).map(function(l){return{t:$('h3',l).textContent,d:$('p',l).textContent}});
  var short=['Brand','Strategy','Create','Review','Publish','Grow'];
  function b(t){return'<button type="button" class="pk" aria-pressed="false">'+t+'</button>'}
  var D=[
    ['Tap your goals','<div class="pr">'+['More bookings','Brand awareness','A steady feed','Trust'].map(b).join('')+'</div>'],
    ['Tap days to plan posts','<div class="pc">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(b).join('')+'</div>'],
    ['Drag across the clip to compare','<div class="ba"><canvas width="360" height="640" role="img" aria-label="Spec work clip, before and after editing"></canvas><input type="range" class="cmp" value="50" aria-label="Before and after divider"></div>'],
    ['Your call on the draft','<div class="pr">'+b('Approve')+b('Request a change')+'</div>'],
    ['Publish the queue','<div class="pr">'+['Reel','Carousel','Story'].map(function(t){return b(t)}).join('')+'</div>'],
    ['Pick the format to make more of','<div class="bars">'+['Reels','Carousels','Stories'].map(b).join('')+'</div>']
  ];
  var box=document.createElement('div');box.className='tl';
  box.innerHTML='<div class="stage" aria-live="polite"></div><div class="clips">'+short.map(function(t){return'<button type="button">'+t+'</button>'}).join('')+'</div>';
  list.after(box);list.hidden=true;
  var stage=$('.stage',box),clips=$$('.clips button',box),cur=-1;
  var vid=document.createElement('video'),cut=50,drawing=0;
  vid.muted=vid.loop=vid.playsInline=true;vid.preload='auto';vid.src=CLIP;
  function draw(){
    var c=$('.ba canvas',stage);if(!c){drawing=0;vid.pause();return}
    var g=c.getContext('2d'),x=Math.round(cut*3.6);
    if(vid.readyState>1){
      g.drawImage(vid,0,0,360,640,0,0,360,640);
      if(x<360)g.drawImage(vid,360+x,0,360-x,640,x,0,360-x,640);
      g.fillStyle='#EFBF04';g.fillRect(x-2,0,4,640);
      g.beginPath();g.arc(x,320,18,0,7);g.fill();
      g.font='600 18px sans-serif';g.shadowColor='#000';g.shadowBlur=6;g.fillStyle='#fff';
      g.textAlign='left';if(x>90)g.fillText('Before',14,30);
      g.textAlign='right';if(x<270)g.fillText('After',346,30);
      g.shadowBlur=0;
    }
    drawing=requestAnimationFrame(draw);
  }
  function setCut(v){cut=Math.max(0,Math.min(100,v));var r=$('.cmp',stage);if(r)r.value=cut}
  function drag(e){var r=e.target.getBoundingClientRect();setCut((e.clientX-r.left)/r.width*100)}
  stage.addEventListener('pointerdown',function(e){if(e.target.tagName!=='CANVAS')return;e.target.setPointerCapture(e.pointerId);drag(e)});
  stage.addEventListener('pointermove',function(e){if(e.target.tagName==='CANVAS'&&e.target.hasPointerCapture(e.pointerId))drag(e)});
  function show(i){
    if(i===cur)return;cur=i;
    clips.forEach(function(c,k){c.setAttribute('aria-current',k===i?'step':'false');c.classList.toggle('done',k<i)});
    stage.innerHTML='<div class="swap"><div><h3></h3><p class="mut"></p></div><div class="demo"><p>'+D[i][0]+'</p>'+D[i][1]+'<output></output></div></div>';
    $('h3',stage).textContent=S[i].t;$('.swap p',stage).textContent=S[i].d;
    if(i===2){$('.swap>div',stage).insertAdjacentHTML('beforeend','<ul class="diffs"><li>Warmer color grade</li><li>Captions that carry the message</li><li>Fade behind the text so it stays readable</li><li>An opening line that hooks the viewer</li><li>A clear booking prompt at the end</li></ul>');setCut(cut);vid.play().catch(function(){});if(!drawing)draw()}
  }
  clips.forEach(function(c,i){c.addEventListener('click',function(){show(i)})});
  stage.addEventListener('input',function(e){if(e.target.matches('.cmp'))setCut(+e.target.value)});
  stage.addEventListener('click',function(e){
    var k=e.target.closest('.demo .pk, .pc button, .pr button, .bars button');if(!k)return;
    var all=$$('.demo button',stage),out=$('output',stage),on=k.getAttribute('aria-pressed')!=='true';
    if(cur===3||cur===5)all.forEach(function(x){x.setAttribute('aria-pressed','false')});
    k.setAttribute('aria-pressed',on);
    var n=all.filter(function(x){return x.getAttribute('aria-pressed')==='true'}).length,t=k.textContent;
    out.textContent=!n?'':cur===0?'We build the plan around these.':cur===1?n+(n>1?' posts':' post')+' on the calendar.':cur===3?(t==='Approve'?'Approved. It moves to publishing.':'Noted. We revise and send it back.'):cur===4?n+' of 3 published in this demo.':cur===5?'Next round leans into '+t.toLowerCase()+'.':'';
  });
  show(0);
  var lw=0;
  function lock(){
    var w=stage.offsetWidth;if(!w)return;lw=w;
    var keep=cur,h=0;stage.style.height='';stage.style.minHeight='0';
    for(var i=0;i<6;i++){cur=-1;show(i);h=Math.max(h,stage.offsetHeight)}
    cur=-1;show(keep);stage.style.minHeight='';stage.style.height=h+'px';
  }
  new ResizeObserver(function(){if(stage.offsetWidth!==lw)requestAnimationFrame(lock)}).observe(stage);
  if(document.fonts)document.fonts.ready.then(lock);
})();

/* services accordion */
(function(){
  var rows=$$('.svc');
  function set(r,o){r.classList.toggle('open',o);$('.svc-h',r).setAttribute('aria-expanded',o)}
  rows.forEach(function(r){
    $('.svc-h',r).addEventListener('click',function(){var o=!r.classList.contains('open');rows.forEach(function(q){set(q,false)});set(r,o)});
    if(fine)r.addEventListener('mouseenter',function(){rows.forEach(function(q){set(q,q===r)})});
  });
  set(rows[0],true);
})();

/* cards: tilt and light follow the pointer */
if(fine)$$('.card').forEach(function(el){
  el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;
    el.style.setProperty('--mx',px*100+'%');el.style.setProperty('--my',py*100+'%');
    el.style.transform='perspective(900px) rotateX('+((.5-py)*5)+'deg) rotateY('+((px-.5)*7)+'deg) translateY(-4px)'});
  el.addEventListener('pointerleave',function(){el.style.transform=''});
});

/* buttons: magnetic pull, 3D tilt, cursor spotlight, press spring, click ripple (delegated, covers dynamic buttons) */
(function(){
  var cur=null,red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fx(b){var f=b.querySelector(':scope>.fx');if(!f){f=document.createElement('span');f.className='fx';f.setAttribute('aria-hidden','true');b.appendChild(f)}return f}
  function rest(b){['--tx','--ty'].forEach(function(k){b.style.setProperty(k,'0px')});['--rx','--ry'].forEach(function(k){b.style.setProperty(k,'0deg')})}
  function ripple(b,x,y){
    if(red)return;var r=b.getBoundingClientRect(),f=fx(b),d=document.createElement('span'),far=Math.max(Math.hypot(x,y),Math.hypot(r.width-x,y),Math.hypot(x,r.height-y),Math.hypot(r.width-x,r.height-y));
    d.className='rip';d.style.left=x+'px';d.style.top=y+'px';d.style.setProperty('--rs',(far*2/12).toFixed(1));
    f.appendChild(d);d.addEventListener('animationend',function(){d.remove()});
  }
  document.addEventListener('pointermove',function(e){
    var b=e.target.closest?e.target.closest('.btn'):null;
    if(b!==cur){if(cur)rest(cur);cur=b}
    if(!b||e.pointerType==='touch')return;
    var r=b.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,nx=x/r.width-.5,ny=y/r.height-.5;
    fx(b);b.style.setProperty('--bx',x+'px');b.style.setProperty('--by',y+'px');
    if(red||!fine)return;
    b.style.setProperty('--tx',(nx*r.width*.18).toFixed(1)+'px');b.style.setProperty('--ty',(ny*r.height*.3).toFixed(1)+'px');
    b.style.setProperty('--ry',(nx*10).toFixed(1)+'deg');b.style.setProperty('--rx',(-ny*12).toFixed(1)+'deg');
  },{passive:true});
  document.addEventListener('pointerleave',function(){if(cur){rest(cur);cur=null}},true);
  document.addEventListener('pointerdown',function(e){
    var b=e.target.closest?e.target.closest('.btn'):null;if(!b)return;
    var r=b.getBoundingClientRect();ripple(b,e.clientX-r.left,e.clientY-r.top);
  },{passive:true});
  document.addEventListener('click',function(e){
    if(e.detail!==0)return;var b=e.target.closest?e.target.closest('.btn'):null;if(!b)return;
    var r=b.getBoundingClientRect();ripple(b,r.width/2,r.height/2);
  });
})();

/* reveal sections once */
(function(){
  var els=$$('.rv');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
  var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
  els.forEach(function(e){io.observe(e)});
})();

(function(){var r=document.documentElement,b=$('#mode'),lt=r.getAttribute('data-theme')==='light';
  b.toggleAttribute('checked',lt);b.setAttribute('role','switch');b.setAttribute('tabindex','0');b.setAttribute('aria-label','Light mode');b.setAttribute('aria-checked',lt);
  b.addEventListener('change',function(e){var l=e.detail.checked;r.setAttribute('data-theme',l?'light':'dark');b.setAttribute('aria-checked',l);document.dispatchEvent(new Event('themechange'));try{localStorage.setItem('hr-theme',l?'light':'dark')}catch(x){}});
  b.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();b.toggleAttribute('checked')}});
})();

$('#copy').textContent='© '+new Date().getFullYear()+' Halden Reel. All rights reserved.';

/* book a call page */
(function(){
  var page=$('#book'),form=$('#bkf'),st=$('#bk-st');
  function route(){var on=location.hash==='#book';page.hidden=!on;document.body.classList.toggle('booking',on);if(on)scrollTo(0,0)}
  $$('[data-open]').forEach(function(b){b.addEventListener('click',function(){location.hash='book';route()})});
  addEventListener('hashchange',route);route();
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var d=new FormData(form);
    var url='https://wa.me/919730550335?text='+encodeURIComponent('New call request\nFull name: '+d.get('name').trim()+'\nOrganisation: '+d.get('org').trim()+'\nPhone: '+d.get('phone').trim()+'\nEmail: '+d.get('email').trim());
    window.open(url,'_blank','noopener');
    st.innerHTML='Press send in WhatsApp to finish. <a target="_blank" rel="noopener">Open WhatsApp</a> if it did not open.';
    st.querySelector('a').href=url;
  });
})();
})();
/* Email buttons: open the Gmail composer in a new tab on desktop; phones use their own mail app via mailto */
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[data-mail]');if(!a)return;
  if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))return;
  e.preventDefault();
  window.open('https://mail.google.com/mail/?view=cm&fs=1&to=halden.reel%40gmail.com&su='+encodeURIComponent('Enquiry for Halden Reel'),'_blank','noopener');
});
(function(){var d=[["assets/reel1.mp4", "assets/reel1.jpg"], ["assets/reel2.mp4", "assets/reel2.jpg"], ["assets/reel3.mp4", "assets/reel3.jpg"], ["assets/reel4.mp4", "assets/reel4.jpg"]];[].forEach.call(document.querySelectorAll('.reel'),function(c,i){var v=c.querySelector('video');c.dataset.src=d[i][0];c.dataset.poster=d[i][1];v.poster=d[i][1];v.src=d[i][0]})})();
(function(){
  var cards=[].slice.call(document.querySelectorAll('.reel')),dlg=document.getElementById('vdlg'),vd=document.getElementById('vd'),
      fine=matchMedia('(hover:hover) and (pointer:fine)').matches,red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  cards.forEach(function(c){
    var v=c.querySelector('video');
    if(fine&&!red){
      c.addEventListener('pointerenter',function(){var p=v.play();if(p&&p.catch)p.catch(function(){})});
      c.addEventListener('pointerleave',function(){v.pause();v.load()});
    }
    c.addEventListener('click',function(){
      v.pause();v.load();dlg.setAttribute('aria-label',c.dataset.title);vd.poster=c.dataset.poster;vd.src=c.dataset.src;
      if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
      document.documentElement.classList.add('lock');
      var p=vd.play();if(p&&p.catch)p.catch(function(){});
    });
  });
  function done(){vd.pause();vd.removeAttribute('src');vd.load();document.documentElement.classList.remove('lock')}
  dlg.addEventListener('close',done);
  dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
  document.getElementById('vd-x').addEventListener('click',function(){dlg.close()});
})();
(function(){
  var root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function el(tag,cls,parent){var e=document.createElement(tag);if(cls)e.className=cls;e.setAttribute('aria-hidden','true');parent.appendChild(e);return e}
  var lights=[document.querySelector('.brand')].filter(Boolean).map(function(b){
    var beam=el('div','sl',document.body),lamp=el('div','sl-lamp',document.body);
    el('span','h',beam);el('span','m',beam);el('span','c',beam);el('i','',lamp);
    if(b.classList.contains('brand')){beam.classList.add('on-logo');lamp.classList.add('on-logo')}
    var cv=el('canvas','',beam),dust=[];
    for(var k=0;k<38;k++)dust.push({y:Math.random(),x:Math.random()*2-1,r:.5+Math.random(),v:.00008+Math.random()*.00016,t:Math.random()*6});
    return {b:b,beam:beam,lamp:lamp,cv:cv,dust:dust};
  });
  function frame(){
    requestAnimationFrame(frame);
    if(root.getAttribute('data-theme')==='light')return;
    var dim=Math.max(.3,1-scrollY/innerHeight*.7);
    lights.forEach(function(L){
      var r=L.b.getBoundingClientRect(),vis=r.width?'':'hidden';
      L.beam.style.visibility=L.lamp.style.visibility=vis;if(vis)return;
      L.beam.style.transform=L.lamp.style.transform='translate('+(r.left+r.width/2)+'px,'+r.top+'px)';
      L.beam.style.setProperty('--dim',dim);
      var c=L.cv,W=c.clientWidth,H=c.clientHeight,x=c.getContext('2d');
      if(c.width!==W||c.height!==H){c.width=W;c.height=H}
      x.clearRect(0,0,W,H);x.fillStyle='#fff';
      L.dust.forEach(function(d){
        if(!still){d.y=(d.y+d.v)%1;d.t+=.01}
        var spread=18+d.y*85;
        x.globalAlpha=(1-d.y)*(.35+.3*Math.sin(d.t*2));
        x.beginPath();x.arc(W/2+d.x*spread+Math.sin(d.t)*4,d.y*H,d.r,0,7);x.fill();
      });
    });
  }
  frame();
})();
/* Dot Matrix toggle, from zerowing.in/toggles. checked = light mode. */
class ToggleBase extends HTMLElement {
  static W = 360; static H = 220; static observedAttributes = ['checked'];
  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); this.scale = 1; this.dpr = Math.min(window.devicePixelRatio || 1, 2); this._raf = 0; this._last = 0; }
  template() { return ''; }
  render(_on, _instant) {}
  tick(_t, _dt) {}
  onResize() {}
  connectedCallback() {
    if (!this._built) {
      const { W, H } = this.constructor;
      this.root.innerHTML = `
        <style>
          :host { display: block; position: relative; overflow: hidden; contain: content; -webkit-tap-highlight-color: transparent; }
          .tg-stage { position: absolute; left: 50%; top: 50%; width: ${W}px; height: ${H}px;
            transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%; }
          [data-hit] { cursor: pointer; }
        </style>
        <div class="tg-stage">${this.template()}</div>`;
      this.stage = this.root.querySelector('.tg-stage');
      this.root.addEventListener('click', (e) => {
        if (e.composedPath().some((n) => n instanceof Element && n.hasAttribute('data-hit'))) this.toggle();
      });
      this._built = true;
      this.setup?.();
      this.render(this.checked, true);
    }
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this);
    this._fit();
    const loop = (t) => {
      const dt = this._last ? Math.min(t - this._last, 64) : 16;
      this._last = t;
      this.tick(t, dt);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  disconnectedCallback() { cancelAnimationFrame(this._raf); this._ro?.disconnect(); this._last = 0; }
  _fit() {
    const { W, H } = this.constructor;
    const r = this.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.scale = Math.min(r.width / W, r.height / H) * (parseFloat(this.getAttribute('fill')) || 0.82);
    this.style.setProperty('--s', this.scale);
    this.onResize();
  }
  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); }
  attributeChangedCallback(name, oldV, newV) {
    if (name === 'checked' && this._built && (oldV === null) !== (newV === null)) {
      this.render(this.checked, false);
      this.dispatchEvent(new CustomEvent('change', { detail: { checked: this.checked }, bubbles: true }));
    }
  }
  toggle() { this.checked = !this.checked; }
  $(sel) { return this.root.querySelector(sel); }
  sizeCanvas(cv, w, h) {
    const k = this.scale * this.dpr;
    cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(k, 0, 0, k, 0, 0);
    return ctx;
  }
}
const ease = {
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

const TW = 300, TH = 130, TX = 30, TY = 45;
const K = 112, KPAD = 9, TRAVEL = TW - KPAD * 2 - K;
const PITCH = 4.9, GRID = 13, ORG = K / 2 - ((GRID - 1) / 2) * PITCH;
const DUR = 1700;
const P1 = 0.2, P2 = 0.72;

const H = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const smooth = (x) => x * x * (3 - 2 * x);
const dot = (gx, gy, s = 1) => ({ x: ORG + gx * PITCH, y: ORG + gy * PITCH, s });

function moonDots() {
  const out = [];
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const inC = (gx - 5.4) ** 2 + (gy - 6.6) ** 2 <= 5.2 ** 2;
    const cut = (gx - 8.3) ** 2 + (gy - 4.5) ** 2 <= 4.5 ** 2;
    if (inC && !cut) out.push(dot(gx, gy));
  }
  out.push(dot(10, 2, 1), dot(10, 1, 0.8), dot(10, 3, 0.8), dot(9, 2, 0.8), dot(11, 2, 0.8),
    dot(10, 0, 0.55), dot(10, 4, 0.55), dot(8, 2, 0.55), dot(12, 2, 0.55), dot(12, 6, 0.6));
  return out;
}
function horizonDots() {
  const out = [];
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    if (gy <= 8 && (gx - 6) ** 2 + (gy - 8.7) ** 2 <= 4.5 ** 2) out.push(dot(gx, gy, 1.12));
  }
  for (const a of [-150, -120, -90, -60, -30]) {
    const r = (a * Math.PI) / 180;
    for (const d of [5.8, 6.9]) out.push(dot(6 + Math.cos(r) * d, 8.7 + Math.sin(r) * d, d > 6 ? 0.72 : 0.88));
  }
  for (let gx = 0; gx <= 12; gx++) out.push(dot(gx, 9.4, 0.75));
  for (let gx = 3; gx <= 9; gx++) out.push(dot(gx, 10.5, 0.62));
  for (let gx = 4; gx <= 8; gx += 1) out.push(dot(gx, 11.5, 0.5));
  for (let gx = 5; gx <= 7; gx++) out.push(dot(gx, 12.4, 0.42));
  return out;
}
function sunDots() {
  const out = [];
  for (let gy = 5; gy <= 7; gy++) for (let gx = 5; gx <= 7; gx++) out.push(dot(gx, gy, 1.2));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [3, 4, 5]) out.push(dot(6 + dx * d, 6 + dy * d, d === 5 ? 0.9 : 1.1));
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const d of [3, 4]) out.push(dot(6 + dx * d, 6 + dy * d, d === 4 ? 0.9 : 1.1));
  return out;
}

class DotMatrix extends ToggleBase {
  template() {
    return `
<style>
  .sg { position: absolute; left: 15px; top: 30px; width: 330px; height: 160px; border-radius: 80px; }
  .bz, .bzn, .bzd { position: absolute; inset: 0; border-radius: 80px; }
  .bz { box-shadow: 0 26px 44px -20px rgba(0,0,0,var(--sh,.6)), 0 8px 16px -8px rgba(0,0,0,var(--sh,.4)); }
  .bzn { background: linear-gradient(180deg, #2c2c32, #1a1a1e 60%, #141417);
    box-shadow: inset 0 2px 1px rgba(255,255,255,.14), inset 0 -4px 8px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.04); }
  .bzd { background: linear-gradient(180deg, #ffffff, #f1f2f5 55%, #e4e6ea);
    box-shadow: inset 0 2px 1px rgba(255,255,255,.95), inset 0 -4px 8px rgba(0,0,0,.08), 0 26px 44px -20px rgba(40,44,70,.32); }
  .trk { position: absolute; left: ${TX}px; top: ${TY}px; width: ${TW}px; height: ${TH}px; border-radius: 65px; }
  .tn, .td, .lip { position: absolute; inset: 0; border-radius: inherit; }
  .lip { pointer-events: none; box-shadow: inset 0 6px 9px rgba(0,0,0,.38), inset 0 -2px 3px rgba(255,255,255,.16), inset 0 0 0 1.5px rgba(0,0,0,.28); opacity: var(--lip, 1); }
  .tn { background: linear-gradient(180deg, #040405, #111113);
    box-shadow: inset 0 7px 14px rgba(0,0,0,.9), inset 0 -1px 0 rgba(255,255,255,.07), 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px rgba(0,0,0,.55); }
  .td { background: linear-gradient(180deg, #dcdee3, #eceef1);
    box-shadow: inset 0 7px 14px rgba(20,24,40,.16), inset 0 -2px 1px rgba(255,255,255,.95), 0 1px 0 rgba(255,255,255,.95), 0 0 0 1px rgba(0,0,0,.03); }
  .bl { position: absolute; width: 170px; height: 64px; border-radius: 50%; filter: blur(16px); pointer-events: none; }
  .bn { background: radial-gradient(closest-side, rgba(130,150,255,.8), rgba(110,130,255,0)); mix-blend-mode: screen; }
  .bd { background: radial-gradient(closest-side, rgba(255,166,60,.62), rgba(255,150,40,0)); }
  .knob { position: absolute; left: 0; top: ${TY + KPAD}px; width: ${K}px; height: ${K}px; border-radius: 50%; will-change: transform; }
  .kn, .kd, .km, .rn, .rd, .rm { position: absolute; inset: 0; border-radius: inherit; }
  .kn { background: linear-gradient(155deg, #5c5c64 0%, #3a3a41 42%, #232328 100%);
    box-shadow: 0 12px 24px -6px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.24), inset 0 0 0 1px rgba(255,255,255,.07); }
  .kn::after { content: ''; position: absolute; inset: 1px; border-radius: 50%;
    background: radial-gradient(120% 80% at 30% 10%, rgba(255,255,255,.14), rgba(255,255,255,0) 60%); }
  .kd { background: linear-gradient(155deg, #ffffff 0%, #f7f8fa 50%, #e6e8ec 100%);
    box-shadow: 0 14px 24px -8px rgba(50,54,80,.34), 0 3px 6px -2px rgba(50,54,80,.2), inset 0 1px 0 #fff, inset 0 -3px 4px rgba(0,0,0,.05); }
  .rn { box-shadow: inset 1.5px -2px 0 0 rgba(228,234,255,.96), inset 2px -8px 10px -6px rgba(140,160,255,.95),
      -2px 7px 20px -4px rgba(120,145,255,.95), -1px 2px 5px -1px rgba(190,205,255,.9); }
  .rd { box-shadow: inset -1.5px 2px 0 0 rgba(255,246,222,.96), inset -2px 8px 10px -6px rgba(255,168,58,.92),
      2px -7px 20px -4px rgba(255,158,48,.75), 1px -2px 5px -1px rgba(255,200,120,.85); }
  .bzm { position: absolute; inset: 0; border-radius: 80px; opacity: 0;
    background: linear-gradient(180deg, #5e566f, #463f56 55%, #362f45);
    box-shadow: inset 0 2px 1px rgba(255,230,240,.35), inset 0 -4px 8px rgba(20,10,40,.4), inset 0 0 0 1px rgba(255,255,255,.05); }
  .tm { position: absolute; inset: 0; border-radius: inherit; opacity: 0;
    background: linear-gradient(180deg, #1d1828, #2f2740 70%, #3a2f4a);
    box-shadow: inset 0 7px 14px rgba(8,4,20,.75), inset 0 -1px 0 rgba(255,200,220,.12); }
  .km { opacity: 0; background: linear-gradient(155deg, #8c82a0 0%, #675e7c 45%, #463f58 100%);
    box-shadow: 0 13px 24px -7px rgba(20,10,40,.6), inset 0 1px 0 rgba(255,235,245,.4), inset 0 0 0 1px rgba(255,255,255,.08); }
  .km::after { content: ''; position: absolute; inset: 1px; border-radius: 50%;
    background: radial-gradient(120% 80% at 30% 10%, rgba(255,220,235,.22), rgba(255,255,255,0) 60%); }
  .rm { opacity: 0; box-shadow: inset 1.5px -2px 0 0 rgba(236,200,255,.9), inset 2px -8px 10px -6px rgba(176,120,255,.9),
      inset -1.5px 2px 0 0 rgba(255,214,190,.85), inset -2px 8px 10px -6px rgba(255,130,120,.75),
      -2px 7px 20px -4px rgba(170,110,255,.85), 2px -7px 20px -4px rgba(255,120,110,.6); }
  .bm { background: radial-gradient(closest-side, rgba(255,120,150,.55), rgba(170,100,255,0)); mix-blend-mode: screen; opacity: 0; }
  canvas { position: absolute; left: 0; top: 0; pointer-events: none; }
</style>
<div class="sg" data-hit><div class="bz"></div><div class="bzn"></div><div class="bzd"></div><div class="bzm"></div></div>
<div class="trk" data-hit><div class="tn"></div><div class="td"></div><div class="tm"></div><div class="lip"></div></div>
<div class="bl bn"></div><div class="bl bd"></div><div class="bl bm"></div>
<div class="knob" data-hit><div class="kn"></div><div class="kd"></div><div class="km"></div><div class="rn"></div><div class="rd"></div><div class="rm"></div><canvas></canvas></div>`;
  }
  setup() {
    const ang = (d) => Math.atan2(d.y - K / 2, d.x - K / 2);
    const sets = [moonDots(), horizonDots(), sunDots()].map((a) => a.sort((u, v) => ang(u) - ang(v)));
    const N = Math.max(...sets.map((a) => a.length));
    const seen = sets.map(() => new Set());
    this.parts = Array.from({ length: N }, (_, i) => {
      const pts = sets.map((set, k) => {
        const j = Math.floor((i * set.length) / N);
        const dup = seen[k].has(j); seen[k].add(j);
        return { ...set[j], dup };
      });
      const a = pts[0], dx = a.x - K / 2, dy = a.y - K / 2, len = Math.hypot(dx, dy) || 1;
      return { pts, bx: dx / len, by: dy / len, amp: 9 + ((i * 37) % 13), sw: 0.9 + ((i * 53) % 7) / 10,
        delay: ((i * 29) % 17) / 17 * 0.18 };
    });
    this.cv = this.$('canvas');
    this.knob = this.$('.knob');
    const q = (c) => this.$(c);
    this.L = { bzn: q('.bzn'), bzd: q('.bzd'), bzm: q('.bzm'), lip: q('.lip'), tn: q('.tn'), td: q('.td'), tm: q('.tm'),
      kn: q('.kn'), kd: q('.kd'), km: q('.km'), rn: q('.rn'), rd: q('.rd'), rm: q('.rm'), bn: q('.bn'), bd: q('.bd'), bm: q('.bm') };
    this.p = this.checked ? 1 : 0;
    this._k = '';
  }
  posOf(p) {
    if (p < P1) return 0.47 * ease.inOutCubic(p / P1);
    if (p < P2) return 0.47 + 0.06 * ((p - P1) / (P2 - P1));
    return 0.53 + 0.47 * ease.inOutCubic((p - P2) / (1 - P2));
  }
  onResize() { this.ctx = this.sizeCanvas(this.cv, K, K); this.ctx.lineJoin = 'round'; }
  render(on, instant) { if (instant) this.p = on ? 1 : 0; }
  tick(t, dt) {
    const target = this.checked ? 1 : 0;
    if (this.p !== target) this.p = target > this.p ? Math.min(target, this.p + dt / DUR) : Math.max(target, this.p - dt / DUR);
    const p = this.p;
    this.q1 = clamp((p - 0.03) / 0.3);
    this.q2 = clamp((p - 0.62) / 0.33);
    const x = this.posOf(p) * TRAVEL;
    const kx = TX + KPAD + x;
    this.knob.style.transform = `translateX(${kx}px)`;
    this.L.bn.style.transform = `translate(${kx + K / 2 - 85 - 10}px, ${TY + KPAD + K - 30}px)`;
    this.L.bd.style.transform = `translate(${kx + K / 2 - 85 + 10}px, ${TY + KPAD - 34}px)`;
    this.L.bm.style.transform = `translate(${kx + K / 2 - 85}px, ${TY + KPAD + K / 2 - 32}px) scale(1.35, 1.6)`;
    const m = smooth(clamp((p - 0.3) / 0.4));
    const dusk = Math.pow(Math.sin(Math.PI * clamp((p - 0.06) / 0.88)), 1.4);
    const key = m.toFixed(3) + dusk.toFixed(3);
    if (key !== this._k) {
      this._k = key;
      const L = this.L, nd = 1 - dusk;
      L.bzn.style.opacity = L.tn.style.opacity = L.kn.style.opacity = (1 - m).toFixed(3);
      L.bzd.style.opacity = L.td.style.opacity = L.kd.style.opacity = m.toFixed(3);
      L.rn.style.opacity = L.bn.style.opacity = ((1 - m) * nd).toFixed(3);
      L.rd.style.opacity = L.bd.style.opacity = (m * nd).toFixed(3);
      L.bzm.style.opacity = L.tm.style.opacity = L.km.style.opacity = L.rm.style.opacity = dusk.toFixed(3);
      L.bm.style.opacity = (dusk * 0.9).toFixed(3);
      L.lip.style.setProperty('--lip', lerp(lerp(1, 0.45, m), 0.85, dusk).toFixed(3));
      let c0 = mix(H('#2a2a2f'), H('#fdfdfe'), m), c1 = mix(H('#09090a'), H('#e3e5e9'), m);
      c0 = mix(c0, H('#6a5b78'), dusk * 0.92); c1 = mix(c1, H('#231c30'), dusk * 0.92);
      this.style.background = `radial-gradient(90% 90% at 50% 46%, ${rgb(c0)}, ${rgb(c1)})`;
    }
    if (this.ctx) this.draw(t);
  }
  draw(t) {
    const c = this.ctx;
    c.clearRect(0, 0, K, K);
    const C = K / 2;
    const night = [242, 245, 255], warm = [255, 214, 170], day = [30, 30, 36];
    const second = this.q2 > 0;
    const gq = second ? this.q2 : this.q1;
    for (const p of this.parts) {
      const A = second ? p.pts[1] : p.pts[0], B = second ? p.pts[2] : p.pts[1];
      const q = clamp((gq - p.delay) / (1 - 0.18));
      const e = ease.inOutCubic(q);
      const loose = Math.sin(Math.PI * q);
      let rx = lerp(A.x, B.x, e) - C, ry = lerp(A.y, B.y, e) - C;
      const th = p.sw * loose * (second ? -1.4 : 1.4);
      const cs = Math.cos(th), sn = Math.sin(th);
      [rx, ry] = [rx * cs - ry * sn, rx * sn + ry * cs];
      const burst = p.amp * Math.pow(loose, 0.6);
      const x = C + rx + p.bx * burst + Math.sin(t * 0.004 + p.amp) * loose * 1.5;
      const y = C + ry + p.by * burst + Math.cos(t * 0.0035 + p.sw * 9) * loose * 1.5;
      const ct = smooth(clamp((q - 0.35) / 0.3));
      const col = second ? mix(warm, day, ct) : mix(night, warm, ct);
      const s = lerp(A.s, B.s, e) * lerp(1, 0.6, loose);
      const va = A.dup ? 0 : 1, vb = B.dup ? 0 : 1;
      let alpha = lerp(va, vb, smooth(clamp((q - 0.25) / 0.6)));
      if (!second && q >= 1 && B.y > ORG + 10 * PITCH) alpha *= 0.55 + 0.45 * Math.sin(t * 0.006 + B.x * 0.35);
      if (!second && this.q1 < 0.02 && A.s < 0.7) alpha *= 0.75 + 0.25 * Math.sin(t * 0.003 + p.amp);
      if (alpha <= 0.01) continue;
      const size = 3.5 * s;
      const glowCol = second ? [255, 190, 140] : mix([200, 215, 255], [255, 170, 130], ct);
      const glow = second ? 1 - ct : 1;
      c.shadowColor = `rgba(${glowCol[0] | 0},${glowCol[1] | 0},${glowCol[2] | 0},${0.85 * glow})`;
      c.shadowBlur = 6 * glow * this.scale * this.dpr;
      if (second && ct > 0.5) {
        c.shadowBlur = 0;
        c.fillStyle = `rgba(255,255,255,${0.9 * alpha * (ct - 0.5) * 2})`;
        c.beginPath(); c.roundRect(x - size / 2, y - size / 2 + 0.7, size, size, size * 0.3); c.fill();
      }
      c.fillStyle = rgb(col, alpha);
      c.beginPath();
      c.roundRect(x - size / 2, y - size / 2, size, size, size * lerp(0.28, 0.5, loose));
      c.fill();
    }
    c.shadowBlur = 0;
  }
}
customElements.define('tg-dotmatrix', DotMatrix);
/* Liquid glass tabs (smoked optical glass, SDF + marching squares), adapted from zerowing.in/optic.
   Section navigation with scroll-spy. Springs drive a stretching lens; the glass casing bulges around it. */
(function(){
const CX=210,CY=140,TRACK_W=358,TRACK_H=54;
const VB_X=3,VB_Y=90,VB_W=414,VB_H=100;
const clamp=(v,lo=0,hi=1)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;

function sdCapsuleH(px,py,cx,cy,w,h){const r=Math.max(1,h*.5),hs=Math.max(0,w*.5-r),dx=Math.max(0,Math.abs(px-cx)-hs),dy=py-cy;return Math.hypot(dx,dy)-r}
function sdCircle(px,py,cx,cy,r){return Math.hypot(px-cx,py-cy)-r}
function smin(a,b,k){if(k<=.001)return a<b?a:b;const d=Math.abs(a-b);if(d>=k)return a<b?a:b;const h=(k-d)/k;return(a<b?a:b)-h*h*h*k*(1/6)}

const GRID_STEP=4,GRID_X0=12,GRID_Y0=8,GRID_COLS=99,GRID_ROWS=61,STRIDE=GRID_COLS+1,MAX_EDGES=(GRID_COLS+1)*(GRID_ROWS+1)*2;
const _field=new Float32Array((GRID_COLS+1)*(GRID_ROWS+1));
const _nextA=new Int32Array(MAX_EDGES).fill(-1),_nextB=new Int32Array(MAX_EDGES).fill(-1);
const _edgeX=new Float32Array(MAX_EDGES),_edgeY=new Float32Array(MAX_EDGES),_visited=new Uint8Array(MAX_EDGES),_activeEdges=new Int32Array(6144);
const MS_TABLE=[[],[[3,0]],[[0,1]],[[3,1]],[[1,2]],[[3,2],[1,0]],[[0,2]],[[3,2]],[[2,3]],[[2,0]],[[0,3],[2,1]],[[2,1]],[[1,3]],[[1,0]],[[0,3]],[]];

function evaluateField(fn,b){
  const ix0=Math.max(0,Math.floor((b.x0-GRID_X0)/GRID_STEP)),iy0=Math.max(0,Math.floor((b.y0-GRID_Y0)/GRID_STEP));
  const ix1=Math.min(GRID_COLS,Math.ceil((b.x1-GRID_X0)/GRID_STEP)),iy1=Math.min(GRID_ROWS,Math.ceil((b.y1-GRID_Y0)/GRID_STEP));
  for(let iy=iy0;iy<=iy1;iy++){const py=GRID_Y0+iy*GRID_STEP,ro=iy*STRIDE;for(let ix=ix0;ix<=ix1;ix++)_field[ro+ix]=fn(GRID_X0+ix*GRID_STEP,py)}
  return{ix0,iy0,ix1,iy1};
}
function traceContourPath(iso,box){
  const{ix0,iy0,ix1,iy1}=box;let ac=0;
  function addSeg(k1,x1,y1,k2,x2,y2){
    if(_nextA[k1]===-1){_activeEdges[ac++]=k1;_edgeX[k1]=x1;_edgeY[k1]=y1;_nextA[k1]=k2}else _nextB[k1]=k2;
    if(_nextA[k2]===-1){_activeEdges[ac++]=k2;_edgeX[k2]=x2;_edgeY[k2]=y2;_nextA[k2]=k1}else _nextB[k2]=k1;
  }
  for(let iy=iy0;iy<iy1;iy++){
    const row0=iy*STRIDE,row1=(iy+1)*STRIDE,py=GRID_Y0+iy*GRID_STEP;
    for(let ix=ix0;ix<ix1;ix++){
      const v0=_field[row0+ix],v1=_field[row0+ix+1],v2=_field[row1+ix+1],v3=_field[row1+ix];
      let code=0;if(v0<iso)code|=1;if(v1<iso)code|=2;if(v2<iso)code|=4;if(v3<iso)code|=8;
      if(code===0||code===15)continue;
      let segs=MS_TABLE[code];
      if(code===5||code===10){const ci=(v0+v1+v2+v3)*.25<iso;
        if(code===5)segs=ci?[[3,2],[1,0]]:[[3,0],[1,2]];else segs=ci?[[0,3],[2,1]]:[[0,1],[2,3]]}
      const px=GRID_X0+ix*GRID_STEP;
      for(let s=0;s<segs.length;s++){
        const pt=(e)=>{
          if(e===0)return[(row0+ix)*2,px+clamp((iso-v0)/(v1-v0||1e-6))*GRID_STEP,py];
          if(e===1)return[(row0+ix+1)*2+1,px+GRID_STEP,py+clamp((iso-v1)/(v2-v1||1e-6))*GRID_STEP];
          if(e===2)return[(row1+ix)*2,px+clamp((iso-v3)/(v2-v3||1e-6))*GRID_STEP,py+GRID_STEP];
          return[(row0+ix)*2+1,px,py+clamp((iso-v0)/(v3-v0||1e-6))*GRID_STEP];
        };
        const A=pt(segs[s][0]),B=pt(segs[s][1]);
        if(A[0]!==B[0])addSeg(A[0],A[1],A[2],B[0],B[1],B[2]);
      }
    }
  }
  let d='';
  for(let i=0;i<ac;i++){
    const start=_activeEdges[i];if(_visited[start])continue;
    const pts=[];let prev=-1,curr=start,guard=0;
    while(curr!==-1&&!_visited[curr]&&guard++<4096){
      _visited[curr]=1;pts.push(_edgeX[curr],_edgeY[curr]);
      const n1=_nextA[curr],n2=_nextB[curr];
      const next=n1!==prev&&n1!==-1?n1:n2!==prev?n2:-1;prev=curr;curr=next;
    }
    const n=pts.length>>1;if(n<4)continue;
    const sx=new Float32Array(n),sy=new Float32Array(n);
    for(let j=0;j<n;j++){const jp=(j-1+n)%n,jn=(j+1)%n;
      sx[j]=pts[j*2]*.66+(pts[jp*2]+pts[jn*2])*.17;sy[j]=pts[j*2+1]*.66+(pts[jp*2+1]+pts[jn*2+1])*.17}
    const sp=n>28?2:1,rx=[],ry=[];for(let j=0;j<n;j+=sp){rx.push(sx[j]);ry.push(sy[j])}
    const m=rx.length;if(m<3)continue;
    d+=`M${((rx[m-1]+rx[0])*.5).toFixed(2)},${((ry[m-1]+ry[0])*.5).toFixed(2)}`;
    for(let j=0;j<m;j++){const jn=(j+1)%m;
      d+=`Q${rx[j].toFixed(2)},${ry[j].toFixed(2)} ${((rx[j]+rx[jn])*.5).toFixed(2)},${((ry[j]+ry[jn])*.5).toFixed(2)}`}
    d+='Z';
  }
  for(let i=0;i<ac;i++){const k=_activeEdges[i];_nextA[k]=-1;_nextB[k]=-1;_visited[k]=0}
  return d;
}

class Spring{
  constructor(v,k=240,c=21){this.v=v;this.target=v;this.vel=0;this.k=k;this.c=c}
  snap(v){this.v=this.target=v;this.vel=0}
  step(dt){const n=dt>.02?2:1,h=dt/n;for(let i=0;i<n;i++){this.vel+=((this.target-this.v)*this.k-this.vel*this.c)*h;this.v+=this.vel*h}return this.v}
  settled(e=.08){return Math.abs(this.v-this.target)<e&&Math.abs(this.vel)<e*3.5}
}

/* Tabs: centres laid out inside a 316px glass track */
const TABS=[
  {label:'Home',    href:'#top',     id:'top',     w:56},
  {label:'Process', href:'#process', id:'process', w:70},
  {label:'Work',    href:'#work',    id:'work',    w:58},
  {label:'Services',href:'#services',id:'services',w:76},
  {label:'About',   href:'#about',   id:'about',   w:62},
];
(function(){let x=CX-169;TABS.forEach((t)=>{t.x=x+t.w/2;x+=t.w+4})})();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let _seq=0;

class GlassTabs extends HTMLElement{
  constructor(){
    super();this.u='gt'+(++_seq);this.attachShadow({mode:'open'});
    this.active=0;this.opa=1;this.lockUntil=0;this._raf=0;this._last=0;
    this.pos=new Spring(TABS[0].x,240,21);this.wid=new Spring(TABS[0].w,250,22);
  }
  connectedCallback(){
    const u=this.u;
    const links=TABS.map((t,i)=>`
      <a href="${t.href}" class="tab-hit" data-i="${i}" aria-label="${t.label}">
        <rect x="${t.x-t.w/2-3}" y="${CY-25}" width="${t.w+6}" height="50" fill="transparent"/>
        <text class="lbl" x="${t.x}" y="${CY+4.5}" text-anchor="middle" font-size="13" font-weight="520" fill="#8d8d94">${t.label}</text>
      </a>`).join('');
    this.shadowRoot.innerHTML=`
    <style>
      :host{display:block;width:min(414px,calc(100vw - 16px));aspect-ratio:${VB_W}/${VB_H};flex:none;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
      svg{width:100%;height:100%;display:block;overflow:visible}
      text{font-family:'Sora',system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:-.01em;pointer-events:none}
      a.tab-hit{pointer-events:all;cursor:pointer;outline:none}
      a.tab-hit:focus-visible .lbl{text-decoration:underline;text-decoration-color:#EFBF04;text-decoration-thickness:2px;text-underline-offset:5px}
    </style>
    <svg viewBox="${VB_X} ${VB_Y} ${VB_W} ${VB_H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="${u}-sh" x="-35%" y="-90%" width="170%" height="300%">
          <feDropShadow dx="0" dy="12" stdDeviation="13" flood-color="#000" flood-opacity=".6"/>
          <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".42"/>
        </filter>
        <filter id="${u}-lens" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".58"/>
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity=".4"/>
        </filter>
        <linearGradient id="${u}-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#232326" stop-opacity=".9"/><stop offset=".46" stop-color="#161618" stop-opacity=".93"/><stop offset="1" stop-color="#0d0d0f" stop-opacity=".96"/>
        </linearGradient>
        <linearGradient id="${u}-crown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".17"/><stop offset=".22" stop-color="#fff8dc" stop-opacity=".055"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${u}-bounce" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f8dc55" stop-opacity="0"/><stop offset=".76" stop-color="#f8dc55" stop-opacity="0"/><stop offset=".96" stop-color="#fff0b0" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/>
        </linearGradient>
        <linearGradient id="${u}-spec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".28" stop-color="#e6e6ea" stop-opacity=".15"/><stop offset=".72" stop-color="#9a9aa2" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/>
        </linearGradient>
        <linearGradient id="${u}-crim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff0b0" stop-opacity=".6"/><stop offset=".34" stop-color="#fff" stop-opacity=".22"/><stop offset=".68" stop-color="#f8dc55" stop-opacity=".3"/><stop offset="1" stop-color="#EFBF04" stop-opacity=".5"/>
        </linearGradient>
        <linearGradient id="${u}-ifill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a3f12" stop-opacity=".94"/><stop offset=".55" stop-color="#2d260b" stop-opacity=".96"/><stop offset="1" stop-color="#1b1706" stop-opacity=".98"/>
        </linearGradient>
        <linearGradient id="${u}-irim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#f8dc55" stop-opacity=".22"/><stop offset="1" stop-color="#EFBF04" stop-opacity=".42"/>
        </linearGradient>
        <radialGradient id="${u}-caus" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#EFBF04" stop-opacity=".55"/><stop offset=".55" stop-color="#f8dc55" stop-opacity=".16"/><stop offset="1" stop-color="#f8dc55" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${u}-clip"><path class="g-clip" d=""/></clipPath>
      </defs>
      <path class="g-body" d="" fill="url(#${u}-body)" filter="url(#${u}-sh)"/>
      <g clip-path="url(#${u}-clip)">
        <g class="ind-wrap" opacity="0">
          <ellipse class="caus" cx="${TABS[0].x}" cy="${CY}" rx="44" ry="28" fill="url(#${u}-caus)" opacity=".65"/>
          <rect class="ind" x="${TABS[0].x-TABS[0].w/2}" y="${CY-20}" width="${TABS[0].w}" height="40" rx="20" fill="url(#${u}-ifill)" stroke="url(#${u}-irim)" stroke-width="1.15" filter="url(#${u}-lens)"/>
          <line class="glint" x1="0" y1="0" x2="0" y2="0" stroke="#fff" stroke-opacity=".38" stroke-width="1.2" stroke-linecap="round"/>
        </g>
        <path class="g-crown" d="" fill="url(#${u}-crown)" pointer-events="none"/>
        <path class="g-bounce" d="" fill="url(#${u}-bounce)" pointer-events="none"/>
      </g>
      <path class="g-caustic" d="" fill="none" stroke="url(#${u}-crim)" stroke-width="1.25" stroke-opacity=".5" pointer-events="none"/>
      <path class="g-bevel" d="" fill="none" stroke="url(#${u}-spec)" stroke-width="1.15" pointer-events="none"/>
      ${links}
    </svg>`;
    this.setAttribute('role','navigation');this.setAttribute('aria-label','Sections');
    const q=(s)=>this.shadowRoot.querySelector(s);
    this.el={body:q('.g-body'),crown:q('.g-crown'),bounce:q('.g-bounce'),bevel:q('.g-bevel'),clip:q('.g-clip'),caustic:q('.g-caustic'),
      ind:q('.ind'),glint:q('.glint'),caus:q('.caus'),wrap:q('.ind-wrap')};
    this.lbls=Array.from(this.shadowRoot.querySelectorAll('.lbl'));
    this.links=Array.from(this.shadowRoot.querySelectorAll('a.tab-hit'));
    this.links.forEach((a)=>a.addEventListener('click',()=>{
      const i=Number(a.dataset.i);this.lockUntil=performance.now()+1100;this.select(i)}));

    this._spy=()=>{
      if(this._spyRaf)return;
      this._spyRaf=requestAnimationFrame(()=>{
        this._spyRaf=0;
        if(performance.now()<this.lockUntil)return;
        const line=innerHeight*.4;let idx=0;
        TABS.forEach((t,i)=>{if(!i)return;const s=document.getElementById(t.id);if(s&&s.getBoundingClientRect().top<=line)idx=i});
        if(idx!==this.active)this.select(idx);
      });
    };
    addEventListener('scroll',this._spy,{passive:true});addEventListener('resize',this._spy);
    this.links[0].setAttribute('aria-current','location');this.step(.016);this._spy();
  }
  disconnectedCallback(){
    cancelAnimationFrame(this._raf);this._raf=0;
    removeEventListener('scroll',this._spy);removeEventListener('resize',this._spy);
  }
  select(i){
    this.active=i;
    if(i>=0){
      const t=TABS[i];this.pos.target=t.x;this.wid.target=t.w;
      if(reduce.matches){this.pos.snap(t.x);this.wid.snap(t.w)}
      this.links.forEach((a,k)=>k===i?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    }else this.links.forEach((a)=>a.removeAttribute('aria-current'));
    this.kick();
  }
  kick(){if(!this._raf){this._last=performance.now();this._raf=requestAnimationFrame((n)=>this.loop(n))}}
  loop(now){
    this._raf=0;const dt=Math.min(.033,Math.max(.001,(now-this._last)/1000));this._last=now;
    if(this.step(dt))this._raf=requestAnimationFrame((n)=>this.loop(n));
  }
  step(dt){
    const px=this.pos.step(dt),iw=this.wid.step(dt),speed=Math.abs(this.pos.vel);
    const tgtOp=this.active>=0?1:0;
    this.opa+=(tgtOp-this.opa)*Math.min(1,dt*(reduce.matches?60:9));
    if(Math.abs(tgtOp-this.opa)<.004)this.opa=tgtOp;

    const stretchW=clamp(speed*.045,0,26),squashH=clamp(speed*.0085,0,5.5);
    const curW=iw+stretchW,curH=40-squashH,e=this.el;
    e.wrap.setAttribute('opacity',this.opa.toFixed(3));
    e.ind.setAttribute('x',(px-curW/2).toFixed(2));e.ind.setAttribute('y',(CY-curH/2).toFixed(2));
    e.ind.setAttribute('width',curW.toFixed(2));e.ind.setAttribute('height',curH.toFixed(2));e.ind.setAttribute('rx',(curH/2).toFixed(2));
    const gy=(CY-curH/2+3.5).toFixed(2);
    e.glint.setAttribute('x1',(px-curW*.26).toFixed(2));e.glint.setAttribute('x2',(px+curW*.26).toFixed(2));
    e.glint.setAttribute('y1',gy);e.glint.setAttribute('y2',gy);
    e.caus.setAttribute('cx',px.toFixed(1));e.caus.setAttribute('rx',(42+stretchW*.9).toFixed(1));
    e.caus.setAttribute('opacity',clamp(.45+speed*.0014,.45,.98).toFixed(3));

    const bulge=2.6+clamp(speed*.011,0,6.2);
    const sdf=(x,y)=>smin(sdCapsuleH(x,y,CX,CY,TRACK_W,TRACK_H),sdCircle(x,y,px,CY,25+bulge),26);
    const box=evaluateField(sdf,{x0:CX-TRACK_W/2-26,x1:CX+TRACK_W/2+26,y0:CY-50,y1:CY+50});
    const bodyD=traceContourPath(0,box),inD=traceContourPath(-1.8,box);
    e.body.setAttribute('d',bodyD);e.crown.setAttribute('d',bodyD);e.bounce.setAttribute('d',bodyD);
    e.bevel.setAttribute('d',bodyD);e.clip.setAttribute('d',bodyD);e.caustic.setAttribute('d',inD);

    this.lbls.forEach((el,i)=>{
      const hot=this.active>=0&&clamp(1-Math.abs(px-TABS[i].x)/46)>.5&&this.opa>.5;
      el.setAttribute('fill',hot?'#ffffff':'#9b9ba3');el.setAttribute('font-weight',hot?'600':'520');
    });
    return !this.pos.settled()||!this.wid.settled()||this.opa!==tgtOp;
  }
}
customElements.define('glass-tabs',GlassTabs);
})();
