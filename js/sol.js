
(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hdr=document.getElementById('hdr'),sun=document.getElementById('sun'),leaf=document.getElementById('leaf'),
      light=document.getElementById('sunlight'),rlight=document.getElementById('raylight'),
      caps=[].slice.call(document.querySelectorAll('.cap')),
      slot=document.querySelector('.brand .slot'),wm=document.querySelector('.brand .wm'),heroVis=document.querySelector('.hero-visual'),
      sunAnchor=document.querySelector('[data-sun-anchor]');
  var sections=[].slice.call(document.querySelectorAll('section')); // imanes de contenido (centro de cada sección) para la brújula
  var vh=innerHeight,W=innerWidth;
  // "home" = la única página con el hero del iPhone (.hero-visual). Robusto en código-puro, Divi y previews (no depende de un atributo del <body>).
  var FULL=!!heroVis;
  addEventListener('resize',function(){vh=innerHeight;W=innerWidth;},{passive:true});

  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.14,rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
  var _mb=document.getElementById('menuBtn'),_mm=document.getElementById('mmenu');
  if(_mb&&_mm){ _mb.addEventListener('click',function(){var o=_mm.classList.toggle('open');_mb.setAttribute('aria-expanded',o?'true':'false');});
    _mm.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){_mm.classList.remove('open');_mb.setAttribute('aria-expanded','false');});}); }


  // El sol nace sobre el ANCLA, no sobre el dispositivo del frente: en la formación
  // de 3 el frontal cambia de tamaño cada 15 s (iPhone→iPad→Mac), y seguirlo haría
  // que el sol saltara tres veces por minuto. El ancla es una caja invisible y fija.
  // `--sun-rise` calibra la separación para que quede DONDE ESTABA (93px desktop /
  // 73px móvil reproducen los valores del mockup anterior al milímetro).
  // ⚠️ `W<=900` (no `W<900`): a exactamente 900px el CSS ya está en móvil pero el JS
  // creía que era escritorio → sol de 128px sobre un teléfono de 174px.
  function heroPos(){
    var el=sunAnchor||heroVis; if(!el)return headerPos();
    var cs=getComputedStyle(el), r=el.getBoundingClientRect(), mob=W<=900;
    // `--sun-top` FIJA la altura del sol en el viewport. Se usa para alinearlo con
    // el wordmark SOLMIL, y así deja de robarle alto a los mockups. Si no está
    // definido, se cae al cálculo de siempre (sobre el ancla, con su piso).
    var top=parseFloat(cs.getPropertyValue('--sun-top'));
    var rise=parseFloat(cs.getPropertyValue('--sun-rise'))||(mob?8:52);
    var y = isFinite(top) ? top
          : (mob?Math.max(58,r.top-rise):Math.max(vh*0.12,r.top-rise));
    return {x:r.left+r.width*0.5, y:y, s:mob?0.6:1.0};
  }
  function headerPos(){var r=slot.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,s:40/128};}

  if(reduce){ caps.forEach(function(c){c.classList.add('lit');}); hdr.classList.add('docked');
    var b0=headerPos();sun.style.transform='translate('+b0.x+'px,'+b0.y+'px) translate(-50%,-50%) scale('+(40/128)+')';return; }

  // ===== SCROLL NATIVO (trackpad y rueda fluidos como el sistema; la animación lee scrollY real) =====
  function maxY(){return Math.max(0,document.documentElement.scrollHeight-vh);}
  document.querySelectorAll('a[href^="#"]').forEach(function(a){ a.addEventListener('click',function(e){
    var id=a.getAttribute('href'); if(id.length<2)return; var t=document.querySelector(id); if(!t)return;
    e.preventDefault(); window.scrollTo({top:Math.max(0,Math.min(maxY(), t.getBoundingClientRect().top+window.scrollY-58)),behavior:'smooth'}); }); });

  // ===== estado del rayo =====
  var a0=heroPos();
  sun.style.setProperty('--hx',a0.x+'px');sun.style.setProperty('--hy',a0.y+'px');
  function wmMax(){return W<600?1.6:2.6;} // más grande al inicio (2.6× escritorio · 1.6× móvil); se reduce a 1× al acoplarse
  if(FULL){ sun.classList.add('rise'); setTimeout(function(){sun.classList.remove('rise');},1200); if(wm)wm.style.transform='scale('+wmMax()+')'; }

  var lx=W*0.5,ly=vh*0.4,lr=0,merged=false,litIdx=-1,curLit=null,curLitH=null,gEl=null;
  var rlTX=0,rlTY=0,guiding=false,prevLr=0,stillSmooth=0,spinVel=0,lastFrameT=0,prevSc=0,scrollDir=1,prevMag=null;
  var phase='wait',flingT0=0,flingFrom=null,FLING=1000,flipT0=-1e9,returnT0=0,returnFrom=null;
  function gutterX(){var w=document.querySelector('.caplist');return w?Math.max(14,w.getBoundingClientRect().left-(W<1080?0:50)):W*0.1;}
  function eo(t){return 1-Math.pow(1-t,3);}
  function clearLit(){ if(curLit){curLit.classList.remove('lit');} if(curLitH){curLitH.style.textShadow='';curLitH.style.color='';} curLit=null;curLitH=null; }
  function shineTitle(el,k){ // LUZ DIRECCIONAL desde la punta del rayo (izq-arriba): borde cálido + sombra física proyectada, sin glow neón simétrico
    var r=el.getBoundingClientRect(); var cx=r.left+r.width*0.5, cy=r.top+r.height*0.5;
    var dx=cx-lx, dy=cy-ly, d=Math.hypot(dx,dy)||1; var nx=dx/d, ny=dy/d; // dirección luz→letra (la sombra cae hacia acá)
    var shy=ny+0.55, sl=Math.hypot(nx,shy)||1; var ux=nx/sl, uy=shy/sl; // sesgo "un poco desde arriba" → sombra baja
    var off=6+10*k, blur=4+6*k;
    var sh=(ux*off).toFixed(1)+'px '+(uy*off).toFixed(1)+'px '+blur.toFixed(1)+'px rgba(26,9,4,'+(0.55*k).toFixed(2)+')'; // sombra física proyectada
    var sh2=(ux*off*0.45).toFixed(1)+'px '+(uy*off*0.45).toFixed(1)+'px '+(blur*0.4).toFixed(1)+'px rgba(40,16,6,'+(0.4*k).toFixed(2)+')';
    el.style.color='#241009'; el.style.textShadow=sh+', '+sh2; // SOLO sombras (sin glow amarillo ni borde cálido) — feedback socios 2026-07-22
  }

  function frame(){
    if(!FULL){ hdr.classList.add('docked'); var bb=headerPos();
      sun.style.transform='translate('+bb.x+'px,'+bb.y+'px) translate(-50%,-50%) scale('+(40/128).toFixed(3)+')';
      if(leaf)leaf.style.opacity='0'; requestAnimationFrame(frame); return; }
    var sc=window.scrollY||window.pageYOffset;
    var sv=sc-prevSc; prevSc=sc; if(Math.abs(sv)>0.7) scrollDir=sv>0?1:-1; // dirección del scroll (1 abajo · -1 arriba)
    var docH=maxY(), p=docH>0?sc/docH:0;
    var q=Math.min(1,sc/(vh*0.82)); var spin=q*360;
    hdr.classList.toggle('docked',q>0.5);
    if(wm){ var ws=1+Math.max(0,1-q/0.85)*(wmMax()-1); wm.style.transform='scale('+ws.toFixed(3)+')'; } // SOLMIL: grande arriba → 1× al acoplar (se reduce con el sol)
    var a=heroPos(),b=headerPos();
    var sx=a.x+(b.x-a.x)*q,sy=a.y+(b.y-a.y)*q,ss=a.s+(b.s-a.s)*q;
    sun.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-50%) scale('+ss.toFixed(3)+') rotate('+spin.toFixed(1)+'deg)';
    light.style.opacity=Math.max(0,1-q/0.82).toFixed(3); // la luz del sol se apaga al acoplarse en la barra y reaparece/crece al subir
    light.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-50%) scale('+(ss*1.2).toFixed(3)+')'; // diámetro PROPORCIONAL al tamaño del sol

    if(phase==='wait' && q>0.46){ phase='fling'; flingT0=performance.now(); flingFrom={x:sx,y:sy,rot:spin}; lx=sx;ly=sy;lr=spin;
      spinVel=1.6; lastFrameT=performance.now(); // impulso de giro (°/ms) — la fricción lo frena donde toque
      leaf.classList.remove('spark');void leaf.offsetWidth;leaf.classList.add('spark');
      sun.classList.remove('kick');void sun.offsetWidth;sun.classList.add('kick'); }
    if((phase==='fling'||phase==='guide') && q<=0.42){ phase='return'; returnT0=performance.now(); returnFrom={x:lx,y:ly,rot:lr}; clearLit(); gEl=null; guiding=false; }
    if(phase==='return' && q>0.5){ phase='guide'; } // volvió a bajar antes de fundirse

    var op=0, scale=1, arcX=0;
    // ---- destino de guía compartido por FLING y GUÍA: dónde posarse (gx,ty2) y hacia dónde apuntar (pr) ----
    var ac=null, gx=0, ty2=0, pr=0, curMag=null;
    if(phase==='fling'||phase==='guide'){
      var band=vh*0.46,bd=1e9;
      caps.forEach(function(c){var h=c.querySelector('h3');var rr=h.getBoundingClientRect();var cy=rr.top+rr.height/2;
        if(cy>vh*0.1&&cy<vh*0.84){var dz=Math.abs(cy-band);if(dz<bd){bd=dz;ac={el:c,h:h,y:cy,r:rr};}}});
      gx=ac?Math.max(24,ac.r.left-140):gutterX(); ty2=ac?ac.y-16:vh*0.5; // sin título: ANCLADO a la izquierda, a media altura (balero libre)
      if(ac){ var tcx=ac.r.left+6, tcy=ac.r.top+ac.r.height/2; pr=Math.atan2(tcy-ly,tcx-lx)*180/Math.PI-90; curMag=ac.el; }
      else { // BRÚJULA: el imán es el PUNTO-centro de la SECCIÓN actual (anclado al contenido) → la inclinación de la punta cambia al scrollear y rebota al cambiar de sección
        var cyT=vh*0.5;
        for(var si=0;si<sections.length;si++){ var srr=sections[si].getBoundingClientRect(); if(srr.top<=vh*0.5&&srr.bottom>=vh*0.5){ cyT=srr.top+srr.height*0.5; curMag=sections[si]; break; } }
        cyT=Math.max(vh*-0.18,Math.min(vh*1.18,cyT)); // acota el ángulo (~±45° máx)
        pr=Math.atan2(cyT-ly,W*0.5-lx)*180/Math.PI-90;
      }
    }
    if(phase==='wait'){ op=0;lx=sx;ly=sy;lr=spin; }
    else if(p>0.94){ // REINTEGRACIÓN: sube suave y se posa sobre el sol
      clearLit(); guiding=false;
      var tx=b.x, ty=b.y-4;
      var rayTgt2=spin+Math.round((lr-spin)/90)*90;      // se pone como el rayo-par del sol donde se integra
      lx+=(tx-lx)*0.11; ly+=(ty-ly)*0.11; lr+=(rayTgt2-lr)*0.11;
      var dd=Math.hypot(lx-tx,ly-ty);
      scale=Math.max(0.34,Math.min(1,dd/170));
      if(dd<9)merged=true;
      op=merged?0:Math.min(1,dd/55+0.12);
    }
    else if(phase==='return'){ // REINTEGRACIÓN ligada al SCROLL: se acerca al sol, se ORIENTA como el rayo-par donde se funde y se reduce
      var rp=Math.max(0,Math.min(1,(0.42-q)/0.36));      // 0 en q=0.42 → 1 casi en el hero (depende directo del scroll)
      var k=0.10+0.42*rp;                                 // se acerca más decidido conforme avanza
      lx+=(sx-lx)*k; ly+=(sy-ly)*k;                        // hacia el sol (que también viaja con q)
      var rayTgt=spin+Math.round((lr-spin)/90)*90;        // se pone en la posición del rayo-par del sol donde se integra
      lr+=(rayTgt-lr)*k;
      scale=Math.max(0.30,1-0.62*eo(rp));                 // se va reduciendo
      var dd=Math.hypot(lx-sx,ly-sy);
      op=(dd<7)?0:Math.min(1,dd/55+0.08);                 // se funde EXACTAMENTE sobre el sol
      if(dd<6){ phase='wait'; merged=false; }
    }
    else if(phase==='fling'){ // el sol lo DISPARA: vuela GIRANDO en un arco centrífugo directo a su lugar (gx,ty2); el giro NO se reinicia
      var t=(performance.now()-flingT0)/FLING; if(t>=1){phase='guide';}
      var te=eo(Math.min(1,t));
      var dxx=gx-flingFrom.x, dyy=ty2-flingFrom.y, pl=Math.hypot(dxx,dyy)||1;
      var bx=flingFrom.x+dxx*te, by=flingFrom.y+dyy*te;
      var arc=Math.sin(te*Math.PI)*90;                    // arco centrífugo
      lx=bx+(dyy/pl)*arc; ly=by+(-dxx/pl)*arc;
      op=Math.min(1,Math.min(1,t)/0.08); guiding=false;   // volando/girando → círculo
    }
    else { // GUÍA: ya asentado, se posa a la izq-arriba del título y lo alumbra; voltereta al CAMBIAR de título
      merged=false; op=1; guiding=true;
      lx+=((gx)-lx)*0.14; ly+=(ty2-ly)*0.11;
      if(ac){ gEl=ac.el; } else gEl=null; // el impulso al cambiar de imán se dispara abajo (por curMag)
      if(ac){
        if(curLit && curLit!==ac.el){ clearLit(); }
        ac.el.classList.add('lit'); curLit=ac.el; curLitH=ac.h;
        var prox=Math.max(0,1-Math.abs(ac.y-ly)/220);
        shineTitle(ac.h,0.4+0.6*prox);
        var idx=caps.indexOf(ac.el);
        if(idx!==litIdx){litIdx=idx;leaf.classList.remove('spark');void leaf.offsetWidth;leaf.classList.add('spark');}
      }
    }
    if(phase==='fling'||phase==='guide'){
      var now2=performance.now(); var dt=Math.min(50,now2-lastFrameT); lastFrameT=now2;
      var age=(now2-flingT0)/1000;
      if(age>1.5 && ac && curMag!==prevMag){ spinVel+=0.95*(scrollDir>=0?1:-1); } // solo TÍTULOS: ondeo al cambiar. Las SECCIONES rebotan solas por el salto del imán (~94°) + resorte firme.
      prevMag=curMag;
      if(ac || age<1.5){ // TÍTULOS / desprendimiento: momento del sol → fricción → magnetismo con impulso (el "ondeo" que te gusta)
        lr+=spinVel*dt; spinVel*=Math.exp(-dt/480);
        var slow=Math.max(0,1-Math.abs(spinVel)/0.25);
        var nearest=pr+Math.round((lr-pr)/360)*360;
        var magR=0.18+1.5*slow;
        lr+=(nearest-lr)*(1-Math.exp(-magR*dt/1000));
      } else { // 3ª PANTALLA+: BRÚJULA — imán-PUNTO potente al centro; resorte-amortiguador + cabeceo por el scroll (solo scroll muy rápido / cambio de imán la voltean)
        spinVel=Math.max(-1.5,Math.min(1.5,spinVel));    // permite el giro del cambio de sección, pero acota runaway
        var d=pr-lr; d-=360*Math.round(d/360);           // diferencia más corta hacia el punto-centro (robusta a lr grande)
        spinVel+=(d*0.00050 - spinVel*0.013)*dt;         // resorte FIRME → la punta sigue el punto que barre, con overshoot (cabeceo)
        spinVel+=Math.max(-0.18,Math.min(0.18, sv*0.0016)); // el scroll mece la aguja (empuja al moverte, rebota al frenar)
        lr+=spinVel*dt;
      }
    }
    leaf.style.opacity=op.toFixed(3);
    leaf.style.transform='translate('+(lx+arcX).toFixed(1)+'px,'+ly.toFixed(1)+'px) translate(-50%,-50%) rotate('+lr.toFixed(2)+'deg) scale('+scale.toFixed(3)+')';
    // ===== luz que SALE de la PUNTA del rayo, SIEMPRE en la dirección real del rayo (derivada de lr) → nunca se desincroniza =====
    if(rlight){
      if(op<0.02){ rlight.style.opacity='0'; stillSmooth=0; }
      else{ // FÍSICA: quieta → llama alargada hacia la punta · girando → la "fuerza centrífuga" la comprime en círculo
        var spd=Math.abs(((lr-prevLr+540)%360)-180);              // velocidad angular real (°/frame), robusta al wrap
        var still=Math.max(0,Math.min(1,1-spd/6));                // 1 quieta · 0 girando rápido
        stillSmooth+=(still-stillSmooth)*0.18;                    // inercia (transición suave círculo↔llama)
        var s=stillSmooth;
        var lrRad=lr*Math.PI/180, tdx=-Math.sin(lrRad), tdy=Math.cos(lrRad); // dirección real de la punta
        var nw=performance.now(), fl=Math.sin(nw/475)*s, fl2=Math.sin(nw/320+1.3)*s; // llama solo cuando está quieta — movimiento al ~40% (más suave)
        var reach=(14+40+fl*8)*s;                                 // proyecta hacia adelante SOLO si está quieta (si gira, centrada = círculo)
        var rlx=(lx+arcX)+tdx*reach, rly=ly+tdy*reach;
        var rrot=Math.atan2(tdy,tdx)*180/Math.PI+fl2*4;
        var rscx=(1+s*0.62+fl*0.14)*scale, rscy=(1-s*0.07+fl2*0.04)*scale; // 1 (círculo) → ~1.6 (llama)
        rlight.style.opacity=(op*(0.7+0.24*s)*scale).toFixed(2);
        rlight.style.transform='translate('+rlx.toFixed(1)+'px,'+rly.toFixed(1)+'px) translate(-50%,-50%) rotate('+rrot.toFixed(1)+'deg) scale('+rscx.toFixed(2)+','+rscy.toFixed(2)+')';
      }
    }
    prevLr=lr; // para medir la velocidad angular del rayo en el siguiente frame
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
