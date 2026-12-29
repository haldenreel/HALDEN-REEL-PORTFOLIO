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
  var CLIP='assets/videos/process-compare.mp4';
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
