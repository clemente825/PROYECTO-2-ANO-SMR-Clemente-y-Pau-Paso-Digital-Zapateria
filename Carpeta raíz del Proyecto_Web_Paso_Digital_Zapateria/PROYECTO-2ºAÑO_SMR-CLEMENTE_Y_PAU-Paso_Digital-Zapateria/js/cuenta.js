// ===== Cuenta de cliente: login, registro y cierre de sesión =====
const $=s=>document.querySelector(s);
const eur=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textoTallaPedido=t=>/^\d+$/.test(t)?' (talla EU '+t+')':' (tamaño '+({P:'pequeño',M:'mediano',G:'grande'}[t]||t)+')';
const ESTADOS={pendiente:'Pendiente de pago',pagado:'Pagado',enviado:'Enviado',cancelado:'Cancelado'};

// Llamada a la API (JSON). Devuelve {ok, json}; nunca lanza error.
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
    return{ok:r.ok,json};
  }catch(e){
    return{ok:false,json:{error:'No hay conexión con el servidor. Inténtalo de nuevo.'}};
  }
}

// Muestra la vista que toca según haya sesión o no
function mostrar(sesion){
  $('#vistaSesion').hidden=!sesion.logueado;
  $('#vistaAcceso').hidden=sesion.logueado;
  $('#seccionPedidos').hidden=!sesion.logueado;
  $('#enlaceAdmin').style.display=sesion.admin?'inline-block':'none';
  if(sesion.logueado){
    $('#nombreCliente').textContent=sesion.nombre;
    cargarPedidos();
  }
}

// ----- Mis pedidos -----
async function cargarPedidos(){
  const caja=$('#listaPedidos');
  caja.textContent='Cargando…';
  const {ok,json}=await api('api/mis_pedidos.php');
  if(!ok){caja.textContent='No se pudieron cargar tus pedidos.';return}
  if(!json.pedidos.length){caja.textContent='Todavía no has hecho ningún pedido.';return}
  caja.innerHTML=json.pedidos.map(p=>{
    const f=p.creado_en.slice(0,10).split('-').reverse().join('/');
    const lineas=p.lineas.map(l=>`<li>${l.cantidad} × ${esc(l.nombre)}${l.talla?esc(textoTallaPedido(l.talla)):''} · ${eur(l.precio_unitario)}</li>`).join('');
    return`<div style="border-top:1px solid var(--line);padding:12px 0">
      <strong>Pedido nº ${p.id}</strong> · ${f}<br>
      <small>${esc(ESTADOS[p.estado]||p.estado)} · Total ${eur(p.total)} (envío ${p.envio?eur(p.envio):'gratis'})</small>
      <ul style="padding-left:18px;margin-top:6px">${lineas}</ul></div>`;
  }).join('');
}

// ----- Pestañas login / registro -----
function pestana(login){
  $('#formLogin').hidden=!login;
  $('#formRegistro').hidden=login;
  $('#tabLogin').classList.toggle('on',login);
  $('#tabRegistro').classList.toggle('on',!login);
}
$('#tabLogin').onclick=()=>pestana(true);
$('#tabRegistro').onclick=()=>pestana(false);

// ----- Login -----
$('#formLogin').addEventListener('submit',async e=>{
  e.preventDefault();
  const email=$('#lemail').value.trim(),password=$('#lpass').value;
  if(!email||!password){$('#lerr').textContent='Escribe tu email y tu contraseña.';return}
  $('#lerr').textContent='';
  const {ok,json}=await api('api/login.php',{email,password});
  if(!ok){$('#lerr').textContent=json.error||'No se pudo iniciar sesión.';return}
  $('#formLogin').reset();
  refrescarSesion();
});

// ----- Registro -----
$('#formRegistro').addEventListener('submit',async e=>{
  e.preventDefault();
  const d={
    nombre:$('#rnombre').value.trim(),
    email:$('#remail').value.trim(),
    password:$('#rpass').value,
    telefono:$('#rtel').value.trim(),
    direccion:$('#rdir').value.trim(),
    acepta:$('#racepta').checked
  };
  let m='';
  if(d.password!==$('#rpass2').value)m='Las contraseñas no coinciden.';
  $('#rerr').textContent=m;if(m)return;
  const {ok,json}=await api('api/registro.php',d);
  if(!ok){$('#rerr').textContent=json.error||'No se pudo crear la cuenta.';return}
  $('#formRegistro').reset();
  refrescarSesion();
});

// ----- Cerrar sesión -----
$('#btnSalir').onclick=async()=>{
  await api('api/logout.php',{});
  mostrar({logueado:false});
  pestana(true);
};

// ----- Consultar la sesión (nombre y si es administrador) -----
function refrescarSesion(){
  return api('api/yo.php').then(({json})=>mostrar(json.logueado?json:{logueado:false}));
}
refrescarSesion();
