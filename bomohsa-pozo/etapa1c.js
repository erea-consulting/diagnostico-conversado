/* BOMOHSA · Asesor Virtual · Etapa 1c (demostración)
   Precio según el cliente y aprobación de descuentos, equivalentes cuando falta existencia, varios usuarios
   por empresa con aprobación, modo asesor con cotizador sin voz y venta atribuida a su cartera, WhatsApp
   simulado, pedido sugerido, devoluciones y reclamos, instalación con técnico certificado, plantilla de
   solución y aviso de responsabilidad. Los datos vienen de datos1c.js y cartera.js. Todo es simulado. */
(function(){
  var K=window.BOMOHSA_CANAL&&window.BOMOHSA_CANAL.k, CR=window.BOMOHSA_CREDITO, D=window.BOMOHSA_DATOS; if(!K||!D) return;
  var L=K.L, esc=K.esc, toast=K.toast, $=K.$, r2=K.r2, fd=K.fd, tools=K.tools, P=K.P;
  function S(){return K.S();}
  function st(){return P.getSt();}
  function H(){return K.iso(K.hoy());}
  function mas(n){return K.iso(K.masDias(K.hoy(),n));}
  function pl(n,a,b){return n+' '+(n===1?a:b);}
  function sec(t){S().seq[t]=(S().seq[t]||0)+1;return ('000'+S().seq[t]).slice(-4);}
  function wa(c,tipo,texto){c.avisos=c.avisos||[];c.avisos.unshift({key:'c'+Date.now()+'-'+Math.floor(Math.random()*1e6),fecha:H(),tipo:tipo,folio:null,texto:texto,omitido:false,nota:''});}
  function clientes(){return S().clientes;}

  var css=document.createElement('style');css.textContent=[
    '.pctDet{font-size:12px;color:var(--mute);margin-top:6px}',
    '.sust{margin-top:6px;font-size:12px;color:var(--ink);background:#FFF3DC;border:1px solid #F4A833;border-radius:6px;padding:6px 8px}',
    '.sust button{margin-top:4px}',
    '.lnk{font-size:12px;color:var(--mute);text-decoration:underline;cursor:pointer;display:inline-block;margin-top:4px}',
    '.resp{font-size:13px;background:var(--soft);border-radius:8px;padding:8px 12px;margin:10px 0;color:var(--ink)}',
    '.resp ul{margin:4px 0 0 18px;padding:0}',
    '.tel{max-width:460px;margin:0 auto;background:#ECE5DD;border-radius:14px;padding:12px;max-height:60vh;overflow:auto}',
    '.tel .b{background:#fff;border-radius:10px;padding:7px 10px;margin:6px 40px 6px 0;font-size:14px;color:#111;box-shadow:0 1px 1px rgba(0,0,0,.1)}',
    '.tel .b small{display:block;color:#667;font-size:11px;margin-bottom:2px}',
    '.tel .b button{margin:6px 6px 0 0;font-size:13px}',
    '.chips{display:flex;gap:6px;flex-wrap:wrap;max-width:460px;margin:10px auto 0}',
    '.chips button{border-radius:16px;font-size:13px;background:#DCF8C6;border-color:#b6dfa0;color:#14452a}',
    '.rolSel{font:inherit;font-size:13px;padding:2px 4px;border:1px solid var(--line2);border-radius:5px;max-width:100%}',
    '.chk{list-style:none;margin:0;padding:0}.chk li{padding:4px 0;font-size:14px;border-bottom:1px solid var(--line)}',
    '.chk .si{color:#1E6B34;font-weight:bold}.chk .no{color:var(--neg);font-weight:bold}.chk .op{color:var(--mute)}',
    '.asAcc{display:flex;gap:4px;flex-wrap:nowrap}.asAcc button{padding:4px 8px;font-size:12px;white-space:nowrap}','.asTabla td:first-child{min-width:190px}','.cv.ancha .pn{max-width:1120px}',
    '.asTabla{max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:8px}'
  ].join('\n');document.head.appendChild(css);

  /* ================= 20 · Precio según el cliente y aprobación de descuentos ================= */
  function pctDe(c){var pr=D.PRECIO,p=pr.base,det=['Descuento general de '+pr.base+' %'];
    if(c&&c.granCliente){p=pr.granCliente;det=['Cliente con compras de L 1 M o más en doce meses: '+p+' %'];}
    var lista=st().lineas.filter(function(l){return l.tipo!=='servicio';}).reduce(function(a,l){return a+l.cantidad*l.precio_lista;},0);
    if(c&&lista>=pr.volumen.desdeLista){p+=pr.volumen.puntos;det.push('pedido de '+L(pr.volumen.desdeLista)+' o más de lista: +'+pr.volumen.puntos+' puntos');}
    var x=c&&c.descExtra;if(x&&x.hasta>=H()){p+=x.puntos;det.push('descuento adicional aprobado por '+x.aprobo+', vigente hasta el '+fd(x.hasta)+': +'+pl(x.puntos,'punto','puntos'));}
    return {pct:p,det:det};}
  var elPct=document.createElement('div');elPct.className='pctDet';elPct.id='pctDet';elPct.style.display='none';
  (function(){var t=$('accCanal');t.parentNode.insertBefore(elPct,t);})();
  function aplicaPct(){var c=K.cli(),s=st();if(!c){elPct.style.display='none';return false;}
    var r=pctDe(c),cambio=s.pct!==r.pct;if(cambio){s.pct=r.pct;P.repintar();K.guardaSesion();}
    elPct.innerHTML='Condición de precio de '+esc(c.empresa)+': <b>'+r.pct+' %</b> · '+esc(r.det.join(' · '))+' <span class="demo">Política de demo</span>';elPct.style.display=s.lineas.length?'block':'none';return cambio;}
  ['agregar_linea','agregar_lineas','quitar_linea','repetir_pedido','buscar_cliente','registrar_cliente'].forEach(function(k){var f=tools[k];if(!f)return;
    tools[k]=function(p){var r=f.apply(this,arguments),c=K.cli();if(!c)return r;var cambio=aplicaPct();
      if(k==='buscar_cliente'&&typeof r==='string'&&r.indexOf('Cliente encontrado')===0){var sg=sugerido(c),d=pctDe(c);
        r+=' Condición de precio de este cliente: '+d.det.join('; ')+'. La página ya la aplica: no la cambies ni ofrezcas otra.'+
          (sg?' Pedido sugerido según sus últimas '+sg.n+' compras: '+c.pedidos[0].lineas.map(function(l){return (sg.q[l.codigo]!=null?sg.q[l.codigo]:l.cantidad)+' '+(l.unidad||'')+' de '+l.descripcion;}).join(', ')+'. Puedes ofrecérselo y cargarlo con repetir_pedido y sus ajustes.':'');
        return r;}
      if(cambio&&typeof r==='string'){var i=r.indexOf('Productos: lista');if(i>=0)r=r.slice(0,i)+P.textoTot()+' Condición de precio del cliente, ya aplicada: '+pctDe(c).det.join('; ')+'.';}
      return r;};});

  /* ================= 8 · Pedido sugerido según el consumo ================= */
  function sugerido(c){if(!c||!c.pedidos||c.pedidos.length<3)return null;var ps=c.pedidos.slice(0,4),q={},n={};
    ps.forEach(function(p){p.lineas.forEach(function(l){q[l.codigo]=(q[l.codigo]||0)+l.cantidad;n[l.codigo]=(n[l.codigo]||0)+1;});});
    Object.keys(q).forEach(function(k){var m=q[k]/ps.length,u=(ps[0].lineas.filter(function(l){return l.codigo===k;})[0]||{}).unidad||'';q[k]=/pie/i.test(u)?Math.round(m/10)*10:Math.round(m);});
    return {q:q,n:ps.length};}

  /* ================= 21 · Equivalentes cuando falta existencia · 27 · Aviso de responsabilidad ================= */
  function faltantes(c){var suc=(c&&c.sucursal)||'CEDI San Pedro Sula';return st().lineas.filter(function(l){return l.tipo!=='servicio'&&K.stock(l.codigo,suc,l.unidad)<l.cantidad&&K.stock(l.codigo,'CEDI San Pedro Sula',l.unidad)<l.cantidad;});}
  function cambia(cod){var s=st(),l=s.lineas.filter(function(x){return x.codigo===cod;})[0],e=D.SUSTITUTOS[cod];if(!l||!e)return null;
    l.codigo=e.codigo;tools.agregar_linea({codigo:e.codigo,descripcion:e.descripcion,cantidad:l.cantidad,unidad:l.unidad,precio_lista:e.precio,tipo:l.tipo,motivo:'Equivalente por falta de existencias. '+e.nota});
    K.evento('sustituto',{de:cod,a:e.codigo});K.guardaSesion();return e;}
  function trasPaso1(c,repinta){var m=$('cvCompra');
    [].forEach.call(m.querySelectorAll('tr[data-cod]'),function(tr){var cod=tr.getAttribute('data-cod'),malo=tr.getAttribute('data-est')==='bad',td=tr.lastElementChild,e=D.SUSTITUTOS[cod],sim=S().faltantes&&S().faltantes[cod];
      if(malo){var l=st().lineas.filter(function(x){return x.codigo===cod;})[0],d=e&&l?r2(e.precio-l.precio_lista):0;
        var box=document.createElement('div');box.className='sust';
        box.innerHTML=e?'<b>Equivalente disponible:</b> '+esc(e.descripcion)+' · '+L(e.precio)+' de lista ('+(d>=0?'+ ':'− ')+L(Math.abs(d))+' por unidad). '+esc(e.nota)+'<br><button class="go" data-x="cam">Cambiar por el equivalente</button>':'Sin equivalente en el catálogo: su asesor lo consigue o le propone otra sucursal.';
        td.appendChild(box);if(e)box.querySelector('[data-x=cam]').onclick=function(){var r=cambia(cod);if(r){toast('Cambiado por el equivalente: '+r.descripcion+'. Un técnico valida el cambio antes de despachar.');repinta();}};}
      var a=document.createElement('span');a.className='lnk';a.textContent=sim?'Quitar el faltante simulado':'Simular faltante (demo)';td.appendChild(document.createElement('br'));td.appendChild(a);
      a.onclick=function(){S().faltantes=S().faltantes||{};if(sim)delete S().faltantes[cod];else S().faltantes[cod]=true;K.guarda();repinta();};});
    var acc=m.querySelector('.acc'),av=document.createElement('div');av.className='resp';
    av.innerHTML='<b>Antes de comprar.</b> '+esc(D.AVISO)+'<div style="margin-top:4px">BOMOHSA valida con un técnico, antes de despachar:</div><ul>'+D.VALIDA_TECNICO.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul><div class="mute" style="margin-top:4px">Texto de demostración [por revisar con Legal de BOMOHSA].</div>';
    acc.parentNode.insertBefore(av,acc);}

  /* ================= 10 · Varios usuarios por empresa ================= */
  function usuarios(c){return (D.USUARIOS[c.id]||[[c.contacto||'Titular','aprobador','Titular']]).map(function(u){return {n:u[0],rol:u[1],cargo:u[2]};});}
  function usuario(c){var us=usuarios(c),u=S().usuario;return (u&&u.c===c.id&&us.filter(function(x){return x.n===u.n;})[0])||us.filter(function(x){return x.rol==='aprobador';})[0]||us[0];}
  var ROL={aprobador:'aprueba y compra',comprador:'cotiza y pide',pagador:'paga'};
  function trasPaso3(c,tot,cerrar){var u=usuario(c);if(u.rol!=='comprador'||!(tot>D.UMBRAL_APROBACION))return;
    var ap=usuarios(c).filter(function(x){return x.rol==='aprobador';})[0],b=$('btnPagar');b.style.display='none';
    var n=document.createElement('button');n.className='go';n.textContent='Enviar a aprobación de '+ap.n;b.parentNode.appendChild(n);
    var t=document.createElement('p');t.className='mute';t.textContent='Usted entró como '+u.n+' ('+u.cargo+'). Los pedidos de más de '+L(D.UMBRAL_APROBACION)+' los aprueba '+ap.n+' antes de pagar.';b.parentNode.parentNode.insertBefore(t,b.parentNode);
    n.onclick=function(){c.aprobaciones=c.aprobaciones||[];var a={folio:'APR-'+sec('apr'),fecha:H(),solicitante:u.n,aprobador:ap.n,total:tot,pct:st().pct,lineas:JSON.parse(JSON.stringify(st().lineas)),estado:'pendiente'};
      c.aprobaciones.unshift(a);wa(c,'aprobacion','«'+ap.n+': '+u.n+' pide aprobar el pedido '+a.folio+' por '+L(tot)+'. Entre a Mi cuenta para aprobarlo.»');
      K.evento('aprobacion_solicitada',{total:tot});K.guarda();cerrar();toast('Pedido '+a.folio+' enviado a aprobación de '+ap.n+'. Le avisamos por WhatsApp (simulado).');};}

  /* ================= 15 · Devoluciones y reclamos ================= */
  var EST_CASO={recibido:['Recibido','wait'],en_revision:['En revisión','run'],resuelto:['Resuelto','ok']};
  function creaCaso(c,o){c.casos=c.casos||[];var k={folio:'CAS-'+sec('cas'),tipo:o.tipo,pedido:o.pedido||'',producto:o.producto||'',codigo:o.codigo||'',cantidad:o.cantidad||1,monto:o.monto||0,motivo:o.motivo||'',fecha:H(),estado:'recibido',resolucion:''};
    c.casos.unshift(k);wa(c,'caso','«Recibimos su '+(k.tipo==='devolucion'?'solicitud de devolución':'reclamo de garantía')+' '+k.folio+'. Servicio técnico la revisa y le respondemos en dos días hábiles.»');K.evento('caso',{tipo:k.tipo});K.guarda();return k;}
  function abrirCaso(c,p){var ls=p.lineas.filter(function(l){return l.tipo!=='servicio';});
    K.abre('cvDoc','<h3>Devolver o reclamar <span class="demo">Simulado</span></h3><div class="sub">Pedido '+esc(p.folio)+' del '+fd(p.fecha)+'</div>'+
      '<label class="fi">¿Qué necesita?<select id="csTipo"><option value="devolucion">Devolver un producto</option><option value="garantia">Reclamo de garantía (falla del equipo)</option></select></label>'+
      '<label class="fi">Producto<select id="csProd">'+ls.map(function(l,i){return '<option value="'+i+'">'+esc(l.descripcion)+' · '+l.cantidad+' '+esc(l.unidad||'')+'</option>';}).join('')+'</select></label>'+
      '<label class="fi">Cantidad<input type="number" id="csCant" min="1" value="1" style="max-width:120px"></label>'+
      '<label class="fi">Motivo<input id="csMot" placeholder="Por ejemplo: sobró del proyecto, llegó dañado, el motor dejó de arrancar"></label>'+
      '<p class="mute">La devolución genera una nota de crédito cuando Servicio técnico recibe y revisa el producto. El reclamo de garantía no promete reposición: la define la revisión.</p>'+
      '<div class="acc"><button class="go" id="csOk">Enviar</button><button id="csCan">Cancelar</button></div>');
    $('csCan').onclick=function(){K.cierra('cvDoc');};
    $('csOk').onclick=function(){var l=ls[+$('csProd').value],q=Math.max(1,Math.min(Number($('csCant').value)||1,l.cantidad)),mot=$('csMot').value.trim();if(!mot){toast('Escriba el motivo.');return;}
      var k=creaCaso(c,{tipo:$('csTipo').value,pedido:p.folio,producto:l.descripcion,codigo:l.codigo,cantidad:q,monto:r2(q*l.precio_lista*(1-(p.pct||25)/100)*1.15),motivo:mot});
      K.cierra('cvDoc');toast('Caso '+k.folio+' registrado.');K.setTab('casos');K.pintaCuenta();};}
  function avanzaCaso(c,k){if(k.estado==='recibido'){k.estado='en_revision';wa(c,'caso','«Su caso '+k.folio+' está en revisión de Servicio técnico.»');}
    else if(k.estado==='en_revision'){k.estado='resuelto';
      if(k.tipo==='devolucion'){var nc={folio:K.folio('nc'),fecha:H(),monto:k.monto,motivo:'Devolución de '+k.cantidad+' · '+k.producto+' (caso '+k.folio+')',factura:''};c.credito.notas=c.credito.notas||[];c.credito.notas.unshift(nc);k.resolucion='Nota de crédito '+nc.folio+' por '+L(nc.monto);
        wa(c,'caso','«Aprobamos su devolución '+k.folio+'. Emitimos la nota de crédito '+nc.folio+' por '+L(nc.monto)+', que se aplica a su próxima compra.»');}
      else{k.resolucion='Visita técnica agendada para el '+fd(K.iso(K.habiles(K.hoy(),2)));wa(c,'caso','«Su reclamo '+k.folio+' fue revisado: agendamos la visita de un técnico el '+fd(K.iso(K.habiles(K.hoy(),2)))+' para diagnosticar el equipo.»');}}
    K.guarda();}

  /* ================= Pestañas y agregados de «Mi cuenta» ================= */
  var EV={conversacion:'Conversó con el asesor virtual',ingreso:'Entró a Mi cuenta',verificacion:'Verificó su identidad',cliente_reconocido:'El asesor virtual lo reconoció',necesidad_confirmada:'Confirmó su necesidad',precotizacion:'Precotización cerrada',cotizacion_formal:'Cotización formal',cotizacion_asesor:'Cotización hecha por el asesor',compra_iniciada:'Abrió la compra',pedido:'Pedido',pago_confirmado:'Pago confirmado',recompra:'Recompra',lista_guardada:'Guardó una lista',lista_cotizada:'Cotizó una lista',tecnico_agendado:'Agendó un técnico',pago_factura:'Pagó facturas',pago_conciliado:'Transferencia conciliada',promesa:'Compromiso de pago',solicitud_cupo:'Solicitó cupo',estado_cuenta:'Vio su estado de cuenta',constancia_subida:'Subió su constancia',sustituto:'Aceptó un equivalente',aprobacion_solicitada:'Pidió aprobación de un pedido',aprobacion:'Aprobó un pedido',caso:'Abrió un caso',instalacion:'Agregó instalación con técnico',descuento_solicitado:'El asesor pidió un descuento adicional',descuento_aprobado:'Descuento adicional aprobado',whatsapp:'Abrió su WhatsApp'};
  function actividad(c,n){return S().eventos.filter(function(e){return e.c===c.id&&EV[e.t];}).slice(-(n||20)).reverse();}
  function hora(ts){var d=new Date(ts);return fd(K.iso(d))+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);}
  function tabs(c){var a=(c.aprobaciones||[]).filter(function(x){return x.estado==='pendiente';}).length,k=(c.casos||[]).filter(function(x){return x.estado!=='resuelto';}).length;
    return [['aprob','Por aprobar ('+a+')'],['casos','Casos ('+k+')'],['actividad','Actividad']];}
  function trasCuenta(c,ct,tab){aplicaPct();
    var f=document.querySelector('#cvCuenta .ficha'),u=usuario(c),us=usuarios(c);
    if(f&&!f.querySelector('.rolSel')){var d=document.createElement('div');d.innerHTML='<span>Usuario de la empresa</span><select class="rolSel">'+us.map(function(x,i){return '<option value="'+i+'"'+(x.n===u.n?' selected':'')+'>'+esc(x.n)+' · '+esc(x.cargo)+' ('+ROL[x.rol]+')</option>';}).join('')+'</select>';f.appendChild(d);
      d.querySelector('select').onchange=function(){var x=us[+this.value];S().usuario={c:c.id,n:x.n,rol:x.rol};K.guarda();toast('Ahora está como '+x.n+': '+ROL[x.rol]+'.');K.pintaCuenta();};}
    if(tab==='pedidos')[].forEach.call(ct.querySelectorAll('tbody tr'),function(tr,i){var p=c.pedidos[i];if(!p||p.estado!=='entregado')return;var b=document.createElement('button');b.textContent='Devolver o reclamar';b.onclick=function(){abrirCaso(c,p);};(tr.querySelector('.linea')||tr.lastElementChild).appendChild(b);});
    if(tab==='aprob'){var as=c.aprobaciones||[];
      ct.innerHTML='<p class="mute">Pedidos de más de '+L(D.UMBRAL_APROBACION)+' hechos por un comprador. Usted está como <b>'+esc(u.n)+'</b> ('+ROL[u.rol]+').</p>'+(as.length?'<table><thead><tr><th>Solicitud</th><th>Fecha</th><th>Pidió</th><th>Estado</th><th class="n">Total</th><th></th></tr></thead><tbody>'+as.map(function(a,i){var e={pendiente:['Por aprobar','wait'],aprobada:['Aprobada por '+a.aprobador,'ok'],rechazada:['Rechazada','bad'],comprada:['Comprada','ok']}[a.estado];
        return '<tr><td><b>'+esc(a.folio)+'</b><div class="mute">'+a.lineas.length+' productos</div></td><td>'+fd(a.fecha)+'</td><td>'+esc(a.solicitante)+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span></td><td class="n">'+L(a.total)+'</td><td><div class="linea">'+
          (a.estado==='pendiente'&&u.rol==='aprobador'?'<button class="go" data-1c="apr" data-i="'+i+'">Aprobar</button><button data-1c="rch" data-i="'+i+'">Rechazar</button>':'')+
          (a.estado==='aprobada'&&u.rol!=='comprador'?'<button class="go" data-1c="cmp" data-i="'+i+'">Comprar</button>':'')+
          (a.estado==='pendiente'&&u.rol!=='aprobador'?'<span class="mute">Espera a '+esc(a.aprobador)+'</span>':'')+'</div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">No hay pedidos por aprobar.</p>');}
    if(tab==='casos'){var cs=c.casos||[];
      ct.innerHTML=(cs.length?'<table><thead><tr><th>Caso</th><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Estado</th><th></th></tr></thead><tbody>'+cs.map(function(k,i){var e=EST_CASO[k.estado];
        return '<tr><td><b>'+esc(k.folio)+'</b><div class="mute">Pedido '+esc(k.pedido||'—')+'</div></td><td>'+fd(k.fecha)+'</td><td>'+(k.tipo==='devolucion'?'Devolución':'Reclamo de garantía')+'</td><td>'+k.cantidad+' · '+esc(k.producto)+'<div class="mute">'+esc(k.motivo)+'</div></td><td><span class="est '+e[1]+'">'+e[0]+'</span>'+(k.resolucion?'<div class="mute">'+esc(k.resolucion)+'</div>':'')+'</td><td>'+(k.estado!=='resuelto'?'<button data-1c="avc" data-i="'+i+'">Avanzar (demo)</button>':'')+'</td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin devoluciones ni reclamos. Se abren desde un pedido entregado, en «Pedidos».</p>');}
    if(tab==='actividad'){var ev=actividad(c,25);
      ct.innerHTML='<p class="mute">Lo que hizo cada usuario de la empresa y el asesor, en cualquier canal. Es el mismo historial que ve su asesor.</p>'+(ev.length?'<table><thead><tr><th>Cuándo</th><th>Qué</th><th>Quién</th></tr></thead><tbody>'+ev.map(function(e){return '<tr><td>'+hora(e.ts)+'</td><td>'+EV[e.t]+(e.x&&e.x.total?' · '+L(e.x.total):e.x&&e.x.monto?' · '+L(e.x.monto):'')+'</td><td>'+(e.a?'Asesor Luis Fernando Rivera':esc(e.u||usuario(c).n))+'</td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Todavía no hay actividad en esta demostración.</p>');}
    [].forEach.call(ct.querySelectorAll('button[data-1c]'),function(b){b.onclick=function(){var a=b.getAttribute('data-1c'),i=+b.getAttribute('data-i');
      if(a==='apr'){var x=c.aprobaciones[i];x.estado='aprobada';wa(c,'aprobacion','«'+x.solicitante+': '+x.aprobador+' aprobó el pedido '+x.folio+' por '+L(x.total)+'. Ya se puede comprar.»');K.evento('aprobacion',{total:x.total});K.guarda();toast('Pedido '+x.folio+' aprobado.');K.pintaCuenta();}
      if(a==='rch'){c.aprobaciones[i].estado='rechazada';K.guarda();K.pintaCuenta();}
      if(a==='cmp'){var y=c.aprobaciones[i];K.cargarLineas(y.lineas,y.pct);y.estado='comprada';K.guarda();K.cierra('cvCuenta');K.abrirCompra();}
      if(a==='avc'){avanzaCaso(c,c.casos[i]);K.pintaCuenta();}};});
  }

  /* ================= 16 · Instalación con técnico certificado · 17 y 19 · Plantilla de solución ================= */
  function abrirInstalacion(){var s=st();if(!s.lineas.length){toast('Primero arme una precotización.');return;}
    var c=K.cli(),t=P.totales(),base=r2(t.lista-t.desc),suc=c?c.sucursal:'',ts=D.TECNICOS.filter(function(x){return !x.sucursales.length||!suc||x.sucursales.indexOf(suc)>=0;});
    var fechas=[1,2,3].map(function(n){return K.iso(K.habiles(K.hoy(),n+2));});
    K.abre('cvDoc','<h3>Instalación con técnico certificado <span class="demo">Red y tarifas de demo</span></h3><div class="sub">Técnicos y perforadores certificados por BOMOHSA'+(suc?' que atienden '+esc(suc):'')+'. La tarifa se calcula sobre los productos con descuento ('+L(base)+').</div>'+
      '<div id="optTec">'+ts.map(function(x,i){var pr=Math.max(D.INSTALACION_MINIMA,r2(base*x.pct/100));return '<label class="opt'+(i===0?' sel':'')+'"><input type="radio" name="tec" value="'+x.id+'"'+(i===0?' checked':'')+'><div><b>'+esc(x.nombre)+'</b> · '+L(pr)+' <span class="mute">('+x.pct+' %)</span><div class="m">'+esc(x.nota)+'</div></div></label>';}).join('')+'</div>'+
      '<label class="fi">Fecha de instalación<select id="insF">'+fechas.map(function(f){return '<option value="'+f+'">'+fd(f)+'</option>';}).join('')+'</select></label>'+
      '<div class="acc"><button class="go" id="insOk">Agregar a la precotización</button><button id="insCan">Cancelar</button></div>');
    K.marcaOpciones('#cvDoc');$('insCan').onclick=function(){K.cierra('cvDoc');};
    $('insOk').onclick=function(){var id=document.querySelector('#optTec input:checked').value,x=D.TECNICOS.filter(function(z){return z.id===id;})[0],pr=Math.max(D.INSTALACION_MINIMA,r2(base*x.pct/100)),f=$('insF').value;
      tools.agregar_linea({codigo:'SRV-INST',descripcion:'Instalación con técnico certificado: '+x.nombre+' · '+fd(f),cantidad:1,unidad:'servicio',precio_lista:pr,tipo:'servicio',motivo:'Tarifa de demostración: '+x.pct+' % de los productos con descuento'});
      if(c){c.citas=c.citas||[];c.citas.push({fecha:f,franja:'Mañana (8:00 a 12:00)',motivo:'Instalación',equipo:x.nombre});}
      K.evento('instalacion',{monto:pr});K.guarda();K.guardaSesion();K.cierra('cvDoc');toast('Instalación agregada: '+L(pr)+', el '+fd(f)+'.');};}
  function revisarSolucion(){var s=st();if(!s.lineas.length){toast('Primero arme una precotización.');return;}
    var cods=s.lineas.map(function(l){return l.codigo;}),conMotor=s.lineas.some(function(l){return /con motor/i.test(l.descripcion);}),falta=0;
    function tiene(it){return cods.some(function(c){return it.pre.some(function(p){return c.indexOf(p)===0;});});}
    var h=D.PLANTILLA.grupos.map(function(g){return '<h4>'+g.tipo+'</h4><ul class="chk">'+g.items.map(function(it){var ok=tiene(it)||(it.opc==='bomba_con_motor'&&conMotor),obl=g.tipo==='Principal'||g.tipo==='Obligatorio';if(!ok&&obl)falta++;
      return '<li><span class="'+(ok?'si':obl?'no':'op')+'">'+(ok?'✓ Incluido':obl?'✗ Falta':'○ No incluido')+'</span> · '+esc(it.n)+'</li>';}).join('')+'</ul>';}).join('');
    K.abre('cvDoc','<h3>Solución completa <span class="demo">Plantilla de demo</span></h3><div class="sub">'+esc(D.PLANTILLA.familia)+': producto principal, complementos obligatorios, opcionales y servicios. La misma plantilla se repite en cada familia.</div>'+h+
      '<p class="'+(falta?'alerta':'mute')+'" style="margin-top:10px">'+(falta?'Faltan '+pl(falta,'elemento obligatorio','elementos obligatorios')+': pídaselos al asesor virtual o a su asesor antes de comprar.':'La solución tiene todo lo obligatorio.')+'</p><div class="acc"><button id="rsCer">Cerrar</button></div>');
    $('rsCer').onclick=function(){K.cierra('cvDoc');};return falta;}
  function catalogo(){var pr=D.PRECIO;
    K.abre('cvPanel','<h3 data-cat="1">Catálogo y reglas <span class="demo">Datos de demostración</span></h3><div class="sub">El conocimiento del canal vive en archivos de datos (<code>datos1c.js</code> y <code>cartera.js</code>), no en el código: se cambia sin programar. En producción viene del ERP y de Comercial.</div>'+
      '<h4>Precio según el cliente</h4><ul class="chk"><li>Descuento general: '+pr.base+' % sobre precio de lista</li><li>Clientes con compras de L 1 M o más en doce meses: '+pr.granCliente+' %</li><li>Pedido de '+L(pr.volumen.desdeLista)+' o más de lista: +'+pr.volumen.puntos+' puntos [supuesto]</li><li>Descuento adicional: hasta '+pr.extraMax+' puntos, lo pide el asesor y lo aprueba el gerente de sucursal; vale '+pr.vigenciaExtraDias+' días [supuesto]</li></ul>'+
      '<h4>Plantilla de solución · '+esc(D.PLANTILLA.familia)+'</h4><table><tbody>'+D.PLANTILLA.grupos.map(function(g){return '<tr><td><b>'+g.tipo+'</b></td><td>'+g.items.map(function(i){return esc(i.n);}).join(' · ')+'</td></tr>';}).join('')+'</tbody></table>'+
      '<h4>Equivalentes cuando falta existencia</h4><table><thead><tr><th>Si falta</th><th>Se ofrece</th><th>Diferencia</th></tr></thead><tbody>'+Object.keys(D.SUSTITUTOS).map(function(k){var e=D.SUSTITUTOS[k];return '<tr><td>'+esc(k)+'</td><td>'+esc(e.descripcion)+'<span class="cod">'+esc(e.codigo)+' · '+L(e.precio)+'</span></td><td>'+esc(e.nota)+'</td></tr>';}).join('')+'</tbody></table>'+
      '<h4>Red de técnicos certificados</h4><table><tbody>'+D.TECNICOS.map(function(x){return '<tr><td>'+esc(x.nombre)+'</td><td>'+(x.sucursales.length?esc(x.sucursales.join(', ')):'Todas las sucursales')+'</td><td>'+x.pct+' %</td></tr>';}).join('')+'</tbody></table>'+
      '<h4>Respuestas técnicas</h4><p class="mute">El asesor virtual responde con la guía de dimensionamiento y el catálogo de su base de conocimiento. Las curvas y fichas del fabricante quedan pendientes de cargar: no se inventan.</p>');}

  /* ================= 22 · WhatsApp simulado ================= */
  function alAgente(txt){try{var sr=document.querySelector('elevenlabs-convai').shadowRoot,ta=sr&&sr.querySelector('textarea');if(!ta)return false;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,txt);ta.dispatchEvent(new Event('input',{bubbles:true}));
      setTimeout(function(){var b=[].slice.call(sr.querySelectorAll('button')).filter(function(x){return (x.getAttribute('aria-label')||'')==='Enviar';})[0];if(b)b.click();},250);return true;}catch(e){return false;}}
  function abrirWa(){var c=K.cli();if(!c){toast('Identifíquese primero en «Mi cuenta».');K.abrirCuenta();return;}
    if(!K.verificado(c)){K.pintaCodigo(function(){K.cierra('cvCuenta');abrirWa();});return;}
    if(CR)CR.procesa(c);var h=H(),ms=[],sg=sugerido(c),acc=[];
    (c.avisos||[]).filter(function(a){return !a.omitido;}).slice(0,12).reverse().forEach(function(a){var f=a.folio&&c.credito.facturas.filter(function(x){return x.folio===a.folio&&!x.pagada;})[0];
      ms.push({f:a.fecha,t:a.texto,b:f?[['Pagar '+L(K.saldoF(f)),function(){K.cierra('cvDoc');CR.abrirPago(c,{folios:[f.folio]});}]]:[]});});
    (c.cotizaciones||[]).filter(function(q){return q.vigencia>=h;}).slice(0,2).forEach(function(q){ms.push({f:q.fecha,t:'«Su cotización '+q.folio+' por '+L(q.total)+' está lista. Vale hasta el '+fd(q.vigencia)+'.»',b:[['Ver',function(){K.verCotizacion(q);}],['Comprar',function(){K.cargarLineas(q.lineas,q.pct);K.cierra('cvDoc');K.abrirCompra();}]]});});
    c.pedidos.filter(function(p){return p.estado!=='entregado';}).slice(0,3).forEach(function(p){ms.push({f:p.fecha,t:'«Su pedido '+p.folio+' está: '+K.estadoPed(p)[0]+(p.estimada?'. Fecha estimada: '+fd(p.estimada):'')+'.»',b:[]});});
    if(sg)ms.push({f:h,t:'«Buen día. Suele comprar cada semana. Según sus últimas '+sg.n+' compras le sugerimos: '+c.pedidos[0].lineas.map(function(l){return (sg.q[l.codigo]!=null?sg.q[l.codigo]:l.cantidad)+' '+(l.unidad||'')+' de '+l.descripcion;}).join(', ')+'. ¿Le preparo su pedido?»',b:[['Sí, prepárelo',function(){K.cierra('cvDoc');K.editorRepetir(c.pedidos[0]);setTimeout(function(){var b=$('btnUsarSug');if(b)b.click();},50);}]]});
    ms.sort(function(a,b){return a.f<b.f?-1:a.f>b.f?1:0;});
    K.abre('cvDoc','<h3>WhatsApp de '+esc(c.empresa)+' <span class="demo">Simulado</span></h3><div class="sub">El mismo asesor virtual atiende por WhatsApp: avisa, cobra con enlace de pago, repite pedidos y responde. Aquí se ve la conversación tal como le llegaría al cliente.</div>'+
      '<div class="tel">'+(ms.length?ms.map(function(m,i){return '<div class="b"><small>BOMOHSA · '+fd(m.f)+'</small>'+esc(m.t)+(m.b.length?'<div>'+m.b.map(function(x,j){return '<button data-m="'+i+'" data-j="'+j+'">'+esc(x[0])+'</button>';}).join('')+'</div>':'')+'</div>';}).join(''):'<div class="b">Todavía no hay mensajes.</div>')+'</div>'+
      '<div class="chips">'+['¿Cuánto debo?','Quiero mi pedido de siempre','¿Dónde está mi pedido?'].map(function(x,i){return '<button data-q="'+i+'">'+x+'</button>';}).join('')+'</div><p class="mute" style="text-align:center">Las respuestas rápidas le escriben al asesor virtual de esta página.</p><div class="acc"><button id="waCer">Cerrar</button></div>');
    var tel=document.querySelector('#cvDoc .tel');tel.scrollTop=tel.scrollHeight;$('waCer').onclick=function(){K.cierra('cvDoc');};
    [].forEach.call(document.querySelectorAll('#cvDoc .tel button'),function(b){b.onclick=function(){ms[+b.getAttribute('data-m')].b[+b.getAttribute('data-j')][1]();};});
    [].forEach.call(document.querySelectorAll('#cvDoc .chips button'),function(b){b.onclick=function(){var ok=alAgente(b.textContent);K.cierra('cvDoc');toast(ok?'Mensaje enviado al asesor virtual.':'Abra la conversación con el asesor virtual (abajo a la derecha) y toque de nuevo.');};});
    K.evento('whatsapp');}

  /* ================= 11, 23 y 24 · Modo asesor ================= */
  function ventaDigital(c){return r2(c.pedidos.filter(function(p){return p.totales;}).reduce(function(a,p){return a+p.total;},0));}
  function entraComo(c){var x=S();x.sesionCliente=c.id;x.verif={id:c.id,ok:true};x.modoAsesor=true;x.usuario=null;K.guarda();K.pintaWa(null);
    var s=st();if(K.norm(s.cliente.empresa||'')!==K.norm(c.empresa)){P.reiniciar();s=st();}
    s.cliente.empresa=c.empresa;s.cliente.telefono=(c.telefonos||[])[0]||'';s.cliente.es_cliente='si';s.cliente.tipo_cliente=c.segmento;s.cliente.asesor=c.asesor+' (asesor regular)';s.asesor={regular:true,nombre:c.asesor};
    P.repintar();K.guardaSesion();K.pintaBotonCuenta();aplicaPct();}
  function cotizadorAsesor(c){entraComo(c);K.cierra('cvPanel');
    function f(id,et,v,t){return '<label class="fi" style="margin:0">'+et+'<input id="'+id+'" type="'+(t||'number')+'" value="'+v+'" style="width:110px"></label>';}
    K.abre('cvDoc','<h3>Cotizador del asesor <span class="demo">Sin voz</span></h3><div class="sub">'+esc(c.empresa)+' · el mismo cálculo y los mismos precios que usa el asesor virtual. La cotización queda en la cuenta del cliente.</div>'+
      '<div class="linea" style="align-items:flex-end;gap:10px">'+f('caCab','Cabezas',500)+'<label class="fi" style="margin:0">Ganado<select id="caTipo"><option value="lechera">Vacas lecheras</option><option value="carne">Ganado de carne</option></select></label>'+f('caAd','Ademe (pulg)',4)+f('caProf','Profundidad (m)',30)+f('caNiv','Nivel del agua (m)',27)+'</div>'+
      '<div class="linea" style="align-items:flex-end;gap:10px;margin-top:8px">'+f('caAlt','Altura del tanque (m)',10)+f('caDis','Distancia al tanque (m)',20)+'<label class="fi" style="margin:0">Energía<select id="caFas"><option value="3">Trifásica</option><option value="1">Monofásica</option></select></label>'+f('caVol','Voltaje',230)+f('caTab','Tablero al pozo (m)',10)+'</div>'+
      '<label style="display:flex;gap:6px;align-items:center;font-size:14px;margin-top:10px"><input type="checkbox" id="caSrv" checked> Incluir garantía extendida y plan de mantenimiento</label>'+
      '<div class="acc"><button class="go" id="caOk">Cotizar</button><button id="caCan">Cancelar</button></div>');
    $('caCan').onclick=function(){K.cierra('cvDoc');asesor();};
    $('caOk').onclick=function(){var n=function(id){return Number($(id).value)||0;},d={es_cliente:'si',mision:'instalacion_nueva',tipo_ganado:$('caTipo').value,cabezas:n('caCab'),ademe_pulg:n('caAd'),profundidad_m:n('caProf'),nivel_dinamico_m:n('caNiv'),altura_tanque_m:n('caAlt'),distancia_tanque_m:n('caDis'),fases:+$('caFas').value,voltaje:n('caVol'),distancia_tablero_m:n('caTab'),exonerado:K.exoVig(c),servicios:$('caSrv').checked,urgencia:''};
      var r=window.BOMOHSA_COT.calcular(d);if(r.deriva){toast('Este caso lo ve un especialista: '+r.deriva);return;}
      var nec={};Object.keys(r.nec).forEach(function(k){if(r.nec[k]!==''&&r.nec[k]!=null)nec[k]=r.nec[k];});nec.exoneracion_isv=d.exonerado?'si':'no';if(r.supuestos&&r.supuestos.length)nec.supuestos=r.supuestos.join('; ');
      st().lineas=[];tools.registrar_necesidad(nec);tools.agregar_lineas({lineas:r.lineas.concat(d.servicios?r.servicios:[])});
      tools.cerrar_precotizacion({siguiente_paso:'cotizacion_formal',forma_pago:'credito_30_dias_por_validar',pendientes_asesor:(r.pendientes||[]).join('; '),alertas:(r.notas||[]).join('; ')});
      var q=K.generarCotizacion(true);K.evento('cotizacion_asesor',{total:q?q.total:0});K.cierra('cvDoc');
      toast('Cotización '+(q?q.folio:'')+' lista en pantalla y en la cuenta de '+c.empresa+'. El cliente la ve en su WhatsApp y en Mi cuenta.');};}
  function pedirDescuento(c){var pr=D.PRECIO,pend=(c.descSolic||[]).filter(function(x){return x.estado==='pendiente';})[0];if(pend){toast('Ya hay una solicitud pendiente para este cliente.');return;}
    K.cierra('cvPanel');K.abre('cvDoc','<h3>Descuento adicional <span class="demo">Simulado</span></h3><div class="sub">'+esc(c.empresa)+' · condición actual: '+pctDe(c).pct+' %. Lo que sale de la política lo aprueba el gerente de sucursal.</div>'+
      '<label class="fi">Puntos adicionales (máximo '+pr.extraMax+')<input type="number" id="dsP" min="1" max="'+pr.extraMax+'" value="2" style="max-width:110px"></label><label class="fi">Motivo<input id="dsM" placeholder="Por ejemplo: proyecto de 3 pozos, iguala oferta de la competencia"></label>'+
      '<div class="acc"><button class="go" id="dsOk">Enviar al gerente</button><button id="dsCan">Cancelar</button></div>');
    $('dsCan').onclick=function(){K.cierra('cvDoc');asesor();};
    $('dsOk').onclick=function(){var p=Number($('dsP').value)||0,m=$('dsM').value.trim();if(p<1||p>pr.extraMax){toast('El asesor puede pedir de 1 a '+pr.extraMax+' puntos. Más que eso lo ve Gerencia General.');return;}if(!m){toast('Escriba el motivo.');return;}
      c.descSolic=c.descSolic||[];c.descSolic.unshift({folio:'DSC-'+sec('dsc'),puntos:p,motivo:m,fecha:H(),estado:'pendiente'});var e=S().sesionCliente;S().sesionCliente=c.id;K.evento('descuento_solicitado',{puntos:p});S().sesionCliente=e;K.guarda();K.cierra('cvDoc');asesor();toast('Solicitud enviada al gerente de sucursal.');};}
  function asesor(){var cs=clientes().filter(function(c){return c.asesor==='Luis Fernando Rivera';}),h=H(),vd=0,nq=0,np=0,sol=[];
    var filas=cs.map(function(c,i){var v=ventaDigital(c),q=(c.cotizaciones||[]).filter(function(x){return x.vigencia>=h;}).length,p=c.pedidos.filter(function(x){return x.estado!=='entregado';}).length,a=actividad(c,1)[0],ven=K.vencidas(c).reduce(function(s,f){return s+K.saldoF(f);},0);vd+=v;nq+=q;np+=p;
      (c.descSolic||[]).forEach(function(x,j){if(x.estado==='pendiente')sol.push([c,x,i,j]);});
      return '<tr><td><b>'+esc(c.empresa)+'</b><div class="mute">'+esc(c.segmento)+' · '+pctDe(c).pct+' %</div></td><td>'+(a?EV[a.t]+'<div class="mute">'+hora(a.ts)+'</div>':'<span class="mute">Sin actividad en el canal</span>')+'</td><td class="n">'+q+'</td><td class="n">'+p+'</td><td class="n">'+(ven?'<b style="color:var(--neg)">'+L(r2(ven))+'</b>':'—')+'</td><td class="n">'+(v?L(v):'—')+'</td><td><div class="asAcc"><button class="go" data-as="cot" data-i="'+i+'">Cotizar</button><button data-as="cta" data-i="'+i+'">Su cuenta</button><button data-as="dsc" data-i="'+i+'">Descuento</button></div></td></tr>';}).join('');
    $('cvPanel').classList.add('ancha');K.abre('cvPanel','<h3 data-asesor="1">Modo asesor · Luis Fernando Rivera <span class="demo">Vista del asesor · datos ficticios</span></h3><div class="sub">El asesor usa el mismo cotizador y ve lo mismo que el cliente hizo por voz, en la web o por WhatsApp. La venta digital de sus clientes suma a su cartera.</div>'+
      '<div class="kpi"><div><b>'+cs.length+'</b><span>Clientes en cartera</span></div><div><b>'+nq+'</b><span>Cotizaciones vigentes</span></div><div><b>'+np+'</b><span>Pedidos en curso</span></div><div><b>'+L(r2(vd))+'</b><span>Venta digital atribuida a su cartera</span></div></div>'+
      '<h4>Cartera</h4><div class="asTabla"><table><thead><tr><th>Cliente</th><th>Última actividad</th><th class="n">Cotiz.</th><th class="n">Pedidos</th><th class="n">Vencido</th><th class="n">Venta digital</th><th></th></tr></thead><tbody>'+filas+'</tbody></table></div>'+
      '<h4>Descuentos fuera de política · vista del gerente de sucursal</h4>'+(sol.length?'<table><tbody>'+sol.map(function(x){return '<tr><td>'+esc(x[0].empresa)+'</td><td>'+esc(x[1].folio)+' · +'+pl(x[1].puntos,'punto','puntos')+'<div class="mute">'+esc(x[1].motivo)+'</div></td><td><div class="linea"><button class="go" data-as="dok" data-i="'+x[2]+'" data-j="'+x[3]+'">Aprobar</button><button data-as="dno" data-i="'+x[2]+'" data-j="'+x[3]+'">Rechazar</button></div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin solicitudes pendientes.</p>')+
      '<p class="tyc">Atribuir la venta digital a la cartera del asesor es una de las decisiones que debe tomar BOMOHSA; aquí se muestra cómo se vería.</p>');
    [].forEach.call($('cvPanel').querySelectorAll('button[data-as]'),function(b){b.onclick=function(){var a=b.getAttribute('data-as'),c=cs[+b.getAttribute('data-i')],j=+b.getAttribute('data-j');
      if(a==='cot')cotizadorAsesor(c);
      if(a==='cta'){entraComo(c);K.cierra('cvPanel');K.setTab('actividad');K.pintaCuenta();}
      if(a==='dsc')pedirDescuento(c);
      if(a==='dok'){var x=c.descSolic[j];x.estado='aprobada';c.descExtra={puntos:x.puntos,hasta:mas(D.PRECIO.vigenciaExtraDias),aprobo:'el gerente de sucursal'};wa(c,'precio','«Buenas noticias: su asesor le consiguió '+pl(x.puntos,'punto','puntos')+' adicionales de descuento, válidos hasta el '+fd(c.descExtra.hasta)+'.»');var e=S().sesionCliente;S().sesionCliente=c.id;K.evento('descuento_aprobado',{puntos:x.puntos});S().sesionCliente=e;K.guarda();aplicaPct();asesor();toast('Descuento aprobado para '+c.empresa+'.');}
      if(a==='dno'){c.descSolic[j].estado='rechazada';K.guarda();asesor();}};});}

  /* ================= Botones y enlaces ================= */
  var bb=document.querySelector('#accCanal .b');
  [['btnInst','Agregar instalación con técnico',abrirInstalacion],['btnRevSol','Revisar solución completa',revisarSolucion]].forEach(function(x){var b=document.createElement('button');b.id=x[0];b.textContent=x[1];b.onclick=x[2];bb.appendChild(b);});
  var hb=document.querySelector('.hdr .btns'),bw=document.createElement('button');bw.className='ayuda cuentaBtn';bw.id='btnWa';bw.textContent='WhatsApp';bw.onclick=abrirWa;hb.insertBefore(bw,hb.firstChild);
  var ban=document.querySelector('.banner .wrap')||document.querySelector('.banner');
  if(ban)[[' · Modo asesor',asesor],[' · Catálogo y reglas',catalogo]].forEach(function(x){var a=document.createElement('a');a.href='#';a.textContent=x[0];a.onclick=function(e){e.preventDefault();x[1]();};ban.appendChild(a);});

  /* ================= Herramientas del agente ================= */
  var fIni=tools.iniciar_compra;
  tools.iniciar_compra=function(){var r=fIni.apply(this,arguments),c=K.cli(),fs=c?faltantes(c):[];
    if(typeof r==='string'&&fs.length)r+=' Atención: no hay existencia de '+fs.map(function(l){var e=D.SUSTITUTOS[l.codigo];return l.descripcion+(e?' (equivalente disponible: '+e.descripcion+'. '+e.nota+')':' (sin equivalente en catálogo)');}).join('; ')+'. Díselo y, si acepta el equivalente, llama a proponer_sustituto con aplicar verdadero.';
    return r;};
  tools.proponer_sustituto=function(p){p=p||{};var c=K.cli(),s=st();if(!s.lineas.length)return 'No hay líneas en la precotización.';
    var cod=String(p.codigo||''),l=cod?s.lineas.filter(function(x){return x.codigo===cod;})[0]:(faltantes(c)[0]||null);
    if(!l)return cod?'Ese producto no está en la precotización.':'No falta existencia de ningún producto de la precotización.';
    var e=D.SUSTITUTOS[l.codigo];if(!e)return 'No hay equivalente en el catálogo para '+l.descripcion+'. Dile que su asesor lo consigue o que puede retirar en otra sucursal. No inventes un equivalente.';
    var dif=r2(e.precio-l.precio_lista),ap=p.aplicar===true||p.aplicar==='true';
    if(!ap)return 'Equivalente para '+l.descripcion+': '+e.descripcion+', '+L(e.precio)+' de lista ('+(dif>=0?'cuesta '+L(dif)+' más':'cuesta '+L(-dif)+' menos')+' por unidad). '+e.nota+' Explícale la diferencia en una frase y pregúntale si lo cambia. Un técnico valida el cambio antes de despachar.';
    cambia(l.codigo);K.repintaCompra();return 'Cambiado por el equivalente: '+e.descripcion+'. '+P.textoTot()+' Dile el nuevo total y que un técnico valida el cambio antes de despachar.';};
  tools.registrar_caso=function(p){p=p||{};var c=K.cli();if(!c)return 'No hay un cliente identificado. Usa primero buscar_cliente.';
    var ped=p.folio?c.pedidos.filter(function(x){return x.folio===p.folio;})[0]:c.pedidos.filter(function(x){return x.estado==='entregado';})[0]||c.pedidos[0];if(!ped)return 'El cliente no tiene pedidos para abrir un caso.';
    var q=K.norm(p.producto||''),l=ped.lineas.filter(function(x){return q&&K.norm(x.descripcion).indexOf(q)>=0;})[0]||ped.lineas.filter(function(x){return x.tipo!=='servicio';})[0];
    var tipo=/devol/i.test(p.tipo||'')?'devolucion':'garantia',cant=Math.max(1,Math.min(Number(p.cantidad)||1,l.cantidad));
    var k=creaCaso(c,{tipo:tipo,pedido:ped.folio,producto:l.descripcion,codigo:l.codigo,cantidad:cant,monto:r2(cant*l.precio_lista*(1-(ped.pct||25)/100)*1.15),motivo:p.motivo||''});
    return 'Caso '+k.folio+' registrado: '+(tipo==='devolucion'?'devolución':'reclamo de garantía')+' de '+cant+' · '+l.descripcion+', del pedido '+ped.folio+'. Dile el número de caso y que Servicio técnico lo revisa y responde en dos días hábiles. No prometas reembolso, reposición ni nota de crédito: lo define la revisión.';};

  aplicaPct();
  // Sin cliente identificado, la precotización vuelve al descuento general
  setInterval(function(){var c=K.cli();if(c)return;elPct.style.display='none';if(st().pct!==D.PRECIO.base){st().pct=D.PRECIO.base;P.repintar();}},1200);
  window.BOMOHSA_1C={tabs:tabs,trasCuenta:trasCuenta,trasPaso1:trasPaso1,trasPaso3:trasPaso3,sugerido:sugerido,asesor:asesor,catalogo:catalogo,abrirWa:abrirWa,pctDe:pctDe,aplicaPct:aplicaPct,revisarSolucion:revisarSolucion,abrirInstalacion:abrirInstalacion};
})();
