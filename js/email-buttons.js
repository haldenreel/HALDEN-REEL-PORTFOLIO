/* Email buttons: open the Gmail composer in a new tab on desktop; phones use their own mail app via mailto */
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[data-mail]');if(!a)return;
  if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))return;
  e.preventDefault();
  window.open('https://mail.google.com/mail/?view=cm&fs=1&to=halden.reel%40gmail.com&su='+encodeURIComponent('Enquiry for Halden Reel'),'_blank','noopener');
});
