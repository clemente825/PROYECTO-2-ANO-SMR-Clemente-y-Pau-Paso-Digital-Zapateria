// ===== Página a la que vuelve el cliente tras pagar en Stripe =====
// Pregunta a NUESTRO servidor si el pago está confirmado (él lo verifica con Stripe).
const $=s=>document.querySelector(s);
const eur=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});

(async()=>{
  const titulo=$('#titulo-resultado'),texto=$('#resultado');
  const sid=new URLSearchParams(location.search).get('session_id');
  if(!sid){titulo.textContent='Sin pago que comprobar';texto.textContent='No se ha indicado ningún pago.';return}

  let status=0,json={};
  try{
    const r=await fetch('api/confirmar_pago.php',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({session_id:sid}),
      credentials:'same-origin'
    });
    status=r.status;
    try{json=await r.json()}catch(e){}
  }catch(e){
    titulo.textContent='No hay conexión';
    texto.textContent='No hemos podido comprobar el pago. Recarga la página en unos segundos.';
    return;
  }

  if(status===200&&json.estado==='pagado'){
    try{localStorage.removeItem('cart')}catch(e){}   // el pedido ya está pagado: vaciar carrito
    titulo.textContent='¡Pago correcto!';
    texto.textContent='Tu pedido nº '+json.pedido_id+' por '+eur(json.total)+' está confirmado. Puedes verlo en Mi cuenta.';
  }else if(status===200&&json.estado==='pendiente'){
    titulo.textContent='Pago pendiente';
    texto.textContent=json.mensaje||'Stripe todavía no ha confirmado el pago. Recarga esta página en unos segundos.';
  }else if(status===401){
    titulo.textContent='Inicia sesión';
    texto.textContent='Tu sesión ha caducado. Inicia sesión en Mi cuenta para ver el estado de tu pedido.';
  }else{
    titulo.textContent='No se pudo confirmar el pago';
    texto.textContent=json.error||'Ha ocurrido un error. Si se te ha cobrado, contacta con la tienda indicando tu pedido.';
  }
})();
