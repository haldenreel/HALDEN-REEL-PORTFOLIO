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
