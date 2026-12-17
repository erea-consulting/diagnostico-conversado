/* BOMOHSA · Asesor Virtual · Capa de canal (demostración)
   Simula lo que en producción vendría del ERP, la pasarela de pago y la facturación:
   cuenta de cliente, cotización formal con folio, existencias y reserva, entrega, pago,
   factura sin valor fiscal, seguimiento del pedido, crédito, recompra, listas, garantía y técnico.
   La cartera ficticia y la política de crédito viven en cartera.js; la autogestión de la cuenta, en credito.js.
   Todo se guarda solo en este navegador (localStorage). Ningún dato sale de la página. */
(function(){
  var P = window.BOMOHSA_PAGE; if(!P) return;
  var L = P.L, esc = P.esc, toast = P.toast, tools = P.tools;
  var ISV = 0.15;
  var KEY = 'bomohsa_canal_v2', KSES = 'bomohsa_sesion_v1';

  /* ---------- Utilidades ---------- */
  function r2(n){return Math.round(n*100)/100;}
  function hoy(){return new Date(Date.now()+((S&&S.offset)||0)*864e5);}  // el reloj del demo se puede adelantar
  function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}  // fecha local, no UTC
  function masDias(d,n){var x=new Date(d.getTime());x.setDate(x.getDate()+n);return x;}
  function habiles(d,n){var x=new Date(d.getTime());while(n>0){x.setDate(x.getDate()+1);var w=x.getDay();if(w!==0&&w!==6)n--;}return x;}
  var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  function fd(s){if(!s)return '—';var d=(s instanceof Date)?s:new Date(s+'T12:00:00');return ('0'+d.getDate()).slice(-2)+'-'+MES[d.getMonth()]+'-'+d.getFullYear();}
  function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');}
  function dig(s){return String(s||'').replace(/\D/g,'');}
  function hash(s){var h=0;s=String(s);for(var i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))|0;}return Math.abs(h);}
  function $(id){return document.getElementById(id);}
  function lsGet(k){try{var v=localStorage.getItem(k);return v?JSON.parse(v):null;}catch(e){return null;}}
  function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function lsDel(k){try{localStorage.removeItem(k);}catch(e){}}

  /* ---------- Catálogo mínimo para el historial de demostración (precios de lista del catálogo de pozo) ---------- */
  var CAT={
    '306030100060':{d:'Cable sumergible plano 12 AWG 3+1',p:58.56,u:'pies'},
    '703115100075':{d:'Kit de empalme sumergible #10-14',p:308.17,u:'unidad'},
    '104030100060':{d:'Tubo PVC 2" x 20 pies',p:407.47,u:'tramos'},
    '104080200350':{d:'Tubo UPVC 2" x 10 pies (columna)',p:656.86,u:'tramos'},
    '101030500030':{d:'Válvula check 2"',p:1600.00,u:'unidad'},
    '703110100100':{d:'Switch flotador para tanque',p:338.00,u:'unidad'},
    '302020000120':{d:'Pararrayos trifásico',p:11502.51,u:'unidad'},
    '302030100131':{d:'Protector de voltaje trifásico',p:12705.24,u:'unidad'}
  };
  function linea(c,q,tipo){var x=CAT[c];return {codigo:c,descripcion:x.d,cantidad:q,unidad:x.u,precio_lista:x.p,tipo:tipo||'complemento'};}

  /* ---------- Datos de demostración (ficticios): vienen de cartera.js ---------- */
  var CARTERA=window.BOMOHSA_CARTERA, POL=CARTERA.POLITICA;
  function semilla(){var b=CARTERA.construir({hoy:function(){return new Date();},iso:iso,masDias:masDias,habiles:habiles,r2:r2,linea:linea,ISV:ISV});
    return {v:3,dia:iso(new Date()),offset:0,seq:b.seq,clientes:b.clientes,reservas:{},eventos:[],sesionCliente:null,verif:null};}
  var S=lsGet(KEY); if(!S||S.v!==3){S=semilla();lsSet(KEY,S);}
  // Los datos de demostración no envejecen: si pasaron días desde la última visita, todas las fechas se corren igual
  (function(){var real=iso(new Date());if(S.dia&&S.dia!==real){var n=Math.round((new Date(real+'T12:00:00')-new Date(S.dia+'T12:00:00'))/864e5);
    (function corre(o){if(!o||typeof o!=='object')return;Object.keys(o).forEach(function(k){var v=o[k];if(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v))o[k]=iso(masDias(new Date(v+'T12:00:00'),n));else if(v&&typeof v==='object')corre(v);});})(S);
    S.dia=real;lsSet(KEY,S);}})();
  function guarda(){lsSet(KEY,S);}
  function folio(tipo){S.seq[tipo]=(S.seq[tipo]||0)+1;var n=('000'+S.seq[tipo]).slice(-4);var d=hoy();var ym=String(d.getFullYear()).slice(-2)+('0'+(d.getMonth()+1)).slice(-2);
    return {cot:'COT-',ped:'PED-',fac:'FAC-DEMO-',rec:'REC-DEMO-',sol:'SOL-DEMO-',nc:'NC-DEMO-'}[tipo]+((tipo==='cot'||tipo==='ped')?ym+'-':'')+n;}
  function evento(tipo,extra){S.eventos.push({t:tipo,ts:Date.now(),x:extra||null,c:S.sesionCliente||null,u:(S.usuario&&S.usuario.c===S.sesionCliente)?S.usuario.n:null,a:!!S.modoAsesor});guarda();}
  function cli(){return S.sesionCliente?S.clientes.filter(function(c){return c.id===S.sesionCliente;})[0]:null;}
  function buscar(q){q=q||{};var r=dig(q.rtn),t=dig(q.telefono),e=norm(q.empresa);
    return S.clientes.filter(function(c){
      if(r&&r.length>=8&&dig(c.rtn)===r) return true;
      if(t&&t.length>=8&&c.telefonos.some(function(x){return x===t.slice(-8);})) return true;
      if(e&&e.length>3&&(norm(c.empresa)===e||c.alias.some(function(a){return norm(a)===e;}))) return true;
      return false;})[0]||null;}
  function saldoF(f){return f.pagada?0:(f.saldo!=null?f.saldo:f.monto);}
  function creditoUsado(c){return r2(c.credito.facturas.reduce(function(a,f){return a+saldoF(f);},0));}
  function creditoDisp(c){return r2(c.credito.limite-creditoUsado(c));}
  function vencidas(c){var h=iso(hoy());return c.credito.facturas.filter(function(f){return !f.pagada&&f.vence<h;});}
  function exoVig(c){var e=c&&c.exoneracion;return !!(e&&e.vence&&e.vence>=iso(hoy()));}
  function exoVencida(c){var e=c&&c.exoneracion;return !!(e&&e.vence&&e.vence<iso(hoy()));}
  /* Verificación de identidad: sin ella no se muestran ni se dicen saldos, cupo ni facturas */
  function verificado(c){return !!(c&&S.verif&&S.verif.ok&&S.verif.id===c.id);}
  function enviaCodigo(c){S.verif={id:c.id,codigo:String(1000+Math.floor(Math.random()*9000)),intentos:0,ok:false};guarda();pintaWa(c);return (c.telefonos[0]||'').slice(-4);}
  function validaCodigo(c,cod){var v=S.verif;if(!v||v.id!==c.id||!v.codigo)return 'sin_codigo';if(v.intentos>=POL.intentosCodigo)return 'bloqueado';
    if(dig(cod)===v.codigo){S.verif={id:c.id,ok:true};guarda();pintaWa(null);evento('verificacion');return 'ok';}
    v.intentos++;guarda();return v.intentos>=POL.intentosCodigo?'bloqueado':'mal';}
  function olvidaCliente(){S.sesionCliente=null;S.verif=null;S.modoAsesor=false;S.usuario=null;guarda();pintaWa(null);pintaBotonCuenta();}

  /* ---------- Existencias simuladas y reserva ---------- */
  var SUC=[{n:'CEDI San Pedro Sula',d:0},{n:'Tegucigalpa',d:2},{n:'Comayagua',d:1},{n:'La Ceiba',d:2},{n:'Santa Rosa de Copán',d:2},{n:'Choluteca',d:3}];
  function stock(cod,suc,u){if(/^SRV/.test(cod)) return Infinity;if(S.faltantes&&S.faltantes[cod])return 0;
    var base=hash(cod+'|'+suc)%9, gr=/^6002|^5010/.test(cod), pies=/pie/i.test(u||(CAT[cod]&&CAT[cod].u)||'');
    var q=suc==='CEDI San Pedro Sula'?(gr?4+base%4:(pies?3000:40+base*5)):(gr?base%3:(pies?(base%3)*250:base*2));
    return Math.max(0,q-(S.reservas[cod+'|'+suc]||0));}
  var ZONAS=[{id:'urbana',n:'Zona urbana de la sucursal',c:350,d:1},{id:'rural',n:'Zona rural hasta 50 km',c:900,d:2},{id:'lejana',n:'Zona rural a más de 50 km',c:1800,d:3}];

  /* ---------- Estilos ---------- */
  var css=document.createElement('style');css.textContent=[
  '.cuentaBtn{font-size:13px;color:#fff;border-color:rgba(255,255,255,.6);background:transparent}',
  '.cuentaBtn:hover{background:#fff;color:var(--field)}',
  '.cv{position:fixed;inset:0;background:rgba(20,40,57,.55);display:none;z-index:70;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto}',
  '.cv .pn{background:#fff;border-radius:12px;width:100%;max-width:880px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:18px 22px 22px;position:relative}',
  '.cv h3{margin:0 0 4px;color:var(--field);font-size:18px}',
  '.cv .sub{color:var(--mute);font-size:13px;margin-bottom:12px}',
  '.cv .x{position:absolute;right:12px;top:10px;border:0;font-size:22px;color:var(--mute);background:transparent;cursor:pointer}',
  '.cv .x:hover{color:var(--field);background:transparent}',
  '.demo{display:inline-block;background:#FFF3DC;color:#8A5A00;border:1px solid #F4A833;border-radius:10px;font-size:11px;font-weight:bold;padding:1px 8px;letter-spacing:.03em;text-transform:uppercase}',
  '.tabs{display:flex;gap:4px;border-bottom:2px solid var(--line);margin:12px 0 12px;flex-wrap:wrap}',
  '.tabs button{border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:var(--mute);font-size:14px;padding:8px 10px;margin-bottom:-2px}',
  '.tabs button.on{color:var(--field);border-bottom-color:var(--field);font-weight:bold}',
  '.tabs button:hover{color:var(--field);background:var(--soft)}',
  '.cv table{font-size:13px}',
  '.cv .acc{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
  '.cv .acc button,.accCanal button{transition:background .15s,color .15s}',
  '.cv .acc button:hover,.accCanal button:hover,.cv td button:hover,.lst button:hover{background:var(--field);color:#fff;border-color:var(--field)}',
  'button.go{background:#F39200;border-color:#F39200;color:#fff;font-weight:bold}',
  'button.go:hover{background:#D97F00!important;border-color:#D97F00!important;color:#fff}',
  'button.go:disabled{background:#f5c58a;border-color:#f5c58a}',
  '.accCanal{display:none;margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:8px;background:#fbfcfd}',
  '.accCanal .t{font-weight:bold;color:var(--ink);margin-bottom:8px;font-size:14px}',
  '.accCanal .b{display:flex;gap:8px;flex-wrap:wrap}',
  '.ficha{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 14px;background:var(--soft);border-radius:8px;padding:10px 12px;font-size:13px;color:var(--ink)}',
  '.ficha span{display:block;color:var(--mute);font-size:12px}',
  '.est{display:inline-block;border-radius:10px;padding:1px 8px;font-size:12px;font-weight:bold}',
  '.est.ok{background:#E9F6EC;color:#1E6B34}.est.wait{background:#FFF3DC;color:#8A5A00}.est.run{background:var(--soft);color:var(--field)}.est.bad{background:#FDEDE8;color:var(--neg)}',
  '.linea{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 2px}',
  '.paso{display:flex;gap:6px;margin:4px 0 14px;flex-wrap:wrap}',
  '.paso span{flex:1;min-width:120px;text-align:center;font-size:12px;padding:6px;border-radius:6px;background:#f1f4f6;color:var(--mute)}',
  '.paso span.on{background:var(--field);color:#fff;font-weight:bold}.paso span.ok{background:var(--soft);color:var(--field)}',
  '.opt{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:flex-start;cursor:pointer}',
  '.opt.sel{border:2px solid var(--field);background:var(--soft)}',
  '.opt input{margin-top:3px}',
  '.opt b{color:var(--ink)}.opt .m{color:var(--mute);font-size:13px}',
  '.cv .fi{display:flex;flex-direction:column;gap:3px;font-size:13px;color:var(--mute);margin-bottom:8px}',
  '.cv .fi input,.cv .fi select{font:inherit;font-size:14px;color:var(--ink);border:1px solid var(--line2);border-radius:5px;padding:6px 8px}',
  '.wa{background:#E7F7EE;border:1px solid #b9e4c9;border-radius:10px;padding:10px 12px;font-size:14px;color:#14452a;margin-bottom:10px}',
  '.wa b{color:#0d6b3a}',
  '.tl{display:flex;gap:4px;margin:6px 0}.tl i{flex:1;height:6px;border-radius:3px;background:#e3e8ec}.tl i.on{background:var(--field)}',
  '.doc{border:1px solid var(--line2);border-radius:8px;padding:18px;position:relative;overflow:hidden;background:#fff}',
  '.doc .wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font-size:46px;font-weight:bold;color:rgba(180,84,58,.13);transform:rotate(-18deg);text-align:center;line-height:1.1}',
  '.doc .cab{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:2px solid var(--field);padding-bottom:8px;margin-bottom:10px}',
  '.doc .cab img{height:34px}',
  '.doc .totd{display:grid;grid-template-columns:1fr auto;gap:2px 16px;max-width:380px;margin-left:auto;margin-top:8px;font-size:14px}',
  '.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}',
  '.kpi div{background:var(--soft);border-radius:8px;padding:10px;text-align:center}.kpi b{display:block;font-size:22px;color:var(--field)}.kpi span{font-size:12px;color:var(--mute)}',
  '.funnel div{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:13px}.funnel i{display:block;height:16px;background:var(--field);border-radius:3px}',
  '.restaura{background:#E9F6EC;color:#1E6B34;border:1px solid #b9e4c9;border-radius:8px;padding:8px 12px;font-size:14px;margin:0 0 12px;display:none;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
  '.lst{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:8px}',
  '.mute{color:var(--mute);font-size:13px}',
  '.waSim{position:fixed;left:16px;bottom:16px;z-index:90;max-width:300px;background:#E7F7EE;border:1px solid #b9e4c9;border-radius:12px;padding:10px 30px 10px 14px;font-size:14px;color:#14452a;box-shadow:0 6px 20px rgba(0,0,0,.25);display:none}',
  '.waSim .x{position:absolute;right:6px;top:2px;border:0;background:transparent;font-size:18px;color:#14452a;cursor:pointer;padding:2px 6px}',
  '.waSim .cod4{font-size:20px;letter-spacing:.15em}',
  '.tyc{font-size:12px;color:var(--mute);line-height:1.4;margin-top:8px}',
  '@media print{body.imprimeDoc *{visibility:hidden}body.imprimeDoc #cvDoc,body.imprimeDoc #cvDoc *{visibility:visible}body.imprimeDoc #cvDoc{position:absolute;inset:0;background:#fff;display:block}body.imprimeDoc #cvDoc .x,body.imprimeDoc #cvDoc .acc{display:none}}'
  ].join('\n');document.head.appendChild(css);

  /* ---------- Contenedores ---------- */
  function capa(id){var d=document.createElement('div');d.className='cv';d.id=id;d.innerHTML='<div class="pn"><button class="x" title="Cerrar">×</button><div class="ct"></div></div>';
    document.body.appendChild(d);d.querySelector('.x').onclick=function(){cierra(id);};d.addEventListener('click',function(e){if(e.target===d)cierra(id);});return d;}
  function abre(id,html){var d=$(id);d.querySelector('.ct').innerHTML=html;d.style.display='flex';d.scrollTop=0;return d;}
  function cierra(id){$(id).style.display='none';document.body.classList.remove('imprimeDoc');}
  capa('cvCuenta');capa('cvCompra');capa('cvDoc');capa('cvPanel');
  function imprime(){document.body.classList.add('imprimeDoc');window.print();setTimeout(function(){document.body.classList.remove('imprimeDoc');},500);}
  // Mensaje de WhatsApp simulado con el código de verificación
  var wa=document.createElement('div');wa.id='waSim';wa.className='waSim';document.body.appendChild(wa);
  function pintaWa(c){var v=S.verif;if(!c||!v||v.ok||!v.codigo){wa.style.display='none';return;}
    wa.innerHTML='<button class="x" title="Cerrar">×</button><b>💬 WhatsApp (simulado)</b><div class="mute">Al número registrado ••••'+esc((c.telefonos[0]||'').slice(-4))+'</div><div>«Su código de verificación de BOMOHSA es <b class="cod4">'+v.codigo+'</b>. No lo comparta con nadie.»</div>';
    wa.style.display='block';wa.querySelector('.x').onclick=function(){wa.style.display='none';};}

  // Botón «Mi cuenta» en el encabezado
  var hb=document.querySelector('.hdr .btns');
  var bCuenta=document.createElement('button');bCuenta.className='ayuda cuentaBtn';bCuenta.id='btnCuenta';bCuenta.textContent='Mi cuenta';
  hb.insertBefore(bCuenta,hb.firstChild);bCuenta.onclick=function(){abrirCuenta();};
  function pintaBotonCuenta(){var c=cli();bCuenta.textContent=c?('Mi cuenta · '+c.empresa):'Mi cuenta';}

  // Barra de acciones del canal bajo la precotización
  var est=$('estado');var acc=document.createElement('div');acc.className='accCanal';acc.id='accCanal';
  acc.innerHTML='<div class="t">¿Cómo quiere seguir? <span class="demo">Demostración</span></div><div class="b">'+
    '<button class="go" id="btnComprar">Comprar ahora</button><button id="btnCotFormal">Generar cotización formal</button><button id="btnGuardarLista">Guardar como lista</button></div>'+
    '<div class="tyc">Compra simulada: no se cobra, no se reserva stock real y no se emite factura con valor fiscal.</div>';
  est.parentNode.insertBefore(acc,est.nextSibling);
  function pintaAcc(){acc.style.display=P.getSt().lineas.length?'block':'none';}

  // Aviso de sesión recuperada
  var main=document.querySelector('main');var rest=document.createElement('div');rest.className='restaura';rest.id='restaura';
  rest.innerHTML='<span>Recuperamos su cotización en curso, guardada en este navegador.</span><button id="btnEmpezar">Empezar de nuevo</button>';
  main.parentNode.insertBefore(rest,main);

  /* ---------- Persistencia de la sesión (si se recarga la página no se pierde nada) ---------- */
  function guardaSesion(){var st=P.getSt();if(st.lineas.length||st.cliente.nombre||st.necVisible)lsSet(KSES,{st:st,ts:Date.now()});pintaAcc();pintaBotonCuenta();}
  function borraSesion(){lsDel(KSES);rest.style.display='none';}
  var ses=lsGet(KSES);
  if(ses&&ses.st&&(ses.st.lineas&&ses.st.lineas.length||ses.st.cliente&&ses.st.cliente.nombre)){P.setSt(ses.st);P.repintar();rest.style.display='flex';}
  $('btnEmpezar').onclick=function(){borraSesion();olvidaCliente();P.reiniciar();pintaAcc();};
  var bRe=$('btnReiniciar');var reOrig=bRe.onclick;bRe.onclick=function(e){borraSesion();olvidaCliente();if(reOrig)reOrig.call(this,e);else P.reiniciar();pintaAcc();};

  /* ---------- Envolver herramientas existentes: persistencia, embudo y reconocimiento del cliente ---------- */
  ['registrar_cliente','registrar_necesidad','mostrar_necesidad','mostrar_opciones','asignar_asesor','agregar_linea','agregar_lineas','quitar_linea','cerrar_precotizacion'].forEach(function(k){
    var f=tools[k];if(!f)return;
    tools[k]=function(p){var r=f.apply(this,arguments);
      if(k==='registrar_cliente'){evento('conversacion');var c=buscar({rtn:p&&p.rtn,telefono:p&&p.telefono,empresa:p&&p.empresa});if(c){S.sesionCliente=c.id;guarda();}}
      if(k==='cerrar_precotizacion')evento('precotizacion',{total:P.totales().total});
      guardaSesion();return r;};
  });
  document.getElementById('btnConfirmar').addEventListener('click',function(){evento('necesidad_confirmada');guardaSesion();});

  /* ---------- Cuenta del cliente ---------- */
  var tabCuenta='pedidos';
  function abrirCuenta(tab){if(tab)tabCuenta=tab;var c=cli();if(!c){pintaIngreso();}else pintaCuenta();}
  function pintaCodigo(despues,msg){var c=cli();if(!c){pintaIngreso();return;}
    if(!S.verif||S.verif.id!==c.id||!S.verif.codigo)enviaCodigo(c);else pintaWa(c);
    abre('cvCuenta','<h3>Verifique su identidad <span class="demo">Demostración</span></h3><div class="sub">Para ver saldos, facturas y crédito de <b>'+esc(c.empresa)+'</b> enviamos un código de cuatro dígitos al WhatsApp registrado terminado en '+esc((c.telefonos[0]||'').slice(-4))+'. En esta demostración el mensaje aparece abajo a la izquierda de la pantalla.</div>'+
      (msg?'<div class="deriva" style="display:block">'+esc(msg)+'</div>':'')+
      '<label class="fi">Código de verificación<input id="inCod" inputmode="numeric" maxlength="4" placeholder="4 dígitos" style="max-width:140px;letter-spacing:.2em"></label>'+
      '<div class="acc"><button class="go" id="btnVerif">Verificar</button><button id="btnReenv">Enviar otro código</button><button id="btnOtra">Entrar con otra cuenta</button></div>');
    $('btnVerif').onclick=function(){var r=validaCodigo(c,$('inCod').value);
      if(r==='ok'){toast('Identidad verificada.');(despues||pintaCuenta)();}
      else if(r==='bloqueado')pintaCodigo(despues,'Demasiados intentos. Pida otro código.');
      else pintaCodigo(despues,'El código no coincide. Revíselo e intente de nuevo.');};
    $('btnReenv').onclick=function(){enviaCodigo(c);pintaCodigo(despues,'Enviamos un código nuevo.');};
    $('btnOtra').onclick=function(){olvidaCliente();pintaIngreso();};}
  function pintaIngreso(msg){
    var st=P.getSt();
    abre('cvCuenta','<h3>Mi cuenta <span class="demo">Demostración</span></h3><div class="sub">Identifíquese con su RTN o su teléfono. Sus datos se guardan solo en este navegador.</div>'+
      (msg?'<div class="deriva" style="display:block">'+esc(msg)+'</div>':'')+
      '<label class="fi">RTN o teléfono<input id="inIdent" placeholder="0801-9005-123456 o 7773-3310" value="'+esc(st.cliente.rtn||st.cliente.telefono||'')+'"></label>'+
      '<div class="acc"><button class="go" id="btnEntrar">Entrar</button><button id="btnNuevaCuenta">Crear cuenta nueva</button></div>'+
      '<p class="mute" style="margin-top:14px">Clientes de demostración (por teléfono): <b>7773-3310</b> Inversiones RLS, una factura vencida · <b>9988-1122</b> Distribuidora Agrícola del Valle, al día y compra cada semana · <b>9455-6677</b> Servicios de Perforación del Norte, cupo casi agotado · <b>9722-4410</b> Ganadería Santa Elena, en mora · <b>9630-1188</b> Finca Los Laureles, sin crédito.</p>');
    $('btnEntrar').onclick=function(){var v=$('inIdent').value;var c=buscar({rtn:v,telefono:v,empresa:v});
      if(!c){pintaIngreso('No encontramos una cuenta con ese dato. Puede crear una nueva.');return;}
      S.sesionCliente=c.id;guarda();evento('ingreso');pintaBotonCuenta();pintaCuenta();};
    $('btnNuevaCuenta').onclick=function(){pintaNueva();};
  }
  function pintaNueva(despues){
    var st=P.getSt(),c=st.cliente;
    abre('cvCuenta','<h3>Crear cuenta <span class="demo">Demostración</span></h3><div class="sub">Con su cuenta guarda cotizaciones, pedidos, facturas y equipos, y repite compras con un clic.</div>'+
      '<label class="fi">Nombre de la empresa o persona<input id="nvEmp" value="'+esc(c.empresa||c.nombre||'')+'"></label>'+
      '<label class="fi">RTN<input id="nvRtn" placeholder="14 dígitos" value="'+esc(c.rtn||'')+'"></label>'+
      '<label class="fi">Teléfono o WhatsApp<input id="nvTel" value="'+esc(c.telefono||'')+'"></label>'+
      '<label class="fi">Tipo de cliente<select id="nvSeg"><option>Usuario final</option><option>Empresa agropecuaria</option><option>Perforador o instalador</option><option>Distribuidor</option></select></label>'+
      '<label class="chk" style="display:flex;gap:6px;align-items:flex-start;font-size:13px"><input type="checkbox" id="nvOk"> Acepto que BOMOHSA guarde mis datos para atenderme y que la conversación por voz se grabe para mejorar el servicio. (En esta demostración, los datos quedan solo en este navegador.)</label>'+
      '<div class="acc"><button class="go" id="btnCrear">Crear mi cuenta</button><button id="btnVolver">Volver</button></div>');
    $('btnVolver').onclick=function(){pintaIngreso();};
    $('btnCrear').onclick=function(){
      if(!$('nvOk').checked){toast('Para crear la cuenta necesitamos su consentimiento.');return;}
      var emp=$('nvEmp').value.trim(),tel=dig($('nvTel').value);if(!emp||(!tel&&!dig($('nvRtn').value))){toast('Escriba el nombre y un RTN o teléfono.');return;}
      var n={id:'C'+(Date.now()%100000),rtn:dig($('nvRtn').value),telefonos:tel?[tel.slice(-8)]:[],empresa:emp,alias:[emp.toLowerCase()],contacto:st.cliente.nombre||'',segmento:$('nvSeg').value,
        asesor:'Rubén Aguilar',sucursal:'CEDI San Pedro Sula',exoneracion:{vence:st.nec.exoneracion_isv==='si'?iso(masDias(hoy(),365)):null,nota:st.nec.exoneracion_isv==='si'?'Constancia por validar con el asesor':''},
        credito:{limite:0,facturas:[],pagos:[],notas:[]},pedidos:[],cotizaciones:[],listas:[],equipos:[],citas:[],promesas:[],solicitudes:[],avisos:[],prefs:{recordatorios:true}};
      S.clientes.push(n);S.sesionCliente=n.id;S.verif={id:n.id,ok:true};guarda();evento('cuenta_creada');pintaBotonCuenta();
      if(despues)despues();else pintaCuenta();};
  }
  function estadoPed(p){return {pago_por_validar:['Pago por validar','wait'],pagado:['Pagado','run'],preparacion:['En preparación','run'],despachado:['Despachado','run'],listo:['Listo para retirar','run'],entregado:['Entregado','ok']}[p.estado]||[p.estado,'run'];}
  var FLUJO_DOM=['pagado','preparacion','despachado','entregado'],FLUJO_RET=['pagado','preparacion','listo','entregado'];
  function pintaCuenta(){
    var c=cli();if(!c){pintaIngreso();return;}
    if(!verificado(c)){pintaCodigo(pintaCuenta);return;}
    var disp=creditoDisp(c),venc=vencidas(c);
    var h='<h3>'+esc(c.empresa)+' <span class="demo">Datos de demostración</span></h3><div class="sub">'+esc(c.segmento)+' · RTN '+esc(c.rtn||'—')+' · '+esc((c.telefonos||[]).join(', ')||'—')+'</div>'+
      '<div class="ficha"><div><span>Asesor regular</span>'+esc(c.asesor)+'</div><div><span>Sucursal habitual</span>'+esc(c.sucursal)+'</div>'+
      '<div><span>Exoneración agropecuaria del ISV</span>'+(exoVig(c)?'Vigente hasta '+fd(c.exoneracion.vence)+' · guardada, no se vuelve a pedir':exoVencida(c)?'<b style="color:var(--neg)">Vencida el '+fd(c.exoneracion.vence)+'</b>':'No registrada')+(c.exoneracion&&c.exoneracion.pendiente?' · renovación por validar':'')+'</div>'+
      '<div><span>Crédito disponible</span>'+(c.credito.limite?L(disp)+' de '+L(c.credito.limite):'Sin crédito aprobado')+(venc.length?' · <b style="color:var(--neg)">'+venc.length+(venc.length>1?' facturas vencidas':' factura vencida')+'</b>':'')+'</div></div>';
    // Reposición proactiva (distribuidor o cliente con compra frecuente)
    var ult=c.pedidos[0];var dias=ult?Math.round((hoy()-new Date(ult.fecha+'T12:00:00'))/864e5):999;
    if(c.pedidos.length>=3&&dias>=6) h+='<div class="wa" style="margin-top:12px">💬 <b>Mensaje de WhatsApp (simulado)</b>: «Buen día. Su último pedido fue hace '+dias+' días; suele comprar cada semana. ¿Le preparo su pedido de siempre?» <div class="acc"><button class="go" id="btnRepoProactiva">Sí, prepáralo</button></div></div>';
    h+='<div class="tabs">'+[['pedidos','Pedidos ('+c.pedidos.length+')'],['cotizaciones','Cotizaciones ('+c.cotizaciones.length+')'],['credito','Crédito y pagos'],['listas','Mis listas ('+c.listas.length+')'],['equipos','Equipos y garantía']].concat(window.BOMOHSA_1C?window.BOMOHSA_1C.tabs(c):[]).map(function(t){return '<button data-t="'+t[0]+'" class="'+(tabCuenta===t[0]?'on':'')+'">'+t[1]+'</button>';}).join('')+'</div><div id="tabCt"></div>'+
      '<div class="acc" style="justify-content:flex-end"><button id="btnSalir">Cerrar sesión</button></div>';
    abre('cvCuenta',h);
    [].forEach.call(document.querySelectorAll('#cvCuenta .tabs button'),function(b){b.onclick=function(){tabCuenta=b.getAttribute('data-t');pintaCuenta();};});
    $('btnSalir').onclick=function(){olvidaCliente();pintaIngreso();};
    if($('btnRepoProactiva'))$('btnRepoProactiva').onclick=function(){evento('reposicion_aceptada');editorRepetir(c.pedidos[0]);};
    var ct=$('tabCt');
    if(tabCuenta==='pedidos') ct.innerHTML=c.pedidos.length?'<table><thead><tr><th>Pedido</th><th>Fecha</th><th>Estado</th><th>Entrega</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody>'+c.pedidos.map(function(p,i){var e=estadoPed(p);var fl=p.entrega&&p.entrega.tipo==='domicilio'?FLUJO_DOM:FLUJO_RET;var k=fl.indexOf(p.estado);
      return '<tr><td><b>'+esc(p.folio)+'</b><div class="tl">'+fl.map(function(x,j){return '<i class="'+(k>=j?'on':'')+'"></i>';}).join('')+'</div></td><td>'+fd(p.fecha)+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span>'+(p.estimada&&p.estado!=='entregado'?'<div class="mute">Estimada: '+fd(p.estimada)+'</div>':'')+'</td><td>'+esc(p.entrega&&p.entrega.tipo==='domicilio'?'A domicilio':'Retiro en '+(p.entrega?p.entrega.sucursal:''))+'</td><td style="text-align:right">'+L(p.total)+'</td><td><div class="linea">'+
        '<button data-a="rep" data-i="'+i+'">Repetir pedido</button>'+(p.factura?'<button data-a="fac" data-i="'+i+'">Factura</button>':'')+
        (p.estado==='pago_por_validar'?'<button data-a="val" data-i="'+i+'">Simular validación de Finanzas</button>':'')+
        (p.estado!=='entregado'&&p.estado!=='pago_por_validar'?'<button data-a="av" data-i="'+i+'">Avanzar estado (demo)</button>':'')+'</div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Todavía no tiene pedidos.</p>';
    if(tabCuenta==='cotizaciones') ct.innerHTML=c.cotizaciones.length?'<table><thead><tr><th>Folio</th><th>Fecha</th><th>Vigencia</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody>'+c.cotizaciones.map(function(q,i){var vig=q.vigencia>=iso(hoy());
      return '<tr><td><b>'+esc(q.folio)+'</b><div class="mute">'+esc(q.resumen||'')+'</div></td><td>'+fd(q.fecha)+'</td><td><span class="est '+(vig?'ok':'bad')+'">'+(vig?'Vigente hasta ':'Venció el ')+fd(q.vigencia)+'</span></td><td style="text-align:right">'+L(q.total)+'</td><td><div class="linea"><button data-a="verq" data-i="'+i+'">Ver</button><button data-a="carq" data-i="'+i+'">Cargar y comprar</button></div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Todavía no tiene cotizaciones formales.</p>';
    if(tabCuenta==='credito'&&window.BOMOHSA_CREDITO)window.BOMOHSA_CREDITO.pintaCredito(c,ct);
    if(tabCuenta==='listas') ct.innerHTML=(c.listas.length?c.listas.map(function(l,i){return '<div class="lst"><b>'+esc(l.nombre)+'</b> <span class="mute">· '+l.lineas.length+' productos</span><div class="mute">'+esc(l.lineas.map(function(x){return x.cantidad+' '+(x.unidad||'')+' '+x.descripcion;}).join(' · '))+'</div><div class="acc"><button class="go" data-a="cotl" data-i="'+i+'">Cotizar con un clic</button><button data-a="dell" data-i="'+i+'">Quitar</button></div></div>';}).join(''):'<p class="mute">No tiene listas guardadas.</p>')+
      '<div class="acc"><button id="btnListaActual">Guardar la precotización actual como lista</button></div>';
    if(tabCuenta==='equipos') ct.innerHTML=(c.equipos.length?'<table><thead><tr><th>Equipo</th><th>Instalado o comprado</th><th>Garantía hasta</th><th>Próximo mantenimiento</th><th></th></tr></thead><tbody>'+c.equipos.map(function(q,i){var g=q.garantia>=iso(hoy());
      return '<tr><td>'+esc(q.equipo)+(q.pedido?'<div class="mute">Pedido '+esc(q.pedido)+'</div>':'')+'</td><td>'+fd(q.instalado)+'</td><td><span class="est '+(g?'ok':'bad')+'">'+(g?'Vigente · ':'Vencida · ')+fd(q.garantia)+'</span></td><td>'+(q.mant?fd(q.mant):'<span class="mute">Sin plan</span>')+'</td><td><div class="linea"><button data-a="tec" data-i="'+i+'">Agendar técnico</button><button data-a="rec" data-i="'+i+'">Reportar falla</button></div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Los equipos que compre aparecen aquí con su garantía registrada.</p>')+
      (c.citas.length?'<div style="margin-top:10px"><b>Visitas agendadas</b>'+c.citas.map(function(x){return '<div class="mute">'+fd(x.fecha)+' · '+esc(x.franja)+' · '+esc(x.motivo)+' · '+esc(x.equipo)+'</div>';}).join('')+'</div>':'');
    [].forEach.call(ct.querySelectorAll('button[data-a]'),function(b){b.onclick=function(){accionCuenta(b.getAttribute('data-a'),+b.getAttribute('data-i'));};});
    if($('btnListaActual'))$('btnListaActual').onclick=guardarLista;
    if(window.BOMOHSA_1C)window.BOMOHSA_1C.trasCuenta(c,ct,tabCuenta);
  }
  function accionCuenta(a,i){var c=cli();
    if(a==='rep')editorRepetir(c.pedidos[i]);
    if(a==='fac')verFactura(c.pedidos[i]);
    if(a==='val'){var p=c.pedidos[i];p.estado='pagado';p.pago.validado=true;p.historial.push({e:'pagado',ts:Date.now()});emiteFactura(c,p);reservar(p);guarda();evento('pago_confirmado',{total:p.total});toast('Finanzas validó el comprobante: el pedido '+p.folio+' queda pagado y la reserva confirmada.');pintaCuenta();}
    if(a==='av'){var q=c.pedidos[i];var fl=q.entrega&&q.entrega.tipo==='domicilio'?FLUJO_DOM:FLUJO_RET;var k=fl.indexOf(q.estado);if(k<fl.length-1){q.estado=fl[k+1];q.historial.push({e:q.estado,ts:Date.now()});guarda();
      toast(q.estado==='listo'?'Aviso por WhatsApp (simulado): «Su pedido '+q.folio+' está listo para retirar en '+q.entrega.sucursal+'».':q.estado==='despachado'?'Aviso por WhatsApp (simulado): «Su pedido '+q.folio+' va en camino».':'Pedido '+q.folio+': '+estadoPed(q)[0]+'.');}pintaCuenta();}
    if(a==='verq')verCotizacion(c.cotizaciones[i]);
    if(a==='carq'){cargarLineas(c.cotizaciones[i].lineas,c.cotizaciones[i].pct);cierra('cvCuenta');abrirCompra();}
    if(a==='cotl'){cargarLineas(c.listas[i].lineas);evento('lista_cotizada');cierra('cvCuenta');toast('Lista «'+c.listas[i].nombre+'» cargada en la precotización.');}
    if(a==='dell'){c.listas.splice(i,1);guarda();pintaCuenta();}
    if(a==='tec')agendarTecnico(c,c.equipos[i],'Mantenimiento preventivo');
    if(a==='rec')agendarTecnico(c,c.equipos[i],'Revisión por falla (reclamo de garantía)');
  }
  function agendarTecnico(c,eq,motivo){
    var slots=[];var d=hoy();for(var k=1;k<=3;k++){var x=habiles(d,k);slots.push([iso(x),'Mañana (8:00 a 12:00)']);slots.push([iso(x),'Tarde (13:00 a 17:00)']);}
    abre('cvDoc','<h3>Agendar técnico <span class="demo">Simulado</span></h3><div class="sub">'+esc(eq.equipo)+' · '+esc(motivo)+'</div>'+
      slots.map(function(s,i){return '<label class="opt'+(i===0?' sel':'')+'"><input type="radio" name="slot" value="'+i+'"'+(i===0?' checked':'')+'><div><b>'+fd(s[0])+'</b> · '+s[1]+'<div class="m">Técnico certificado de BOMOHSA de la sucursal '+esc(c.sucursal)+'</div></div></label>';}).join('')+
      '<div class="acc"><button class="go" id="btnAgenda">Confirmar visita</button><button id="btnCanA">Cancelar</button></div>');
    marcaOpciones('#cvDoc');
    $('btnCanA').onclick=function(){cierra('cvDoc');};
    $('btnAgenda').onclick=function(){var i=+document.querySelector('#cvDoc input[name=slot]:checked').value;c.citas.push({fecha:slots[i][0],franja:slots[i][1],motivo:motivo,equipo:eq.equipo});guarda();evento('tecnico_agendado');
      cierra('cvDoc');toast('Visita confirmada para el '+fd(slots[i][0])+' ('+slots[i][1]+'). Recordatorio por WhatsApp un día antes (simulado).');tabCuenta='equipos';pintaCuenta();};
  }
  function editorRepetir(p){var sg=window.BOMOHSA_1C?window.BOMOHSA_1C.sugerido(cli()):null;
    abre('cvDoc','<h3>Repetir pedido '+esc(p.folio)+'</h3><div class="sub">Ajuste las cantidades y cárguelo en la precotización. Los precios se actualizan a la lista vigente.'+(sg?' La columna «Sugerido» es el promedio de sus últimas '+sg.n+' compras.':'')+'</div>'+
      '<table><thead><tr><th>Producto</th><th>Cantidad anterior</th>'+(sg?'<th>Sugerido</th>':'')+'<th>Nueva cantidad</th></tr></thead><tbody>'+p.lineas.map(function(l,i){return '<tr><td>'+esc(l.descripcion)+'<span class="cod">'+esc(l.codigo)+'</span></td><td>'+l.cantidad+' '+esc(l.unidad||'')+'</td>'+(sg?'<td>'+(sg.q[l.codigo]!=null?sg.q[l.codigo]:'—')+'</td>':'')+'<td><input type="number" min="0" step="1" value="'+l.cantidad+'" data-i="'+i+'" data-s="'+(sg&&sg.q[l.codigo]!=null?sg.q[l.codigo]:l.cantidad)+'" style="width:90px;font:inherit;padding:4px 6px;border:1px solid var(--line2);border-radius:5px"></td></tr>';}).join('')+'</tbody></table>'+
      '<div class="acc"><button class="go" id="btnCargarRep">Cargar en la precotización</button>'+(sg?'<button id="btnUsarSug">Usar lo sugerido</button>':'')+'<button id="btnCanR">Cancelar</button></div>');
    $('btnCanR').onclick=function(){cierra('cvDoc');};
    if($('btnUsarSug'))$('btnUsarSug').onclick=function(){[].forEach.call(document.querySelectorAll('#cvDoc input[data-i]'),function(inp){inp.value=inp.getAttribute('data-s');});};
    $('btnCargarRep').onclick=function(){var ls=[];[].forEach.call(document.querySelectorAll('#cvDoc input[data-i]'),function(inp){var q=Number(inp.value)||0;if(q>0){var l=JSON.parse(JSON.stringify(p.lineas[+inp.getAttribute('data-i')]));l.cantidad=q;ls.push(l);}});
      cargarLineas(ls);evento('recompra',{pedido:p.folio});cierra('cvDoc');cierra('cvCuenta');toast('Pedido '+p.folio+' cargado en la precotización. Revise y compre.');};
  }
  function cargarLineas(ls,pct){
    var st=P.getSt();var c=cli();
    if(c&&st.cliente.empresa){var ne=norm(st.cliente.empresa);var mismo=[c.empresa].concat(c.alias||[]).some(function(a){return ne.indexOf(norm(a))>=0;})||(c.telefonos||[]).indexOf(dig(st.cliente.telefono).slice(-8))>=0;
      if(!mismo){P.reiniciar();st=P.getSt();}}
    if(c&&!st.cliente.empresa){st.cliente.empresa=c.empresa;st.cliente.telefono=(c.telefonos||[])[0]||'';st.cliente.tipo_cliente=c.segmento;}
    if(c){st.cliente.empresa=st.cliente.empresa||c.empresa;st.cliente.es_cliente='si';if(!st.asesor)st.asesor={regular:true,nombre:c.asesor};
      if(exoVig(c))st.nec.exoneracion_isv='si';else if(exoVencida(c))st.nec.exoneracion_isv='no';}
    st.lineas=[];if(pct)st.pct=pct;
    tools.agregar_lineas({lineas:ls});
    if(!st.cierre)st.cierre={siguiente_paso:'cotizacion_formal'};
    P.repintar();guardaSesion();
    document.getElementById('lineas').scrollIntoView({behavior:'smooth',block:'center'});
  }
  function guardarLista(){var st=P.getSt();if(!st.lineas.length){toast('Primero arme una precotización.');return;}
    var c=cli();if(!c){pintaIngreso('Para guardar listas identifíquese o cree su cuenta.');$('cvCuenta').style.display='flex';return;}
    abre('cvDoc','<h3>Guardar como lista</h3><div class="sub">La podrá cotizar con un clic desde «Mi cuenta».</div><label class="fi">Nombre de la lista<input id="inLista" value="Kit de pozo" placeholder="Por ejemplo, Kit pozo 1 HP"></label><div class="acc"><button class="go" id="btnGLista">Guardar</button><button id="btnCLista">Cancelar</button></div>');
    $('btnCLista').onclick=function(){cierra('cvDoc');};
    $('btnGLista').onclick=function(){var nom=$('inLista').value.trim();if(!nom)return;
      c.listas.push({nombre:nom,lineas:JSON.parse(JSON.stringify(st.lineas))});guarda();evento('lista_guardada');cierra('cvDoc');toast('Lista «'+nom+'» guardada en su cuenta.');
      if($('cvCuenta').style.display==='flex'){tabCuenta='listas';pintaCuenta();}};}

  /* ---------- Cotización formal con folio y vigencia ---------- */
  function resumenSt(st){var n=st.nec;return (n.uso||'')+(n.recomendacion?' · '+n.recomendacion:'');}
  function generarCotizacion(sinAbrir){
    var st=P.getSt();if(!st.lineas.length){toast('Primero arme una precotización.');return null;}
    var c=cli();
    if(!c){var c2=buscar({telefono:st.cliente.telefono,empresa:st.cliente.empresa,rtn:st.cliente.rtn});if(c2){S.sesionCliente=c2.id;c=c2;}}
    var t=P.totales();var q={folio:folio('cot'),fecha:iso(hoy()),vigencia:iso(masDias(hoy(),15)),lineas:JSON.parse(JSON.stringify(st.lineas)),pct:st.pct,totales:t,total:t.total,
      cliente:{nombre:st.cliente.nombre||'',empresa:st.cliente.empresa||(c?c.empresa:''),telefono:st.cliente.telefono||'',rtn:st.cliente.rtn||(c?c.rtn:'')},asesor:(st.asesor&&st.asesor.nombre)||(c?c.asesor:''),resumen:resumenSt(st),
      condiciones:st.cierre&&st.cierre.pendientes_asesor||''};
    if(c){c.cotizaciones.unshift(q);}
    if(window.BOMOHSA_COTS)window.BOMOHSA_COTS.trasCot(q);
    guarda();evento('cotizacion_formal',{total:t.total});pintaBotonCuenta();
    if(!sinAbrir)verCotizacion(q);
    return q;
  }
  function tablaDoc(ls,pct){return '<table><thead><tr><th>#</th><th>Producto</th><th>Cant.</th><th style="text-align:right">Precio de lista</th><th style="text-align:right">Total</th></tr></thead><tbody>'+
    ls.map(function(l,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(l.descripcion)+'<span class="cod">'+esc(l.codigo)+(l.exento?' · exento de ISV*':'')+'</span></td><td>'+l.cantidad+' '+esc(l.unidad||'')+'</td><td style="text-align:right">'+L(l.precio_lista)+'</td><td style="text-align:right">'+L(r2(l.cantidad*l.precio_lista))+'</td></tr>';}).join('')+'</tbody></table>';}
  function totDoc(t,pct,flete){var fl=flete||0,flIsv=r2(fl*ISV);return '<div class="totd"><span>Productos, total de lista</span><span>'+L(t.lista)+'</span><span>Descuento ('+pct+' %)</span><span>− '+L(t.desc)+'</span>'+(t.serv?'<span>Servicios</span><span>'+L(t.serv)+'</span>':'')+
    (fl?'<span>Flete</span><span>'+L(fl)+'</span>':'')+'<span><b>Subtotal</b></span><span><b>'+L(r2(t.neto+fl))+'</b></span>'+(t.exento?'<span>Exento de ISV*</span><span>'+L(t.exento)+'</span>':'')+'<span>ISV 15 %</span><span>'+L(r2(t.isv+flIsv))+'</span><span><b>Total</b></span><span><b>'+L(r2(t.total+fl+flIsv))+'</b></span></div>';}
  function cabDoc(tit,folio,extra){return '<div class="cab"><div><img src="assets/bomohsa-logo.png" alt="BOMOHSA"><div class="mute">Bombas y Motores de Honduras · RTN 0000-0000-000000 (dato de demo)</div></div><div style="text-align:right"><b style="color:var(--field);font-size:16px">'+tit+'</b><div><b>'+esc(folio)+'</b></div>'+(extra||'')+'</div></div>';}
  function verCotizacion(q){
    abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN</div>'+cabDoc('COTIZACIÓN',q.folio,'<div class="mute">Emitida: '+fd(q.fecha)+'</div><div><b>Vigente hasta '+fd(q.vigencia)+'</b></div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(q.cliente.empresa||q.cliente.nombre||'—')+'</div><div><span>RTN</span>'+esc(q.cliente.rtn||'—')+'</div><div><span>Teléfono</span>'+esc(q.cliente.telefono||'—')+'</div><div><span>Asesor</span>'+esc(q.asesor||'—')+'</div></div>'+
      (q.resumen?'<p class="mute">'+esc(q.resumen)+'</p>':'')+tablaDoc(q.lineas,q.pct)+totDoc(q.totales,q.pct)+
      '<div class="tyc">Precios en lempiras, sujetos a existencias. Vigencia de 15 días. '+(q.condiciones?'Lo confirma el asesor: '+esc(q.condiciones)+'. ':'')+'La recomendación técnica se basa en los datos que dio el cliente; la instalación debe hacerla personal calificado. * Exoneración agropecuaria del ISV (Decreto 119-2016), sujeta a la constancia vigente del cliente. Documento de demostración preparado por EREA Consulting: no es una oferta comercial.</div></div>'+
      '<div class="acc"><button class="go" id="btnQComprar">Comprar esta cotización</button><button id="btnQImp">Imprimir o PDF</button><button id="btnQCer">Cerrar</button></div>');
    $('btnQCer').onclick=function(){cierra('cvDoc');};
    $('btnQImp').onclick=imprime;
    $('btnQComprar').onclick=function(){cargarLineas(q.lineas,q.pct);cierra('cvDoc');abrirCompra();};
  }

  /* ---------- Compra: existencias y reserva → entrega → pago ---------- */
  var cmp=null;
  function marcaOpciones(sel){[].forEach.call(document.querySelectorAll(sel+' .opt'),function(o){o.onclick=function(e){var tg=e&&e.target&&e.target.tagName;if(tg==='SELECT'||tg==='OPTION'||(tg==='INPUT'&&e.target.type!=='radio'))return;var r=o.querySelector('input');if(!r||r.type!=='radio'||r.disabled)return;r.checked=true;[].forEach.call(o.parentNode.querySelectorAll('.opt'),function(x){x.classList.toggle('sel',x.querySelector('input').checked);});if(o._cb)o._cb();};});}
  function abrirCompra(){
    var st=P.getSt();if(!st.lineas.length){toast('Primero arme una precotización.');return;}
    var c=cli();
    if(!c){var c2=buscar({telefono:st.cliente.telefono,empresa:st.cliente.empresa,rtn:st.cliente.rtn});if(c2){S.sesionCliente=c2.id;guarda();c=c2;}}
    if(!c){pintaNueva(function(){cierra('cvCuenta');abrirCompra();});$('cvCuenta').style.display='flex';toast('Para comprar, cree su cuenta (un paso).');return;}
    if(exoVencida(c)&&st.nec.exoneracion_isv==='si'){tools.registrar_necesidad({exoneracion_isv:'no'});toast('Su constancia de exoneración venció el '+fd(c.exoneracion.vence)+': esta compra lleva ISV. Puede subir la renovada en «Mi cuenta».');}
    evento('compra_iniciada');
    cmp={paso:1,suc:c.sucursal||'CEDI San Pedro Sula',entrega:'retiro',zona:'urbana',dir:'',metodo:'tarjeta',cuotas:'1',comprobante:'',tyc:false};
    pintaCompra();
  }
  function disponibilidad(st,suc){var sucD=SUC.filter(function(s){return s.n===suc;})[0]||SUC[0];var falt=0,maxD=0;
    var filas=st.lineas.filter(function(l){return l.tipo!=='servicio';}).map(function(l){var s=stock(l.codigo,suc,l.unidad),ced=stock(l.codigo,'CEDI San Pedro Sula',l.unidad);
      var ok=s>=l.cantidad, okC=suc!=='CEDI San Pedro Sula'&&ced>=l.cantidad-Math.min(s,l.cantidad);
      var est=ok?['Disponible','ok',0]:okC?['Se completa desde el CEDI San Pedro Sula',  'wait',sucD.d||1]:['Sin existencia suficiente','bad',5];
      if(!ok&&!okC)falt++;maxD=Math.max(maxD,est[2]);return {l:l,s:s,est:est};});
    return {filas:filas,dias:maxD,faltan:falt};}
  function pintaCompra(){
    var st=P.getSt(),c=cli(),t=P.totales();var pasos=['1. Existencias y reserva','2. Entrega','3. Pago','4. Confirmación'];
    var h='<h3>Comprar ahora <span class="demo">Compra simulada</span></h3><div class="sub">'+esc(c.empresa)+' · asesor '+esc(c.asesor)+'</div><div class="paso">'+pasos.map(function(p,i){return '<span class="'+(cmp.paso===i+1?'on':cmp.paso>i+1?'ok':'')+'">'+p+'</span>';}).join('')+'</div>';
    var disp=disponibilidad(st,cmp.suc);
    if(cmp.paso===1){
      h+='<label class="fi">Sucursal<select id="selSuc">'+SUC.map(function(s){return '<option'+(s.n===cmp.suc?' selected':'')+'>'+s.n+'</option>';}).join('')+'</select></label>'+
        '<table><thead><tr><th>Producto</th><th>Pide</th><th>Existencia en la sucursal</th><th>Estado</th></tr></thead><tbody>'+disp.filas.map(function(f){return '<tr data-cod="'+esc(f.l.codigo)+'" data-est="'+f.est[1]+'"><td>'+esc(f.l.descripcion)+'<span class="cod">'+esc(f.l.codigo)+'</span></td><td>'+f.l.cantidad+' '+esc(f.l.unidad||'')+'</td><td>'+f.s+'</td><td><span class="est '+f.est[1]+'">'+f.est[0]+'</span></td></tr>';}).join('')+'</tbody></table>'+
        '<p class="mute">Al pagar, las cantidades quedan reservadas a su nombre por 48 horas. Existencias simuladas para la demostración.</p>'+
        '<div class="acc"><button class="go" id="btnP1"'+(disp.faltan?' disabled':'')+'>Continuar a la entrega</button>'+(disp.faltan?'<span class="mute">Hay productos sin existencia: elija otra sucursal o pida al asesor un equivalente.</span>':'')+'</div>';
    }
    var hoyD=hoy(), fRet=habiles(hoyD,Math.max(disp.dias,0)||0), zona=ZONAS.filter(function(z){return z.id===cmp.zona;})[0], fDom=habiles(hoyD,disp.dias+zona.d);
    if(!disp.dias&&fRet.getTime()===hoyD.getTime()) fRet=hoyD;
    var flete=cmp.entrega==='domicilio'?zona.c:0;
    if(cmp.paso===2){
      h+='<div id="optEnt"><label class="opt'+(cmp.entrega==='retiro'?' sel':'')+'"><input type="radio" name="ent" value="retiro"'+(cmp.entrega==='retiro'?' checked':'')+'><div><b>Retiro en '+esc(cmp.suc)+'</b> · sin costo<div class="m">Listo '+(disp.dias?'el '+fd(fRet):'hoy mismo, dos horas después de pagar')+'. Le avisamos por WhatsApp cuando esté listo.</div></div></label>'+
        '<label class="opt'+(cmp.entrega==='domicilio'?' sel':'')+'"><input type="radio" name="ent" value="domicilio"'+(cmp.entrega==='domicilio'?' checked':'')+'><div><b>Entrega a domicilio</b><div class="m">Costo según la zona; entrega estimada el '+fd(fDom)+'.</div></div></label></div>'+
        (cmp.entrega==='domicilio'?'<label class="fi">Zona<select id="selZona">'+ZONAS.map(function(z){return '<option value="'+z.id+'"'+(z.id===cmp.zona?' selected':'')+'>'+z.n+' · '+L(z.c)+' · '+z.d+' día(s) hábil(es)</option>';}).join('')+'</select></label><label class="fi">Dirección de entrega<input id="inDir" value="'+esc(cmp.dir)+'" placeholder="Finca, aldea, municipio, referencia"></label>':'')+
        '<p class="mute">Tarifas de flete de demostración [por confirmar con Logística].</p><div class="acc"><button id="btnAtr2">Atrás</button><button class="go" id="btnP2">Continuar al pago</button></div>';
    }
    if(cmp.paso===3){
      var flIsv=r2(flete*ISV),tot=r2(t.total+flete+flIsv),ver=verificado(c),lim=c.credito.limite,dispC=creditoDisp(c),vs=vencidas(c),
          sumV=r2(vs.reduce(function(a,f){return a+saldoF(f);},0)),vence30=fd(masDias(hoy(),POL.plazoDias)),
          puedeC=lim>0&&ver&&dispC>=tot&&!vs.length, puedeV=lim>0&&ver&&vs.length>0&&r2(dispC+sumV)>=tot, puedeM=lim>0&&ver&&!vs.length&&dispC>0&&dispC<tot;
      if((cmp.metodo==='credito'&&!puedeC)||(cmp.metodo==='credito_vencida'&&!puedeV)||(cmp.metodo==='mixto'&&!puedeM))cmp.metodo='tarjeta';
      function optCred(val,ok,tit,det){return '<label class="opt'+(cmp.metodo===val?' sel':'')+'" '+(ok?'':'style="opacity:.75"')+'><input type="radio" name="pago" value="'+val+'"'+(cmp.metodo===val?' checked':'')+(ok?'':' disabled')+'><div><b>'+tit+'</b><div class="m">'+det+'</div></div></label>';}
      var nV=vs.length>1?vs.length+' facturas vencidas':'una factura vencida', cred='';
      if(!lim) cred=optCred('credito',false,'Crédito BOMOHSA a '+POL.plazoDias+' días','Sin crédito aprobado. <a href="#" id="lnkCupo">Solicitar crédito</a>.');
      else if(!ver) cred=optCred('credito',false,'Crédito BOMOHSA a '+POL.plazoDias+' días','Para ver y usar su crédito, verifique su identidad con el código que enviamos a su WhatsApp. <button type="button" id="btnVerC" style="margin-left:6px">Verificar identidad</button>');
      else{
        if(puedeC) cred+=optCred('credito',true,'Crédito BOMOHSA a '+POL.plazoDias+' días','Disponible '+L(dispC)+'. Después de esta compra le quedan <b>'+L(r2(dispC-tot))+'</b>. Vence el '+vence30+'.');
        if(vs.length) cred+=puedeV?optCred('credito_vencida',true,'Pagar lo vencido y comprar a crédito','Tiene '+nV+' por <b>'+L(sumV)+'</b>. Se paga ahora con tarjeta en la pasarela y su crédito se desbloquea. Esta compra de '+L(tot)+' queda a crédito y vence el '+vence30+'. Después le quedan <b>'+L(r2(dispC+sumV-tot))+'</b> de cupo.')
          :optCred('credito_vencida',false,'Crédito BOMOHSA a '+POL.plazoDias+' días','Tiene '+nV+' por '+L(sumV)+' y, aun pagándolas, el total supera su cupo. <a href="#" id="lnkCupo">Solicitar más cupo</a>.');
        if(!vs.length&&!puedeC) cred+=puedeM?optCred('mixto',true,'Crédito hasta su disponible y tarjeta por la diferencia','Su disponible es '+L(dispC)+' y la compra suma '+L(tot)+'. A crédito <b>'+L(dispC)+'</b> (vence el '+vence30+') y con tarjeta <b>'+L(r2(tot-dispC))+'</b>. También puede <a href="#" id="lnkCupo">solicitar más cupo</a>.')
          :optCred('credito',false,'Crédito BOMOHSA a '+POL.plazoDias+' días','No tiene cupo disponible. <a href="#" id="lnkCupo">Solicitar más cupo</a>.');
      }
      h+='<div class="ficha" style="margin-bottom:10px"><div><span>Productos y servicios</span>'+L(t.total)+'</div><div><span>Flete (con ISV)</span>'+L(r2(flete+flIsv))+'</div><div><span><b>Total a pagar</b></span><b style="font-size:17px;color:var(--field)">'+L(tot)+'</b></div><div><span>Entrega</span>'+(cmp.entrega==='domicilio'?'A domicilio · '+fd(fDom):'Retiro en '+esc(cmp.suc)+' · '+(disp.dias?fd(fRet):'hoy'))+'</div></div>'+
        '<div id="optPago">'+
        '<label class="opt'+(cmp.metodo==='tarjeta'?' sel':'')+'"><input type="radio" name="pago" value="tarjeta"'+(cmp.metodo==='tarjeta'?' checked':'')+'><div><b>Tarjeta de crédito o débito</b><div class="m">Pago en la pasarela segura del banco: BOMOHSA no ve ni guarda los datos de su tarjeta.</div>'+
          (cmp.metodo==='tarjeta'?'<label class="fi" style="margin-top:6px">Cuotas<select id="selCuotas">'+['1','3','6','12'].map(function(q){return '<option value="'+q+'"'+(q===cmp.cuotas?' selected':'')+'>'+(q==='1'?'Un solo pago':q+' cuotas de '+L(r2(tot/+q))+' (tasa cero con bancos participantes, dato de demo)')+'</option>';}).join('')+'</select></label>':'')+'</div></label>'+
        '<label class="opt'+(cmp.metodo==='transferencia'?' sel':'')+'"><input type="radio" name="pago" value="transferencia"'+(cmp.metodo==='transferencia'?' checked':'')+'><div><b>Transferencia o depósito</b><div class="m">Cuenta BOMOHSA en Banco de demostración, número 0000-000000 (dato de demo). Suba su comprobante: el pedido queda «pago por validar» hasta que Finanzas lo confirme.</div>'+
          (cmp.metodo==='transferencia'?'<label class="fi" style="margin-top:6px">Comprobante<input type="file" id="inComp" accept="image/*,application/pdf"></label>'+(cmp.comprobante?'<div class="mute">Archivo: '+esc(cmp.comprobante)+'</div>':''):'')+'</div></label>'+
        cred+'</div>'+
        '<label class="optc" style="display:flex;gap:10px;align-items:flex-start;margin:6px 0"><input type="checkbox" id="chkTyc"'+(cmp.tyc?' checked':'')+'><div class="m">Acepto los términos: la recomendación técnica se basa en los datos que di; los casos fuera de rango los valida un especialista de BOMOHSA; precios, existencias y pago son de demostración.</div></label>'+
        '<div class="acc"><button id="btnAtr3">Atrás</button><button class="go" id="btnPagar">'+({tarjeta:'Pagar '+L(tot)+' en la pasarela (simulada)',transferencia:'Enviar comprobante',credito:'Comprar a crédito',credito_vencida:'Pagar '+L(sumV)+' y comprar a crédito',mixto:'Pagar '+L(r2(tot-dispC))+' con tarjeta y comprar'}[cmp.metodo])+'</button></div>';
      cmp.total=tot;cmp.flete=flete;cmp.fecha=cmp.entrega==='domicilio'?iso(fDom):iso(fRet);
    }
    if(cmp.paso===4){var p=cmp.pedido;var e=estadoPed(p);c=cli();
      h+='<div class="wa">✅ <b>Pedido '+esc(p.folio)+'</b> · <span class="est '+e[1]+'">'+e[0]+'</span><br>'+(p.estado==='pago_por_validar'?'Recibimos su comprobante. Finanzas lo valida y le confirmamos por WhatsApp; la reserva queda tomada por 48 horas.':'Pago aprobado y existencias reservadas a su nombre.')+
        '<br>'+(p.entrega.tipo==='domicilio'?'Entrega a domicilio estimada el <b>'+fd(p.estimada)+'</b>.':'Retiro en <b>'+esc(p.entrega.sucursal)+'</b> '+(p.estimada===iso(hoy())?'hoy mismo':'el <b>'+fd(p.estimada)+'</b>')+'; le avisamos cuando esté listo.')+
        (p.pagoVencidas?'<br>Se pagó lo vencido: '+L(p.pagoVencidas.monto)+' (recibo '+esc(p.pagoVencidas.recibo)+'). Su crédito quedó desbloqueado.':'')+
        (p.pago.metodo==='credito'||p.pago.metodo==='mixto'?'<br>'+(p.pago.metodo==='mixto'?'A crédito '+L(p.pago.credito)+' y con tarjeta '+L(p.pago.tarjeta)+'. ':'Compra a crédito. ')+'Vence el <b>'+fd(masDias(hoy(),POL.plazoDias))+'</b>. Cupo disponible ahora: <b>'+L(creditoDisp(c))+'</b>.':'')+
        (p.equiposReg?'<br>Garantía registrada para '+p.equiposReg+' equipo(s)'+(p.mant?'; primera visita de mantenimiento el '+fd(p.mant):'')+'.':'')+'</div>'+
        '<div class="acc">'+(p.factura?'<button class="go" id="btnVerFac">Ver factura</button>':'')+'<button id="btnSeguir">Seguir mi pedido</button><button id="btnFin">Cerrar</button></div>';
    }
    abre('cvCompra',h);
    if(cmp.paso===1){$('selSuc').onchange=function(){cmp.suc=this.value;pintaCompra();};$('btnP1').onclick=function(){cmp.paso=2;pintaCompra();};if(window.BOMOHSA_1C)window.BOMOHSA_1C.trasPaso1(c,pintaCompra);}
    if(cmp.paso===2){marcaOpciones('#cvCompra');[].forEach.call(document.querySelectorAll('#optEnt .opt'),function(o){o._cb=function(){cmp.entrega=o.querySelector('input').value;pintaCompra();};});
      if($('selZona'))$('selZona').onchange=function(){cmp.zona=this.value;cmp.dir=$('inDir').value;pintaCompra();};
      $('btnAtr2').onclick=function(){cmp.paso=1;pintaCompra();};
      $('btnP2').onclick=function(){if(cmp.entrega==='domicilio'){cmp.dir=$('inDir').value.trim();if(!cmp.dir){toast('Escriba la dirección de entrega.');return;}}cmp.paso=3;pintaCompra();};}
    if(cmp.paso===3){marcaOpciones('#cvCompra');[].forEach.call(document.querySelectorAll('#optPago .opt'),function(o){o._cb=function(){var v=o.querySelector('input');if(v.disabled)return;cmp.metodo=v.value;cmp.tyc=$('chkTyc').checked;pintaCompra();};});
      if($('selCuotas'))$('selCuotas').onchange=function(){cmp.cuotas=this.value;};
      if($('inComp'))$('inComp').onchange=function(){cmp.comprobante=this.files[0]?this.files[0].name:'';};
      $('chkTyc').onchange=function(){cmp.tyc=this.checked;};
      if($('btnVerC'))$('btnVerC').onclick=function(e){e.preventDefault();e.stopPropagation();cmp.tyc=$('chkTyc').checked;cierra('cvCompra');pintaCodigo(function(){cierra('cvCuenta');pintaCompra();});};
      if($('lnkCupo'))$('lnkCupo').onclick=function(e){e.preventDefault();e.stopPropagation();if(!verificado(c)){cierra('cvCompra');pintaCodigo(function(){cierra('cvCuenta');pintaCompra();window.BOMOHSA_CREDITO.solicitarCupo(c);});return;}window.BOMOHSA_CREDITO.solicitarCupo(c);};
      $('btnAtr3').onclick=function(){cmp.paso=2;pintaCompra();};
      if(window.BOMOHSA_1C)window.BOMOHSA_1C.trasPaso3(c,cmp.total,function(){cierra('cvCompra');});
      $('btnPagar').onclick=function(){
        if(!$('chkTyc').checked){toast('Acepte los términos para continuar.');return;}
        if(cmp.metodo==='transferencia'&&!cmp.comprobante){toast('Suba el comprobante de la transferencia.');return;}
        var b=this,pas=cmp.metodo==='tarjeta'||cmp.metodo==='credito_vencida'||cmp.metodo==='mixto';b.disabled=true;b.textContent=pas?'Conectando con la pasarela…':'Procesando…';
        setTimeout(function(){crearPedido();},pas?1400:600);};}
    if(cmp.paso===4){if($('btnVerFac'))$('btnVerFac').onclick=function(){verFactura(cmp.pedido);};
      $('btnSeguir').onclick=function(){cierra('cvCompra');tabCuenta='pedidos';pintaCuenta();};
      $('btnFin').onclick=function(){cierra('cvCompra');};}
  }
  function repintaCompra(){if(cmp&&cmp.paso<4&&$('cvCompra').style.display==='flex')pintaCompra();}
  function reservar(p){p.lineas.forEach(function(l){if(/^SRV/.test(l.codigo))return;var k=l.codigo+'|'+p.entrega.sucursalStock;S.reservas[k]=(S.reservas[k]||0)+l.cantidad;});}
  function emiteFactura(c,p){if(p.factura)return;p.factura=folio('fac');var m=p.pago.metodo,h=iso(hoy()),CR=window.BOMOHSA_CREDITO;
    var f={folio:p.factura,fecha:h,vence:iso(masDias(hoy(),POL.plazoDias)),monto:p.total,saldo:p.total,pagada:false,pagos:[],pedido:p.folio};
    c.credito.facturas.unshift(f);
    if(m==='credito')return;                                   // queda abierta, a 30 días
    if(m==='mixto'){CR.pagoDirecto(c,[f.folio],p.pago.tarjeta,'tarjeta');return;}   // la parte de tarjeta se aplica ya
    f.contado=true;f.vence=h;CR.pagoDirecto(c,[f.folio],p.total,m);}               // contado: nace pagada
  function crearPedido(){
    var st=P.getSt(),c=cli(),t=P.totales(),met=cmp.metodo,pv=null;
    if(met==='credito_vencida'){var vs=vencidas(c),sum=r2(vs.reduce(function(a,f){return a+saldoF(f);},0));var rc=window.BOMOHSA_CREDITO.pagoDirecto(c,vs.map(function(f){return f.folio;}),sum,'tarjeta',true);pv={monto:sum,recibo:rc.recibo};met='credito';}
    var dC=creditoDisp(c);
    var p={folio:folio('ped'),fecha:iso(hoy()),estado:cmp.metodo==='transferencia'?'pago_por_validar':'pagado',pagoVencidas:pv,lineas:JSON.parse(JSON.stringify(st.lineas)),pct:st.pct,totales:t,
      flete:cmp.flete,neto:r2(t.neto+cmp.flete),isv:r2(t.isv+cmp.flete*ISV),total:cmp.total,
      entrega:{tipo:cmp.entrega,sucursal:cmp.suc,sucursalStock:cmp.suc,zona:cmp.zona,direccion:cmp.dir},estimada:cmp.fecha,
      pago:{metodo:met,cuotas:met==='tarjeta'?cmp.cuotas:null,comprobante:cmp.comprobante||null,credito:met==='mixto'?dC:null,tarjeta:met==='mixto'?r2(cmp.total-dC):null},historial:[{e:cmp.metodo==='transferencia'?'pago_por_validar':'pagado',ts:Date.now()}],
      cliente:{nombre:st.cliente.nombre||'',empresa:c.empresa,rtn:c.rtn},asesor:c.asesor};
    if(p.estado==='pagado'){reservar(p);emiteFactura(c,p);evento('pago_confirmado',{total:p.total,metodo:met});}
    // Garantía y mantenimiento: se registran al comprar
    var gExt=p.lineas.some(function(l){return l.codigo==='SRV-GAR-EXT';}),mant=p.lineas.some(function(l){return l.codigo==='SRV-MANT-3V';});
    var eqs=p.lineas.filter(function(l){return l.tipo==='principal'&&/bomba/i.test(l.descripcion);});
    eqs.forEach(function(l){c.equipos.unshift({equipo:l.descripcion,instalado:p.fecha,garantia:iso(masDias(hoy(),gExt?730:365)),mant:mant?iso(habiles(hoy(),80)):null,pedido:p.folio});});
    p.equiposReg=eqs.length;p.mant=mant&&eqs.length?iso(habiles(hoy(),80)):null;
    c.pedidos.unshift(p);if(window.BOMOHSA_COTS)window.BOMOHSA_COTS.trasPedido(p);guarda();evento('pedido',{total:p.total,metodo:met,lineas:p.lineas.length,complementos:p.lineas.filter(function(l){return l.tipo!=='principal';}).length});
    st.cierre=st.cierre||{};st.cierre.siguiente_paso='compra_en_linea';st.cierre.pedido=p.folio;P.repintar();guardaSesion();
    cmp.pedido=p;cmp.paso=4;pintaCompra();
  }
  function verFactura(p){var c=cli();var t=p.totales||{lista:0,desc:0,serv:0,neto:p.neto,exento:0,isv:p.isv,total:p.total};
    abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN<br>SIN VALOR FISCAL</div>'+cabDoc('FACTURA',p.factura,'<div class="mute">CAI: DEMO-0000-0000 (dato de demo)</div><div class="mute">Rango autorizado: DEMO · Fecha límite de emisión: DEMO</div><div class="mute">Emitida: '+fd(p.fecha)+'</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(p.cliente&&p.cliente.empresa||c.empresa)+'</div><div><span>RTN del cliente</span>'+esc(p.cliente&&p.cliente.rtn||c.rtn||'—')+'</div><div><span>Pedido</span>'+esc(p.folio)+'</div><div><span>Forma de pago</span>'+({tarjeta:'Tarjeta'+(p.pago.cuotas&&p.pago.cuotas!=='1'?' en '+p.pago.cuotas+' cuotas':''),transferencia:'Transferencia',credito:'Crédito 30 días',mixto:'Crédito 30 días ('+L(p.pago.credito||0)+') y tarjeta ('+L(p.pago.tarjeta||0)+')'}[p.pago.metodo]||'')+'</div>'+
      (exoVig(c)?'<div><span>Constancia de exoneración</span>Guardada en la cuenta · vigente hasta '+fd(c.exoneracion.vence)+'</div>':'')+'</div>'+
      tablaDoc(p.lineas,p.pct)+(p.totales?totDoc(p.totales,p.pct||25,p.flete):'<div class="totd"><span><b>Total</b></span><span><b>'+L(p.total)+'</b></span></div>')+
      '<div class="tyc">Documento de demostración preparado por EREA Consulting. No es una factura: no tiene CAI real ni valor fiscal. En producción la emite el sistema de facturación de BOMOHSA con los requisitos de la SAR.</div></div>'+
      '<div class="acc"><button id="btnFImp">Imprimir o PDF</button><button id="btnFCer">Cerrar</button></div>');
    $('btnFCer').onclick=function(){cierra('cvDoc');};
    $('btnFImp').onclick=imprime;
  }

  /* ---------- Panel del canal (embudo de la demostración) ---------- */
  function panel(){
    var ev=S.eventos,cuenta=function(t){return ev.filter(function(e){return e.t===t;}).length;};
    var et=[['conversacion','Conversaciones'],['necesidad_confirmada','Necesidad confirmada'],['precotizacion','Precotización'],['cotizacion_formal','Cotización formal'],['compra_iniciada','Compra iniciada'],['pedido','Pedido'],['pago_confirmado','Pago confirmado']];
    var vals=et.map(function(e){return cuenta(e[0]);}),mx=Math.max.apply(null,vals.concat([1]));
    var peds=ev.filter(function(e){return e.t==='pedido';}),tick=peds.length?r2(peds.reduce(function(a,e){return a+(e.x&&e.x.total||0);},0)/peds.length):0;
    var comp=peds.length?Math.round(100*peds.filter(function(e){return e.x&&e.x.complementos>0;}).length/peds.length):0;
    abre('cvPanel','<h3>Panel del canal <span class="demo">Datos de esta demostración</span></h3><div class="sub">Lo que medirá BOMOHSA en producción, calculado aquí con las acciones hechas en este navegador.</div>'+
      '<div class="kpi"><div><b>'+peds.length+'</b><span>Pedidos</span></div><div><b>'+(tick?L(tick):'—')+'</b><span>Ticket promedio</span></div><div><b>'+(peds.length?comp+' %':'—')+'</b><span>Pedidos con complementos</span></div><div><b>'+cuenta('recompra')+'</b><span>Recompras</span></div><div><b>'+cuenta('tecnico_agendado')+'</b><span>Visitas agendadas</span></div><div><b>'+cuenta('pago_factura')+'</b><span>Pagos de facturas en línea</span></div></div>'+
      '<h3 style="font-size:15px;margin-top:16px">Embudo</h3><div class="funnel">'+et.map(function(e,i){return '<div><span style="width:170px">'+e[1]+'</span><i style="width:'+Math.max(2,Math.round(360*vals[i]/mx))+'px"></i><b>'+vals[i]+'</b></div>';}).join('')+'</div>'+
      '<div class="acc"><button id="btnResetDemo">Restablecer los datos de demostración</button></div>');
    $('btnResetDemo').onclick=function(){if(this.getAttribute('data-ok')!=='1'){this.setAttribute('data-ok','1');this.textContent='Confirmar: borrar todo y volver a los datos iniciales';this.className='go';return;}
      S=semilla();guarda();borraSesion();P.reiniciar();pintaWa(null);pintaBotonCuenta();pintaAcc();if(window.BOMOHSA_CREDITO)window.BOMOHSA_CREDITO.inicia();cierra('cvPanel');toast('Datos de demostración restablecidos.');};
  }
  var ban=document.querySelector('.banner .wrap')||document.querySelector('.banner');if(ban){var a=document.createElement('a');a.href='#';a.textContent=' Panel del canal';a.style.marginLeft='6px';a.onclick=function(e){e.preventDefault();panel();};ban.appendChild(a);var a2=document.createElement('a');a2.href='#';a2.textContent=' · Bandeja de Finanzas';a2.onclick=function(e){e.preventDefault();if(window.BOMOHSA_CREDITO)window.BOMOHSA_CREDITO.finanzas();};ban.appendChild(a2);}

  /* ---------- Botones de la barra del canal ---------- */
  $('btnComprar').onclick=abrirCompra;
  $('btnCotFormal').onclick=function(){generarCotizacion();};
  $('btnGuardarLista').onclick=guardarLista;

  /* ---------- Herramientas nuevas para el agente ---------- */
  function resumenCliente(c){var u=c.pedidos[0];
    return 'Cliente encontrado: '+c.empresa+' ('+c.segmento+'), asesor regular '+c.asesor+', sucursal '+c.sucursal+'. '+
      (exoVig(c)?'Tiene constancia de exoneración agropecuaria guardada, vigente hasta '+fd(c.exoneracion.vence)+': no la vuelvas a preguntar. ':exoVencida(c)?'Su constancia de exoneración agropecuaria venció el '+fd(c.exoneracion.vence)+': cotiza con ISV, no preguntes la exoneración y dile una vez que puede subir la renovada en «Mi cuenta». ':'Sin constancia de exoneración guardada. ')+
      (u?'Último pedido '+u.folio+' del '+fd(u.fecha)+' ('+estadoPed(u)[0]+'): '+u.lineas.map(function(l){return l.cantidad+' '+(l.unidad||'')+' de '+l.descripcion;}).join(', ')+'. ':'Sin pedidos anteriores. ')+
      (c.pedidos.length>=3?'Compra con frecuencia: ofrécele repetir su pedido de siempre. ':'')+
      (c.listas.length?'Listas guardadas: '+c.listas.map(function(l){return l.nombre;}).join(', ')+'. ':'')+
      (c.pedidos.filter(function(p){return p.estado!=='entregado';}).length?'Pedidos en curso: '+c.pedidos.filter(function(p){return p.estado!=='entregado';}).map(function(p){return p.folio+' ('+estadoPed(p)[0]+')';}).join(', ')+'. ':'')+
      (verificado(c)?'Identidad ya verificada: puedes usar consultar_cuenta.':'Identidad sin verificar: todavía no tienes sus saldos, cupo, facturas ni pagos, y no puedes decirlos. Si pregunta por su cuenta, quiere pagar o comprar a crédito, llama a verificar_identidad.');}
  tools.buscar_cliente=function(p){p=p||{};var c=buscar({rtn:p.rtn,telefono:p.telefono,empresa:p.empresa});
    if(!c) return 'No hay una cuenta con esos datos. Trátalo como cliente nuevo; puede crear su cuenta al comprar.';
    if(S.verif&&S.verif.id!==c.id){S.verif=null;pintaWa(null);}
    S.sesionCliente=c.id;guarda();pintaBotonCuenta();var st=P.getSt();st.cliente.empresa=st.cliente.empresa||c.empresa;st.cliente.es_cliente='si';st.cliente.rtn=c.rtn;
    if(exoVig(c))st.nec.exoneracion_isv='si';else if(exoVencida(c))st.nec.exoneracion_isv='no';st.asesor={regular:true,nombre:c.asesor};P.repintar();guardaSesion();evento('cliente_reconocido');
    return resumenCliente(c);};
  tools.repetir_pedido=function(p){p=p||{};var c=cli();if(!c)return 'No hay un cliente identificado. Usa primero buscar_cliente.';
    var ped=p.folio?c.pedidos.filter(function(x){return x.folio===p.folio;})[0]:c.pedidos[0];
    var lista=!ped&&p.lista?c.listas.filter(function(l){return norm(l.nombre).indexOf(norm(p.lista))>=0;})[0]:null;
    if(!ped&&!lista)return 'No encontré ese pedido o lista.';
    var ls=JSON.parse(JSON.stringify(ped?ped.lineas:lista.lineas));
    if(p.ajustes&&p.ajustes.length)p.ajustes.forEach(function(a){var d=norm(a.descripcion||a.producto||'');ls.forEach(function(l){if((a.codigo&&l.codigo===a.codigo)||(d&&norm(l.descripcion).indexOf(d)>=0))l.cantidad=Number(a.cantidad)||0;});});
    ls=ls.filter(function(l){return l.cantidad>0;});
    cargarLineas(ls);evento('recompra',{pedido:ped?ped.folio:lista.nombre});
    return 'Cargado en la precotización: '+ls.map(function(l){return l.cantidad+' '+(l.unidad||'')+' de '+l.descripcion;}).join(', ')+'. '+P.textoTot();};
  tools.consultar_pedido=function(p){p=p||{};var c=cli();if(!c)return 'No hay un cliente identificado. Usa primero buscar_cliente.';
    var ped=p.folio?c.pedidos.filter(function(x){return x.folio===p.folio;})[0]:c.pedidos[0];if(!ped)return 'No encontré ese pedido.';
    return 'Pedido '+ped.folio+' del '+fd(ped.fecha)+': '+estadoPed(ped)[0]+'. '+(ped.entrega.tipo==='domicilio'?'Entrega a domicilio':'Retiro en '+ped.entrega.sucursal)+(ped.estimada&&ped.estado!=='entregado'?', fecha estimada '+fd(ped.estimada):'')+'. Total '+L(ped.total)+'. (Estado simulado para la demostración.)';};
  tools.generar_cotizacion_formal=function(){var q=generarCotizacion();if(!q)return 'No hay líneas en la precotización.';return 'Cotización formal '+q.folio+' generada, vigente hasta el '+fd(q.vigencia)+', total '+L(q.total)+'. Quedó en pantalla y en la cuenta del cliente.';};
  tools.iniciar_compra=function(){var st=P.getSt();if(!st.lineas.length)return 'No hay líneas en la precotización.';abrirCompra();
    return 'Se abrió en pantalla la compra: el cliente ve existencias por sucursal, elige retiro o entrega a domicilio y paga con tarjeta, transferencia o crédito. Para usar su crédito debe estar verificado (verificar_identidad). Si tiene facturas vencidas, la pantalla le ofrece pagarlas y comprar en el mismo paso; si el cupo no alcanza, pago mixto o solicitar más cupo. Todo es simulado. Dile que siga los pasos en pantalla y que te avise cuando termine.';};

  pintaAcc();pintaBotonCuenta();
  if(S.verif&&!S.verif.ok&&S.verif.codigo)pintaWa(cli());
  window.BOMOHSA_CANAL={S:function(){return S;},abrirCuenta:abrirCuenta,abrirCompra:abrirCompra,panel:panel,
    k:{S:function(){return S;},guarda:guarda,evento:evento,cli:cli,buscar:buscar,hoy:hoy,iso:iso,masDias:masDias,habiles:habiles,fd:fd,r2:r2,norm:norm,dig:dig,$:$,L:L,esc:esc,toast:toast,tools:tools,P:P,POL:POL,ISV:ISV,
      abre:abre,cierra:cierra,marcaOpciones:marcaOpciones,folio:folio,saldoF:saldoF,creditoUsado:creditoUsado,creditoDisp:creditoDisp,vencidas:vencidas,exoVig:exoVig,exoVencida:exoVencida,
      verificado:verificado,enviaCodigo:enviaCodigo,validaCodigo:validaCodigo,pintaCodigo:pintaCodigo,pintaCuenta:pintaCuenta,abrirCuenta:abrirCuenta,cabDoc:cabDoc,verFactura:verFactura,imprime:imprime,
      repintaCompra:repintaCompra,pintaBotonCuenta:pintaBotonCuenta,guardaSesion:guardaSesion,setTab:function(t){tabCuenta=t;},
      cargarLineas:cargarLineas,generarCotizacion:generarCotizacion,verCotizacion:verCotizacion,abrirCompra:abrirCompra,estadoPed:estadoPed,SUC:SUC,stock:stock,editorRepetir:editorRepetir,pintaWa:pintaWa,olvidaCliente:olvidaCliente,panel:panel}};
})();
