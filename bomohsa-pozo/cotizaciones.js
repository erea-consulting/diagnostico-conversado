/* BOMOHSA · Asesor Virtual · Inventario de cotizaciones (demostración)
   Cada precotización queda guardada sola, con su estado: en curso, cerrada, cotización formal, comprada.
   El cliente las ve en «Mis cotizaciones» y en «Mi cuenta»; el asesor ve las de su cartera y los prospectos
   sin cuenta. Se pueden ver, retomar, comprar, volver formales y comparar hasta tres. Todo es simulado. */
(function(){
  var K=window.BOMOHSA_CANAL&&window.BOMOHSA_CANAL.k; if(!K) return;
  var L=K.L, esc=K.esc, toast=K.toast, $=K.$, r2=K.r2, fd=K.fd, tools=K.tools, P=K.P, ISV=0.15;
  function S(){return K.S();}
  function st(){return P.getSt();}
  function H(){return K.iso(K.hoy());}
  function lista(){S().precots=S().precots||[];return S().precots;}
  function busca(id){return lista().filter(function(e){return e.id===id;})[0];}
  function folioPre(){var x=S();x.seq.pre=(x.seq.pre||0)+1;var d=K.hoy();return 'PRE-'+String(d.getFullYear()).slice(-2)+('0'+(d.getMonth()+1)).slice(-2)+'-'+('000'+x.seq.pre).slice(-4);}
  function firma(ls,pct){return pct+'|'+ls.map(function(l){return l.codigo+'x'+l.cantidad;}).join(',');}
  function tot(ls,pct){var f=function(fl){return r2(ls.filter(fl).reduce(function(a,l){return a+l.cantidad*l.precio_lista;},0));};
    var lista=f(function(l){return l.tipo!=='servicio';}),serv=f(function(l){return l.tipo==='servicio';}),exL=f(function(l){return l.tipo!=='servicio'&&l.exento;});
    var desc=r2(lista*pct/100),neto=r2(lista-desc+serv),ex=r2(exL*(1-pct/100)),isv=r2((neto-ex)*ISV);return {lista:lista,serv:serv,desc:desc,neto:neto,exento:ex,isv:isv,total:r2(neto+isv)};}
  var RANGO={en_curso:0,cerrada:1,cotizada:2,comprada:3};
  function estadoDe(e){if(e.estado==='cotizada'&&e.cot&&e.cot.vigencia<H())return ['Cotización vencida','bad','vencida'];
    return {en_curso:['En curso','wait'],cerrada:['Precotización lista','run'],cotizada:['Cotización formal','ok'],comprada:['Comprada','ok']}[e.estado].concat([e.estado]);}
  function principal(e){var p=e.lineas.filter(function(l){return l.tipo==='principal';})[0]||e.lineas[0];return p?p.descripcion:'';}
  function origen(){if(S().modoAsesor)return 'Asesor';var s=st();return (s.cierre||s.necVisible||s.opciones&&s.opciones.length)?'Asesor virtual':'Web';}

  /* ---------- guardar la precotización actual ---------- */
  function actual(estado){var s=st();if(!s.lineas.length)return null;var c=K.cli(),e=s.preId&&busca(s.preId),fi=firma(s.lineas,s.pct);
    if(e&&(e.estado==='cotizada'||e.estado==='comprada')&&e.firma!==fi){var base=e.id;e=null;s.preBase=base;}
    if(!e){e={id:folioPre(),creada:H(),origen:origen(),estado:'en_curso',base:s.preBase||''};lista().unshift(e);s.preId=e.id;s.preBase='';}
    e.fecha=H();e.ts=Date.now();e.firma=fi;
    e.cliente={id:c?c.id:(e.cliente&&e.cliente.id)||null,nombre:s.cliente.nombre||'',empresa:s.cliente.empresa||(c?c.empresa:''),telefono:s.cliente.telefono||''};
    e.asesor=(s.asesor&&s.asesor.nombre)||(c?c.asesor:'');e.resumen=[s.nec.uso,s.nec.mision_compra].filter(Boolean).join(' · ')||(s.lineas.length+' productos');
    e.recomendacion=s.nec.recomendacion||'';e.lineas=JSON.parse(JSON.stringify(s.lineas));e.pct=s.pct;e.totales=P.totales();e.total=e.totales.total;
    if(estado&&RANGO[estado]>RANGO[e.estado])e.estado=estado;K.guarda();return e;}
  var ultima='';
  setInterval(function(){var s=st();if(!s.lineas.length)return;var f=firma(s.lineas,s.pct)+'|'+(s.cliente.telefono||'');if(f===ultima)return;ultima=f;actual();K.guardaSesion();},1500);
  var fCer=tools.cerrar_precotizacion;
  tools.cerrar_precotizacion=function(){var r=fCer.apply(this,arguments),e=actual('cerrada');
    if(e&&typeof r==='string')r+=' Quedó guardada como '+e.id+' en «Mis cotizaciones»: el cliente la puede retomar, comprar o comparar cuando quiera.';return r;};
  /* Guía de respuesta en las herramientas (hallazgos de las simulaciones del 17-dic-2026) */
  var fGen=tools.generar_cotizacion_formal;
  tools.generar_cotizacion_formal=function(){var r=fGen.apply(this,arguments);
    return r+' Ahora, en este turno y sin terminar la conversación: di el folio en voz y que vale quince días; después haz el traspaso de la Fase 5 (nombre del asesor y, si es nuevo, su WhatsApp) y despídete. No llames a end_call en este turno.';};
  var fCer2=tools.cerrar_precotizacion;
  tools.cerrar_precotizacion=function(){var r=fCer2.apply(this,arguments);
    return r+' Responde en máximo tres frases: el total con ISV redondeado, la forma de pago y la pregunta de la Fase 4b. Lo demás (ISV, notas, PDF, garantía) ya está en pantalla: no lo leas.';};
  var fLs=tools.agregar_lineas;
  tools.agregar_lineas=function(p){var r=fLs.apply(this,arguments);
    if(typeof r==='string'&&p&&p.lineas&&p.lineas.length>=3)r+=' Responde en máximo tres frases: el total con descuento y, en una frase aparte, la siguiente oferta. Deja para después la instalación y lo que no está en catálogo, salvo que el cliente pregunte.';
    return r;};
  function trasCot(q){var e=actual('cotizada');if(e){e.cot={folio:q.folio,vigencia:q.vigencia};K.guarda();}}
  function trasPedido(p){var e=st().preId&&busca(st().preId);if(e&&e.firma===firma(p.lineas,p.pct||st().pct)){e.estado='comprada';e.ped=p.folio;K.guarda();}
    else{e=actual('comprada');if(e){e.estado='comprada';e.ped=p.folio;K.guarda();}}}
  function retomar(e){K.cargarLineas(e.lineas,e.pct);var s=st();s.preId=e.id;ultima='';K.guardaSesion();}

  /* ---------- qué ve cada quien ---------- */
  function deCliente(c){var es=lista().filter(function(e){return e.cliente&&e.cliente.id===c.id;}),ya={};es.forEach(function(e){if(e.cot)ya[e.cot.folio]=1;});
    (c.cotizaciones||[]).forEach(function(q){if(!ya[q.folio])es.push({id:q.folio,fecha:q.fecha,ts:0,estado:'cotizada',cot:{folio:q.folio,vigencia:q.vigencia},lineas:q.lineas,pct:q.pct,totales:q.totales,total:q.total,resumen:q.resumen||'',cliente:{id:c.id,empresa:c.empresa},origen:'Cotización formal',suelta:q});});
    return es.sort(function(a,b){return (b.fecha||'').localeCompare(a.fecha||'')||(b.ts-a.ts);});}
  function anonimas(){return lista().filter(function(e){return !e.cliente||!e.cliente.id;});}

  var css=document.createElement('style');css.textContent=[
    '.mc .kpi{margin-bottom:10px}.mc .fil{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px}',
    '.mc .fil button{border-radius:16px;font-size:13px;padding:4px 12px}.mc .fil button.on{background:var(--field);color:#fff;border-color:var(--field)}',
    '.mc table td{vertical-align:top}.mc .acc2{display:flex;gap:4px;flex-wrap:wrap}.mc .acc2 button{font-size:12px;padding:4px 8px;white-space:nowrap}',
    '.mc .tb{max-height:52vh;overflow:auto;border:1px solid var(--line);border-radius:8px}',
    '.cmp td,.cmp th{text-align:left;vertical-align:top}.cmp .mejor{background:#E7F4EA;font-weight:bold}',
    '#cvDoc{z-index:75}',
    '#btnMisCot .n{display:inline-block;min-width:18px;margin-left:4px;padding:0 5px;border-radius:9px;background:#F4A833;color:#14324a;font-size:11px;font-weight:bold}'
  ].join('\n');document.head.appendChild(css);

  var filtro='todas';
  function tabla(es,opts){opts=opts||{};var f=es.filter(function(e){var k=estadoDe(e)[2];return filtro==='todas'||(filtro==='abiertas'&&(k==='en_curso'||k==='cerrada'))||(filtro==='cotizadas'&&(k==='cotizada'||k==='vencida'))||filtro===k;});
    var n=function(k){return es.filter(function(e){var x=estadoDe(e)[2];return k==='abiertas'?(x==='en_curso'||x==='cerrada'):k==='cotizadas'?(x==='cotizada'||x==='vencida'):x===k;}).length;};
    var abierto=r2(es.filter(function(e){var x=estadoDe(e)[2];return x!=='comprada'&&x!=='vencida';}).reduce(function(a,e){return a+e.total;},0));
    return (opts.kpi===false?'':'<div class="kpi"><div><b>'+es.length+'</b><span>Guardadas</span></div><div><b>'+n('abiertas')+'</b><span>Precotizaciones abiertas</span></div><div><b>'+n('cotizadas')+'</b><span>Cotizaciones formales</span></div><div><b>'+L(abierto)+'</b><span>Por decidir (con ISV)</span></div></div>')+
      '<div class="fil">'+[['todas','Todas'],['abiertas','Abiertas'],['cotizadas','Cotizaciones formales'],['comprada','Compradas']].map(function(x){return '<button data-f="'+x[0]+'" class="'+(filtro===x[0]?'on':'')+'">'+x[1]+'</button>';}).join('')+'</div>'+
      (f.length?'<div class="tb"><table><thead><tr><th></th><th>Folio</th>'+(opts.cliente?'<th>Cliente</th>':'')+'<th>Para qué</th><th class="n">Total con ISV</th><th>Estado</th><th></th></tr></thead><tbody>'+f.map(function(e){var k=estadoDe(e),i=es.indexOf(e);
        return '<tr><td><input type="checkbox" class="cmpk" data-i="'+i+'"></td><td><b>'+esc(e.id)+'</b><div class="mute">'+fd(e.fecha)+' · '+esc(e.origen||'')+'</div>'+(e.base?'<div class="mute">Versión de '+esc(e.base)+'</div>':'')+'</td>'+
          (opts.cliente?'<td>'+esc((e.cliente&&(e.cliente.empresa||e.cliente.nombre))||'—')+(e.cliente&&e.cliente.telefono&&!e.cliente.id?'<div class="mute">'+esc(e.cliente.telefono)+' · sin cuenta</div>':'')+'</td>':'')+
          '<td>'+esc(e.resumen||'')+'<div class="mute">'+esc(principal(e))+' · '+e.lineas.length+' líneas · '+e.pct+' %</div></td><td class="n">'+L(e.total)+'</td>'+
          '<td><span class="est '+k[1]+'">'+k[0]+'</span>'+(e.cot?'<div class="mute">'+esc(e.cot.folio)+(k[2]==='vencida'?' venció el ':' vigente hasta ')+fd(e.cot.vigencia)+'</div>':'')+(e.ped?'<div class="mute">Pedido '+esc(e.ped)+'</div>':'')+'</td>'+
          '<td><div class="acc2"><button data-m="ver" data-i="'+i+'">Ver</button>'+(k[2]!=='comprada'?'<button data-m="ret" data-i="'+i+'">'+(k[2]==='vencida'?'Recotizar':'Seguir cotizando')+'</button><button class="go" data-m="cmp" data-i="'+i+'">Comprar</button>':'<button data-m="ret" data-i="'+i+'">Volver a cotizar</button>')+
          (!e.cot&&k[2]!=='comprada'?'<button data-m="for" data-i="'+i+'">Cotización formal</button>':'')+'</div></td></tr>';}).join('')+'</tbody></table></div>'+
        '<div class="acc"><button id="btnCompararCot">Comparar las seleccionadas (2 o 3)</button></div>':'<p class="mute">No hay cotizaciones en este filtro.</p>');}
  function engancha(cont,es,repinta,alCerrar){
    [].forEach.call(cont.querySelectorAll('.fil button'),function(b){b.onclick=function(){filtro=b.getAttribute('data-f');repinta();};});
    [].forEach.call(cont.querySelectorAll('button[data-m]'),function(b){b.onclick=function(){var e=es[+b.getAttribute('data-i')],m=b.getAttribute('data-m');
      if(m==='ver'){if(e.suelta)K.verCotizacion(e.suelta);else verPre(e);}
      if(m==='ret'){alCerrar();retomar(e);toast(e.id+' cargada. Los cambios quedan como '+(e.estado==='cotizada'||e.estado==='comprada'?'una versión nueva':'la misma precotización')+'.');}
      if(m==='cmp'){alCerrar();retomar(e);K.abrirCompra();}
      if(m==='for'){alCerrar();retomar(e);var q=K.generarCotizacion(true);if(q){K.verCotizacion(q);toast('Cotización '+q.folio+' emitida desde '+e.id+'.');}}};});
    var bc=cont.querySelector('#btnCompararCot');if(bc)bc.onclick=function(){var sel=[].slice.call(cont.querySelectorAll('.cmpk:checked')).map(function(x){return es[+x.getAttribute('data-i')];});
      if(sel.length<2||sel.length>3){toast('Marque dos o tres cotizaciones para compararlas.');return;}comparar(sel);};}

  /* ---------- ver y comparar ---------- */
  function verPre(e){var t=e.totales||tot(e.lineas,e.pct);
    K.abre('cvDoc','<div class="doc"><div class="wm">DEMOSTRACIÓN</div>'+K.cabDoc('PRECOTIZACIÓN',e.id,'<div class="mute">Actualizada: '+fd(e.fecha)+'</div><div>'+estadoDe(e)[0]+'</div>')+
      '<div class="ficha" style="margin-bottom:10px"><div><span>Cliente</span>'+esc((e.cliente&&(e.cliente.empresa||e.cliente.nombre))||'—')+'</div><div><span>Teléfono</span>'+esc((e.cliente&&e.cliente.telefono)||'—')+'</div><div><span>Asesor</span>'+esc(e.asesor||'—')+'</div><div><span>Origen</span>'+esc(e.origen||'—')+'</div></div>'+
      (e.recomendacion?'<p class="mute">'+esc(e.recomendacion)+'</p>':'')+
      '<table><thead><tr><th>#</th><th>Producto</th><th>Cant.</th><th class="n">Precio de lista</th><th class="n">Total</th></tr></thead><tbody>'+e.lineas.map(function(l,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(l.descripcion)+'<span class="cod">'+esc(l.codigo)+'</span></td><td>'+l.cantidad+' '+esc(l.unidad||'')+'</td><td class="n">'+L(l.precio_lista)+'</td><td class="n">'+L(r2(l.cantidad*l.precio_lista))+'</td></tr>';}).join('')+'</tbody></table>'+
      '<div class="totd"><span>Productos, total de lista</span><span>'+L(t.lista)+'</span><span>Descuento ('+e.pct+' %)</span><span>− '+L(t.desc)+'</span>'+(t.serv?'<span>Servicios</span><span>'+L(t.serv)+'</span>':'')+'<span><b>Subtotal</b></span><span><b>'+L(t.neto)+'</b></span>'+(t.exento?'<span>Exento de ISV</span><span>'+L(t.exento)+'</span>':'')+'<span>ISV 15 %</span><span>'+L(t.isv)+'</span><span><b>Total</b></span><span><b>'+L(t.total)+'</b></span></div>'+
      '<div class="tyc">Precotización de referencia: no es una cotización formal ni reserva existencias. Documento de demostración preparado por EREA Consulting.</div></div>'+
      '<div class="acc"><button class="go" id="pvRet">Seguir cotizando</button><button id="pvCer">Cerrar</button></div>');
    $('pvCer').onclick=function(){K.cierra('cvDoc');};$('pvRet').onclick=function(){K.cierra('cvDoc');K.cierra('cvPanel');K.cierra('cvCuenta');retomar(e);};}
  function comparar(es){var tots=es.map(function(e){return e.totales||tot(e.lineas,e.pct);}),min=Math.min.apply(null,tots.map(function(t){return t.total;}));
    var codsAll={};es.forEach(function(e){e.lineas.forEach(function(l){codsAll[l.codigo]=l.descripcion;});});
    function fila(et,f,cls){return '<tr><th>'+et+'</th>'+es.map(function(e,i){var v=f(e,tots[i]);return '<td class="'+(cls?cls(e,tots[i]):'')+'">'+v+'</td>';}).join('')+'</tr>';}
    var dif=Object.keys(codsAll).filter(function(k){var q=es.map(function(e){var l=e.lineas.filter(function(x){return x.codigo===k;})[0];return l?l.cantidad:0;});return q.some(function(x){return x!==q[0];});});
    K.abre('cvDoc','<h3>Comparar cotizaciones</h3><div class="sub">Lo que cambia entre ellas. En verde, la de menor total.</div><div><table class="cmp"><thead><tr><th></th>'+es.map(function(e){return '<th>'+esc(e.id)+'<div class="mute">'+fd(e.fecha)+'</div></th>';}).join('')+'</tr></thead><tbody>'+
      fila('Para qué',function(e){return esc(e.resumen||'');})+fila('Equipo principal',function(e){return esc(principal(e));})+fila('Líneas',function(e){return e.lineas.length;})+
      fila('Total de lista',function(e,t){return L(t.lista);})+fila('Descuento',function(e,t){return e.pct+' % · '+L(t.desc);})+fila('Servicios',function(e,t){return L(t.serv);})+
      fila('Total con ISV',function(e,t){return '<b>'+L(t.total)+'</b>';},function(e,t){return t.total===min?'mejor':'';})+fila('Estado',function(e){return estadoDe(e)[0];})+
      (dif.length?'<tr><th colspan="'+(es.length+1)+'" style="padding-top:12px">Productos con cantidades distintas</th></tr>'+dif.map(function(k){return fila(esc(codsAll[k]),function(e){var l=e.lineas.filter(function(x){return x.codigo===k;})[0];return l?l.cantidad+' '+esc(l.unidad||''):'—';});}).join(''):'')+
      '</tbody></table></div><div class="acc">'+es.map(function(e,i){return '<button class="'+(i===0?'go':'')+'" data-cc="'+i+'">Seguir con '+esc(e.id)+'</button>';}).join('')+'<button id="cmpCer">Cerrar</button></div>');
    $('cmpCer').onclick=function(){K.cierra('cvDoc');};
    [].forEach.call(document.querySelectorAll('#cvDoc [data-cc]'),function(b){b.onclick=function(){K.cierra('cvDoc');K.cierra('cvPanel');K.cierra('cvCuenta');retomar(es[+b.getAttribute('data-cc')]);};});}

  /* ---------- «Mis cotizaciones» ---------- */
  function abrir(){var c=K.cli();
    if(c&&!K.verificado(c)){K.pintaCodigo(function(){K.cierra('cvCuenta');abrir();},'Para ver las cotizaciones guardadas de '+c.empresa+' confirme su identidad.');return;}
    var es=c?deCliente(c):anonimas();
    function pinta(){K.abre('cvPanel','<div class="mc"><h3>Mis cotizaciones <span class="demo">Demostración</span></h3><div class="sub">'+(c?esc(c.empresa)+': todas sus precotizaciones y cotizaciones, por voz, web, WhatsApp o con su asesor.':'Las precotizaciones hechas en este navegador. Identifíquese en «Mi cuenta» para verlas en cualquier dispositivo.')+' Se guardan solas.</div>'+tabla(es)+'</div>');
      $('cvPanel').classList.remove('ancha');$('cvPanel').classList.add('ancha');engancha($('cvPanel'),es,pinta,function(){K.cierra('cvPanel');});}
    pinta();}
  var hb=document.querySelector('.hdr .btns'),bm=document.createElement('button');bm.className='ayuda cuentaBtn';bm.id='btnMisCot';bm.onclick=abrir;
  var bc=$('btnCuenta');hb.insertBefore(bm,bc&&bc.parentNode===hb?bc:hb.firstChild);
  function cuenta(){var c=K.cli(),n=c?deCliente(c).filter(function(e){var k=estadoDe(e)[2];return k==='en_curso'||k==='cerrada'||k==='cotizada';}).length:anonimas().filter(function(e){return e.estado!=='comprada';}).length;
    bm.innerHTML='Mis cotizaciones'+(n?'<span class="n">'+n+'</span>':'');}
  setInterval(cuenta,1500);cuenta();

  /* ---------- en «Mi cuenta» y en el modo asesor ---------- */
  if(window.BOMOHSA_1C){var fT=window.BOMOHSA_1C.trasCuenta;
    window.BOMOHSA_1C.trasCuenta=function(c,ct,tab){fT.apply(this,arguments);
      var bt=document.querySelector('#cvCuenta .tabs button[data-t=cotizaciones]');if(bt)bt.textContent='Cotizaciones ('+deCliente(c).length+')';
      if(tab!=='cotizaciones')return;var es=deCliente(c);
      (function pinta(){ct.innerHTML='<div class="mc">'+tabla(es)+'</div>';engancha(ct,es,pinta,function(){K.cierra('cvCuenta');});})();};}
  new MutationObserver(function(){var h=document.querySelector('#cvPanel h3[data-asesor]');if(!h||document.getElementById('asCot'))return;
    var ids={};S().clientes.filter(function(c){return c.asesor==='Luis Fernando Rivera';}).forEach(function(c){ids[c.id]=1;});
    var es=lista().filter(function(e){return e.cliente&&(ids[e.cliente.id]||(!e.cliente.id&&e.cliente.telefono));}),pc=h.parentNode;
    var sec=document.createElement('div');sec.id='asCot';sec.className='mc';pc.insertBefore(sec,pc.querySelector('h4:nth-of-type(2)'));
    var f0=filtro;filtro='abiertas';
    (function pinta(){sec.innerHTML='<h4>Cotizaciones por seguir · su cartera y prospectos sin cuenta</h4>'+tabla(es,{cliente:true,kpi:false});
      engancha(sec,es,pinta,function(){K.cierra('cvPanel');});})();filtro=f0;
  }).observe($('cvPanel'),{childList:true,subtree:true});

  /* ---------- herramienta del agente ---------- */
  tools.listar_cotizaciones=function(p){p=p||{};var c=K.cli();
    if(c&&!K.verificado(c))return 'Las cotizaciones guardadas de '+c.empresa+' son privadas: primero verifica su identidad con verificar_identidad.';
    var es=c?deCliente(c):anonimas();if(!es.length)return 'No hay cotizaciones guardadas para este cliente.';
    if(p.folio){var q=String(p.folio).toUpperCase().replace(/\s/g,''),e=es.filter(function(x){return x.id.replace(/-/g,'').indexOf(q.replace(/-/g,''))>=0||(x.cot&&x.cot.folio.replace(/-/g,'').indexOf(q.replace(/-/g,''))>=0);})[0];
      if(!e)return 'No encontré esa cotización. Pregúntale la fecha o para qué era.';
      if(p.cargar===true||p.cargar==='true'){K.cierra('cvPanel');retomar(e);return 'Cargué '+e.id+' en pantalla. '+P.textoTot()+(e.estado==='cotizada'||e.estado==='comprada'?' Si cambia algo, queda como una versión nueva.':'');}}
    abrir();
    return 'Cotizaciones guardadas (las más recientes primero; en pantalla tiene la lista completa): '+es.slice(0,5).map(function(e){return e.id+' del '+fd(e.fecha)+', '+(e.resumen||principal(e))+', total con ISV '+L(e.total)+' (en voz: unos '+Math.round(e.total/10)*10+' lempiras), '+estadoDe(e)[0].toLowerCase()+(e.cot?' ('+e.cot.folio+')':'');}).join('; ')+
      '. Dile cuántas tiene y descríbelas por fecha y para qué eran, sin leer los folios completos. Para retomar una, llama de nuevo con folio y cargar verdadero.';};

  /* ---------- datos de demostración: tres casos guardados ---------- */
  if(!S().precotsSeed&&window.BOMOHSA_COT){var C=window.BOMOHSA_COT,x=S(),cl=function(id){return x.clientes.filter(function(c){return c.id===id;})[0];};
    function caso(d){var r=C.calcular(d);return r.lineas.concat(d.servicios?r.servicios:[]);}
    function mete(o){var e={id:folioPre(),creada:K.iso(K.masDias(K.hoy(),-o.dias)),fecha:K.iso(K.masDias(K.hoy(),-o.dias)),ts:Date.now()-o.dias*864e5,origen:o.origen,estado:o.estado,base:'',
        cliente:o.cliente,asesor:o.asesor,resumen:o.resumen,recomendacion:'',lineas:o.lineas,pct:o.pct};e.totales=tot(e.lineas,e.pct);e.total=e.totales.total;e.firma=firma(e.lineas,e.pct);if(o.cot)e.cot=o.cot;lista().push(e);return e;}
    var base={es_cliente:'si',mision:'instalacion_nueva',tipo_ganado:'lechera',ademe_pulg:4,profundidad_m:30,nivel_dinamico_m:27,altura_tanque_m:10,distancia_tanque_m:20,fases:3,voltaje:230,distancia_tablero_m:10,exonerado:false,servicios:true,urgencia:''};
    var se=cl('C4'),rl=cl('C1');
    if(se)mete({dias:5,origen:'Asesor virtual',estado:'cerrada',cliente:{id:'C4',empresa:se.empresa,nombre:'Marta Zelaya',telefono:'97224410'},asesor:se.asesor,resumen:'500 vacas lecheras · instalación nueva',lineas:caso(Object.assign({},base,{cabezas:500})),pct:25});
    if(se)mete({dias:5,origen:'Asesor virtual',estado:'cerrada',cliente:{id:'C4',empresa:se.empresa,nombre:'Marta Zelaya',telefono:'97224410'},asesor:se.asesor,resumen:'500 vacas lecheras, pensando en 900 · opción de crecimiento',lineas:caso(Object.assign({},base,{cabezas:900})),pct:25});
    if(rl){var lr=JSON.parse(JSON.stringify(rl.listas[0].lineas)),t=tot(lr,25),fo='COT-DEMO-0031',vg=K.iso(K.masDias(K.hoy(),-5));
      mete({dias:20,origen:'Web',estado:'cotizada',cliente:{id:'C1',empresa:rl.empresa,nombre:'Ramón Castillo',telefono:'77733310'},asesor:rl.asesor,resumen:'Reposición de pozo · kit',lineas:lr,pct:25,cot:{folio:fo,vigencia:vg}});}
    mete({dias:2,origen:'Asesor virtual',estado:'cerrada',cliente:{id:null,empresa:'',nombre:'Juan Pérez (prospecto de demo)',telefono:'99123344'},asesor:'Rubén Aguilar',resumen:'300 cabezas de ganado de carne · instalación nueva',lineas:caso(Object.assign({},base,{es_cliente:'no',tipo_ganado:'carne',cabezas:300,servicios:false})),pct:25});
    x.precotsSeed=true;K.guarda();}

  window.BOMOHSA_COTS={trasCot:trasCot,trasPedido:trasPedido,abrir:abrir,actual:actual,comparar:comparar,lista:lista};
})();
