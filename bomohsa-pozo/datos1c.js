/* BOMOHSA · Asesor Virtual · Conocimiento fuera del código (demostración, etapa 1c)
   Política de precio, equivalentes, plantilla de solución, red de técnicos y usuarios por empresa.
   Se mantiene editando este archivo, sin tocar la lógica. En producción viene del ERP y de Comercial.
   Códigos y precios de lista: catálogo de pozo (abr–sep 2026). Lo demás es supuesto de demostración. */
window.BOMOHSA_DATOS={
  /* Precio según el cliente [supuestos por confirmar con Comercial, salvo la regla de 25 % y 30 %] */
  PRECIO:{
    base:25,                               // descuento general sobre precio de lista (decisión de Roberto, 14-dic)
    granCliente:30,                        // clientes con compras de L 1 M o más en 12 meses (decisión de Roberto, 14-dic)
    volumen:{desdeLista:150000,puntos:2},  // pedido de L 150,000 o más de lista: +2 puntos (supuesto)
    extraMax:5,                            // lo máximo que puede pedir un asesor; lo aprueba el gerente de sucursal (supuesto)
    vigenciaExtraDias:15
  },
  /* Equivalentes cuando falta existencia: mismo motor, misma instalación */
  SUSTITUTOS:{
    '600235200010':{codigo:'600235100040',descripcion:'Bomba Franklin 4" 35FH3S4 de 3 HP, sin motor',precio:16868.17,nota:'Usa el mismo motor de 3 HP. Da 35 galones por minuto en vez de 45: cubre hasta 636 vacas lecheras bombeando doce horas, en vez de 817.'},
    '600235300030':{codigo:'600235200020',descripcion:'Bomba Franklin 4" 45FH5S4 de 5 HP, sin motor',precio:31896.16,nota:'Usa el mismo motor de 5 HP. Da 45 galones por minuto en vez de 60: cubre hasta 817 vacas lecheras bombeando doce horas, en vez de 1,090.'},
    '306030100060':{codigo:'306030100050',descripcion:'Cable sumergible plano 10 AWG 3+1 (Kalas)',precio:88.75,nota:'Un calibre más grueso: sirve para la misma instalación y reduce la caída de voltaje.'},
    '306030100070':{codigo:'306030100060',descripcion:'Cable sumergible plano 12 AWG 3+1 (Kalas)',precio:58.56,nota:'Un calibre más grueso: sirve para la misma instalación y reduce la caída de voltaje.'}
  },
  /* Plantilla de solución: principal + obligatorios + opcionales + servicios. Se repite por familia. */
  PLANTILLA:{familia:'Pozo con bomba sumergible de 4"',
    grupos:[
      {tipo:'Principal',items:[{n:'Bomba sumergible',pre:['6002']},{n:'Motor sumergible (si la bomba va sin motor)',pre:['5010'],opc:'bomba_con_motor'}]},
      {tipo:'Obligatorio',items:[{n:'Cable sumergible',pre:['3060301']},{n:'Kit de empalme',pre:['7031151']},{n:'Tubería de columna',pre:['1040802']},{n:'Válvula check',pre:['1010305']},{n:'Protector de voltaje',pre:['3020301']}]},
      {tipo:'Opcional',items:[{n:'Pararrayos (supresor de picos)',pre:['3020200']},{n:'Switch flotador del tanque',pre:['7031101']},{n:'Sello sanitario',pre:['7031301']},{n:'Protección contra marcha en seco',pre:['3020021']},{n:'Tubería de línea al tanque',pre:['1040301']}]},
      {tipo:'Servicio',items:[{n:'Garantía extendida',pre:['SRV-GAR']},{n:'Plan de mantenimiento',pre:['SRV-MANT']},{n:'Instalación con técnico certificado',pre:['SRV-INST']}]}
    ]},
  /* Red de técnicos certificados (ficticia). Tarifa: % sobre los productos con descuento, dentro del rango de 7 a 12 %. */
  TECNICOS:[
    {id:'T1',nombre:'Taller Hidráulico del Valle (dato de demo)',sucursales:['CEDI San Pedro Sula','La Ceiba'],pct:9,nota:'Certificado en bombas sumergibles de 4 pulgadas'},
    {id:'T2',nombre:'Perforaciones y Servicios del Centro (dato de demo)',sucursales:['Tegucigalpa','Comayagua','Choluteca'],pct:10,nota:'Perforador aliado; instala y hace la prueba de bombeo'},
    {id:'T3',nombre:'Instalaciones de Occidente (dato de demo)',sucursales:['Santa Rosa de Copán','CEDI San Pedro Sula'],pct:8,nota:'Certificado en bombas sumergibles de 4 pulgadas'},
    {id:'T0',nombre:'Servicio técnico de BOMOHSA',sucursales:[],pct:12,nota:'Cobertura en todas las sucursales'}
  ],
  INSTALACION_MINIMA:2500,
  /* Usuarios por empresa (ficticios): comprador cotiza y pide; aprobador aprueba y compra; pagador paga */
  USUARIOS:{
    C1:[['Ramón Castillo','aprobador','Dueño'],['Karla Pineda','comprador','Compras'],['Mario Lagos','pagador','Contabilidad']],
    C2:[['Sandra Murillo','aprobador','Gerente'],['Josué Ávila','comprador','Bodega'],['Elena Cruz','pagador','Tesorería']],
    C3:[['Óscar Mejía','aprobador','Dueño'],['Denis Paz','comprador','Jefe de cuadrilla']],
    C4:[['Marta Zelaya','aprobador','Administradora'],['Luis Reyes','comprador','Encargado de finca']],
    C5:[['Héctor Banegas','aprobador','Dueño']]
  },
  UMBRAL_APROBACION:50000,                 // sobre este total, el pedido de un comprador espera al aprobador (supuesto)
  /* Aviso de responsabilidad [texto por revisar con Legal de BOMOHSA] */
  AVISO:'La recomendación técnica se basa en los datos que usted dio: ademe, profundidad, nivel del agua, altura del tanque y energía. Si esos datos cambian, el equipo puede no ser el adecuado.',
  VALIDA_TECNICO:['Pozos de más de 30 galones por minuto sin prueba de bombeo','Datos que quedaron como supuestos (por ejemplo, el nivel del agua al bombear)','Equipos de 5 HP o más','Cualquier cambio por un equivalente cuando falta existencia','Segunda falla del mismo equipo en doce meses']
};
