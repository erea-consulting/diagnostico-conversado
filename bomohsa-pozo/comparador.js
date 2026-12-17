/* BOMOHSA · Asesor Virtual · Comparador de bombas (demostración)
   Tabla frente a frente y spider con hover por punto, con las fichas de Franklin Electric (franklinwater.com, 60 Hz,
   consultadas el 17-dic-2026) y los precios de lista del catálogo de BOMOHSA. Las capacidades y horas se calculan
   con la regla de ganado del demo. No hay curvas a la carga del pozo: no se inventan. */
(function(){
  var K=window.BOMOHSA_CANAL&&window.BOMOHSA_CANAL.k; if(!K) return;
  var L=K.L, esc=K.esc, $=K.$, r2=K.r2, tools=K.tools, P=K.P;
  var FUENTE='Fichas de Franklin Electric en franklinwater.com (60 Hz), consultadas el 17-dic-2026';
  var MOT={3:{3:20500.20,1:25758.96},5:{3:37411.93,1:37234.29}};
  var B=[
    {cod:'600235100040',n:'35FH3S4',t:'Bomba Franklin 4" de 35 gpm · 3 HP',hp:3,precioB:16868.17,col:'#6B7280',gpm:35,qmax:45,qmin:20,cierre:400,etapas:12,ef:72,pei:0.83,largo:23.0,peso:12,nota:'Ficha de la versión con válvula check incorporada (35FH3S4-PECV)'},
    {cod:'600235200010',n:'45FH3S4',t:'Bomba Franklin 4" de 45 gpm · 3 HP',hp:3,precioB:25830.04,col:'#4F7A5A',gpm:45,qmax:55,qmin:30,cierre:312,etapas:10,ef:66,pei:0.89,largo:22.8,peso:10,nota:''},
    {cod:'600235300030',n:'60FH5S4',t:'Bomba Franklin 4" de 60 gpm · 5 HP',hp:5,precioB:25623.41,col:'#8B6B4A',gpm:60,qmax:75,qmin:40,cierre:485,etapas:16,ef:67,pei:0.94,largo:48.8,peso:18,nota:''}
  ];
  var COMUN='Cuerpo e impulsores: acero inoxidable AISI 304 y acetal · descarga 2" NPT · diámetro 3.9" (cabe en ademe de 4") · agua hasta 49 °C · certificación NSF/ANSI 61 · garantía del fabricante: 12 meses desde la instalación o 24 desde la fabricación';

  function caso(){var s=P.getSt(),u=(s.nec&&s.nec.uso)||'',m=u.match(/([\d,.]+)\s*(vacas|cabezas)/i),cab=m?Number(m[1].replace(/[,.]/g,'')):500,carne=/carne/i.test(u),fases=/monof/i.test((s.nec&&s.nec.energia)||'')?1:3;
    return {cab:cab,lpc:carne?80:150,tipo:carne?'cabezas de carne':'vacas lecheras',fases:fases,ref:!m};}
  function datos(){var c=caso();return B.map(function(b){var x=Object.assign({},b);x.precio=r2(b.precioB+MOT[b.hp][c.fases]);x.cap=Math.round(b.gpm*227*12/c.lpc);x.horas=Math.round(c.cab*c.lpc/(b.gpm*227)*10)/10;x.lpv=Math.round(x.precio/x.cap);x.alcanza=x.horas<=12;return x;});}
  function rol(b){var ops=P.getSt().opciones||[],o=ops.filter(function(o){return new RegExp('\\b'+b.gpm+'\\s*(gpm|galones)','i').test((o.nombre||'')+' '+(o.capacidad||''));})[0];return o?({recomendada:'Recomendada',crecimiento:'Para crecer',economica:'Económica'}[o.tipo]||''):'';}
  var FILAS=[['Precio bomba + motor (lista)','precio','min',function(v){return L(v);},'lo que paga hoy'],
    ['Capacidad (bombeando 12 h)','cap','max',function(v,c){return v.toLocaleString('en-US')+' '+c.tipo;},'espacio para crecer'],
    ['Horas al día para su hato','horas','min',function(v){return v+' h';},'menos horas, menos desgaste'],
    ['Lempiras por cabeza de capacidad','lpv','min',function(v){return 'L '+v;},'valor por lempira'],
    ['Caudal máximo','qmax','max',function(v){return v+' gpm';},'margen si el pozo da más'],
    ['Altura de cierre','cierre','max',function(v){return v+' pies';},'reserva para subir más alto'],
    ['Eficiencia de la bomba','ef','max',function(v){return v+' %';},'menos luz por litro'],
    ['Índice de energía (PEI)','pei','min',function(v){return v.toFixed(2);},'menor es mejor (DOE)'],
    ['Largo de la bomba','largo','min',function(v){return v.toFixed(1)+'"';},'más fácil de bajar al pozo'],
    ['Caudal mínimo de operación','qmin','min',function(v){return v+' gpm';},'tolera un pozo pobre'],
    ['Etapas','etapas','',function(v){return v;},'']];
  var EJES=[['Precio','precio','min'],['Capacidad','cap','max'],['Horas de bombeo','horas','min'],['Eficiencia','ef','max'],['Altura de cierre','cierre','max'],['Facilidad de instalación','largo','min']];

  var css=document.createElement('style');css.textContent=[
    '#cvDoc.cmpW .pn{max-width:1240px;width:96vw}.cmpB .cols{display:grid;grid-template-columns:1.2fr 1fr;gap:22px;align-items:start}'+
    '.cmpB .leg span.on{border-color:var(--line2);background:#F5F6F4}','@media(max-width:900px){.cmpB .cols{grid-template-columns:1fr}}',
    '.cmpB .hd{display:inline-block;color:#fff;border-radius:6px;padding:4px 8px;font-weight:bold;font-size:13px;text-align:center;min-width:92px}.cmpB .hd small{display:block;font-weight:normal;font-size:11px}',
    '.cmpB .rol{display:block;font-size:11px;color:var(--mute);margin-top:3px}.cmpB td.w{background:#E7F0E8;color:#2F5D3A;font-weight:bold}.cmpB td.v{text-align:center;white-space:nowrap}',
    '.cmpB .why{display:block;font-size:11px;color:var(--mute);font-weight:normal}.cmpB .gana td{font-weight:bold;border-top:2px solid var(--line2)}',
    '.cmpB .spw{position:relative}.cmpB svg text{font-family:inherit}.cmpB .pt{cursor:pointer}.cmpB .pt:hover{r:8}',
    '.cmpB .tip{position:absolute;pointer-events:none;background:#fff;border:1px solid var(--line2);border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.15);padding:8px 10px;font-size:12.5px;line-height:1.45;max-width:260px;display:none;z-index:5}',
    '.cmpB .tip b.n{display:block;font-size:13.5px;margin-bottom:2px}.cmpB .tip .ax{background:#F2F4F1;border-radius:4px;padding:2px 6px;margin:4px 0;display:block}',
    '.cmpB .leg{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}.cmpB .leg span{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;padding:3px 8px;border-radius:12px;border:1px solid var(--line)}',
    '.cmpB .leg i{width:12px;height:12px;border-radius:3px;display:inline-block}.cmpB .nota{font-size:12px;color:var(--mute);margin-top:8px}'
  ].join('\n');document.head.appendChild(css);

  function spider(D){var W=420,H=400,cx=W/2,cy=H/2+6,R=140,n=EJES.length;
    var esc100=EJES.map(function(e){var v=D.map(function(b){return b[e[1]];}),mx=Math.max.apply(null,v),mn=Math.min.apply(null,v);return D.map(function(b){return Math.round(e[2]==='min'?mn/b[e[1]]*100:b[e[1]]/mx*100);});});
    function lab(s,x){var p=s.split(' ');if(s.length<=12||p.length<2)return s;var a=p[0],b=p.slice(1).join(' ');return '<tspan x="'+x+'" dy="-0.6em">'+a+'</tspan><tspan x="'+x+'" dy="1.2em">'+b+'</tspan>';}
    function xy(i,r){var a=-Math.PI/2+i*2*Math.PI/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];}
    var g='';[25,50,75,100].forEach(function(p){g+='<polygon points="'+EJES.map(function(e,i){return xy(i,R*p/100).join(',');}).join(' ')+'" fill="none" stroke="#dde3e2"/>';});
    EJES.forEach(function(e,i){var a=xy(i,R),t=xy(i,R+26);g+='<line x1="'+cx+'" y1="'+cy+'" x2="'+a[0]+'" y2="'+a[1]+'" stroke="#dde3e2"/><text x="'+t[0]+'" y="'+t[1]+'" text-anchor="middle" dominant-baseline="middle" font-size="12.5" font-weight="bold" fill="#3a3a38">'+lab(e[0],t[0])+'</text>';});
    D.forEach(function(b,k){var pts=EJES.map(function(e,i){return xy(i,R*esc100[i][k]/100);});
      g+='<g class="pg" data-k="'+k+'"><polygon points="'+pts.map(function(p){return p.join(',');}).join(' ')+'" fill="'+b.col+'" fill-opacity=".12" stroke="'+b.col+'" stroke-width="2.5"/>'+
        pts.map(function(p,i){return '<circle class="pt" cx="'+p[0]+'" cy="'+p[1]+'" r="6" fill="'+b.col+'" stroke="#fff" stroke-width="2" data-k="'+k+'" data-i="'+i+'"/>';}).join('')+'</g>';});
    var tot=D.map(function(b,k){return Math.round(esc100.reduce(function(a,c){return a+c[k];},0)/n);});
    return {svg:'<svg viewBox="-60 0 '+(W+120)+' '+H+'" width="100%" style="max-width:640px;display:block;margin:0 auto">'+g+'</svg>',esc:esc100,tot:tot};}

  new MutationObserver(function(){var d=$('cvDoc');if(d&&!d.querySelector('.cmpB'))d.classList.remove('cmpW');}).observe($('cvDoc'),{childList:true,subtree:true});
  function abrir(){var D=datos(),c=caso();
    var filas=FILAS.map(function(f){var vals=D.map(function(b){return b[f[1]];}),w=f[2]?(f[2]==='min'?Math.min:Math.max).apply(null,vals):null;
      return '<tr><th>'+f[0]+(f[4]?'<span class="why">'+f[4]+'</span>':'')+'</th>'+D.map(function(b){var v=b[f[1]];return '<td class="v'+(w!==null&&v===w?' w':'')+'">'+f[3](v,c)+(f[1]==='horas'&&!b.alcanza?'<span class="why" style="color:var(--neg)">pasa de 12 h</span>':'')+'</td>';}).join('')+'</tr>';}).join('');
    var gan=D.map(function(b){return FILAS.filter(function(f){if(!f[2])return false;var vals=D.map(function(x){return x[f[1]];});return b[f[1]]===(f[2]==='min'?Math.min:Math.max).apply(null,vals);}).length;});
    var sp=spider(D);
    K.abre('cvDoc','<div class="cmpB"><h3>Comparador de bombas <span class="demo">Fichas reales · precios de demo</span></h3>'+
      '<div class="sub">'+(c.ref?'Caso de referencia: 500 vacas lecheras':'Su caso: '+c.cab.toLocaleString('en-US')+' '+c.tipo)+' · motor '+(c.fases===1?'monofásico':'trifásico')+' 230 V · precio de lista de bomba + motor. En verde, la mejor de cada fila.</div>'+
      '<div class="cols"><div><table><thead><tr><th></th>'+D.map(function(b){var r=rol(b);return '<th style="text-align:center"><span class="hd" style="background:'+b.col+'">'+b.n+'<small>'+b.gpm+' gpm · '+b.hp+' HP</small></span>'+(r?'<span class="rol">'+r+'</span>':'')+'</th>';}).join('')+'</tr></thead><tbody>'+filas+
        '<tr class="gana"><th>Gana en</th>'+D.map(function(b,k){return '<td class="v" style="color:'+b.col+'">'+gan[k]+' de '+FILAS.filter(function(f){return f[2];}).length+'</td>';}).join('')+'</tr></tbody></table></div>'+
      '<div><div class="spw" id="spw">'+sp.svg+'<div class="tip" id="spTip"></div></div>'+
        '<div class="leg">'+D.map(function(b,k){return '<span data-k="'+k+'"><i style="background:'+b.col+'"></i>'+b.n+' · '+sp.tot[k]+'/100</span>';}).join('')+'</div>'+
        '<div class="nota">Cada eje va de 0 a 100: 100 es la mejor de las tres. Pase el cursor por un punto para ver el dato de esa bomba. El puntaje no sabe cuántas cabezas tiene usted: la recomendación del asesor sí.</div></div></div>'+
      '<div class="nota">'+esc(COMUN)+'.</div><div class="nota">Fuente: '+FUENTE+'. '+esc(D[0].nota)+'. Capacidad: gpm × 227 × 12 h ÷ litros por cabeza ('+c.lpc+'). Falta la curva de cada bomba a la carga de su pozo: la confirma el asesor.</div>'+
      '<div class="acc">'+D.map(function(b){return '<button data-ag="'+b.cod+'">Elegir '+b.n+'</button>';}).join('')+'<button id="cmpBCer">Cerrar</button></div></div>');
    $('cvDoc').classList.add('cmpW');
    $('cmpBCer').onclick=function(){K.cierra('cvDoc');};
    [].forEach.call(document.querySelectorAll('#cvDoc [data-ag]'),function(bt){bt.onclick=function(){var b=D.filter(function(x){return x.cod===bt.getAttribute('data-ag');})[0],s=P.getSt();
      var fuera=['600235100040','600235200010','600235300030','501010200000','501010200110','501010300060','501010300080'];s.lineas=s.lineas.filter(function(l){return fuera.indexOf(l.codigo)<0;});
      tools.agregar_lineas({lineas:[{codigo:b.cod,descripcion:b.t.replace(' · ',' de ')+', sin motor',cantidad:1,unidad:'unidad',precio_lista:b.precioB,tipo:'principal'},
        {codigo:c.fases===1?{3:'501010200000',5:'501010200110'}[b.hp]:{3:'501010300060',5:'501010300080'}[b.hp],descripcion:'Motor sumergible Franklin 4" '+b.hp+' HP '+(c.fases===1?'1PH':'3PH')+' 230 V',cantidad:1,unidad:'unidad',precio_lista:MOT[b.hp][c.fases],tipo:'complemento'}]});
      K.cierra('cvDoc');K.toast(b.n+' con su motor quedó en la precotización.');};});
    var tip=$('spTip'),wrap=$('spw');
    [].forEach.call(wrap.querySelectorAll('.pt'),function(p){
      p.addEventListener('mouseenter',function(ev){var k=+p.getAttribute('data-k'),i=+p.getAttribute('data-i'),b=D[k],e=EJES[i],f=FILAS.filter(function(x){return x[1]===e[1];})[0];
        tip.innerHTML='<b class="n" style="color:'+b.col+'">'+b.n+' · '+b.gpm+' gpm · '+b.hp+' HP</b><span class="ax">'+e[0]+': <b>'+f[3](b[e[1]],c)+'</b> · '+sp.esc[i][k]+'/100</span>'+
          'Precio: '+L(b.precio)+'<br>Capacidad: '+b.cap.toLocaleString('en-US')+' '+c.tipo+'<br>Bombeo para su hato: '+b.horas+' h<br>Caudal: '+b.qmin+' a '+b.qmax+' gpm · cierre '+b.cierre+' pies<br>Eficiencia '+b.ef+' % · PEI '+b.pei.toFixed(2)+'<br>Largo '+b.largo.toFixed(1)+'" · '+b.peso+' lb · '+b.etapas+' etapas';
        tip.style.display='block';var rw=wrap.getBoundingClientRect(),rp=p.getBoundingClientRect(),x=rp.left-rw.left+14,y=rp.top-rw.top+14;
        if(x+265>rw.width)x=rp.left-rw.left-270;if(y+190>rw.height)y=Math.max(0,rp.top-rw.top-190);tip.style.left=x+'px';tip.style.top=y+'px';});
      p.addEventListener('mouseleave',function(){tip.style.display='none';});});
    [].forEach.call(document.querySelectorAll('#cvDoc .leg span'),function(s){s.addEventListener('mouseenter',function(){var k=s.getAttribute('data-k');[].forEach.call(wrap.querySelectorAll('.pg'),function(g){g.style.opacity=g.getAttribute('data-k')===k?1:.15;});});
      s.addEventListener('mouseleave',function(){[].forEach.call(wrap.querySelectorAll('.pg'),function(g){g.style.opacity=1;});});});
    return D;}

  /* botones: en las opciones del pozo y en «Catálogo y reglas» */
  var card=$('cardOpc');if(card){var bc=document.createElement('button');bc.id='btnCmpBombas';bc.textContent='Comparar las bombas';bc.style.marginTop='10px';bc.onclick=abrir;card.appendChild(bc);}
  if(window.BOMOHSA_1C&&window.BOMOHSA_1C.catalogo){new MutationObserver(function(){var h=document.querySelector('#cvPanel h3[data-cat]');if(!h||document.getElementById('btnCmpCat'))return;
    var b=document.createElement('button');b.id='btnCmpCat';b.textContent='Comparador de bombas';b.onclick=function(){K.cierra('cvPanel');abrir();};h.parentNode.insertBefore(b,h.nextSibling.nextSibling);}).observe($('cvPanel'),{childList:true,subtree:true});}

  /* herramienta del agente: abre el comparador y le da las fichas, para responder sin inventar */
  tools.comparar_bombas=function(){var D=abrir(),c=caso();
    return 'Comparador abierto en pantalla (tabla y gráfico). Fichas de Franklin, 60 Hz: '+D.map(function(b){return b.n+' ('+b.gpm+' gpm, '+b.hp+' HP): precio de lista bomba + motor '+L(b.precio)+', cubre hasta '+b.cap+' '+c.tipo+' bombeando 12 h, '+b.horas+' h al día para '+c.cab+', caudal de '+b.qmin+' a '+b.qmax+' gpm, altura de cierre '+b.cierre+' pies, eficiencia de la bomba '+b.ef+' %, PEI '+b.pei.toFixed(2)+', largo '+b.largo.toFixed(1)+' pulgadas';}).join('; ')+
      '. Común: '+COMUN+'. No hay curvas a la carga del pozo: si preguntan el caudal exacto a su altura, dilo y lo confirma el asesor. Responde solo lo que preguntó, en una o dos frases; el detalle está en pantalla.';};
  window.BOMOHSA_CMP={abrir:abrir,datos:datos};
})();
