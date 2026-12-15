/* BOMOHSA · Cotizador de pozo ganadero (demo EREA v0.4)
   Reglas: guía de dimensionamiento EREA v0.1 y catálogo con precio de lista (abr–sep 2026).
   Uso: BOMOHSA_COT.calcular(datos) → {ok, deriva, nec, lineas, servicios, pendientes, notas} */
(function(g){
  var LITROS = {lechera:150, carne:80};
  var HORAS_DISENO = 8, HORAS_MAX = 12, L_POR_GPM_H = 227.1, M_FT = 3.28;
  // Bombas 4" Franklin: [código, descripción, gpm nominal, HP, precio, con motor?, fases]
  var BOMBAS = [
    ['600230180020','Bomba Franklin 4" 10FA05P4 con motor 1/2 HP 1PH 230 V',10,0.5,17033.92,true,1],
    ['600230180030','Bomba Franklin 4" 10FA07P4 con motor 3/4 HP 1PH 230 V',10,0.75,20860.08,true,1],
    ['600230180040','Bomba Franklin 4" 10FA1P4 con motor 1 HP 1PH 230 V (3 hilos)',10,1,21906.52,true,1],
    ['600230180050','Bomba Franklin 4" 10FA15P4 con motor 1.5 HP 1PH 230 V',10,1.5,28046.20,true,1],
    ['600230260040','Bomba Franklin 4" 20FA1P4 con motor 1 HP 1PH 230 V',20,1,19433.98,true,1],
    ['600230260050','Bomba Franklin 4" 20FA15P4 con motor 1.5 HP 1PH 230 V',20,1.5,25253.29,true,1],
    ['600230260075','Bomba Franklin 4" 25FA2S4 de 2 HP, sin motor',25,2,13004.20,false,0],
    ['600230260078','Bomba Franklin 4" 25FA3S4 de 3 HP, sin motor',25,3,15667.35,false,0],
    ['600235100040','Bomba Franklin 4" 35FH3S4 de 3 HP, sin motor',35,3,16868.17,false,0],
    ['600235100030','Bomba Franklin 4" 35FH5S4 de 5 HP, sin motor',35,5,30083.54,false,0],
    ['600235200010','Bomba Franklin 4" 45FH3S4 de 3 HP, sin motor',45,3,25830.04,false,0],
    ['600235200020','Bomba Franklin 4" 45FH5S4 de 5 HP, sin motor',45,5,31896.16,false,0],
    ['600235300030','Bomba Franklin 4" 60FH5S4 de 5 HP, sin motor',60,5,25623.41,false,0]
  ];
  var MOTORES = { // fases → HP → [código, descripción, precio]
    1:{2:['501010200090','Motor sumergible Franklin 4" 2 HP 1PH 230 V',19887.72],3:['501010200000','Motor sumergible Franklin 4" 3 HP 1PH 230 V',25758.96],5:['501010200110','Motor sumergible Franklin 4" 5 HP 1PH 230 V',37234.29]},
    3:{2:['501010400050','Motor sumergible Franklin 4" 2 HP 3PH 230 V',19213.32],3:['501010300060','Motor sumergible Franklin 4" 3 HP 3PH 230 V',20500.20],5:['501010300080','Motor sumergible Franklin 4" 5 HP 3PH 230 V',37411.93]}
  };
  var CAJAS = {0.5:['301010150020','Caja de control Franklin 1/2 HP 230 V',2814.40],0.75:['301010200010','Caja de control Franklin 3/4 HP 230 V',3007.66],1:['301010250010','Caja de control Franklin 1 HP 230 V',3084.41],1.5:['301010300010','Caja de control Franklin 1.5 HP 230 V',3999.82],2:['301010350010','Caja de control Franklin 2 HP 230 V',6639.91],3:['301010400025','Caja de control Franklin 3 HP 230 V',8599.45],5:['301010450010','Caja de control Franklin 5 HP 230 V',12352.92]};
  // Longitud máxima de cable (pies) por calibre [14,12,10,8,6] — Franklin, 230 V
  var CABLE_MAX = {
    1:{0.5:[400,650,1020,1610,2510],0.75:[300,480,760,1200,1870],1:[250,400,630,990,1540],1.5:[190,310,480,770,1200],2:[150,250,390,620,970],3:[120,190,300,470,750],5:[0,110,180,280,450]},
    3:{2:[320,510,810,1280,2010],3:[240,390,620,990,1540],5:[140,230,370,590,920]}
  };
  var CALIBRES = [14,12,10,8,6];
  var CABLES = {14:['306030100070','Cable sumergible plano 14 AWG 3+1 (Kalas)',43.47],12:['306030100060','Cable sumergible plano 12 AWG 3+1 (Kalas)',58.56],10:['306030100050','Cable sumergible plano 10 AWG 3+1 (Kalas)',88.75],8:['306030100040','Cable sumergible plano 8 AWG 3+1 (Kalas)',121.68],6:['306030100030','Cable sumergible plano 6 AWG 3+1 (Kalas)',187.83]};
  var EMPALMES = {14:['703115100075','Kit de empalme sumergible para cable 10 a 14',308.17],12:['703115100075','Kit de empalme sumergible para cable 10 a 14',308.17],10:['703115100075','Kit de empalme sumergible para cable 10 a 14',308.17],8:['703115100070','Kit de empalme sumergible para cable 8',1341.99],6:['703115100065','Kit de empalme sumergible para cable 6',2909.99]};
  var TUBO = {
    '1.25':{col:['104080200300','Tubo UPVC 1-1/4" × 10 pies (columna del pozo)',367.20,10],lin:['104030100040','Tubo PVC potable SDR 26 1-1/4" × 20 pies (línea al tanque)',194.53,20],check:['101030500020','Válvula check vertical Boshart 1-1/4"',720.94],id:1.38},
    '2':{col:['104080200350','Tubo UPVC 2" × 10 pies (columna del pozo)',656.86,10],lin:['104030100060','Tubo PVC potable SDR 26 2" × 20 pies (línea al tanque)',407.47,20],check:['101030500030','Válvula check vertical Boshart 2"',1600.00],id:2.067}
  };
  var SELLOS = {'4_1.25':['703130100023','Sello sanitario plástico 4" × 1-1/4"',1054.81],'6_1.25':['703130100082','Sello sanitario plástico 6" × 1-1/4"',1629.11],'6_2':['703130100097','Sello sanitario plástico 6" × 2"',1045.63]};
  var PROT = {1:{mon:['302030100132','Protector de voltaje digital 230 V 1PH',3969.55],sup:['302020000115','Supresor de picos (pararrayos) 1PH 120/240 V',4527.75]},
              3:{mon:['302030100131','Protector de voltaje digital 250 V 3PH',12705.24],sup:['302020000120','Supresor de picos (pararrayos) 3PH 650 V',11502.51]}};
  var FLOTADOR = ['703110100100','Switch flotador Inreco (control de nivel del tanque)',338.00];
  var SECO = {1:['302002100035','Protección contra marcha en seco Pumptec 1PH (1/3–1.5 HP)',8294.97],3:['302002100010','Protección del motor Franklin SubMonitor',43340.12]};
  // Servicios con precio referencial (demo, por definir con BOMOHSA)
  function servicios(hp){
    var grande = hp>2;
    return [
      ['SRV-GAR-EXT','Garantía extendida: 1 año adicional (precio referencial demo)',grande?4500:2000,'servicio','año'],
      ['SRV-MANT-3V','Plan de mantenimiento preventivo: 3 visitas al año (referencial demo, '+(grande?'L 500':'L 300')+' al mes)',grande?6000:3600,'servicio','año']
    ];
  }
  function hw(gpm, idIn){ // pérdida por fricción, pies por 100 pies (Hazen-Williams, PVC C=150)
    return 0.2083*Math.pow(100/150,1.852)*Math.pow(gpm,1.852)/Math.pow(idIn,4.8655);
  }
  function r1(n){return Math.round(n*10)/10;}
  function calcular(d){
    var out={ok:false,deriva:null,nec:{},lineas:[],servicios:[],pendientes:[],notas:[],supuestos:[]};
    var fases = Number(d.fases)||1;
    var cabezas = Number(d.cabezas)||0, tipo = d.tipo_ganado||'lechera';
    var vol = cabezas*(LITROS[tipo]||150);
    var qd = vol/(HORAS_DISENO*L_POR_GPM_H);
    var prof = Number(d.profundidad_m)||0, ademe = Number(d.ademe_pulg)||4;
    var nd = Number(d.nivel_dinamico_m);
    if(!nd){nd = Math.max(prof-3,1); out.supuestos.push('Nivel dinámico '+nd+' m (peor caso: profundidad menos 3 m), sujeto a prueba de bombeo');}
    var col_m = Math.max(Math.min(nd+5, prof-2), nd+1);
    var alt = Number(d.altura_tanque_m)||0, dist = Number(d.distancia_tanque_m)||0, tab = Number(d.distancia_tablero_m)||0;
    var uso = cabezas.toLocaleString('es-HN')+' '+(tipo==='lechera'?'vacas lecheras':'cabezas de ganado de carne')+' · '+Math.round(vol).toLocaleString('es-HN')+' litros al día';
    out.nec = {mision:d.mision||'instalacion_nueva', uso:uso, ademe_pulg:ademe, profundidad_m:prof, nivel_dinamico_m:nd, colocacion_m:col_m,
      destino:'Tanque elevado de '+alt+' m, a '+dist+' m del pozo', energia:(fases===3?'Trifásica':'Monofásica')+' 230 V; tablero a '+tab+' m', urgencia:d.urgencia||''};
    // Derivaciones
    if(Number(d.voltaje)===460) {out.deriva='Energía de 460 V: la revisa un especialista de BOMOHSA.';}
    else if(ademe>=8) out.deriva='Ademe de 8" o más: requiere bomba de 6" o mayor; la diseña un especialista.';
    else if(qd>100) out.deriva='Caudal de diseño de '+Math.round(qd)+' gpm (más de 100): lo diseña un especialista con la prueba de bombeo.';
    else if(col_m>150) out.deriva='Bomba a más de 150 m: requiere revisión técnica.';
    else if(tab>300) out.deriva='Tablero a más de 300 m del pozo: requiere revisión técnica.';
    if(out.deriva){out.nec.caudal_gpm=Math.round(qd);return out;}
    function tdh(gpm){
      var dia = gpm<=20?'1.25':'2';
      var lv = col_m*M_FT, lh = (dist+alt)*M_FT;
      var f = hw(gpm,TUBO[dia].id)*(lv+lh)/100*1.1;
      return {ft:(nd+alt+2.5)*M_FT+f, dia:dia};
    }
    // Selección de bomba
    var cand = BOMBAS.filter(function(b){ return b[5] ? fases===1 : true; }).map(function(b){
      var t=tdh(b[2]), eff=b[3]<=2?0.50:0.55, hpReq=b[2]*t.ft/(3960*eff);
      return {b:b, t:t, hpReq:hpReq, horas: vol/(b[2]*L_POR_GPM_H)};
    }).filter(function(c){return c.hpReq<=c.b[3] && (c.b[5] || MOTORES[fases][c.b[3]]);});
    var ok = cand.filter(function(c){return c.b[2]>=qd;});
    var elegida;
    if(ok.length){ ok.sort(function(a,b){return a.b[2]-b.b[2]||a.b[3]-b.b[3]||a.b[4]-b.b[4];}); elegida=ok[0]; }
    else {
      var lim = cand.filter(function(c){return c.horas<=HORAS_MAX;});
      if(!lim.length){out.deriva='Ninguna bomba de 4" del catálogo cubre el consumo en 12 horas: lo diseña un especialista.';out.nec.caudal_gpm=Math.round(qd);return out;}
      lim.sort(function(a,b){return b.b[2]-a.b[2]||a.b[3]-b.b[3]||a.b[4]-b.b[4];}); elegida=lim[0];
    }
    var B=elegida.b, gpm=B[2], hp=B[3], dia=elegida.t.dia, T=TUBO[dia];
    var horas = r1(vol/(gpm*L_POR_GPM_H));
    out.nec.caudal_gpm = Math.round(qd)===gpm?gpm:(Math.round(qd)+' de diseño; bomba de '+gpm+' (bombeo de '+horas+' h)');
    out.nec.carga_total_ft = Math.round(elegida.t.ft);
    out.nec.potencia_hp = hp;
    out.nec.recomendacion = 'Para '+uso.split(' · ')[0]+' necesita unos '+Math.round(vol).toLocaleString('es-HN')+' litros al día. Le corresponde la '+B[1].replace(', sin motor','')+(B[5]?'':' con motor Franklin de '+hp+' HP '+(fases===3?'trifásico':'monofásico')+' 230 V')+': '+gpm+' gpm contra '+Math.round(elegida.t.ft)+' pies de carga; cubre el consumo bombeando '+horas+' horas al día.';
    function add(item,cant,unidad,tipo,motivo,ex){var l={codigo:item[0],descripcion:item[1],precio_lista:item[2],cantidad:cant,unidad:unidad,tipo:tipo,motivo:motivo};if(ex&&d.exonerado)l.exento_isv=true;out.lineas.push(l);}
    // Posibles exentos de ISV con exoneración agropecuaria (Acuerdo 017-2017): bomba para bebedero (47), cable antihumedad (106)
    add([B[0],B[1],B[4]],1,'unidad','principal','Bomba dimensionada para el caudal y la carga del pozo',true);
    if(!B[5]) add(MOTORES[fases][hp],1,'unidad','complemento','Motor que empareja con la bomba');
    if(fases===1){ add(CAJAS[hp],1,'unidad','complemento',B[5]?'Arranque del motor si es de 3 hilos (lo confirma el asesor)':'Arranque y protección del motor monofásico de 3 hilos'); }
    else out.pendientes.push('Arrancador o guardamotor trifásico Clase 10 para '+hp+' HP (no está en el catálogo)');
    add(PROT[fases].mon,1,'unidad','complemento','Corta el motor ante bajones y subidas de voltaje');
    add(PROT[fases].sup,1,'unidad','complemento','Protege motor y tablero de rayos y picos');
    var cab_ft = Math.ceil((col_m+tab+4)*M_FT/10)*10;
    var tabla = CABLE_MAX[fases][hp], cal=null;
    for(var i=0;i<CALIBRES.length;i++){ if(tabla[i]>=cab_ft){cal=CALIBRES[i];break;} }
    if(!cal){out.deriva='El cable requerido supera el calibre 6: requiere revisión técnica.';out.lineas=[];return out;}
    add(CABLES[cal],cab_ft,'pies','complemento','Calibre '+cal+' AWG para '+cab_ft+' pies (caída de voltaje ≤ 5 %)',true);
    add(EMPALMES[cal],1,'unidad','complemento','Unión hermética del cable con el motor');
    add(T.check,1,'unidad','complemento','Evita que el agua regrese al pozo');
    add(T.col,Math.ceil(col_m*M_FT/T.col[3]),'tramos','complemento','Columna de '+Math.round(col_m)+' m hasta la bomba');
    add(T.lin,Math.ceil((dist+alt)*M_FT/T.lin[3]),'tramos','complemento','Línea de '+(dist+alt)+' m hasta el tanque');
    var sello = SELLOS[ademe+'_'+dia];
    if(sello) add(sello,1,'unidad','complemento','Sella la boca del pozo y sostiene la columna');
    else out.pendientes.push('Sello sanitario de '+ademe+'" × '+(dia==='2'?'2"':'1-1/4"')+' (no está en el catálogo)');
    add(FLOTADOR,1,'unidad','complemento','Apaga la bomba cuando el tanque se llena');
    if(nd + 5 > col_m && d.marcha_seco) add(SECO[fases],1,'unidad','complemento','Apaga el motor si el pozo se queda sin agua');
    out.servicios = servicios(hp).map(function(s){return {codigo:s[0],descripcion:s[1],precio_lista:s[2],cantidad:1,unidad:s[4],tipo:'servicio',motivo:'Precio referencial para la demostración'};});
    out.pendientes.push('Instalación');
    if(gpm>30) out.notas.push('Caudal mayor de 30 gpm: precotización sujeta a prueba de bombeo');
    if(nd + 5 > col_m) out.notas.push('Queda'+(r1(col_m-nd)===1?'':'n')+' '+r1(col_m-nd)+' m de agua sobre la bomba: se recomienda protección contra marcha en seco');
    if(ademe>=6 && gpm<13){ out.notas.push('Motor de 4" en ademe de 6" con menos de 13 gpm: requiere camisa de enfriamiento'); out.pendientes.push('Camisa de enfriamiento del motor (no está en el catálogo)'); }
    out.horas = horas; out.ok=true;
    return out;
  }
  g.BOMOHSA_COT = {calcular:calcular, servicios:servicios};
})(typeof window!=='undefined'?window:globalThis);
