/* BOMOHSA · Asesor Virtual · Autogestión de la cuenta (demostración)
   Estado de cuenta, facturas pagadas, calendario de vencimientos, pago de una o varias facturas, abonos,
   transferencia que se concilia con un extracto bancario simulado, recordatorios, promesa de pago,
   solicitud de cupo, constancia de exoneración, bandeja de Finanzas y herramientas del agente.
   Todo es simulado y se guarda solo en este navegador. Los datos vienen de cartera.js. */
(function(){
  var K=window.BOMOHSA_CANAL&&window.BOMOHSA_CANAL.k; if(!K) return;
  var L=K.L, esc=K.esc, toast=K.toast, $=K.$, r2=K.r2, fd=K.fd, POL=K.POL, tools=K.tools, P=K.P;

  /* ---------- Utilidades ---------- */
  function S(){return K.S();}
  function H(){return K.iso(K.hoy());}
  function D(s){return new Date(s+'T12:00:00');}
  function dif(a,b){return Math.round((D(a)-D(b))/864e5);}            // días de a respecto de b
  function mas(s,n){return K.iso(K.masDias(D(s),n));}
  function pl(n,uno,varios){return n+' '+(n===1?uno:varios);}
  function fac(c,folio){return c.credito.facturas.filter(function(f){return f.folio===folio;})[0];}
  function abiertas(c){return c.credito.facturas.filter(function(f){return !f.pagada;}).sort(function(a,b){return a.vence<b.vence?-1:a.vence>b.vence?1:(a.folio<b.folio?-1:1);});}
  function pagadas(c){return c.credito.facturas.filter(function(f){return f.pagada;}).sort(function(a,b){return (a.fechaPago||a.fecha)<(b.fechaPago||b.fecha)?1:-1;});}
  function suma(fs){return r2(fs.reduce(function(a,f){return a+K.saldoF(f);},0));}
  function tramos(c){var t={aldia:0,d30:0,d60:0,d90:0,mas:0},h=H();
    abiertas(c).forEach(function(f){var d=dif(h,f.vence),s=K.saldoF(f);if(d<=0)t.aldia+=s;else if(d<=30)t.d30+=s;else if(d<=60)t.d60+=s;else if(d<=90)t.d90+=s;else t.mas+=s;});
    Object.keys(t).forEach(function(k){t[k]=r2(t[k]);});t.vencido=r2(t.d30+t.d60+t.d90+t.mas);t.total=r2(t.aldia+t.vencido);return t;}
  function enTramite(c){return (c.credito.pagos||[]).filter(function(p){return p.estado==='por_validar'||p.estado==='revision';});}
  function diasPago(c){var fs=pagadas(c).filter(function(f){return !f.contado&&f.fechaPago;});if(!fs.length)return null;
    return Math.round(fs.reduce(function(a,f){return a+dif(f.fechaPago,f.fecha);},0)/fs.length);}
  function calendario(c){var h=H(),g={sem:[],d30:[],d60:[],mas:[]};
    abiertas(c).forEach(function(f){var d=dif(f.vence,h);if(d<0)return;(d<=7?g.sem:d<=30?g.d30:d<=60?g.d60:g.mas).push(f);});return g;}
  var EST_PAGO={aplicado:['Aplicado','ok'],conciliado:['Conciliado','ok'],por_validar:['Por validar','wait'],revision:['En revisión de Finanzas','bad'],rechazado:['Rechazado','bad']};
  var MET={tarjeta:'Tarjeta',transferencia:'Transferencia',credito:'Crédito'};

  /* ---------- Estilos ---------- */
  var css=document.createElement('style');css.textContent=[
    '.subt{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}',
    '.subt button{border:1px solid var(--line2);border-radius:16px;background:#fff;color:var(--mute);font-size:13px;padding:4px 12px}',
    '.subt button.on{background:var(--field);border-color:var(--field);color:#fff;font-weight:bold}',
    '.subt button:hover{background:var(--field);border-color:var(--field);color:#fff}',
    '.alerta{background:#FDEDE8;border:1px solid #f1c3b6;color:#7a2e1b;border-radius:8px;padding:8px 12px;font-size:14px;margin:0 0 10px}',
    '.aviso{background:#FFF3DC;border:1px solid #F4A833;color:#6b4700;border-radius:8px;padding:8px 12px;font-size:14px;margin:0 0 10px}',
    '.reloj{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--mute);margin:0 0 10px}',
    '.reloj button{font-size:12px;padding:2px 8px}',
    '.aging{display:flex;height:14px;border-radius:7px;overflow:hidden;background:#e3e8ec;margin:8px 0 4px}',
    '.aging i{display:block;height:100%}',
    '.leyAg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--mute)}',
    '.leyAg span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;background:var(--c)}',
    '.cal{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-top:10px}',
    '.cal div{border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px}',
    '.cal b{display:block;color:var(--field);font-size:16px}',
    '.bub{background:#E7F7EE;border:1px solid #b9e4c9;border-radius:10px;padding:6px 10px;font-size:13px;color:#14452a;margin:4px 0}',
    '.bub.om{background:#f1f4f6;border-color:#dfe5ea;color:var(--mute)}',
    '.bub small{display:block;color:var(--mute)}',
    '.scroll{max-height:340px;overflow:auto;border:1px solid var(--line);border-radius:8px}',
    '.scroll table{margin:0}',
    '.cv h4{margin:14px 0 6px;color:var(--ink);font-size:14px}',
    '.cv td.n,.cv th.n{text-align:right;white-space:nowrap}'
  ].join('\n');document.head.appendChild(css);
  var COL={aldia:'#2E7D4F',d30:'#F4A833',d60:'#E07B2A',d90:'#C8553A',mas:'#8E2F1F'};
  var NOM={aldia:'Al día',d30:'1 a 30 días',d60:'31 a 60 días',d90:'61 a 90 días',mas:'Más de 90 días'};

  /* ---------- Recordatorios y promesas de pago ---------- */
  function aviso(c,o){c.avisos=c.avisos||[];c.avisos.unshift({key:o.key||('x'+Date.now()+'-'+Math.floor(Math.random()*1e6)),fecha:o.fecha||H(),tipo:o.tipo,folio:o.folio||null,texto:o.texto,omitido:!!o.omitido,nota:o.nota||''});}
  function txtAviso(f,k){var s=L(K.saldoF(f));
    return k<0?'«Buen día. Su factura '+f.folio+' por '+s+' vence el '+fd(f.vence)+'. Puede pagarla en línea desde Mi cuenta.»'
      :k===0?'«Su factura '+f.folio+' por '+s+' vence hoy. Puede pagarla en línea en un minuto.»'
      :'«Su factura '+f.folio+' por '+s+' venció el '+fd(f.vence)+'. Para mantener activo su crédito, páguela desde Mi cuenta o díganos qué día va a pagar.»';}
  function procesa(c){var h=H();c.avisos=c.avisos||[];c.promesas=c.promesas||[];c.solicitudes=c.solicitudes||[];c.prefs=c.prefs||{recordatorios:true};c.credito.pagos=c.credito.pagos||[];c.credito.notas=c.credito.notas||[];
    c.promesas.forEach(function(p){if(p.estado!=='vigente')return;
      var pend=p.facturas.filter(function(x){var f=fac(c,x);return f&&!f.pagada;});
      if(!pend.length){p.estado='cumplida';return;}
      if(p.fecha<h){p.estado='incumplida';aviso(c,{key:'prom|'+p.creada+'|'+p.fecha,fecha:mas(p.fecha,1),tipo:'promesa',texto:'«Teníamos registrado su pago de '+L(p.monto)+' para el '+fd(p.fecha)+' y todavía no lo vemos. ¿Nos confirma una nueva fecha o lo paga en línea?»'});}});
    abiertas(c).forEach(function(f){if(f.contado)return;POL.avisosDias.forEach(function(k){var dia=mas(f.vence,k);if(dia>h)return;var key=f.folio+'|'+k;
      if(c.avisos.some(function(a){return a.key===key;}))return;
      var prom=c.promesas.filter(function(p){return p.facturas.indexOf(f.folio)>=0&&p.creada<=dia&&p.fecha>=dia&&p.estado!=='reemplazada';})[0];
      var om=!!prom||!c.prefs.recordatorios;
      aviso(c,{key:key,fecha:dia,tipo:k<0?'previo':k===0?'dia':'posterior',folio:f.folio,texto:txtAviso(f,k),omitido:om,nota:prom?'No se envió: hay una promesa de pago para el '+fd(prom.fecha):(!c.prefs.recordatorios?'No se envió: el cliente desactivó los recordatorios':'')});});});
    c.avisos.sort(function(a,b){return a.fecha<b.fecha?1:a.fecha>b.fecha?-1:0;});}
  function procesaTodo(){S().clientes.forEach(procesa);}
  function registrarPromesa(c,fecha,monto,origen){var h=H();
    if(!fecha||fecha<=h)return {error:'La fecha debe ser posterior a hoy ('+fd(h)+').'};
    if(dif(fecha,h)>30)return {error:'La fecha no puede pasar de 30 días.'};
    var vs=K.vencidas(c),fs=vs.length?vs:abiertas(c).slice(0,1);if(!fs.length)return {error:'No tiene facturas por pagar.'};
    c.promesas.forEach(function(p){if(p.estado==='vigente')p.estado='reemplazada';});
    var pr={creada:h,fecha:fecha,monto:r2(monto&&monto>0?Math.min(monto,suma(fs)):suma(fs)),facturas:fs.map(function(f){return f.folio;}),estado:'vigente',origen:origen||'cliente'};
    c.promesas.unshift(pr);aviso(c,{tipo:'promesa',texto:'«Registramos su compromiso de pagar '+L(pr.monto)+' el '+fd(pr.fecha)+'. Gracias.»'});
    K.evento('promesa',{monto:pr.monto});procesa(c);K.guarda();return pr;}

  /* ---------- Pagos ---------- */
  function reparte(c,folios,monto){var fs=folios.map(function(x){return fac(c,x);}).filter(function(f){return f&&!f.pagada;}).sort(function(a,b){return a.vence<b.vence?-1:1;}),r=[],q=r2(monto);
    fs.forEach(function(f){if(q<=0.005)return;var m=r2(Math.min(K.saldoF(f),q));r.push({folio:f.folio,monto:m});q=r2(q-m);});return r;}
  function aplica(c,p){p.aplic.forEach(function(a){var f=fac(c,a.folio);if(!f)return;f.saldo=r2(K.saldoF(f)-a.monto);f.pagos=f.pagos||[];if(f.pagos.indexOf(p.recibo)<0)f.pagos.push(p.recibo);
    if(f.saldo<=0.005){f.saldo=0;f.pagada=true;f.fechaPago=p.fecha;}});}
  function nuevoPago(c,o){var p={recibo:K.folio('rec'),fecha:H(),ts:Date.now(),monto:r2(o.monto),metodo:o.metodo,estado:o.estado,aplic:o.aplic,ref:o.ref||null,comprobante:o.comprobante||null,montoBanco:o.montoBanco!=null?r2(o.montoBanco):null};
    c.credito.pagos=c.credito.pagos||[];c.credito.pagos.unshift(p);if(p.estado==='aplicado'||p.estado==='conciliado')aplica(c,p);return p;}
  /* Pago que no pasa por el formulario: contado de una compra, parte de tarjeta de un pago mixto, vencidas pagadas al comprar */
  function pagoDirecto(c,folios,monto,metodo,ev){var p=nuevoPago(c,{monto:monto,metodo:metodo,estado:metodo==='transferencia'?'conciliado':'aplicado',aplic:reparte(c,folios,monto)});
    if(ev)K.evento('pago_factura',{monto:p.monto,metodo:metodo});procesa(c);K.guarda();return p;}
  /* Conciliación: el extracto bancario simulado llega unos segundos después y se cruza por monto y referencia */
  function concilia(forzar){var cambio=false;
    S().clientes.forEach(function(c){(c.credito.pagos||[]).forEach(function(p){if(p.estado!=='por_validar')return;if(!forzar&&Date.now()-p.ts<POL.segundosConciliacion*1000)return;
      if(p.ref&&Math.abs((p.montoBanco||0)-p.monto)<0.01){p.estado='conciliado';p.conciliado=H();aplica(c,p);K.evento('pago_conciliado',{monto:p.monto});
        aviso(c,{tipo:'pago',texto:'«Recibimos su transferencia de '+L(p.monto)+' (referencia '+p.ref+'). Su pago quedó aplicado. Recibo '+p.recibo+'.»'});}
      else{p.estado='revision';p.motivo=!p.ref?'El comprobante no trae número de referencia':'El banco registra '+L(p.montoBanco||0)+' y el cliente declaró '+L(p.monto);}
      cambio=true;procesa(c);});});
    if(cambio){K.guarda();refresca();}return cambio;}

  /* ---------- Refrescar lo que esté abierto ---------- */
  function refresca(){var c=K.cli();
    if(c&&K.verificado(c)&&$('cvCuenta').style.display==='flex'&&document.getElementById('tabCt'))K.pintaCuenta();
    if($('cvPanel').style.display==='flex'&&$('cvPanel').querySelector('[data-fin]'))finanzas();
    K.repintaCompra();K.pintaBotonCuenta();}

  /* ---------- Formulario de pago ---------- */
  var pg=null;
  function elegidas(){return Object.keys(pg.sel).filter(function(k){return pg.sel[k];});}
  function abrirPago(c,pre,despues){pre=pre||{};var ab=abiertas(c);if(!ab.length){toast('No tiene facturas por pagar.');return false;}
    var vs=K.vencidas(c),sel={};
    (pre.folios&&pre.folios.length?pre.folios:(vs.length?vs.map(function(f){return f.folio;}):[ab[0].folio])).forEach(function(x){var f=fac(c,x);if(f&&!f.pagada)sel[x]=true;});
    if(!Object.keys(sel).length)sel[ab[0].folio]=true;
    pg={sel:sel,monto:pre.monto>0?pre.monto:null,metodo:pre.metodo||'tarjeta',ref:'',montoBanco:null,comp:'',despues:despues||null};
    pintaPago(c);return true;}
  function pintaPago(c){var ab=abiertas(c),h=H(),tot=suma(elegidas().map(function(x){return fac(c,x);})),monto=pg.monto!=null?r2(Math.min(pg.monto,tot)):tot;
    var html='<h3>Pagar facturas <span class="demo">Pago simulado</span></h3><div class="sub">'+esc(c.empresa)+' · elija qué paga y cómo</div>'+
      '<div class="scroll"><table><thead><tr><th></th><th>Factura</th><th>Vence</th><th>Estado</th><th class="n">Saldo</th></tr></thead><tbody>'+ab.map(function(f){var d=dif(h,f.vence);
        return '<tr><td><input type="checkbox" data-f="'+esc(f.folio)+'"'+(pg.sel[f.folio]?' checked':'')+'></td><td>'+esc(f.folio)+'</td><td>'+fd(f.vence)+'</td><td><span class="est '+(d>0?'bad':'wait')+'">'+(d>0?'Vencida hace '+pl(d,'día','días'):d===0?'Vence hoy':'Vence en '+pl(-d,'día','días'))+'</span></td><td class="n">'+L(K.saldoF(f))+'</td></tr>';}).join('')+'</tbody></table></div>'+
      '<div class="ficha" style="margin:10px 0"><div><span>Facturas elegidas</span><b id="pgSel">'+elegidas().length+' · '+L(tot)+'</b></div><div><span>Monto a pagar (puede abonar una parte)</span><input id="pgMonto" type="number" step="0.01" min="1" value="'+monto.toFixed(2)+'" style="font:inherit;font-size:15px;padding:4px 6px;border:1px solid var(--line2);border-radius:5px;width:150px"></div></div>'+
      '<p class="mute">Si paga menos que el total elegido, el abono se aplica primero a la factura más antigua.</p>'+
      '<div id="optPg"><label class="opt'+(pg.metodo==='tarjeta'?' sel':'')+'"><input type="radio" name="pgm" value="tarjeta"'+(pg.metodo==='tarjeta'?' checked':'')+'><div><b>Tarjeta de crédito o débito</b><div class="m">Pago en la pasarela segura del banco: BOMOHSA no ve ni guarda los datos de su tarjeta.</div></div></label>'+
      '<label class="opt'+(pg.metodo==='transferencia'?' sel':'')+'"><input type="radio" name="pgm" value="transferencia"'+(pg.metodo==='transferencia'?' checked':'')+'><div><b>Transferencia o depósito</b><div class="m">Cuenta BOMOHSA en Banco de demostración, número 0000-000000 (dato de demo). Su comprobante se cruza solo con el extracto del banco, por monto y referencia.</div>'+
        (pg.metodo==='transferencia'?'<div class="linea" style="margin-top:6px;align-items:flex-end"><label class="fi" style="margin:0">Número de referencia<input id="pgRef" value="'+esc(pg.ref)+'" placeholder="Ej.: TRF-458812" style="width:160px"></label><label class="fi" style="margin:0">Monto del comprobante<input id="pgBanco" type="number" step="0.01" value="'+(pg.montoBanco!=null?pg.montoBanco:monto).toFixed(2)+'" style="width:140px"></label><label class="fi" style="margin:0">Comprobante<input type="file" id="pgComp" accept="image/*,application/pdf"></label></div>'+(pg.comp?'<div class="mute">Archivo: '+esc(pg.comp)+'</div>':''):'')+'</div></label></div>'+
      '<div class="acc"><button class="go" id="btnPgOk">'+(pg.metodo==='tarjeta'?'Pagar '+L(monto)+' en la pasarela (simulada)':'Enviar comprobante por '+L(monto))+'</button><button id="btnPgCan">Cancelar</button></div>';
    K.abre('cvDoc',html);
    function lee(){var v=Number($('pgMonto').value);pg.monto=v>0?v:null;if($('pgRef'))pg.ref=$('pgRef').value.trim();if($('pgBanco')){var b=Number($('pgBanco').value);pg.montoBanco=b>0?b:null;}}
    [].forEach.call(document.querySelectorAll('#cvDoc input[data-f]'),function(ch){ch.onchange=function(){pg.sel[ch.getAttribute('data-f')]=ch.checked;pg.monto=null;pg.montoBanco=null;if($('pgRef'))pg.ref=$('pgRef').value.trim();pintaPago(c);};});
    $('pgMonto').onchange=function(){lee();pg.montoBanco=null;pintaPago(c);};
    K.marcaOpciones('#cvDoc');[].forEach.call(document.querySelectorAll('#optPg .opt'),function(o){o._cb=function(){lee();pg.metodo=o.querySelector('input[type=radio]').value;pintaPago(c);};});
    if($('pgComp'))$('pgComp').onchange=function(){pg.comp=this.files[0]?this.files[0].name:'';};
    $('btnPgCan').onclick=function(){K.cierra('cvDoc');};
    $('btnPgOk').onclick=function(){lee();var m=r2(Math.min(pg.monto||0,tot));
      if(!elegidas().length){toast('Elija al menos una factura.');return;}
      if(!(m>0)){toast('Escriba el monto a pagar.');return;}
      var folios=elegidas(),antes=K.vencidas(c).length,b=this;
      if(pg.metodo==='transferencia'){
        if(!pg.ref){toast('Escriba el número de referencia de la transferencia.');return;}
        if(!pg.comp){toast('Suba el comprobante de la transferencia.');return;}
        var p=nuevoPago(c,{monto:m,metodo:'transferencia',estado:'por_validar',aplic:reparte(c,folios,m),ref:pg.ref,comprobante:pg.comp,montoBanco:pg.montoBanco!=null?pg.montoBanco:m});
        K.evento('pago_factura',{monto:m,metodo:'transferencia'});K.guarda();K.cierra('cvDoc');
        toast('Comprobante recibido: pago '+p.recibo+' por validar. Se cruza con el extracto del banco en unos segundos.');
        setTimeout(function(){concilia();},POL.segundosConciliacion*1000+200);refresca();if(pg.despues)pg.despues(p);return;}
      b.disabled=true;b.textContent='Conectando con la pasarela…';
      setTimeout(function(){var p=nuevoPago(c,{monto:m,metodo:'tarjeta',estado:'aplicado',aplic:reparte(c,folios,m)});
        K.evento('pago_factura',{monto:m,metodo:'tarjeta'});procesa(c);K.guarda();K.cierra('cvDoc');
        toast('Pago aprobado (simulado): '+L(m)+'. Recibo '+p.recibo+'.'+(antes&&!K.vencidas(c).length?' Su crédito quedó desbloqueado.':''));
        refresca();if(pg.despues)pg.despues(p);},1200);};
  }

  /* ---------- Documentos ---------- */
  function pieDoc(t){return '<div class="tyc">'+t+' Documento de demostración preparado por EREA Consulting con datos ficticios; no tiene valor fiscal ni legal.</div>';}
  function botonesDoc(){return '<div class="acc"><button id="btnDImp">Imprimir o PDF</button><button id="btnDCer">Cerrar</button></div>';}
  function atarDoc(){$('btnDCer').onclick=function(){K.cierra('cvDoc');};$('btnDImp').onclick=K.imprime;}
  function tablaTramos(t){return '<table><thead><tr>'+Object.keys(NOM).map(function(k){return '<th class="n">'+NOM[k]+'</th>';}).join('')+'<th class="n">Saldo total</th></tr></thead><tbody><tr>'+Object.keys(NOM).map(function(k){return '<td class="n">'+L(t[k])+'</td>';}).join('')+'<td class="n"><b>'+L(t.total)+'</b></td></tr></tbody></table>';}
  function verEstadoCuenta(c){var t=tramos(c),h=H(),ab=abiertas(c),tr=enTramite(c),ps=(c.credito.pagos||[]).slice(0,8);
    K.abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN</div>'+K.cabDoc('ESTADO DE CUENTA','Al '+fd(h),'<div class="mute">Plazo del crédito: '+POL.plazoDias+' días</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(c.empresa)+'</div><div><span>RTN</span>'+esc(c.rtn||'—')+'</div><div><span>Asesor</span>'+esc(c.asesor)+'</div><div><span>Límite de crédito</span>'+L(c.credito.limite)+'</div><div><span>Saldo</span>'+L(t.total)+'</div><div><span>Disponible</span>'+L(K.creditoDisp(c))+'</div></div>'+
      '<h4>Saldo por antigüedad</h4>'+tablaTramos(t)+
      '<h4>Facturas por pagar</h4>'+(ab.length?'<table><thead><tr><th>Factura</th><th>Emisión</th><th>Vence</th><th>Situación</th><th class="n">Monto</th><th class="n">Abonado</th><th class="n">Saldo</th></tr></thead><tbody>'+ab.map(function(f){var d=dif(h,f.vence);
        return '<tr><td>'+esc(f.folio)+'</td><td>'+fd(f.fecha)+'</td><td>'+fd(f.vence)+'</td><td>'+(d>0?'Vencida hace '+pl(d,'día','días'):'Por vencer')+'</td><td class="n">'+L(f.monto)+'</td><td class="n">'+L(r2(f.monto-K.saldoF(f)))+'</td><td class="n">'+L(K.saldoF(f))+'</td></tr>';}).join('')+
        '<tr><td colspan="6"><b>Total</b></td><td class="n"><b>'+L(t.total)+'</b></td></tr></tbody></table>':'<p class="mute">No tiene facturas por pagar.</p>')+
      (tr.length?'<h4>Pagos en trámite (todavía no reducen el saldo)</h4><table><tbody>'+tr.map(function(p){return '<tr><td>'+esc(p.recibo)+'</td><td>'+fd(p.fecha)+'</td><td>'+EST_PAGO[p.estado][0]+'</td><td class="n">'+L(p.monto)+'</td></tr>';}).join('')+'</tbody></table>':'')+
      '<h4>Últimos pagos</h4>'+(ps.length?'<table><thead><tr><th>Recibo</th><th>Fecha</th><th>Forma</th><th>Estado</th><th class="n">Monto</th></tr></thead><tbody>'+ps.map(function(p){return '<tr><td>'+esc(p.recibo)+'</td><td>'+fd(p.fecha)+'</td><td>'+(MET[p.metodo]||p.metodo)+'</td><td>'+EST_PAGO[p.estado][0]+'</td><td class="n">'+L(p.monto)+'</td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin pagos registrados.</p>')+
      pieDoc('El saldo no incluye intereses por mora.')+'</div>'+botonesDoc());
    atarDoc();K.evento('estado_cuenta');}
  function verRecibo(c,p){
    K.abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN</div>'+K.cabDoc('RECIBO DE PAGO',p.recibo,'<div class="mute">Fecha: '+fd(p.fecha)+'</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(c.empresa)+'</div><div><span>Forma de pago</span>'+(MET[p.metodo]||p.metodo)+'</div><div><span>Estado</span>'+EST_PAGO[p.estado][0]+'</div>'+(p.ref?'<div><span>Referencia</span>'+esc(p.ref)+'</div>':'')+'<div><span>Monto</span><b>'+L(p.monto)+'</b></div></div>'+
      '<table><thead><tr><th>Factura</th><th class="n">Monto aplicado</th></tr></thead><tbody>'+p.aplic.map(function(a){return '<tr><td>'+esc(a.folio)+'</td><td class="n">'+L(a.monto)+'</td></tr>';}).join('')+'</tbody></table>'+
      (p.estado==='por_validar'||p.estado==='revision'?'<p class="mute">Este pago todavía no se aplica a las facturas: está '+EST_PAGO[p.estado][0].toLowerCase()+'.</p>':'')+pieDoc('')+'</div>'+botonesDoc());atarDoc();}
  function verFacturaHist(c,f){var p=f.pedido&&c.pedidos.filter(function(x){return x.folio===f.pedido;})[0];if(p&&p.factura){K.verFactura(p);return;}
    K.abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN<br>SIN VALOR FISCAL</div>'+K.cabDoc('FACTURA',f.folio,'<div class="mute">CAI: DEMO-0000-0000 (dato de demo)</div><div class="mute">Emitida: '+fd(f.fecha)+'</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(c.empresa)+'</div><div><span>RTN del cliente</span>'+esc(c.rtn||'—')+'</div><div><span>Condición</span>'+(f.contado?'Contado':'Crédito '+POL.plazoDias+' días · vence el '+fd(f.vence))+'</div><div><span>Estado</span>'+(f.pagada?'Pagada el '+fd(f.fechaPago):'Saldo '+L(K.saldoF(f)))+'</div></div>'+
      '<div class="totd"><span>Subtotal</span><span>'+L(r2(f.monto/1.15))+'</span><span>ISV 15 %</span><span>'+L(r2(f.monto-f.monto/1.15))+'</span><span><b>Total</b></span><span><b>'+L(f.monto)+'</b></span></div>'+
      pieDoc('El detalle de líneas de las facturas históricas no se generó para la demostración.')+'</div>'+botonesDoc());atarDoc();}
  function verNota(c,n){
    K.abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN</div>'+K.cabDoc('NOTA DE CRÉDITO',n.folio,'<div class="mute">Emitida: '+fd(n.fecha)+'</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc(c.empresa)+'</div><div><span>Factura relacionada</span>'+esc(n.factura||'—')+'</div><div><span>Motivo</span>'+esc(n.motivo)+'</div><div><span>Monto</span><b>'+L(n.monto)+'</b></div></div>'+pieDoc('')+'</div>'+botonesDoc());atarDoc();}

  /* ---------- Formularios: promesa, cupo, constancia ---------- */
  function abrirPromesa(c){var vs=K.vencidas(c),fs=vs.length?vs:abiertas(c).slice(0,1);if(!fs.length){toast('No tiene facturas por pagar.');return;}
    K.abre('cvDoc','<h3>Registrar fecha de pago <span class="demo">Simulado</span></h3><div class="sub">'+(vs.length?'Para '+pl(vs.length,'factura vencida','facturas vencidas'):'Para su próxima factura')+' por '+L(suma(fs))+'. Mientras la fecha esté vigente no le enviamos más recordatorios de esas facturas.</div>'+
      '<label class="fi">¿Qué día va a pagar?<input type="date" id="inProm" min="'+mas(H(),1)+'" max="'+mas(H(),30)+'" value="'+K.iso(K.habiles(K.hoy(),3))+'" style="max-width:190px"></label>'+
      '<p class="mute">El compromiso no cambia el vencimiento ni desbloquea el crédito: eso ocurre al pagar.</p>'+
      '<div class="acc"><button class="go" id="btnPromOk">Registrar</button><button id="btnPromCan">Cancelar</button></div>');
    $('btnPromCan').onclick=function(){K.cierra('cvDoc');};
    $('btnPromOk').onclick=function(){var r=registrarPromesa(c,$('inProm').value,null,'cliente');if(r.error){toast(r.error);return;}K.cierra('cvDoc');toast('Compromiso registrado para el '+fd(r.fecha)+'.');refresca();};}
  function solicitarCupo(c,pre){pre=pre||{};var lim=c.credito.limite,pend=(c.solicitudes||[]).filter(function(s){return s.estado==='en_evaluacion';})[0];
    if(pend){toast('Ya tiene la solicitud '+pend.folio+' en evaluación por '+L(pend.monto)+'.');return pend;}
    var sug=pre.monto>0?pre.monto:(lim?Math.round(lim*1.5/10000)*10000:100000);
    K.abre('cvDoc','<h3>'+(lim?'Solicitar más cupo':'Solicitar crédito')+' <span class="demo">Simulado</span></h3><div class="sub">'+(lim?'Su cupo actual es de '+L(lim)+'.':'Hoy compra de contado.')+' La solicitud la evalúa Finanzas de BOMOHSA; aquí no se aprueba en automático.</div>'+
      '<label class="fi">Cupo que solicita (L)<input type="number" id="inCupo" min="10000" step="5000" value="'+sug+'" style="max-width:190px"></label>'+
      '<label class="fi">¿Para qué lo necesita?<input id="inCupoMot" value="'+esc(pre.motivo||'')+'" placeholder="Por ejemplo: proyecto de riego, temporada alta, compras semanales"></label>'+
      '<label class="fi">Estados financieros o referencias (opcional)<input type="file" id="inCupoDoc"></label>'+
      '<div class="acc"><button class="go" id="btnCupoOk">Enviar solicitud</button><button id="btnCupoCan">Cancelar</button></div>');
    $('btnCupoCan').onclick=function(){K.cierra('cvDoc');};
    $('btnCupoOk').onclick=function(){var m=Number($('inCupo').value);if(!(m>lim)){toast(lim?'El cupo solicitado debe ser mayor que el actual.':'Escriba el cupo que solicita.');return;}
      var s={folio:K.folio('sol'),tipo:lim?'aumento':'nuevo',monto:r2(m),motivo:$('inCupoMot').value.trim(),fecha:H(),estado:'en_evaluacion'};
      c.solicitudes=c.solicitudes||[];c.solicitudes.unshift(s);K.evento('solicitud_cupo',{monto:m});K.guarda();K.cierra('cvDoc');toast('Solicitud '+s.folio+' enviada: queda en evaluación de Finanzas.');refresca();};
    return null;}
  function subirConstancia(c){
    K.abre('cvDoc','<h3>Constancia de exoneración del ISV <span class="demo">Simulado</span></h3><div class="sub">Suba la constancia agropecuaria renovada. Queda guardada en su cuenta y no se la volvemos a pedir hasta que venza.</div>'+
      '<label class="fi">Archivo de la constancia<input type="file" id="inCons" accept="image/*,application/pdf"></label>'+
      '<label class="fi">Vigente hasta<input type="date" id="inConsV" min="'+mas(H(),1)+'" value="'+mas(H(),365)+'" style="max-width:190px"></label>'+
      '<p class="mute">Mientras Finanzas la valida, sus compras llevan ISV.</p>'+
      '<div class="acc"><button class="go" id="btnConsOk">Enviar constancia</button><button id="btnConsCan">Cancelar</button></div>');
    $('btnConsCan').onclick=function(){K.cierra('cvDoc');};
    $('btnConsOk').onclick=function(){var f=$('inCons').files[0],v=$('inConsV').value;if(!f){toast('Suba el archivo de la constancia.');return;}if(!v||v<=H()){toast('Escriba hasta cuándo está vigente.');return;}
      c.exoneracion=c.exoneracion||{};c.exoneracion.pendiente={archivo:f.name,vence:v,fecha:H()};K.evento('constancia_subida');K.guarda();K.cierra('cvDoc');toast('Constancia recibida: queda por validar.');refresca();};}

  /* ---------- Pestaña «Crédito y pagos» de Mi cuenta ---------- */
  var sub='resumen';
  function reloj(){var o=S().offset||0;return '<div class="reloj"><span>Fecha del demo: <b>'+fd(H())+'</b>'+(o?' (adelantada '+pl(o,'día','días')+')':'')+'</span><button data-c="dia" data-v="1">Adelantar 1 día</button><button data-c="dia" data-v="5">Adelantar 5 días</button>'+(o?'<button data-c="dia" data-v="0">Volver a hoy</button>':'')+'<span class="demo">Demo</span></div>';}
  function pintaCredito(c,ct){procesa(c);
    var h=H(),t=tramos(c),lim=c.credito.limite,disp=K.creditoDisp(c),vs=K.vencidas(c),ab=abiertas(c),pa=pagadas(c),tr=enTramite(c),g=calendario(c);
    var tabs=[['resumen','Resumen'],['porpagar','Por pagar ('+ab.length+')'],['pagadas','Pagadas ('+pa.length+')'],['avisos','Avisos y compromisos'],['docs','Documentos'],['cupo','Cupo y exoneración']];
    var html=reloj();
    if(vs.length)html+='<div class="alerta"><b>Crédito bloqueado.</b> Tiene '+pl(vs.length,'factura vencida','facturas vencidas')+' por '+L(t.vencido)+'; la más antigua venció hace '+pl(dif(h,vs.sort(function(a,b){return a.vence<b.vence?-1:1;})[0].vence),'día','días')+'. Al pagarlas, su crédito se desbloquea en el momento.</div>';
    if(tr.length)html+='<div class="aviso">Tiene '+pl(tr.length,'pago en trámite','pagos en trámite')+' por '+L(r2(tr.reduce(function(a,p){return a+p.monto;},0)))+': todavía no reducen su saldo.</div>';
    html+='<div class="subt">'+tabs.map(function(x){return '<button data-c="sub" data-v="'+x[0]+'" class="'+(sub===x[0]?'on':'')+'">'+x[1]+'</button>';}).join('')+'</div>';
    if(sub==='resumen'){
      html+=lim?'<div class="kpi"><div><b>'+L(lim)+'</b><span>Límite</span></div><div><b>'+L(t.total)+'</b><span>Saldo</span></div><div><b style="color:'+(t.vencido?'var(--neg)':'var(--field)')+'">'+L(t.vencido)+'</b><span>Vencido</span></div><div><b>'+L(disp)+'</b><span>Disponible</span></div></div>'
        :'<p class="mute">Hoy compra de contado: no tiene crédito aprobado. Puede solicitarlo en «Cupo y exoneración».</p>';
      if(t.total>0){html+='<h4>Saldo por antigüedad</h4><div class="aging">'+Object.keys(NOM).map(function(k){return t[k]?'<i style="width:'+(100*t[k]/t.total)+'%;background:'+COL[k]+'" title="'+NOM[k]+': '+L(t[k])+'"></i>':'';}).join('')+'</div><div class="leyAg">'+Object.keys(NOM).filter(function(k){return t[k];}).map(function(k){return '<span style="--c:'+COL[k]+'">'+NOM[k]+': <b>'+L(t[k])+'</b></span>';}).join('')+'</div>';
        function celda(tit,fs){return '<div><span class="mute">'+tit+'</span><b>'+L(suma(fs))+'</b>'+(fs.length?fs.map(function(f){return esc(f.folio)+' · '+fd(f.vence);}).join('<br>'):'Sin vencimientos')+'</div>';}
        html+='<h4>Próximos vencimientos</h4><div class="cal">'+celda('Esta semana (hasta el '+fd(mas(h,7))+')',g.sem)+celda('De 8 a 30 días',g.d30)+celda('De 31 a 60 días',g.d60)+'</div>';}
      html+='<div class="acc">'+(vs.length?'<button class="go" data-c="pagarV">Pagar lo vencido ('+L(t.vencido)+')</button>':'')+(ab.length?'<button '+(vs.length?'':'class="go" ')+'data-c="pagar">Pagar facturas</button>':'')+
        (lim||ab.length?'<button data-c="edc">Estado de cuenta</button>':'')+(ab.length?'<button data-c="prom">Registrar fecha de pago</button>':'')+'</div>';
    }
    if(sub==='porpagar'){
      html+=ab.length?'<div class="scroll"><table><thead><tr><th>Factura</th><th>Emisión</th><th>Vence</th><th>Situación</th><th class="n">Monto</th><th class="n">Saldo</th><th></th></tr></thead><tbody>'+ab.map(function(f){var d=dif(h,f.vence),abo=r2(f.monto-K.saldoF(f));
        return '<tr><td>'+esc(f.folio)+'</td><td>'+fd(f.fecha)+'</td><td>'+fd(f.vence)+'</td><td><span class="est '+(d>0?'bad':'wait')+'">'+(d>0?'Vencida hace '+pl(d,'día','días'):d===0?'Vence hoy':'Vence en '+pl(-d,'día','días'))+'</span>'+(abo>0?'<div class="mute">Abonado '+L(abo)+'</div>':'')+'</td><td class="n">'+L(f.monto)+'</td><td class="n"><b>'+L(K.saldoF(f))+'</b></td><td><div class="linea"><button data-c="pagarF" data-v="'+esc(f.folio)+'">Pagar</button><button data-c="verF" data-v="'+esc(f.folio)+'">Factura</button></div></td></tr>';}).join('')+
        '<tr><td colspan="5"><b>Total por pagar</b></td><td class="n"><b>'+L(t.total)+'</b></td><td></td></tr></tbody></table></div><div class="acc"><button class="go" data-c="pagarT">Pagar varias o todas</button></div>':'<p class="mute">No tiene facturas por pagar.</p>';
    }
    if(sub==='pagadas'){
      html+=pa.length?'<div class="scroll"><table><thead><tr><th>Factura</th><th>Emisión</th><th>Pagada el</th><th>Puntualidad</th><th>Forma de pago</th><th class="n">Monto</th><th></th></tr></thead><tbody>'+pa.map(function(f){var d=f.fechaPago&&!f.contado?dif(f.fechaPago,f.vence):0,pg0=(c.credito.pagos||[]).filter(function(p){return (f.pagos||[]).indexOf(p.recibo)>=0;})[0];
        return '<tr><td>'+esc(f.folio)+'</td><td>'+fd(f.fecha)+'</td><td>'+fd(f.fechaPago)+'</td><td>'+(f.contado?'<span class="est run">Contado</span>':d>0?'<span class="est wait">'+pl(d,'día','días')+' tarde</span>':'<span class="est ok">A tiempo</span>')+'</td><td>'+(pg0?(MET[pg0.metodo]||pg0.metodo):'—')+'</td><td class="n">'+L(f.monto)+'</td><td><div class="linea"><button data-c="verF" data-v="'+esc(f.folio)+'">Factura</button>'+(pg0?'<button data-c="verR" data-v="'+esc(pg0.recibo)+'">Recibo</button>':'')+'</div></td></tr>';}).join('')+'</tbody></table></div><p class="mute">Historial de los últimos doce meses.</p>':'<p class="mute">Todavía no tiene facturas pagadas.</p>';
    }
    if(sub==='avisos'){var pr=c.promesas||[],av=(c.avisos||[]).slice(0,20);
      html+='<label style="display:flex;gap:8px;align-items:center;font-size:14px;margin-bottom:8px"><input type="checkbox" id="chkRec"'+(c.prefs.recordatorios?' checked':'')+'> Quiero recibir recordatorios por WhatsApp: 5 días antes, el día del vencimiento y 3 días después</label>'+
        '<h4>Compromisos de pago</h4>'+(pr.length?'<table><thead><tr><th>Registrado</th><th>Fecha comprometida</th><th>Facturas</th><th>Estado</th><th class="n">Monto</th></tr></thead><tbody>'+pr.map(function(p){var e={vigente:['Vigente','wait'],cumplida:['Cumplido','ok'],incumplida:['No se cumplió','bad'],reemplazada:['Reemplazado','run']}[p.estado];
          return '<tr><td>'+fd(p.creada)+'</td><td>'+fd(p.fecha)+'</td><td>'+esc(p.facturas.join(', '))+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span></td><td class="n">'+L(p.monto)+'</td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin compromisos registrados.</p>')+
        (ab.length?'<div class="acc"><button data-c="prom">Registrar fecha de pago</button></div>':'')+
        '<h4>Mensajes de WhatsApp (simulados)</h4>'+(av.length?av.map(function(a){return '<div class="bub'+(a.omitido?' om':'')+'"><small>'+fd(a.fecha)+(a.omitido?' · '+esc(a.nota):'')+'</small>'+esc(a.texto)+'</div>';}).join(''):'<p class="mute">Todavía no hay mensajes.</p>');
    }
    if(sub==='docs'){var ps=c.credito.pagos||[],ns=c.credito.notas||[];
      html+='<div class="lst"><b>Estado de cuenta</b> <span class="mute">· al '+fd(h)+'</span><div class="acc"><button class="go" data-c="edc">Ver y descargar</button></div></div>'+
        '<div class="lst"><b>Facturas</b> <span class="mute">· '+ab.length+' por pagar y '+pa.length+' pagadas</span><div class="mute">Se descargan desde «Por pagar» y «Pagadas».</div></div>'+
        '<h4>Recibos de pago</h4>'+(ps.length?'<div class="scroll"><table><thead><tr><th>Recibo</th><th>Fecha</th><th>Forma</th><th>Estado</th><th class="n">Monto</th><th></th></tr></thead><tbody>'+ps.map(function(p){var e=EST_PAGO[p.estado];
          return '<tr><td>'+esc(p.recibo)+'</td><td>'+fd(p.fecha)+'</td><td>'+(MET[p.metodo]||p.metodo)+(p.ref?'<div class="mute">'+esc(p.ref)+'</div>':'')+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span>'+(p.estado==='revision'?'<div class="mute">'+esc(p.motivo||'')+'</div>':'')+'</td><td class="n">'+L(p.monto)+'</td><td><button data-c="verR" data-v="'+esc(p.recibo)+'">Ver</button></td></tr>';}).join('')+'</tbody></table></div>':'<p class="mute">Sin pagos registrados.</p>')+
        '<h4>Notas de crédito</h4>'+(ns.length?'<table><tbody>'+ns.map(function(n){return '<tr><td>'+esc(n.folio)+'</td><td>'+fd(n.fecha)+'</td><td>'+esc(n.motivo)+'</td><td class="n">'+L(n.monto)+'</td><td><button data-c="verN" data-v="'+esc(n.folio)+'">Ver</button></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin notas de crédito.</p>');
    }
    if(sub==='cupo'){var dp=diasPago(c),ss=c.solicitudes||[],ex=c.exoneracion||{};
      html+='<h4>Cupo de crédito</h4>'+(lim?'<div class="kpi"><div><b>'+L(lim)+'</b><span>Límite</span></div><div><b>'+L(K.creditoUsado(c))+'</b><span>Usado</span></div><div><b>'+L(disp)+'</b><span>Disponible</span></div><div><b>'+(dp!=null?dp+' días':'—')+'</b><span>Días promedio en que paga (plazo: '+POL.plazoDias+')</span></div></div>':'<p class="mute">Sin crédito aprobado.</p>')+
        (ss.length?'<table style="margin-top:8px"><thead><tr><th>Solicitud</th><th>Fecha</th><th>Tipo</th><th>Estado</th><th class="n">Cupo solicitado</th></tr></thead><tbody>'+ss.map(function(s){var e={en_evaluacion:['En evaluación','wait'],aprobada:['Aprobada','ok'],rechazada:['No aprobada','bad']}[s.estado];
          return '<tr><td>'+esc(s.folio)+'</td><td>'+fd(s.fecha)+'</td><td>'+(s.tipo==='nuevo'?'Crédito nuevo':'Aumento de cupo')+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span></td><td class="n">'+L(s.monto)+'</td></tr>';}).join('')+'</tbody></table>':'')+
        '<div class="acc"><button data-c="cupo">'+(lim?'Solicitar más cupo':'Solicitar crédito')+'</button></div>'+
        '<h4>Constancia de exoneración agropecuaria del ISV</h4><p>'+(K.exoVig(c)?'<span class="est ok">Vigente hasta '+fd(ex.vence)+'</span> Guardada en su cuenta: no se la volvemos a pedir.'+(dif(ex.vence,h)<=30?' <b>Vence en '+pl(dif(ex.vence,h),'día','días')+'</b>: conviene subir la renovada.':'')
          :K.exoVencida(c)?'<span class="est bad">Vencida el '+fd(ex.vence)+'</span> Sus compras llevan ISV hasta que suba la constancia renovada.':'<span class="est run">Sin constancia</span> Si su empresa tiene la exoneración agropecuaria, súbala una sola vez.')+'</p>'+
        (ex.pendiente?'<div class="aviso">Constancia «'+esc(ex.pendiente.archivo)+'» recibida el '+fd(ex.pendiente.fecha)+': por validar. Vigencia declarada hasta el '+fd(ex.pendiente.vence)+'.</div>':'<div class="acc"><button data-c="cons">'+(ex.vence?'Subir la constancia renovada':'Subir mi constancia')+'</button></div>');
    }
    ct.innerHTML=html;
    ct.onclick=function(e){var b=e.target.closest?e.target.closest('[data-c]'):null;if(!b||!ct.contains(b))return;accion(c,b.getAttribute('data-c'),b.getAttribute('data-v'));};
    if($('chkRec'))$('chkRec').onchange=function(){c.prefs.recordatorios=this.checked;K.guarda();toast(this.checked?'Recordatorios activados.':'Recordatorios desactivados.');};
  }
  function accion(c,a,v){
    if(a==='sub'){sub=v;K.pintaCuenta();}
    if(a==='dia'){S().offset=v==='0'?0:(S().offset||0)+Number(v);procesaTodo();K.guarda();K.pintaCuenta();toast('Fecha del demo: '+fd(H())+'.');}
    if(a==='pagarV')abrirPago(c,{folios:K.vencidas(c).map(function(f){return f.folio;})});
    if(a==='pagar')abrirPago(c);
    if(a==='pagarT')abrirPago(c,{folios:abiertas(c).map(function(f){return f.folio;})});
    if(a==='pagarF')abrirPago(c,{folios:[v]});
    if(a==='verF')verFacturaHist(c,fac(c,v));
    if(a==='verR'){var p=(c.credito.pagos||[]).filter(function(x){return x.recibo===v;})[0];if(p)verRecibo(c,p);}
    if(a==='verN'){var n=(c.credito.notas||[]).filter(function(x){return x.folio===v;})[0];if(n)verNota(c,n);}
    if(a==='edc')verEstadoCuenta(c);
    if(a==='prom')abrirPromesa(c);
    if(a==='cupo')solicitarCupo(c);
    if(a==='cons')subirConstancia(c);
  }

  /* ---------- Bandeja de Finanzas (vista de BOMOHSA) ---------- */
  function finanzas(){procesaTodo();var cs=S().clientes,tt={aldia:0,d30:0,d60:0,d90:0,mas:0,vencido:0,total:0},filas='',pv=[],pr=[],so=[],co=[];
    cs.forEach(function(c,ci){var t=tramos(c);if(c.credito.limite||t.total){Object.keys(tt).forEach(function(k){tt[k]=r2(tt[k]+t[k]);});
        filas+='<tr><td>'+esc(c.empresa)+'<div class="mute">'+esc(c.segmento)+'</div></td><td class="n">'+L(c.credito.limite)+'</td>'+Object.keys(NOM).map(function(k){return '<td class="n">'+(t[k]?L(t[k]):'—')+'</td>';}).join('')+'<td class="n"><b>'+L(t.total)+'</b></td></tr>';}
      (c.credito.pagos||[]).forEach(function(p,pi){if(p.estado==='por_validar'||p.estado==='revision')pv.push([c,p,ci,pi]);});
      (c.promesas||[]).forEach(function(p){if(p.estado==='vigente'||p.estado==='incumplida')pr.push([c,p]);});
      (c.solicitudes||[]).forEach(function(s,si){if(s.estado==='en_evaluacion')so.push([c,s,ci,si]);});
      if(c.exoneracion&&c.exoneracion.pendiente)co.push([c,ci]);});
    var ev=S().eventos,npag=ev.filter(function(e){return e.t==='pago_factura';}).length;
    K.abre('cvPanel','<h3 data-fin="1">Bandeja de Finanzas <span class="demo">Vista de BOMOHSA · datos ficticios</span></h3><div class="sub">Lo que Finanzas ve del canal: cartera por antigüedad y lo que espera una decisión suya. Al '+fd(H())+'.</div>'+
      '<div class="kpi"><div><b>'+L(tt.total)+'</b><span>Cartera total</span></div><div><b style="color:var(--neg)">'+L(tt.vencido)+'</b><span>Vencido ('+(tt.total?Math.round(100*tt.vencido/tt.total):0)+' %)</span></div><div><b>'+pv.length+'</b><span>Pagos por validar</span></div><div><b>'+so.length+'</b><span>Solicitudes de cupo</span></div><div><b>'+npag+'</b><span>Pagos hechos en línea</span></div></div>'+
      '<h4>Cartera por antigüedad</h4><div class="scroll"><table><thead><tr><th>Cliente</th><th class="n">Límite</th>'+Object.keys(NOM).map(function(k){return '<th class="n">'+NOM[k]+'</th>';}).join('')+'<th class="n">Saldo</th></tr></thead><tbody>'+filas+
        '<tr><td><b>Total</b></td><td></td>'+Object.keys(NOM).map(function(k){return '<td class="n"><b>'+L(tt[k])+'</b></td>';}).join('')+'<td class="n"><b>'+L(tt.total)+'</b></td></tr></tbody></table></div>'+
      '<h4>Pagos por transferencia</h4>'+(pv.length?'<table><thead><tr><th>Cliente</th><th>Recibo</th><th>Referencia</th><th>Estado</th><th class="n">Declarado</th><th class="n">Banco</th><th></th></tr></thead><tbody>'+pv.map(function(x){var p=x[1],e=EST_PAGO[p.estado];
          return '<tr><td>'+esc(x[0].empresa)+'</td><td>'+esc(p.recibo)+'</td><td>'+esc(p.ref||'—')+'</td><td><span class="est '+e[1]+'">'+e[0]+'</span>'+(p.motivo?'<div class="mute">'+esc(p.motivo)+'</div>':'')+'</td><td class="n">'+L(p.monto)+'</td><td class="n">'+(p.estado==='revision'?L(p.montoBanco||0):'…')+'</td><td><div class="linea">'+(p.estado==='por_validar'?'<button data-fa="conc">Cruzar con el banco ahora</button>':'<button data-fa="valp" data-c="'+x[2]+'" data-i="'+x[3]+'">Aplicar lo que recibió el banco</button><button data-fa="recp" data-c="'+x[2]+'" data-i="'+x[3]+'">Rechazar</button>')+'</div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Nada por validar: las transferencias que coinciden en monto y referencia se concilian solas.</p>')+
      '<h4>Compromisos de pago</h4>'+(pr.length?'<table><thead><tr><th>Cliente</th><th>Fecha comprometida</th><th>Origen</th><th>Estado</th><th class="n">Monto</th></tr></thead><tbody>'+pr.map(function(x){var p=x[1];return '<tr><td>'+esc(x[0].empresa)+'</td><td>'+fd(p.fecha)+'</td><td>'+({cliente:'Cliente, en su cuenta',agente:'Asesor virtual',asesor:'Asesor'}[p.origen]||'—')+'</td><td><span class="est '+(p.estado==='vigente'?'wait':'bad')+'">'+(p.estado==='vigente'?'Vigente':'No se cumplió')+'</span></td><td class="n">'+L(p.monto)+'</td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin compromisos abiertos.</p>')+
      '<h4>Solicitudes de cupo</h4>'+(so.length?'<table><thead><tr><th>Cliente</th><th>Solicitud</th><th>Motivo</th><th class="n">Cupo actual</th><th class="n">Solicita</th><th>Días en que paga</th><th></th></tr></thead><tbody>'+so.map(function(x){var s=x[1],dp=diasPago(x[0]);return '<tr><td>'+esc(x[0].empresa)+'</td><td>'+esc(s.folio)+'<div class="mute">'+fd(s.fecha)+'</div></td><td>'+esc(s.motivo||'—')+'</td><td class="n">'+L(x[0].credito.limite)+'</td><td class="n"><b>'+L(s.monto)+'</b></td><td>'+(dp!=null?dp+' días':'Sin historial')+(K.vencidas(x[0]).length?' · <b style="color:var(--neg)">con mora</b>':'')+'</td><td><div class="linea"><button class="go" data-fa="apr" data-c="'+x[2]+'" data-i="'+x[3]+'">Aprobar</button><button data-fa="rec" data-c="'+x[2]+'" data-i="'+x[3]+'">No aprobar</button></div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin solicitudes pendientes.</p>')+
      '<h4>Constancias de exoneración por validar</h4>'+(co.length?'<table><tbody>'+co.map(function(x){var e=x[0].exoneracion.pendiente;return '<tr><td>'+esc(x[0].empresa)+'</td><td>'+esc(e.archivo)+'</td><td>Vigencia declarada: '+fd(e.vence)+'</td><td><div class="linea"><button class="go" data-fa="vcon" data-c="'+x[1]+'">Validar</button><button data-fa="rcon" data-c="'+x[1]+'">Rechazar</button></div></td></tr>';}).join('')+'</tbody></table>':'<p class="mute">Sin constancias pendientes.</p>')+
      '<p class="tyc">Supuestos de política de la demostración [por confirmar con Finanzas de BOMOHSA]: plazo de '+POL.plazoDias+' días; cualquier factura vencida bloquea la compra a crédito; no se calculan intereses por mora; el abono se aplica a la factura más antigua.</p>');
    var pn=$('cvPanel');
    [].forEach.call(pn.querySelectorAll('button[data-fa]'),function(b){b.onclick=function(){var a=b.getAttribute('data-fa'),c=cs[+b.getAttribute('data-c')],i=+b.getAttribute('data-i');
      if(a==='conc'){concilia(true);finanzas();return;}
      if(a==='valp'){var p=c.credito.pagos[i];p.monto=r2(p.montoBanco||0);p.aplic=reparte(c,p.aplic.map(function(x){return x.folio;}),p.monto);p.monto=r2(p.aplic.reduce(function(s,x){return s+x.monto;},0));p.estado='conciliado';p.manual=true;p.conciliado=H();aplica(c,p);
        aviso(c,{tipo:'pago',texto:'«Finanzas validó su transferencia por '+L(p.monto)+'. Recibo '+p.recibo+'.»'});toast('Pago '+p.recibo+' aplicado por '+L(p.monto)+'.');}
      if(a==='recp'){var q=c.credito.pagos[i];q.estado='rechazado';aviso(c,{tipo:'pago',texto:'«No pudimos validar su comprobante '+q.recibo+'. Por favor, revíselo o escríbale a su asesor.»'});toast('Pago '+q.recibo+' rechazado; se avisó al cliente.');}
      if(a==='apr'){var s=c.solicitudes[i];s.estado='aprobada';s.resuelto=H();c.credito.limite=s.monto;aviso(c,{tipo:'cupo',texto:'«Su solicitud '+s.folio+' fue aprobada: su cupo de crédito ahora es de '+L(s.monto)+'.»'});toast('Cupo de '+c.empresa+' aprobado: '+L(s.monto)+'.');}
      if(a==='rec'){var s2=c.solicitudes[i];s2.estado='rechazada';s2.resuelto=H();aviso(c,{tipo:'cupo',texto:'«Por ahora no pudimos aprobar su solicitud '+s2.folio+'. Su asesor lo contacta para explicarle.»'});toast('Solicitud no aprobada; se avisó al cliente.');}
      if(a==='vcon'){var e=c.exoneracion;e.vence=e.pendiente.vence;e.nota='Constancia validada por Finanzas (dato de demo)';delete e.pendiente;aviso(c,{tipo:'exo',texto:'«Validamos su constancia de exoneración: vigente hasta el '+fd(e.vence)+'.»'});toast('Constancia validada.');}
      if(a==='rcon'){delete c.exoneracion.pendiente;aviso(c,{tipo:'exo',texto:'«No pudimos validar la constancia que subió. Por favor, envíela de nuevo.»'});toast('Constancia rechazada; se avisó al cliente.');}
      procesa(c);K.guarda();finanzas();K.repintaCompra();};});
  }

  /* ---------- Herramientas del agente ---------- */
  function listo(){var c=K.cli();
    if(!c)return [null,'No hay un cliente identificado. Usa primero buscar_cliente con su teléfono, RTN o empresa.'];
    if(!K.verificado(c))return [null,'Identidad sin verificar: no digas saldos, cupo, facturas ni pagos. Llama a verificar_identidad sin código para enviarle un código a su WhatsApp registrado, y pídeselo.'];
    procesa(c);return [c,null];}
  function parseFecha(v){if(v==null||v==='')return null;var s=String(v).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),h=K.hoy(),m;
    m=s.match(/(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];
    if(/pasado manana/.test(s))return K.iso(K.masDias(h,2));if(/manana/.test(s))return K.iso(K.masDias(h,1));if(/\bhoy\b/.test(s))return K.iso(h);
    var N={un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,quince:15,veinte:20};
    m=s.match(/(?:en|dentro de) (\d+|[a-z]+) (dia|dias|semana|semanas)/);if(m){var n=N[m[1]]||+m[1];if(n>0)return K.iso(K.masDias(h,/semana/.test(m[2])?n*7:n));}
    var MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    m=s.match(/(\d{1,2}) de ([a-z]+)/);if(m){var mi=MS.indexOf(m[2]);if(mi>=0){var x=new Date(h.getFullYear(),mi,+m[1],12);if(K.iso(x)<K.iso(h))x=new Date(h.getFullYear()+1,mi,+m[1],12);return K.iso(x);}}
    var DS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];for(var i=0;i<7;i++)if(s.indexOf(DS[i])>=0)return K.iso(K.masDias(h,((i-h.getDay()+7)%7)||7));
    if(/fin de mes/.test(s))return K.iso(new Date(h.getFullYear(),h.getMonth()+1,0,12));
    if(/quincena/.test(s)){var q=new Date(h.getFullYear(),h.getMonth(),15,12);if(K.iso(q)<=K.iso(h))q=new Date(h.getFullYear(),h.getMonth()+1,0,12);return K.iso(q);}
    m=s.match(/(?:^|el |dia )(\d{1,2})\b/);if(m&&+m[1]>=1&&+m[1]<=31){var y=new Date(h.getFullYear(),h.getMonth(),+m[1],12);if(K.iso(y)<=K.iso(h))y=new Date(h.getFullYear(),h.getMonth()+1,+m[1],12);return K.iso(y);}
    return null;}

  tools.verificar_identidad=function(p){p=p||{};var c=K.cli();
    if(!c)return 'No hay un cliente identificado. Usa primero buscar_cliente con su teléfono, RTN o empresa.';
    if(K.verificado(c))return 'Identidad ya verificada. Puedes usar consultar_cuenta, pagar_facturas, enviar_estado_cuenta, registrar_promesa_pago y solicitar_cupo.';
    var cod=K.dig(p.codigo);
    if(!cod){var fin=K.enviaCodigo(c);return 'Se envió un código de cuatro dígitos al WhatsApp registrado del cliente, terminado en '+fin+' (en esta demostración aparece abajo a la izquierda de la pantalla). Pídele que te lo diga o lo escriba. Tú no conoces el código: no lo inventes.';}
    var r=K.validaCodigo(c,cod);
    if(r==='ok'){refresca();return 'Identidad verificada. Ya puedes usar consultar_cuenta, pagar_facturas, enviar_estado_cuenta, registrar_promesa_pago y solicitar_cupo.';}
    if(r==='sin_codigo'){var f2=K.enviaCodigo(c);return 'No había un código vigente. Se envió uno nuevo al WhatsApp terminado en '+f2+'. Pídeselo al cliente.';}
    if(r==='bloqueado')return 'Tres intentos fallidos. No des información de la cuenta. Ofrece enviar un código nuevo (llama a verificar_identidad sin código) o que su asesor lo contacte.';
    return 'El código no coincide. No des información de la cuenta. Pídele que lo revise y te lo repita.';};

  tools.consultar_cuenta=function(){var r=listo(),c=r[0];if(!c)return r[1];
    var h=H(),t=tramos(c),lim=c.credito.limite,disp=K.creditoDisp(c),vs=K.vencidas(c).sort(function(a,b){return a.vence<b.vence?-1:1;}),g=calendario(c),ab=abiertas(c),tr=enTramite(c),ps=(c.credito.pagos||[]).slice(0,3),pa=pagadas(c).slice(0,3),st=P.getSt(),
        prox=ab.filter(function(f){return f.vence>=h;})[0],pv=(c.promesas||[]).filter(function(p){return p.estado==='vigente';})[0],so=(c.solicitudes||[])[0];
    var x='Cuenta de '+c.empresa+' al '+fd(h)+'. ';
    x+=t.total?'Saldo total '+L(t.total)+': vencido '+L(t.vencido)+(vs.length?' en '+pl(vs.length,'factura','facturas')+' (la más antigua, '+vs[0].folio+', venció hace '+pl(dif(h,vs[0].vence),'día','días')+')':'')+' y por vencer '+L(t.aldia)+'. ':'No debe nada: saldo en cero. ';
    x+=g.sem.length?'Esta semana vence '+L(suma(g.sem))+' ('+g.sem.map(function(f){return f.folio+' el '+fd(f.vence);}).join(', ')+'). ':(prox?'Esta semana no vence nada; el próximo vencimiento es el '+fd(prox.vence)+' por '+L(K.saldoF(prox))+' ('+prox.folio+'). ':'');
    x+=lim?'Cupo: límite '+L(lim)+', disponible '+L(disp)+(vs.length?'; el crédito está bloqueado hasta que pague lo vencido':'')+'. ':'No tiene crédito aprobado: compra de contado; puede solicitarlo (solicitar_cupo). ';
    if(tr.length)x+='Pagos en trámite: '+tr.map(function(p){return p.recibo+' por '+L(p.monto)+', '+EST_PAGO[p.estado][0].toLowerCase();}).join('; ')+'; todavía no reducen el saldo. ';
    if(ps.length)x+='Últimos pagos: '+ps.map(function(p){return p.recibo+' del '+fd(p.fecha)+' por '+L(p.monto)+' con '+(MET[p.metodo]||p.metodo).toLowerCase()+', '+EST_PAGO[p.estado][0].toLowerCase();}).join('; ')+'. ';
    if(pa.length)x+='Últimas facturas pagadas: '+pa.map(function(f){return f.folio+' por '+L(f.monto)+', pagada el '+fd(f.fechaPago);}).join('; ')+'. ';
    if(pv)x+='Tiene un compromiso de pago vigente de '+L(pv.monto)+' para el '+fd(pv.fecha)+'. ';
    if(so&&so.estado==='en_evaluacion')x+='Solicitud de cupo '+so.folio+' por '+L(so.monto)+': en evaluación de Finanzas. ';
    x+=K.exoVig(c)?'Exoneración del ISV vigente hasta '+fd(c.exoneracion.vence)+'. ':K.exoVencida(c)?'Su constancia de exoneración venció el '+fd(c.exoneracion.vence)+(c.exoneracion.pendiente?' y la renovada está por validar':'; puede subir la renovada en Mi cuenta')+'. ':'';
    if(st.lineas.length){var tt=P.totales().total;x+='La precotización en pantalla suma '+L(tt)+' con ISV: '+(!lim?'no tiene crédito, la paga de contado.':vs.length?(r2(disp+t.vencido)>=tt?'si paga lo vencido, el cupo alcanza; la pantalla de compra permite pagar lo vencido y comprar a crédito en el mismo paso.':'ni pagando lo vencido alcanza el cupo.'):disp>=tt?'el cupo alcanza y le quedarían '+L(r2(disp-tt))+'.':'el cupo no alcanza, faltan '+L(r2(tt-disp))+'; puede pagar esa diferencia con tarjeta (pago mixto) o solicitar más cupo.')+' ';}
    if($('cvCompra').style.display!=='flex'&&$('cvDoc').style.display!=='flex'){K.setTab('credito');sub='resumen';K.pintaCuenta();}
    return x+'El detalle quedó en pantalla, en Mi cuenta. Responde solo lo que el cliente preguntó, en una o dos frases, con los montos redondeados en voz.';};

  tools.pagar_facturas=function(p){p=p||{};var r=listo(),c=r[0];if(!c)return r[1];
    var ab=abiertas(c);if(!ab.length)return 'El cliente no tiene facturas por pagar.';
    var h=H(),fs=p.facturas;if(typeof fs==='string'){try{fs=JSON.parse(fs);}catch(e){fs=fs.split(/[,; ]+/);}}
    fs=(fs||[]).map(function(x){var n=K.dig(x);return ab.filter(function(f){return f.folio===x||(n&&K.dig(f.folio)===n);})[0];}).filter(Boolean);
    var al=K.norm(p.alcance);
    if(!fs.length){if(al.indexOf('tod')>=0)fs=ab;else if(al.indexOf('seman')>=0)fs=ab.filter(function(f){return dif(f.vence,h)<=7;});else if(al.indexOf('prox')>=0)fs=ab.filter(function(f){return f.vence>=h;}).slice(0,1);else fs=K.vencidas(c);}
    if(!fs.length)fs=[ab[0]];
    var m=Number(p.monto)>0?Number(p.monto):null,tot=suma(fs);
    K.cierra('cvCuenta');abrirPago(c,{folios:fs.map(function(f){return f.folio;}),monto:m});
    return 'Se abrió el pago en pantalla con '+pl(fs.length,'factura','facturas')+' ('+fs.map(function(f){return f.folio;}).join(', ')+') por '+L(tot)+(m&&m<tot?'; el cliente abona '+L(m)+', que se aplica primero a la más antigua':'')+'. El cliente elige ahí tarjeta (pasarela) o transferencia (sube el comprobante y se concilia sola). No pidas datos de tarjeta ni de cuenta. Dile que siga los pasos en pantalla y que te avise cuando termine. Es un pago simulado.';};

  tools.enviar_estado_cuenta=function(){var r=listo(),c=r[0];if(!c)return r[1];var t=tramos(c);K.cierra('cvCuenta');verEstadoCuenta(c);
    return 'El estado de cuenta al '+fd(H())+' quedó en pantalla y lo puede imprimir o guardar en PDF. Saldo '+L(t.total)+', vencido '+L(t.vencido)+', disponible '+L(K.creditoDisp(c))+'. Dile que lo tiene en pantalla; no leas la tabla.';};

  tools.registrar_promesa_pago=function(p){p=p||{};var r=listo(),c=r[0];if(!c)return r[1];
    var f=parseFecha(p.fecha);if(!f)return 'No entendí la fecha. Pregúntale qué día va a pagar y vuelve a llamar con la fecha (por ejemplo «el viernes», «en cinco días» o «20 de enero»).';
    var x=registrarPromesa(c,f,Number(p.monto)||null,'agente');if(x.error)return x.error+' Pídele otra fecha.';
    refresca();return 'Compromiso registrado: '+L(x.monto)+' para el '+fd(x.fecha)+', por '+pl(x.facturas.length,'factura','facturas')+'. Confírmale la fecha. El compromiso no quita la mora, no cambia el vencimiento ni desbloquea el crédito: eso ocurre al pagar. No ofrezcas descuentos ni más plazo.';};

  tools.solicitar_cupo=function(p){p=p||{};var r=listo(),c=r[0];if(!c)return r[1];
    K.cierra('cvCuenta');var pend=solicitarCupo(c,{monto:Number(p.monto)||null,motivo:p.motivo||''});
    if(pend)return 'El cliente ya tiene la solicitud '+pend.folio+' por '+L(pend.monto)+' en evaluación de Finanzas. No hay respuesta todavía.';
    return 'Se abrió en pantalla la solicitud de '+(c.credito.limite?'aumento de cupo (cupo actual '+L(c.credito.limite)+')':'crédito')+'. El cliente la completa y la envía; la decide Finanzas de BOMOHSA. No prometas que se aprueba ni des plazos de respuesta.';};

  /* ---------- Arranque ---------- */
  function inicia(){procesaTodo();K.guarda();if(!concilia()){var pend=false,falta=0;S().clientes.forEach(function(c){(c.credito.pagos||[]).forEach(function(p){if(p.estado==='por_validar'){pend=true;falta=Math.max(falta,POL.segundosConciliacion*1000-(Date.now()-p.ts));}});});if(pend)setTimeout(function(){concilia();},Math.max(300,falta+200));}}
  inicia();
  window.BOMOHSA_CREDITO={pintaCredito:pintaCredito,abrirPago:abrirPago,pagoDirecto:pagoDirecto,solicitarCupo:solicitarCupo,verEstadoCuenta:verEstadoCuenta,finanzas:finanzas,inicia:inicia,concilia:concilia,tramos:tramos,parseFecha:parseFecha,procesa:procesa};
})();
