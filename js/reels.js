/* Reel previews and player. Downloads are disabled; the logo is burned into every video. */
document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('.reel,#vdlg'))e.preventDefault()});document.addEventListener('dragstart',function(e){if(e.target.tagName==='VIDEO')e.preventDefault()});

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
