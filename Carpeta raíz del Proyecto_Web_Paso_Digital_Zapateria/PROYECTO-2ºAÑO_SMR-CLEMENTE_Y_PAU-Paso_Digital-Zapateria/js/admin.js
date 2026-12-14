// ===== Panel de administración: pedidos, productos y clientes =====
// Toda la seguridad está en el servidor (api/admin_*.php comprueban el permiso
// en cada petición). Este archivo solo dibuja los datos y envía las acciones.
const $=s=>document.querySelector(s);
const eur=n=>Number(n).toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textoTallaPedido=t=>/^\d+$/.test(t)?' (talla EU '+t+')':' (tamaño '+({P:'pequeño',M:'mediano',G:'grande'}[t]||t)+')';
const ESTADOS={pendiente:'Pendiente de pago',pagado:'Pagado (por enviar)',enviado:'Enviado',cancelado:'Cancelado'};
const fecha=f=>String(f).slice(0,10).split('-').reverse().join('/');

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
    return{ok:false,status:0,json:{error:'No hay conexión con el servidor.'}};
  }
}

function msg(texto,bien){
  const m=$('#adminMsg');
  m.textContent=texto||'';
  m.style.color=bien?'var(--green)':'var(--red)';
}
// Devuelve true si no hay acceso (y muestra el aviso)
function bloqueado(r){
  if(r.status!==401&&r.status!==403)return false;
  $('#adminPanel').hidden=true;
  $('#adminAviso').hidden=false;
  $('#adminAviso').innerHTML=r.status===401
    ?'Inicia sesión para entrar al panel. <a href="cuenta.html">Ir a Mi cuenta</a>'
    :'Tu cuenta no tiene permiso para entrar en el panel de administración.';
  return true;
}
function mostrarPanel(){$('#adminAviso').hidden=true;$('#adminPanel').hidden=false}
function errorCarga(r){$('#contenido').innerHTML='';msg(r.json.error||'No se pudieron cargar los datos.')}

// ----- Pestañas -----
const VISTAS={pedidos:vistaPedidos,productos:vistaProductos,clientes:vistaClientes};
function cambiarVista(v){
  for(const k of Object.keys(VISTAS))$('#tab'+k[0].toUpperCase()+k.slice(1)).classList.toggle('on',k===v);
  msg('');
  VISTAS[v]();
}
$('#tabPedidos').onclick=()=>cambiarVista('pedidos');
$('#tabProductos').onclick=()=>cambiarVista('productos');
$('#tabClientes').onclick=()=>cambiarVista('clientes');

// ===== PEDIDOS =====
let filtroPedidos='';
async function vistaPedidos(){
  const r=await api('api/admin_pedidos.php'+(filtroPedidos?'?estado='+encodeURIComponent(filtroPedidos):''));
  if(bloqueado(r))return;
  if(!r.ok){errorCarga(r);return}
  mostrarPanel();
  const lista=r.json.pedidos;
  const opciones=[['','Todos'],...Object.entries(ESTADOS)]
    .map(([v,t])=>`<option value="${v}"${v===filtroPedidos?' selected':''}>${esc(t)}</option>`).join('');
  const filas=lista.map(p=>{
    const arts=p.lineas.map(l=>`<li>${l.cantidad} × ${esc(l.nombre)}${l.talla?esc(textoTallaPedido(l.talla)):''} · ${eur(l.precio_unitario)}</li>`).join('');
    const unidades=p.lineas.reduce((a,l)=>a+l.cantidad,0);
    let accion='—';
    if(p.estado==='pagado')accion=`<button class="btn" data-accion="enviado" data-id="${p.id}">Marcar como enviado</button>`;
    if(p.estado==='pendiente')accion=`<button class="btn red" data-accion="cancelado" data-id="${p.id}">Cancelar</button>`;
    return`<tr>
      <td><strong>${p.id}</strong></td>
      <td>${fecha(p.creado_en)}</td>
      <td>${esc(p.nombre)}<br><small>${esc(p.email)}${p.telefono?' · '+esc(p.telefono):''}<br>${p.direccion?esc(p.direccion):'<em>Sin dirección en la cuenta</em>'}</small></td>
      <td><details><summary>${unidades} uds.</summary><ul>${arts}</ul></details></td>
      <td>${eur(p.total)}<br><small>envío ${p.envio?eur(p.envio):'gratis'}</small></td>
      <td>${esc(ESTADOS[p.estado]||p.estado)}</td>
      <td>${accion}</td></tr>`;
  }).join('');
  $('#contenido').innerHTML=`
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:8px 0 14px">
      <label for="filtroEstado" style="margin:0">Estado:</label>
      <select id="filtroEstado">${opciones}</select>
      <span>${lista.length} pedido${lista.length===1?'':'s'}</span>
    </div>
    <div class="tabla-wrap"><table class="admin-tabla">
      <thead><tr><th>Nº</th><th>Fecha</th><th>Cliente</th><th>Artículos</th><th>Total</th><th>Estado</th><th>Acción</th></tr></thead>
      <tbody>${filas||'<tr><td colspan="7">No hay pedidos.</td></tr>'}</tbody>
    </table></div>`;
}

// ===== PRODUCTOS =====
function filaProducto(p,categorias){
  const nuevo=!p;
  p=p||{id:0,nombre:'',categoria:'',precio:'',stock:10,emoji:'',activo:true};
  return`<tr data-id="${p.id}"${nuevo?'':''}>
    <td><input data-f="emoji" class="w-s" value="${esc(p.emoji||'')}" aria-label="Icono"></td>
    <td><input data-f="nombre" value="${esc(p.nombre)}" aria-label="Nombre"${nuevo?' placeholder="Nuevo producto"':''}></td>
    <td><input data-f="categoria" class="w-m" list="listaCategorias" value="${esc(p.categoria)}" aria-label="Categoría"></td>
    <td><input data-f="precio" class="w-s" inputmode="decimal" value="${esc(p.precio)}" aria-label="Precio"></td>
    <td><input data-f="stock" class="w-s" inputmode="numeric" value="${esc(p.stock)}" aria-label="Stock"></td>
    <td><input data-f="imagen" style="width:190px" value="${esc(p.imagen||'')}" placeholder="img/productos/foto.jpg" aria-label="Imagen"></td>
    <td><input data-f="activo" type="checkbox"${p.activo?' checked':''} aria-label="Visible en la tienda"></td>
    <td><button class="btn${nuevo?' red':''}" data-guardar="1">${nuevo?'Añadir':'Guardar'}</button></td></tr>`;
}
async function vistaProductos(){
  const r=await api('api/admin_productos.php');
  if(bloqueado(r))return;
  if(!r.ok){errorCarga(r);return}
  mostrarPanel();
  const cats=[...new Set(r.json.productos.map(p=>p.categoria))];
  $('#contenido').innerHTML=`
    <p style="margin:8px 0 14px">Los productos no se borran: desmarca «Visible» para quitarlos de la tienda. La imagen es la ruta del archivo subido a htdocs (por ejemplo img/productos/botas.jpg); si está vacía, se usa el icono. Un cambio de precio solo afecta a pedidos futuros.</p>
    <datalist id="listaCategorias">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
    <div class="tabla-wrap"><table class="admin-tabla">
      <thead><tr><th>Icono</th><th>Nombre</th><th>Categoría</th><th>Precio (€)</th><th>Stock</th><th>Imagen</th><th>Visible</th><th></th></tr></thead>
      <tbody>${r.json.productos.map(p=>filaProducto(p)).join('')}${filaProducto(null)}</tbody>
    </table></div>`;
}

// ===== CLIENTES =====
async function vistaClientes(){
  const r=await api('api/admin_clientes.php');
  if(bloqueado(r))return;
  if(!r.ok){errorCarga(r);return}
  mostrarPanel();
  const filas=r.json.clientes.map(c=>`<tr>
    <td>${c.id}</td>
    <td>${esc(c.nombre)}${c.es_admin?' <small>(administrador)</small>':''}</td>
    <td>${esc(c.email)}</td>
    <td>${esc(c.telefono||'—')}</td>
    <td>${esc(c.direccion||'—')}</td>
    <td>${fecha(c.creado_en)}</td>
    <td>${c.n_pedidos}</td></tr>`).join('');
  $('#contenido').innerHTML=`
    <p style="margin:8px 0 14px">${r.json.clientes.length} cliente${r.json.clientes.length===1?'':'s'} registrado${r.json.clientes.length===1?'':'s'}. Son datos personales: úsalos solo para gestionar pedidos.</p>
    <div class="tabla-wrap"><table class="admin-tabla">
      <thead><tr><th>Nº</th><th>Nombre</th><th>Email</th><th>Teléfono</th><th>Dirección</th><th>Alta</th><th>Pedidos</th></tr></thead>
      <tbody>${filas||'<tr><td colspan="7">Todavía no hay clientes.</td></tr>'}</tbody>
    </table></div>`;
}

// ===== Acciones (botones y filtro) =====
$('#contenido').addEventListener('change',e=>{
  if(e.target.id==='filtroEstado'){filtroPedidos=e.target.value;vistaPedidos()}
});
$('#contenido').addEventListener('click',async e=>{
  // Cambiar estado de un pedido
  const b=e.target.closest('button[data-accion]');
  if(b){
    const id=+b.dataset.id,estado=b.dataset.accion;
    const texto=estado==='enviado'?'¿Marcar el pedido nº '+id+' como enviado?':'¿Cancelar el pedido nº '+id+'? No se había pagado.';
    if(!confirm(texto))return;
    b.disabled=true;
    const r=await api('api/admin_estado.php',{pedido_id:id,estado});
    if(bloqueado(r))return;
    if(!r.ok){msg(r.json.error||'No se pudo actualizar el pedido.');b.disabled=false;return}
    msg('Pedido nº '+id+' actualizado.',true);
    vistaPedidos();
    return;
  }
  // Guardar o añadir un producto
  const g=e.target.closest('button[data-guardar]');
  if(g){
    const tr=g.closest('tr');
    const campo=n=>tr.querySelector('[data-f="'+n+'"]');
    const datos={
      id:+tr.dataset.id,
      nombre:campo('nombre').value.trim(),
      categoria:campo('categoria').value.trim(),
      precio:campo('precio').value.trim(),
      stock:campo('stock').value.trim(),
      emoji:campo('emoji').value.trim(),
      imagen:campo('imagen').value.trim(),
      activo:campo('activo').checked
    };
    g.disabled=true;
    const r=await api('api/admin_producto_guardar.php',datos);
    if(bloqueado(r))return;
    if(!r.ok){msg(r.json.error||'No se pudo guardar el producto.');g.disabled=false;return}
    msg(datos.id?'Producto guardado.':'Producto añadido.',true);
    vistaProductos();
  }
});

// ----- Al cargar -----
vistaPedidos();
