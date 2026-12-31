(function(){
  var $=function(s,c){return (c||document).querySelector(s)}, $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  // menu
  var b=$('#burger'), d=$('#drawer');
  function menu(o){b.classList.toggle('on',o);d.classList.toggle('on',o);b.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''}
  b.addEventListener('click',function(){menu(!d.classList.contains('on'))});
  $$('#drawer a').forEach(function(a){a.addEventListener('click',function(){menu(false)})});
  var msv=$('#msv'), mt=$('.mt',msv);
  function mega(o){msv.classList.toggle('open',o); mt.setAttribute('aria-expanded',o)}
  mt.addEventListener('click',function(e){ if(!fine){ if(!msv.classList.contains('open')){e.preventDefault(); mega(true)} else mega(false) } });
  msv.addEventListener('pointerenter',function(){msv.classList.remove('shut'); mt.setAttribute('aria-expanded',true)});
  msv.addEventListener('pointerleave',function(){mega(false)});
  document.addEventListener('pointerdown',function(e){ if(!msv.contains(e.target)) mega(false) });
  $$('#mega a').forEach(function(a){a.addEventListener('click',function(){ mega(false); msv.classList.add('shut'); a.blur() })});
  addEventListener('keydown',function(e){if(e.key==='Escape'){ menu(false); mega(false); msv.classList.add('shut') }});
  var hd=$('#hd'), last=0;
  addEventListener('scroll',function(){var y=scrollY; hd.classList.toggle('hide',y>last&&y>500&&!d.classList.contains('on')); last=y},{passive:true});


  // nábehy nadpisov po slovách
  if(!reduce){ $$('.h2, .svc h2, .cbox h2').forEach(function(h){ var n=0; h.classList.add('split');
    (function walk(node){ [].slice.call(node.childNodes).forEach(function(c){
      if(c.nodeType===3){ var f=document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function(t){ if(!t) return; if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(' '));return}
        var w=document.createElement('span'); w.className='w'; var i=document.createElement('i'); i.textContent=t; i.style.setProperty('--i',n++); w.appendChild(i); f.appendChild(w)}); node.replaceChild(f,c) }
      else if(c.nodeType===1 && !c.classList.contains('chrome')) walk(c);
    })})(h); h.classList.add('rv'); }); }
  $$('.pills span').forEach(function(x,i){x.style.setProperty('--i',i)});
  // odkrývanie pri rolovaní + počítadlá
  var io=new IntersectionObserver(function(es){es.forEach(function(e){ if(!e.isIntersecting) return;
    io.unobserve(e.target); (function(t){var im=t.classList.contains('reveal')?t.querySelector('img'):t.querySelector('.reveal img'), go=function(){t.classList.add('in')}; if(im&&!im.complete){im.loading='eager'; im.addEventListener('load',go,{once:true}); im.addEventListener('error',go,{once:true}); setTimeout(go,4000)} else go()})(e.target);
    var n=$('.num[data-to]',e.target); if(n&&!reduce){var to=+n.dataset.to, t0=performance.now();
      (function f(t){var k=Math.min((t-t0)/1100,1); n.textContent=Math.round(to*(1-Math.pow(1-k,3))); if(k<1) requestAnimationFrame(f)})(t0)}
  })},{threshold:.14,rootMargin:'0px 0px -5% 0px'});
  $$('.rv').forEach(function(el){io.observe(el)});

  // služby: prepínací zoznam
  var its=$$('#list .it'), imgs=$$('#frame img'), cnt=$('#cnt'), cur=0;
  function acc(x,o){ var hb=$('.h',x), mo=$('.more',x); if(hb) hb.setAttribute('aria-expanded',o); if(mo) mo.inert=!o }
  its.forEach(function(x,k){acc(x,k===0)});
  function show(i){ if(i===cur) return; cur=i;
    its.forEach(function(x,k){x.classList.toggle('on',k===i); acc(x,k===i)});
    imgs.forEach(function(x,k){x.classList.toggle('on',k===i)});
    if(cnt) cnt.textContent=('0'+(i+1)).slice(-2)+' / 0'+its.length;
  }
  its.forEach(function(x,i){ x.addEventListener('click',function(){show(i)}); if(fine) x.addEventListener('pointerenter',function(){show(i)}) });
  $$('a[data-s]').forEach(function(a){a.addEventListener('click',function(){show(+a.dataset.s); if(typeof stopAuto==='function') stopAuto()})});


  // rolovanie: ukazovateľ, časová os postupu, priblíženie tmavých blokov
  var prog=$('#prog'), steps=$('#steps'), stepEls=$$('.step'), zoom=$$('.svc, .cbox'), tick=false;
  function onScroll(){ tick=false; var vh=innerHeight, max=document.documentElement.scrollHeight-vh;
    prog.style.transform='scaleX('+(max>0?scrollY/max:0)+')';
    if(steps){ var r=steps.getBoundingClientRect(), p=Math.max(0,Math.min(1,(vh*.82-r.top)/(vh*.5)));
    steps.style.setProperty('--p',p); stepEls.forEach(function(e,i){e.classList.toggle('lit',p>=(i+.5)/stepEls.length)}); }

    $$('[data-wide]').forEach(function(z){ if(reduce) return; var q=z.getBoundingClientRect(), k=Math.max(0,Math.min(1,(vh-q.top)/(vh*.75)));
      z.style.setProperty('--ix',((1-k)*Math.min(innerWidth*.07,96)).toFixed(1)+'px'); z.style.setProperty('--ir',((1-k)*36).toFixed(1)+'px') });
    var hpi=document.getElementById('hp'); if(hpi&&!reduce) hpi.style.setProperty('--hz',(1+Math.min(1,scrollY/vh)*.08).toFixed(3));
    if(!reduce) zoom.forEach(function(z){var t=z.getBoundingClientRect().top, k=Math.max(0,Math.min(1,(vh-t)/(vh*.7))); z.style.setProperty('--s',(.9+.1*k).toFixed(4))});
  }
  addEventListener('scroll',function(){ if(!tick){tick=true; requestAnimationFrame(onScroll)} },{passive:true}); addEventListener('resize',onScroll); onScroll();

  // služby: samé sa striedajú, kým ich návštevník neprevezme
  var listEl=$('#list'), auto=null, seen=false;
  function stopAuto(){ if(auto){clearInterval(auto);auto=null} if(listEl) listEl.classList.add('manual') }
  if(!listEl){} else if(reduce){ listEl.classList.add('manual') } else {
    if(fine) new IntersectionObserver(function(es){ seen=es[0].isIntersecting; if(seen && !auto && !listEl.classList.contains('manual')) auto=setInterval(function(){ if(seen) show((cur+1)%its.length) },5500); if(!seen && auto){clearInterval(auto);auto=null} },{threshold:.3}).observe(listEl);
    listEl.addEventListener('pointerdown',stopAuto); listEl.addEventListener('pointerenter',function(){ if(fine) stopAuto() });
    $$('.tabs a').forEach(function(a){a.addEventListener('click',stopAuto)});
  }

  // svetlo za kurzorom, náklon portrétu, magnetické tlačidlá
  if(fine && !reduce){
    var hero=$('#hero'), glow=$('.glow'), card=$('#pcard'), cbox=$('#cbox');
    if(glow&&card) hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();
      glow.style.setProperty('--mx',(e.clientX-r.left)+'px'); glow.style.setProperty('--my',(e.clientY-r.top)+'px');
      var x=e.clientX/innerWidth-.5, y=e.clientY/innerHeight-.5;
      card.style.transform='rotateY('+(x*10)+'deg) rotateX('+(-y*8)+'deg)';
    });
    if(card) hero.addEventListener('pointerleave',function(){card.style.transform=''});
    if(cbox) cbox.addEventListener('pointermove',function(e){var r=cbox.getBoundingClientRect(); cbox.style.setProperty('--cx',(e.clientX-r.left)+'px'); cbox.style.setProperty('--cy',(e.clientY-r.top)+'px')});

    $$('.tile, .pack').forEach(function(t){
      t.addEventListener('pointerenter',function(){t.classList.add('tilting')});
      t.addEventListener('pointermove',function(e){var r=t.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
        t.style.setProperty('--gx',(x*100)+'%'); t.style.setProperty('--gy',(y*100)+'%');
        t.style.transform='perspective(900px) translateY(-6px) rotateY('+((x-.5)*7)+'deg) rotateX('+((.5-y)*7)+'deg)'});
      t.addEventListener('pointerleave',function(){t.style.transform=''; setTimeout(function(){t.classList.remove('tilting')},250)});
    });
    var curEl=document.createElement('div'); curEl.className='cur'; curEl.setAttribute('aria-hidden','true'); document.body.appendChild(curEl);
    addEventListener('pointermove',function(e){ curEl.classList.add('on'); curEl.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
      curEl.classList.toggle('big',!!(e.target.closest&&e.target.closest('a,button,summary,.person,.group,.frame,.portrait,.pim,.it'))) },{passive:true});
    document.addEventListener('pointerleave',function(){curEl.classList.remove('on')});
    $$('.mag').forEach(function(m){
      m.addEventListener('pointermove',function(e){var r=m.getBoundingClientRect(); m.style.transform='translate('+((e.clientX-r.left-r.width/2)*.22)+'px,'+((e.clientY-r.top-r.height/2)*.3)+'px)'});
      m.addEventListener('pointerleave',function(){m.style.transform=''});
    });
  }
})();

