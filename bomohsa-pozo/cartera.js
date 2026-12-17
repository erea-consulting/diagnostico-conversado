/* BOMOHSA · Asesor Virtual · Cartera ficticia y política de crédito (demostración)
   Este archivo es el único lugar donde viven los clientes de demostración y los supuestos de política.
   En producción lo reemplazan el extracto de cuentas por cobrar del ERP (D5), las constancias de
   exoneración (D8) y la política de crédito en línea de Finanzas (P5). Todos los datos son ficticios. */
window.BOMOHSA_CARTERA=(function(){
  /* Supuestos de política [por confirmar con Finanzas de BOMOHSA] */
  var POLITICA={
    plazoDias:30,                 // plazo del crédito
    bloqueaConVencida:true,       // cualquier factura vencida bloquea la compra a crédito
    interesMora:0,                // el demo no calcula intereses por mora
    abonoALaMasAntigua:true,      // el abono parcial se aplica a la factura más antigua
    avisosDias:[-5,0,3],          // recordatorios: 5 días antes, el día y 3 días después del vencimiento
    segundosConciliacion:6,       // lo que tarda en llegar el extracto bancario simulado
    intentosCodigo:3              // intentos para el código de verificación
  };

  function construir(h){
    var t=h.hoy(),iso=h.iso,masDias=h.masDias,habiles=h.habiles,r2=h.r2,linea=h.linea,ISV=h.ISV;
    var nRec=100;
    function totalDe(ls){var lista=r2(ls.reduce(function(a,l){return a+l.cantidad*l.precio_lista;},0));var neto=r2(lista*0.75);return {neto:neto,isv:r2(neto*ISV),total:r2(neto*1.15)};}
    function ped(folio,dias,lineas,metodo,suc){var x=totalDe(lineas);
      return {folio:folio,fecha:iso(masDias(t,-dias)),estado:'entregado',lineas:lineas,neto:x.neto,isv:x.isv,total:x.total,entrega:{tipo:'retiro',sucursal:suc||'CEDI San Pedro Sula'},pago:{metodo:metodo||'credito'},historial:[]};}
    /* Factura: idx distingue al cliente para que los folios no choquen. pg = {d: días desde la emisión en que pagó, m: forma de pago} */
    function fabrica(idx){var pagos=[];
      function F(diasAtras,monto,pg,extra){
        var f={folio:'FAC-DEMO-'+(3000-diasAtras*5-idx),fecha:iso(masDias(t,-diasAtras)),vence:iso(masDias(t,-diasAtras+POLITICA.plazoDias)),monto:monto,saldo:monto,pagada:false,pagos:[]};
        if(extra)Object.keys(extra).forEach(function(k){f[k]=extra[k];});
        if(pg){var rec='REC-DEMO-'+('000'+(++nRec)).slice(-4),fp=iso(masDias(t,-diasAtras+pg.d));
          f.saldo=0;f.pagada=true;f.fechaPago=fp;f.pagos=[rec];
          pagos.push({recibo:rec,fecha:fp,ts:0,monto:monto,metodo:pg.m,estado:pg.m==='transferencia'?'conciliado':'aplicado',aplic:[{folio:f.folio,monto:monto}],ref:pg.m==='transferencia'?'TRF-'+(204100+diasAtras*7+idx):null});}
        return f;}
      return {F:F,pagos:pagos};}
    function ordena(fs){return fs.sort(function(a,b){return a.fecha<b.fecha?1:-1;});}
    function ordenaP(ps){return ps.sort(function(a,b){return a.fecha<b.fecha?1:-1;});}

    var lRep=[linea('306030100060',300),linea('703115100075',4),linea('104030100060',20),linea('101030500030',2)];
    var lDist=[linea('306030100060',500),linea('703115100075',12),linea('104080200350',30),linea('703110100100',6)];
    function qDist(a,b,c2,d2){return [linea('306030100060',a),linea('703115100075',b),linea('104080200350',c2),linea('703110100100',d2)];}   // semanas con cantidades distintas, para el pedido sugerido
    var totDist=totalDe(lDist).total, totRep=totalDe(lRep).total;

    /* C1 · Inversiones RLS: una vencida hace 18 días y una por vencer; paga con algo de demora */
    var a=fabrica(1);
    var f1=[a.F(48,18450.30),a.F(12,9870.00)];
    [[80,21340.00,33],[121,17890.50,30],[165,totRep,38],[210,14620.00,42],[262,19980.75,32],[318,16110.00,35]].forEach(function(x){f1.push(a.F(x[0],x[1],{d:x[2],m:'transferencia'}));});

    /* C2 · Distribuidora Agrícola del Valle: al día, compra cada semana, paga puntual */
    var b=fabrica(2);
    var f2=[7,14,21,28].map(function(d){return b.F(d,totDist);});
    for(var d=35;d<=322;d+=7){var k=(d*37)%50;f2.push(b.F(d,r2(totDist*(0.75+k/100)),{d:26+(d%5),m:(d%28===0)?'tarjeta':'transferencia'}));}

    /* C3 · Servicios de Perforación del Norte: sin mora, cupo casi agotado */
    var c3=fabrica(3);
    var f3=[c3.F(24,52300.00),c3.F(16,44875.50),c3.F(5,41120.00)];
    for(var e=40;e<=310;e+=30){f3.push(c3.F(e,r2(38000+((e*53)%17000)),{d:28+(e%3),m:'transferencia'}));}

    /* C4 · Ganadería Santa Elena: tres vencidas (65, 34 y 9 días), promesa incumplida, exoneración vencida */
    var c4=fabrica(4);
    var f4=[c4.F(95,24310.75),c4.F(64,15980.00),c4.F(39,12640.20),c4.F(18,8450.00)];
    [[130,13870.00,41],[170,22450.60,38],[215,11980.00,33],[260,18730.25,30],[300,9640.00,29]].forEach(function(x){f4.push(c4.F(x[0],x[1],{d:x[2],m:'transferencia'}));});

    /* C5 · Finca Los Laureles: sin crédito; una compra de contado con tarjeta */
    var c5=fabrica(5);
    var f5=[c5.F(20,totRep,{d:0,m:'tarjeta'},{contado:true})];

    return {
      seq:{cot:41,ped:131,fac:3000,rec:nRec+200,nc:31,sol:7},
      clientes:[
        {id:'C1',rtn:'08019005123456',telefonos:['77733310','98000002'],empresa:'Inversiones RLS',alias:['inversiones rls','hacienda el encino'],contacto:'Contacto de demo',segmento:'Empresa agropecuaria',asesor:'Luis Fernando Rivera',sucursal:'CEDI San Pedro Sula',
         exoneracion:{vence:'2027-06-30',nota:'Constancia agropecuaria guardada (dato de demo)'},
         credito:{limite:250000,facturas:ordena(f1),pagos:ordenaP(a.pagos),notas:[]},
         pedidos:[ped('PED-2611-0088',37,lRep)],cotizaciones:[],
         listas:[{nombre:'Kit de reposición de pozo',lineas:lRep}],
         equipos:[{equipo:'Bomba Franklin 45 gpm 3 HP con motor trifásico (pozo 1)',instalado:iso(masDias(t,-640)),garantia:iso(masDias(t,-275)),mant:iso(habiles(t,20))}],
         citas:[],promesas:[],solicitudes:[],avisos:[],prefs:{recordatorios:true}},

        {id:'C2',rtn:'05019012345678',telefonos:['99881122'],empresa:'Distribuidora Agrícola del Valle',alias:['distribuidora agricola del valle','agricola del valle'],contacto:'Contacto de demo',segmento:'Distribuidor',asesor:'Luis Fernando Rivera',sucursal:'Comayagua',granCliente:true,
         exoneracion:{vence:null},
         credito:{limite:600000,facturas:ordena(f2),pagos:ordenaP(b.pagos),
           notas:[{folio:'NC-DEMO-0031',fecha:iso(masDias(t,-60)),monto:2028.00,motivo:'Devolución de 6 switch flotador',factura:'FAC-DEMO-'+(3000-63*5-2)}]},
         pedidos:[ped('PED-2612-0127',7,lDist,'credito','Comayagua'),ped('PED-2612-0119',14,qDist(450,10,30,4),'credito','Comayagua'),ped('PED-2612-0108',21,qDist(600,14,36,8),'credito','Comayagua'),ped('PED-2611-0097',28,qDist(520,12,28,6),'credito','Comayagua')],cotizaciones:[],
         listas:[{nombre:'Pedido semanal de bodega',lineas:lDist}],equipos:[],citas:[],promesas:[],solicitudes:[],avisos:[],prefs:{recordatorios:true}},

        {id:'C3',rtn:'01019008765432',telefonos:['94556677'],empresa:'Servicios de Perforación del Norte',alias:['servicios de perforacion del norte','perforacion del norte'],contacto:'Contacto de demo',segmento:'Perforador o instalador',asesor:'Luis Fernando Rivera',sucursal:'La Ceiba',
         exoneracion:{vence:null},
         credito:{limite:150000,facturas:ordena(f3),pagos:ordenaP(c3.pagos),notas:[]},
         pedidos:[ped('PED-2612-0102',16,lRep,'credito','La Ceiba')],cotizaciones:[],
         listas:[{nombre:'Kit de instalación de pozo',lineas:lRep}],equipos:[],citas:[],promesas:[],solicitudes:[],avisos:[],prefs:{recordatorios:true}},

        {id:'C4',rtn:'15019004455667',telefonos:['97224410'],empresa:'Ganadería Santa Elena',alias:['ganaderia santa elena','santa elena'],contacto:'Contacto de demo',segmento:'Empresa agropecuaria',asesor:'Luis Fernando Rivera',sucursal:'Tegucigalpa',
         exoneracion:{vence:iso(masDias(t,-20)),nota:'Constancia agropecuaria vencida (dato de demo)'},
         credito:{limite:200000,facturas:ordena(f4),pagos:ordenaP(c4.pagos),notas:[]},
         pedidos:[ped('PED-2609-0041',95,lRep,'credito','Tegucigalpa')],cotizaciones:[],listas:[],
         equipos:[{equipo:'Bomba Franklin 60 gpm 5 HP con motor trifásico',instalado:iso(masDias(t,-300)),garantia:iso(masDias(t,65)),mant:null}],citas:[],
         promesas:[{creada:iso(masDias(t,-20)),fecha:iso(masDias(t,-10)),monto:24310.75,facturas:[f4[0].folio],estado:'vigente',origen:'asesor'}],
         solicitudes:[],avisos:[],prefs:{recordatorios:true}},

        {id:'C5',rtn:'07019001122334',telefonos:['96301188'],empresa:'Finca Los Laureles',alias:['finca los laureles','los laureles'],contacto:'Contacto de demo',segmento:'Empresa agropecuaria',asesor:'Luis Fernando Rivera',sucursal:'Choluteca',
         exoneracion:{vence:null},
         credito:{limite:0,facturas:f5,pagos:c5.pagos,notas:[]},
         pedidos:[ped('PED-2611-0093',20,lRep,'tarjeta','Choluteca')],cotizaciones:[],listas:[],equipos:[],citas:[],promesas:[],solicitudes:[],avisos:[],prefs:{recordatorios:true}}
      ]
    };
  }
  return {POLITICA:POLITICA,construir:construir};
})();
