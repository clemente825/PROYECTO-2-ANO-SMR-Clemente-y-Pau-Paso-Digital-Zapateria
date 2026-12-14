// ===== Catálogo (se carga desde la base de datos: api/productos.php) =====
let PRODUCTS=[];
const $=s=>document.querySelector(s);
const eur=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cart={},cat='Todos';
try{cart=JSON.parse(localStorage.getItem('cart'))||{}}catch(e){}
const save=()=>{try{localStorage.setItem('cart',JSON.stringify(cart))}catch(e){}};

// ===== Tallas de calzado =====
// La talla se guarda SIEMPRE como número EU (es lo que ve la tienda en el pedido).
// Los demás sistemas solo cambian lo que se muestra. Equivalencias orientativas.
const TALLAS_ADULTO=[
  {eu:35,uk:'2.5',ush:'3.5',usm:'5',asia:'22'},
  {eu:36,uk:'3.5',ush:'4.5',usm:'6',asia:'22.5'},
  {eu:37,uk:'4.5',ush:'5.5',usm:'7',asia:'23'},
  {eu:38,uk:'5',ush:'6',usm:'7.5',asia:'24'},
  {eu:39,uk:'6',ush:'7',usm:'8.5',asia:'24.5'},
  {eu:40,uk:'6.5',ush:'7.5',usm:'9',asia:'25'},
  {eu:41,uk:'7.5',ush:'8.5',usm:'10',asia:'26'},
  {eu:42,uk:'8',ush:'9',usm:'10.5',asia:'26.5'},
  {eu:43,uk:'9',ush:'10',usm:'11.5',asia:'27'},
  {eu:44,uk:'9.5',ush:'10.5',usm:'12',asia:'28'},
  {eu:45,uk:'10.5',ush:'11.5',usm:'13',asia:'28.5'},
  {eu:46,uk:'11',ush:'12',usm:'13.5',asia:'29'},
  {eu:47,uk:'12',ush:'13',usm:'14.5',asia:'30'}
];
// Tallas infantiles: [EU, UK, US, cm]. En niños no hay "hombre/mujer": US es el mismo número.
// UK según la tabla de adidas; US = UK + 0,5; cm calculados con el punto de París. Orientativo.
const infantil=filas=>filas.map(([eu,uk,us,asia])=>({eu,uk,ush:us,usm:us,asia}));
const TALLAS_BEBE=infantil([[17,'0K','0.5','10'],[18,'1K','1.5','10.5'],[19,'2K','2.5','11'],[20,'3K','3.5','12'],[21,'4K','4.5','12.5'],[22,'5K','5.5','13'],[23,'5.5K','6','14'],[24,'6K','6.5','14.5'],[25,'6.5K','7','15'],[26,'7K','7.5','16']]);
const TALLAS_INFANTIL=infantil([[27,'8K','8.5','16.5'],[28,'9K','9.5','17'],[29,'10.5K','11','18'],[30,'11K','11.5','18.5'],[31,'12.5K','13','19'],[32,'13.5K','1','20'],[33,'1','1.5','20.5'],[34,'2','2.5','21'],[35,'2.5','3','22'],[36,'3','3.5','22.5'],[37,'3.5','4','23'],[38,'4.5','5','24']]);
// Calcetines: tamaños en lugar de números (se guardan como P, M o G).
// Cada tamaño cubre un rango de tallas EU (orientativo); se muestra en el sistema elegido.
const TALLAS_CALCETIN=[
  {eu:'P',nombre:'Pequeño',desde:35,hasta:38},
  {eu:'M',nombre:'Mediano',desde:39,hasta:42},
  {eu:'G',nombre:'Grande',desde:43,hasta:46}
];
// Tipo de talla de cada producto (columna con_talla): 1 adulto, 2 bebé, 3 infantil, 4 calcetines
const GRUPOS={1:TALLAS_ADULTO,2:TALLAS_BEBE,3:TALLAS_INFANTIL,4:TALLAS_CALCETIN};
const SISTEMAS={eu:'EU · Europa',uk:'UK · Reino Unido',ush:'US · Hombre',usm:'US · Mujer',asia:'ASIA · cm'};
const PREFIJO={eu:'EU ',uk:'UK ',ush:'US H ',usm:'US M ',asia:''};
let sistema='eu';
try{sistema=localStorage.getItem('sistemaTallas')||'eu'}catch(e){}
if(!SISTEMAS[sistema])sistema='eu';
// Texto de una talla en el sistema elegido: "EU 42", "UK 8", "US H 9", "26.5 cm"
// Rango de un tamaño de calcetín en el sistema elegido: "EU 39-42", "UK 6-8", "24.5-26.5 cm"...
const rangoCalcetin=t=>{
  const a=TALLAS_ADULTO.find(x=>x.eu===t.desde),b=TALLAS_ADULTO.find(x=>x.eu===t.hasta);
  return PREFIJO[sistema]+a[sistema]+'-'+b[sistema]+(sistema==='asia'?' cm':'');
};
const textoTalla=(eu,tipo=1)=>{
  const t=(GRUPOS[tipo]||[]).find(x=>x.eu==eu);
  if(!t)return'';
  if(tipo===4)return t.nombre+' ('+rangoCalcetin(t)+')';   // calcetines: tamaño + rango en el sistema elegido
  const pre=tipo>1&&(sistema==='ush'||sistema==='usm')?'US ':PREFIJO[sistema];
  return pre+t[sistema]+(sistema==='asia'?' cm':'');
};
// Las líneas del carrito se identifican por producto + talla: "7|42"
const clave=(id,talla)=>id+'|'+(talla||'');
const partes=k=>{const [id,talla='']=String(k).split('|');return{id:+id,talla}};

// ===== Productos y filtros =====
function renderFilters(){
  $('#filters').innerHTML=['Todos',...new Set(PRODUCTS.map(p=>p.c))].map(c=>`<button class="${c===cat?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('')
  +`<span class="sistema-tallas"><label for="sistemaTallas">Tallas:</label><select id="sistemaTallas">${Object.entries(SISTEMAS).map(([k,n])=>`<option value="${k}"${k===sistema?' selected':''}>${n}</option>`).join('')}</select></span>`
  +`<small class="nota-tallas">Equivalencias orientativas: pueden variar según la marca.</small>`;
}
// Foto del producto; si no tiene (o no carga), se muestra el emoji
function imagenProducto(p){
  if(!p.i)return`<div class="pic" aria-hidden="true">${esc(p.e||'')}</div>`;
  return`<div class="pic foto"><img src="${esc(p.i)}" alt="${esc(p.n)}" loading="lazy" data-e="${esc(p.e||'')}"></div>`;
}
// Si una imagen no se puede cargar (ruta mal escrita, archivo sin subir...), se pone el emoji
document.addEventListener('error',e=>{
  if(e.target.tagName!=='IMG'||e.target.dataset.e===undefined)return;
  const sp=document.createElement('span');
  sp.textContent=e.target.dataset.e;
  e.target.replaceWith(sp);
},true);
// Desplegable de talla (solo para productos con talla)
function selectorTalla(p){
  if(!p.t)return'';
  const calcetin=p.t===4;
  const opc=(GRUPOS[p.t]||[]).map(t=>`<option value="${t.eu}">${esc(textoTalla(t.eu,p.t))}</option>`).join('');
  return`<select class="talla" aria-label="${calcetin?'Tamaño':'Talla'} de ${esc(p.n)}"><option value="">${calcetin?'Elige el tamaño':'Elige tu talla'}</option>${opc}</select><p class="err talla-err" role="alert"></p>`;
}
function renderProducts(){
  $('#products').innerHTML=PRODUCTS.filter(p=>cat==='Todos'||p.c===cat).map(p=>`
  <article class="box prod">${imagenProducto(p)}<h3>${esc(p.n)}</h3><small>${esc(p.c)}</small>${selectorTalla(p)}
  <div class="row"><span class="price">${eur(p.p)}</span><button class="btn" data-add="${p.id}">Añadir</button></div></article>`).join('');
}
$('#filters').addEventListener('click',e=>{if(e.target.dataset.c){cat=e.target.dataset.c;renderFilters();renderProducts()}});
$('#filters').addEventListener('change',e=>{
  if(e.target.id!=='sistemaTallas')return;
  sistema=e.target.value;
  try{localStorage.setItem('sistemaTallas',sistema)}catch(err){}
  renderProducts();renderCart();
});
$('#products').addEventListener('click',e=>{
  if(!e.target.dataset.add)return;
  const id=+e.target.dataset.add,p=PRODUCTS.find(x=>x.id===id);
  let talla='';
  if(p.t){
    const tarjeta=e.target.closest('article');
    const sel=tarjeta.querySelector('select.talla');
    talla=sel.value;
    tarjeta.querySelector('.talla-err').textContent=talla?'':(p.t===4?'Elige el tamaño antes de añadirlo.':'Elige tu talla antes de añadirlo.');
    if(!talla){sel.focus();return}
  }
  change(clave(id,talla),1);openCart();
});

// ===== Carrito =====
function totals(){
  const sub=Object.entries(cart).reduce((s,[k,q])=>s+PRODUCTS.find(p=>p.id==partes(k).id).p*q,0);
  const ship=sub===0||sub>=60?0:4.95;
  return{sub,ship,total:sub+ship};
}
function change(k,d){cart[k]=(cart[k]||0)+d;if(cart[k]<=0)delete cart[k];save();renderCart()}
function renderCart(){
  const ids=Object.keys(cart);
  $('#items').innerHTML=ids.length?ids.map(k=>{const {id,talla}=partes(k);const p=PRODUCTS.find(x=>x.id==id);return`
  <div class="item"><span class="em">${p.i?`<img src="${esc(p.i)}" alt="" data-e="${esc(p.e||'')}">`:esc(p.e||'')}</span><div><strong>${esc(p.n)}</strong>${talla?`<br><small>${p.t===4?'Tamaño':'Talla'} ${esc(textoTalla(talla,p.t))}</small>`:''}<br>${eur(p.p)}</div>
  <div class="qty"><button data-d="-1" data-k="${esc(k)}" aria-label="Quitar uno">−</button> ${cart[k]} <button data-d="1" data-k="${esc(k)}" aria-label="Añadir uno">+</button></div></div>`}).join(''):'<p>Tu carrito está vacío. Añade algún producto de la tienda.</p>';
  const t=totals();
  $('#sub').textContent=eur(t.sub);$('#ship').textContent=t.ship?eur(t.ship):'Gratis';$('#total').textContent=eur(t.total);
  $('#count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
  $('#checkout').disabled=!ids.length;
}
$('#items').addEventListener('click',e=>{if(e.target.dataset.k)change(e.target.dataset.k,+e.target.dataset.d)});
const openCart=()=>{$('#drawer').classList.add('open');$('#veil').classList.add('on')};
const closeCart=()=>{$('#drawer').classList.remove('open');$('#veil').classList.remove('on')};
$('#cartBtn').onclick=openCart;$('#closeCart').onclick=closeCart;$('#veil').onclick=closeCart;

// ===== Llamadas a la API (JSON) =====
async function api(url,datos){
  try{
    const r=await fetch(url,{
      method:datos?'POST':'GET',
      headers:{'Content-Type':'application/json'},
      body:datos?JSON.stringify(datos):undefined,
      credentials:'same-origin'
    });
    let json={};
    try{json=await r.json()}catch(e){}
    return{ok:r.ok,status:r.status,json};
  }catch(e){
    return{ok:false,status:0,json:{error:'No hay conexión con el servidor. Inténtalo de nuevo.'}};
  }
}

// ===== Pago con Stripe =====
// El pago se hace en la página segura de Stripe: aquí NO se piden datos de tarjeta.
// Al servidor solo se envían ids, tallas y cantidades; él calcula los precios.
$('#checkout').onclick=async()=>{
  const ses=await api('api/yo.php');
  if(!ses.json.logueado){
    closeCart();
    alert('Para finalizar la compra necesitas iniciar sesión. Tu carrito se guardará.');
    location.href='cuenta.html';
    return;
  }
  $('#checkout').disabled=true;
  $('#checkout').textContent='Redirigiendo a Stripe…';
  const items=Object.entries(cart).map(([k,q])=>({...partes(k),cantidad:q}));
  const r=await api('api/crear_checkout.php',{items});
  if(!r.ok||!r.json.url){
    $('#checkout').textContent='Finalizar compra';
    renderCart();
    if(r.status===401){
      alert('Tu sesión ha caducado. Inicia sesión de nuevo.');
      location.href='cuenta.html';
      return;
    }
    alert(r.json.error||'No se pudo iniciar el pago.');
    return;
  }
  location.href=r.json.url;
};
// Si el cliente vuelve atrás desde Stripe, el botón debe estar de nuevo activo
window.addEventListener('pageshow',()=>{$('#checkout').textContent='Finalizar compra';renderCart()});

// ===== Carga inicial =====
async function loadProducts(){
  // Hasta 3 intentos: el hosting gratuito a veces falla puntualmente al conectar con la BD
  let ok=false;
  for(let i=0;i<3&&!ok;i++){
    try{
      const r=await fetch('api/productos.php');
      if(!r.ok)throw new Error('HTTP '+r.status);
      PRODUCTS=await r.json();
      ok=Array.isArray(PRODUCTS);
    }catch(e){}
    if(!ok&&i<2)await new Promise(res=>setTimeout(res,1500));
  }
  if(!ok){
    $('#products').innerHTML='<p>No se ha podido cargar el catálogo. Recarga la página en unos segundos.</p>';
    $('#checkout').disabled=true;
    return;
  }
  // Quitar del carrito productos que ya no existen en la base de datos
  Object.keys(cart).forEach(k=>{const {id,talla}=partes(k);const p=PRODUCTS.find(x=>x.id===id);if(!p||(p.t&&!talla)||(!p.t&&talla))delete cart[k]});
  save();renderFilters();renderProducts();renderCart();
}
loadProducts();
if(new URLSearchParams(location.search).get('cancelado')==='1')alert('Has cancelado el pago. Tu carrito sigue guardado.');
