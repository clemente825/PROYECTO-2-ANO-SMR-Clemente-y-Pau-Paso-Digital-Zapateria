// ===== Efectos de la página de inicio =====
// Todo se activa desde aquí: cabecera que se compacta, barra de progreso, botón de subir,
// resaltado del apartado en el que estás, aparición de elementos al hacer scroll y foco de luz.
(function(){
  const reducido=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));

  // ---------- Barra de progreso y botón de volver arriba ----------
  const cab=$('header');
  const barra=document.createElement('div');
  barra.className='progreso';
  barra.innerHTML='<span></span>';
  document.body.appendChild(barra);

  const subir=document.createElement('button');
  subir.type='button';
  subir.className='subir';
  subir.setAttribute('aria-label','Volver arriba');
  subir.textContent='↑';
  subir.addEventListener('click',()=>scrollTo({top:0,behavior:reducido?'auto':'smooth'}));
  document.body.appendChild(subir);

  // ---------- Resaltar en el menú el apartado que se está viendo ----------
  // (no se añade ningún enlace nuevo: solo se marcan los que ya existen)
  const enlaces=new Map();
  $$('nav a[href^="index.html"]').filter(a=>!a.classList.contains('cta')).forEach(a=>{
    enlaces.set(a.getAttribute('href').split('#')[1]||'',a);
  });
  const secciones=['nosotros','productos','resenas','contacto'].map(id=>document.getElementById(id)).filter(Boolean);
  function marcarMenu(){
    let activo='';
    const linea=innerHeight*0.4;
    secciones.forEach(s=>{
      const r=s.getBoundingClientRect();
      if(r.top<=linea&&r.bottom>linea)activo=s.id;
    });
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)activo='contacto';
    enlaces.forEach((a,id)=>a.classList.toggle('activo',id===activo));
  }

  let pendiente=false;
  function alHacerScroll(){
    const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
    cab.classList.toggle('compacta',y>40);
    barra.firstChild.style.transform='scaleX('+(max>0?Math.min(y/max,1):0)+')';
    subir.classList.toggle('visible',y>500);
    marcarMenu();
    pendiente=false;
  }
  addEventListener('scroll',()=>{if(!pendiente){pendiente=true;requestAnimationFrame(alHacerScroll)}},{passive:true});
  addEventListener('resize',alHacerScroll);
  alHacerScroll();

  // ---------- Título de la portada: aparece palabra por palabra ----------
  const h1=$('.hero h1');
  if(h1&&!reducido){
    h1.innerHTML=h1.textContent.trim().split(/\s+/)
      .map((p,i)=>'<span class="pal" style="--i:'+i+'">'+p+'</span>').join(' ');
  }

  // ---------- Aparición de elementos al hacer scroll ----------
  // [selector, dirección]. Los hermanos entran escalonados (uno detrás de otro).
  const REVEAL=[
    ['main h2','arriba'],
    ['#nosotros .two > div:first-child','izq'],
    ['#nosotros .box','der'],
    ['#productos .box','arriba'],
    ['#pasos > .wrap > p','arriba'],
    ['#pasos .paso','arriba'],
    ['#pasos .pasos-cta','arriba'],
    ['#resenas > .wrap > p','arriba'],
    ['#resenas .review','arriba'],
    ['.banner .wrap > *','arriba'],
    ['.pd img','izq'],
    ['.pd .two > div','der'],
    ['footer .grid > div','arriba']
  ];
  const hermanos=new Map();
  REVEAL.forEach(([sel,dir])=>{
    $$(sel).forEach(el=>{
      if(el.dataset.anim)return;
      el.dataset.anim=dir;
      const n=hermanos.get(el.parentElement)||0;
      hermanos.set(el.parentElement,n+1);
      el.style.setProperty('--d',Math.min(n,5)*110+'ms');
    });
  });
  const animables=$$('[data-anim]');
  if(reducido||!('IntersectionObserver' in window)){
    animables.forEach(el=>el.classList.add('visto'));
  }else{
    const obs=new IntersectionObserver(entradas=>{
      entradas.forEach(e=>{
        if(e.isIntersecting){e.target.classList.add('visto');obs.unobserve(e.target)}
      });
    },{threshold:.15,rootMargin:'0px 0px -6% 0px'});
    animables.forEach(el=>obs.observe(el));
  }

  // ---------- Foco de luz que sigue al ratón en la portada ----------
  const hero=$('.hero');
  if(hero&&!reducido&&matchMedia('(hover: hover)').matches){
    hero.addEventListener('mousemove',e=>{
      const r=hero.getBoundingClientRect();
      hero.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
      hero.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
    });
  }
})();
