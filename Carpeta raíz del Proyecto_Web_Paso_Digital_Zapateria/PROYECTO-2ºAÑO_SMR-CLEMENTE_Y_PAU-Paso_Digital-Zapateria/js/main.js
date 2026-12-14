// Menú móvil y año automático del pie de página
document.querySelector('#burger')?.addEventListener('click',()=>document.querySelector('#menu').classList.toggle('open'));
document.querySelectorAll('.year').forEach(e=>e.textContent=new Date().getFullYear());

// ===== Botón flotante de WhatsApp =====
// Se crea desde aquí para que aparezca en TODAS las páginas que cargan main.js,

(function(){
  if(location.pathname.endsWith('/admin.html'))return;   // no se muestra en el panel de administración

  const NUMERO='34659585995';                             // con prefijo de país, sin + ni espacios
  const MENSAJE='Hola Xavi! Tengo una duda.';  // texto que aparece escrito al abrir WhatsApp

  const css=`
  .wa{position:fixed;right:22px;bottom:22px;z-index:25;width:64px;height:64px;display:block;text-decoration:none}
  .wa-boton{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#25d366;
    box-shadow:0 6px 18px rgba(0,0,0,.28);transition:transform .2s,background .2s}
  .wa:hover .wa-boton,.wa:focus-visible .wa-boton{background:#1ebe5b;transform:scale(1.07)}
  .wa:focus-visible{outline:3px solid var(--brass,#c99a2e);outline-offset:4px;border-radius:50%}
  .wa-boton svg{width:36px;height:36px}
  /* círculo pequeño junto al grande, como en una viñeta de cómic */
  .wa-mini{position:absolute;left:-16px;top:-8px;width:22px;height:22px;border-radius:50%;background:#25d366;
    box-shadow:0 3px 8px rgba(0,0,0,.25);transition:transform .2s}
  .wa:hover .wa-mini,.wa:focus-visible .wa-mini{transform:scale(1.12)}
  /* nube de texto: aparece al pasar el ratón o al enfocar con teclado */
  .wa-nube{position:absolute;right:calc(100% + 26px);top:50%;transform:translateY(-50%) scale(.92);transform-origin:right center;
    white-space:nowrap;background:#fff;color:#1d2b27;font:600 .95rem var(--sans,system-ui,sans-serif);
    padding:10px 18px;border-radius:22px;box-shadow:0 6px 18px rgba(0,0,0,.22);
    opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}
  .wa:hover .wa-nube,.wa:focus-visible .wa-nube{opacity:1;transform:translateY(-50%) scale(1)}
  @media(max-width:600px){.wa{right:16px;bottom:16px;width:56px;height:56px}.wa-boton svg{width:31px;height:31px}}
  @media(prefers-reduced-motion:no-preference){
    .wa-boton{animation:wa-latido 3.2s ease-in-out infinite}
    @keyframes wa-latido{0%,88%,100%{box-shadow:0 6px 18px rgba(0,0,0,.28),0 0 0 0 rgba(37,211,102,.55)}
      94%{box-shadow:0 6px 18px rgba(0,0,0,.28),0 0 0 14px rgba(37,211,102,0)}}
  }`;
  const estilo=document.createElement('style');
  estilo.textContent=css;
  document.head.appendChild(estilo);

  // Icono de whatsapp flotante
  const icono=`<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <path d="M16 3.5C9.1 3.5 3.5 9 3.5 15.8c0 2.4.7 4.6 1.9 6.5L3.7 28.5l6.4-1.7c1.8 1 3.8 1.5 5.9 1.5 6.9 0 12.5-5.5 12.5-12.3S22.900 3.500 16 3.500z"
      fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
    <g transform="translate(9.4 9.4) scale(.55)"><path fill="#fff" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></g>
  </svg>`;

  const enlace=document.createElement('a');
  enlace.className='wa';
  enlace.href='https://wa.me/'+NUMERO+'?text='+encodeURIComponent(MENSAJE);
  enlace.target='_blank';
  enlace.rel='noopener';
  enlace.setAttribute('aria-label','Escríbenos por WhatsApp: ¿En qué puedo ayudarte?');
  enlace.innerHTML='<span class="wa-nube" aria-hidden="true">¿En qué puedo ayudarte?</span>'
                  +'<span class="wa-mini" aria-hidden="true"></span>'
                  +'<span class="wa-boton">'+icono+'</span>';
  document.body.appendChild(enlace);
})();
