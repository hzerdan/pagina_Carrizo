import type { HelpSection } from './helpTypes';

export const HELP_REGISTRY: Record<string, HelpSection> = {
  // ==========================================
  // SECCIÓN 1: OPERACIONES PRINCIPALES
  // ==========================================

  // 1.1 ATENCIÓN DE CHAT
  'chat-atencion': {
    id: 'chat-atencion',
    title: 'Atención de Chat (WhatsApp y Telegram)',
    category: 'operaciones',
    route: '/',
    purpose: 'Bandeja de entrada de mensajería logística multicanal (WhatsApp y Telegram) conectada en tiempo real. Permite ver los mensajes intercambiados entre el Bot automático y los choferes (o personal interno), intervenir manualmente enviando mensajes directos al chofer, pausar o reactivar el Bot, revisar y aprobar el checklist operativo del remito y escalar incidencias a supervisores vía Telegram.',
    whenToUse: 'Utilice esta pantalla cuando necesite leer el historial de conversación con un chofer, responderle directamente por WhatsApp/Telegram, pausar el bot para atenderlo de forma humana, aprobar tareas/pesajes reportados o escalar un problema urgente a un supervisor.',
    screenshots: [
      {
        src: '/manual-assets/chat-atencion.png',
        caption: 'Vista principal de Atención de Chat con la bandeja izquierda ("Mensajes"), el switch "Bot Activo", la caja de envío al chofer y el panel lateral "Control de Logística" abierto.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Lista de Conversaciones ("Mensajes")',
        type: 'info',
        description: 'Panel izquierdo ordenado por última actividad. Muestra nombre del chofer/contacto (o número), badge de canal ("WhatsApp" verde o "Telegram" celeste), tiempo relativo e ícono de estado (Bot activo o Humano). Las conversaciones en intervención humana se destacan con borde izquierdo rojo.',
        exampleOrNote: 'La lista no tiene buscador propio; para localizar directamente el chat de un remito, utilice el selector "REMITO ASOCIADO" dentro del panel derecho o ingrese desde el enlace del remito.'
      },
      {
        name: 'Switch "Bot Activo" / "Humano"',
        type: 'toggle',
        description: 'Ubicado en la esquina superior derecha del chat. Alterna el campo estado_atencion de la conversación entre "bot_activo" (el bot responde automáticamente) e "intervencion_humana" (el bot queda pausado para atención manual del operador).',
        exampleOrNote: 'Importante: escribir un mensaje manual NO apaga el bot automáticamente. Si va a atender al chofer personalmente, cambie primero este switch a "Humano" y vuelva a "Bot Activo" al finalizar.'
      },
      {
        name: 'Botón "Ver Control de Logística" (Ícono Planilla)',
        type: 'button',
        description: 'Visible en la cabecera derecha cuando el contacto es un chofer. Abre o cierra el panel lateral derecho "Control de Logística" con los remitos del chofer, su checklist y el escalamiento.',
      },
      {
        name: 'Selector "REMITO ASOCIADO" y botón "Ir al inicio en el chat" ("Ver en chat")',
        type: 'select',
        description: 'Dentro del panel "Control de Logística". Permite elegir cualquier remito asignado al chofer (#ref y fecha). Al seleccionarlo o pulsar "Ver en chat" / "Ir al inicio en el chat", el chat se desplaza automáticamente al divisor de inicio de ese remito y lo resalta en verde.',
      },
      {
        name: 'Checkbox "Filtrar chat solo por este remito"',
        type: 'filter',
        description: 'Ubicado debajo del selector de remito. Cuando se marca, oculta los mensajes de otros viajes y deja visibles únicamente los mensajes pertenecientes al remito seleccionado.',
      },
      {
        name: 'Tarjeta de Datos del Remito y "CHECKLIST DE CONTROL"',
        type: 'info',
        description: 'Muestra patente, fecha estimada de carga, pesaje Tara y pesaje Bruto (con alerta amarilla si el chofer reportó un peso por aprobar). Debajo lista las tareas asignadas al chofer: las tareas en estado "Pendiente Operador" muestran botones de Aprobar (check) y Rechazar (X), enlace "Ver Foto Adjunta" si tiene evidencia y toggle manual para el resto.',
        exampleOrNote: 'Al aprobar una tarea de Pesaje Tara o Bruto con valor reportado, el sistema actualiza automáticamente el valor en el remito y regenera sus instrucciones.'
      },
      {
        name: 'Botón "Escalar a Supervisor" (Modal Telegram)',
        type: 'button',
        description: 'Al pie del panel "Control de Logística". Abre un modal donde se ingresa el "MOTIVO DEL ESCALAMIENTO" y al pulsar "Enviar Alerta Telegram" registra una alerta en el chat, en alertas_escalamiento y notifica inmediatamente a los supervisores vía Telegram.',
      },
      {
        name: 'Área de Mensajes y Descarga de Adjuntos',
        type: 'info',
        description: 'Muestra burbujas entrantes del chofer (izquierda, blanco), salientes del bot/sistema (derecha) y salientes de operadores humanos (derecha, indicando "~ Nombre del Operador"), separadores de fecha, divisores por remito y reproductor/descarga para fotos, videos y documentos.',
      },
      {
        name: 'Caja "Escribe un mensaje..." y Botón Enviar',
        type: 'input',
        description: 'Envía un mensaje real por WhatsApp o Telegram directamente al chofer/participante de la conversación seleccionada (a través del webhook de salida en n8n). Presione Enter para enviar o Shift+Enter para salto de línea.',
        exampleOrNote: 'Todo lo que se escriba aquí se entrega al chofer; no es un buscador ni un asistente de consultas internas. No admite adjuntar archivos desde esta caja.'
      }
    ],
    processFlow: [
      '1. Seleccionar la conversación del chofer en la columna izquierda "Mensajes".',
      '2. Si necesita ubicar la conversación de un remito puntual, abrir el botón "Ver Control de Logística" (ícono planilla arriba a la derecha), elegir el remito en "REMITO ASOCIADO" y usar "Ir al inicio en el chat" o marcar "Filtrar chat solo por este remito".',
      '3. Para intervenir manualmente sin interferencia del bot, cambiar el switch superior de "Bot Activo" a "Humano".',
      '4. Escribir el mensaje en "Escribe un mensaje..." y presionar Enter o el botón Enviar para que le llegue al WhatsApp/Telegram del chofer.',
      '5. Si hay tareas reportadas por el chofer ("Pendiente Operador"), aprobarlas o rechazarlas desde el "CHECKLIST DE CONTROL".',
      '6. Si surge un imprevisto que requiere supervisión, pulsar "Escalar a Supervisor" y enviar la alerta por Telegram.',
      '7. Al concluir la atención manual, volver el switch a "Bot Activo" para que el bot retome el seguimiento.'
    ],
    tipsAndWarnings: [
      'Los mensajes enviados desde la barra inferior llegan directamente al WhatsApp o Telegram del chofer vía n8n y aparecen en pantalla en tiempo real cuando el webhook confirma el registro.',
      'El campo de mensaje permanece habilitado aunque el switch esté en "Bot Activo", y enviar un mensaje NO cambia automáticamente el estado a "Humano".',
      'Las conversaciones con borde izquierdo rojo indican que están esperando intervención humana (bot pausado).'
    ]
  },

  // 1.2 MONITOR DE INSTANCIAS
  'monitor-instancias': {
    id: 'monitor-instancias',
    title: 'Monitor de Instancias (Pedidos y OC)',
    category: 'operaciones',
    route: '/monitor',
    purpose: 'Tablero Kanban operativo para el seguimiento de instancias activas de Pedidos de Venta (FSM 1) y Órdenes de Compra (FSM 2). Permite monitorear tiempos de permanencia (SLA), validar checklists de estado, avanzar o forzar transiciones, editar calidades de pedidos, descalzar vinculaciones, anular documentos para corrección y generar informes de trazabilidad 360°.',
    whenToUse: 'Use esta pantalla para controlar cuellos de botella en pedidos y OCs, verificar documentación requerida por estado, auditar vinculaciones y conciliación de toneladas, o ejecutar correcciones controladas.',
    screenshots: [
      {
        src: '/manual-assets/monitor-instancias.png',
        caption: 'Tablero Kanban de Monitor de Instancias con pestañas Pedidos/OC, barra de filtros (Mercado, Pago Anticipado, Alerta SLA, Finalizadas, Estados) y tarjetas arrastrables.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Pestañas "Pedidos" y "Órdenes de Compra (OC)"',
        type: 'tab',
        description: 'Alterna entre el tablero Kanban de Pedidos de Venta y el de Órdenes de Compra. Cada pestaña conserva sus propios filtros de forma independiente.',
      },
      {
        name: 'Botón "Actualizar" y Botón "Restablecer"',
        type: 'button',
        description: '"Actualizar" recarga las instancias desde Supabase (este tablero no utiliza refresco automático por Realtime). "Restablecer" limpia todos los filtros activos.',
      },
      {
        name: 'Barra de Filtros (Buscador, Mercado, Pago Anticipado, Alerta, Finalizadas, Estados)',
        type: 'filter',
        description: 'Filtra por Nº de Pedido/OC o Cliente/Proveedor; Mercado ("Todos", "MI", "ME"); botón "Pago Anticipado" (solo en Pedidos); Alerta SLA ("Verde Normal", "Amarillo +12hs", "Rojo +24hs"); Finalizadas ("Recientes ≤ 72hs", "Todas", "Antiguas > 72hs" para estados 7 y 99); y selector de columnas visibles ("Todos los estados", "Estados con tarjetas", "Selección personalizada").',
      },
      {
        name: 'Tarjetas Kanban (Arrastrables) y Botones "Doc Pedido" / "Doc OC"',
        type: 'info',
        description: 'Cada tarjeta muestra mercado (MI/ME), referencia, horas en el estado actual (coloreadas por SLA), badge de Pago Anticipado ("COBRADO" o "PENDIENTE GF"), cliente, proveedor, remito e ícono de "Ver Informe de Trazabilidad e Historial". Al pie incluye accesos directos "Doc Pedido" y "Doc OC" para abrir el documento original en nueva pestaña. Arrastrar una tarjeta a otra columna abre el modal "Confirmar Transición" con motivo obligatorio.',
        exampleOrNote: 'Estados reales FSM 1 (Pedidos): 1.1 Pendiente Validación → 1.2 Listo para Vinculación → 1.5/1.6/1.7 Validación/Rentabilidad/SWAP → 2 Vinculado → 3.1/3.1.1/3.1.5 Gerencias/Remitos/Control → 3.2 Transporte → 4 Documentación → 5 Pesaje → 5.1 Carga → 5.5 Reembolse → 5.7 Aduana → 6 Despacho → 7 Final (8 No Conformidad, 99 Anulado). FSM 2 (OC): 1 Validación → 2 Disponible → 2.5/2.6/2.8 Traslado/Depósito → 3/4 Asignación → 6 Calzada → 7 Completada (99 Anulada).'
      },
      {
        name: 'Panel "Detalles de Instancia" (al hacer clic en una tarjeta)',
        type: 'modal',
        description: 'Muestra tiempo en estado, métricas de carga (Toneladas actuales/originales y Bolsas 50kg), vinculación activa con su contraparte, checklist de tareas realizadas/pendientes (los códigos VAL_P_701/702/703 y VAL_P_MI_401/402 son checkboxes editables en línea) y botón "Procesar Avance de Estado" (habilitado en estados 3.2, 4, 5, 5.1, 5.5, 5.7 y 6). Supervisores (roles SUP/AD) disponen del botón "Forzar Avance de Estado".',
      },
      {
        name: 'Botón "Historial & Auditoría" (Trazabilidad 360°)',
        type: 'button',
        description: 'Abre el mapa interactivo de relaciones 360° (OCs ↔ Pedido ↔ Remitos) con estadísticas y línea de tiempo cronológica filtrable ("Todos", "Transiciones", "Validaciones", "Solo Fallos") y visor de detalles técnicos JSON.',
      },
      {
        name: 'Botón "Informe de Trazabilidad"',
        type: 'button',
        description: 'Abre el informe consolidado de conciliación de cantidades (Original, Total Vinculado, Total Remitado, Saldo Pendiente y viajes aprox.) con botones "Descargar HTML" e "Imprimir / PDF".',
      },
      {
        name: 'Botones "Editar Calidades", "Descalzar..." y "Anular para Corrección"',
        type: 'button',
        description: '"Editar Calidades" (solo Pedidos) permite modificar artículos y bolsas respetando el piso mínimo ya calzado. "Descalzar..." libera toneladas pendientes no remitidas devolviendo Pedido a 1.2 y OC a 2. "Anular para Corrección" (solo en instancias sin vincular en estados iniciales) pasa la instancia a estado 99 y libera el número oficial.',
      }
    ],
    processFlow: [
      '1. Seleccionar la pestaña "Pedidos" u "Órdenes de Compra (OC)" y aplicar filtros de búsqueda, mercado o alerta SLA.',
      '2. Hacer clic en una tarjeta para abrir el panel "Detalles de Instancia" y revisar el checklist de requisitos del estado actual.',
      '3. Completar checkboxes habilitados (cuando corresponda) y pulsar "Procesar Avance de Estado".',
      '4. Para auditoría gerencial o control de saldos, abrir "Informe de Trazabilidad" y exportar en HTML o PDF.',
      '5. Si requiere ajustar cantidades o corregir errores de carga inicial, utilizar "Editar Calidades", "Descalzar..." o "Anular para Corrección" ingresando siempre el motivo obligatorio.'
    ],
    tipsAndWarnings: [
      'Esta pantalla no se actualiza automáticamente en tiempo real; utilice el botón "Actualizar" para ver cambios realizados por otros operadores o por los flujos de correo.',
      'Solo se puede "Anular para Corrección" si la instancia no tiene vinculaciones activas y está en estados iniciales (1.1/1.2 en Pedidos o 1/2 en OCs).',
      'En "Editar Calidades" el sistema bloquea reducir el total de bolsas por debajo del volumen ya calzado con OCs.'
    ]
  },

  // 1.3 MONITOR DE REMITOS
  'remitos-list': {
    id: 'remitos-list',
    title: 'Monitor de Remitos',
    category: 'operaciones',
    route: '/remitos',
    purpose: 'Vista principal de monitoreo y acceso a los remitos logísticos presentada en formato de grilla de tarjetas. Permite filtrar por estado operativo, identificar remitos pendientes de vincular a Pedido/OC, emitir Remitos Largos desde estaciones intermedias con descuento de stock FIFO, consultar documentos originales y acceder a la edición logística de cada remito.',
    whenToUse: 'Utilice esta pantalla diariamente para controlar remitos activos, asignar pedidos/OC a remitos sin vincular, emitir remitos largos desde plantas de reembolse y abrir el formulario de edición logística.',
    screenshots: [
      {
        src: '/manual-assets/remitos-list.png',
        caption: 'Monitor de Remitos en grilla de tarjetas con el botón "+ Cargar Remito Largo", pestañas de estado, buscador/fechas, badges (Corto / Finalizado) y accesos a documentos originales.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Botón "+ Cargar Remito Largo"',
        type: 'button',
        description: 'Abre el asistente de 3 pasos "Emisión de Remito Largo (Despacho desde Estación Intermedia)": 1) Carga de PDF/TXT o texto pegado con extracción inteligente ("Extraer Datos con Inteligencia"), 2) Datos de cliente, chofer (señalando "⚠️ Sin celular" si le falta teléfono y mostrando un aviso ámbar bajo "Teléfono Chofer (WhatsApp)" cuando queda vacío), patentes, artículo de salida y cálculo de peso (BigBag 1000kg / Bolsa 50kg / 25kg), y 3) Selección de estación intermedia y deducción exacta de lotes ("Auto-asignar FIFO" o manual) antes de "Emitir Remito Largo & Descontar Stock".',
        exampleOrNote: 'La suma de toneladas asignadas a los lotes debe coincidir exactamente con el peso total del remito (tolerancia 0.001 TN) y el número de remito no puede estar duplicado.'
      },
      {
        name: 'Pestañas de Estado ("Activos", "Sin Vincular", "Finalizados", "Todos")',
        type: 'tab',
        description: 'Segmenta las tarjetas mostradas. "Activos" es la vista por defecto. "Sin Vincular" muestra un contador rojo cuando hay remitos pendientes de asignación de Pedido/OC. "Finalizados" muestra operaciones archivadas en modo solo lectura.',
      },
      {
        name: 'Barra de Filtros ("Buscar por N° de Remito...", "Desde:", "Hasta:", "Limpiar")',
        type: 'filter',
        description: 'Filtra las tarjetas por número de comprobante y rango de fechas. El botón "Limpiar" aparece cuando hay algún filtro distinto al predeterminado.',
      },
      {
        name: 'Cabecera de Tarjeta (#Remito, Badges "Corto" / "Padre #ID", Ícono Documento, Estado)',
        type: 'badge',
        description: 'Identifica el número de remito, indica si es un Flete Corto de acopio ("Corto") o si está vinculado a un Remito Troncal ("Padre #ID"), muestra chofer y teléfono, estado ("ACTIVO" o "FINALIZADO") y el ícono de archivo para abrir el PDF original del remito.',
      },
      {
        name: 'Bloque "Pedidos Vinculados" y Botón "Asignar Pedido / OC"',
        type: 'button',
        description: 'Lista los Pedidos y OCs vinculados con enlaces externos para abrir cada documento original (y badge "Est. 7" si corresponde). Si el remito no tiene pedidos vinculados y está activo, muestra el botón "Asignar Pedido / OC" que abre el modal de asignación manual (con opciones A, B, C..., detección automática de coincidencias y control de discrepancia de tonelaje).',
      },
      {
        name: 'Botón "Editar Datos Logísticos" / "Ver Detalles (Solo Lectura)"',
        type: 'button',
        description: 'Navega a la pantalla detallada del remito (/remitos/:id). En remitos finalizados el botón cambia a "Ver Detalles (Solo Lectura)" con candado.',
      }
    ],
    processFlow: [
      '1. Revisar la pestaña "Sin Vincular" para asignar manualmente Pedido/OC a cualquier remito pendiente mediante el botón "Asignar Pedido / OC".',
      '2. En la pestaña "Activos", ubicar los remitos del día usando el buscador por N° de remito o fechas.',
      '3. Hacer clic en "Editar Datos Logísticos" para asignar chofer, camión, depósitos, pesajes, tareas del bot y disclaimer al cliente.',
      '4. Cuando se despacha desde una estación intermedia/reembolse, utilizar "+ Cargar Remito Largo" para generar el remito y descontar el stock de lotes disponibles.'
    ],
    tipsAndWarnings: [
      'En el modal "Asignar Pedido / OC", si la suma asignada difiere en más de 0.01 Ton del tonelaje declarado en el remito, el sistema exige tildar una confirmación explícita de auditoría antes de guardar.',
      'Los remitos finalizados o con estado de misión MISION_COMPLETADA pasan automáticamente a la pestaña "Finalizados" en modo solo lectura.'
    ]
  },

  // 1.4 EDICIÓN DE DATOS LOGÍSTICOS DE REMITO
  'remito-edit-logistics': {
    id: 'remito-edit-logistics',
    title: 'Edición de Datos Logísticos y Control de Remito',
    category: 'operaciones',
    route: '/remitos/:id',
    purpose: 'Pantalla central de operación de un remito individual. Concentra la verificación de pago anticipado (Gerencia Financiera), el seguimiento de la Misión FSM, los datos del viaje (chofer, camión/acoplado, personal, depósitos, reembolse y flete corto/troncal), configuración de pesaje Tara/Bruto, protocolo de control por fases con envíos WhatsApp y galería de evidencias, envío de disclaimer 24hs al cliente y configuración personalizada de seguimiento del bot.',
    whenToUse: 'Utilice esta pantalla para preparar y autorizar la salida de cada remito, coordinar consolidaciones de flete corto con remitos troncales, aprobar pesajes/fotos, enviar disclaimers al cliente o ajustar reglas del bot para un viaje puntual.',
    screenshots: [
      {
        src: '/manual-assets/remito-edit-top.png',
        caption: 'Cabecera del Remito ("Fotos / Evidencias", Calificación y Auditoría), Misión de Transporte (FSM) con stepper horizontal, Personalizar Misión y Transición Forzada.'
      },
      {
        src: '/manual-assets/remito-edit-mid.png',
        caption: 'Sección B (Configuración de Pesaje Tara y Bruto) y Sección C (Protocolo de Control de la Misión con checklist por fases y acciones por tarea).'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Cabecera: "Fotos / Evidencias", Calificación ("Ver Auditoría") y "Asignar Pedido / OC"',
        type: 'button',
        description: '"Fotos / Evidencias" abre la galería completa de archivos multimedia enviados en el chat (filtros Todos/Fotos/Videos/Solo Chofer, visor pantalla completa, rotación con tecla R y descarga). Si el viaje ya fue calificado, el botón de estrellas abre el modal "Auditoría de Calificación del Viaje". Si falta vincular Pedido/OC, permite abrir "Asignar Pedido / OC".',
      },
      {
        name: 'Sección Pago Anticipado ("Solicitar Validación a GF")',
        type: 'modal',
        description: 'Aparece cuando el pedido exige pago anticipado. Mientras Gerencia Financiera no apruebe la cobranza, bloquea el guardado logístico. El botón "Solicitar Validación a GF" abre un modal que genera un Enlace Mágico (vigencia configurable 24h a 7 días) y notifica a GF por Email y/o WhatsApp.',
      },
      {
        name: 'Misión de Transporte (FSM): Tipo de Misión, Incidencia, "Personalizar Misión" y "Transición Forzada"',
        type: 'select',
        description: 'Muestra el avance horizontal del viaje, "Solicitudes sin respuesta" y "Último contacto". Permite inicializar la hoja de ruta eligiendo un Tipo de Misión (sobrescribe el checklist previo tras confirmación), alternar "Reportar Incidencia" / "Resolver Incidencia", personalizar hitos activos/orden ("Personalizar Misión") o ejecutar una "Transición Forzada (Contingencia)" seleccionando el estado y pulsando "Forzar".',
      },
      {
        name: 'Sección A — Datos del Viaje (Chofer, Camión/Acoplado, Personal, Depósitos, Fechas)',
        type: 'input',
        description: 'Selector de Chofer (muestra calificación histórica, señala con "⚠️ Sin celular" a los choferes sin teléfono y ofrece "+ Nuevo Chofer..." con alta rápida y validación de DNI), autocompletado de patentes "Camión (Chasis)" (obligatorio) y "Acoplado (Opcional)", selectores de Inspector, Operador y Supervisor, Depósitos de Carga y Descarga (con "+ Crear nuevo" en caliente y auto-selección de balanza interna) y selectores "Fecha y Hora Estimada de Carga" / "Probable de Entrega".',
        exampleOrNote: 'Si elige un chofer sin celular cargado, aparece un aviso ámbar con campo en línea y botón "Guardar celular" para cargarlo al instante (antepone "549" automáticamente). Además, al asignar un Inspector por primera vez, el sistema pregunta si desea desasignar automáticamente las tareas generales del chofer.'
      },
      {
        name: 'Switches "Reembolse", "Flete Corto" / "Remito Troncal" y Control de Documentación (Estado 4)',
        type: 'toggle',
        description: 'Switches "¿Debe pasar por Reembolse?" y "¿Es flete corto?". Al activar flete corto aparece el selector "Vincular a Remito Troncal / Padre" (que auto-sincroniza depósito de descarga, chofer y camión). Si el remito es padre de fletes cortos, muestra la tarjeta "Remito Troncal / Consolidador" y la "Trazabilidad de Consolidación" con reglas de pesaje por diferencia. Según mercado muestra switches de Estado 4: Sobres Proveedor/Cliente (MI) o Planillas T-48 y Checklist Operario (ME).',
      },
      {
        name: 'Sección B — Configuración de Pesaje (Tara y Bruto)',
        type: 'select',
        description: 'Define Momento ("Antes de cargar" / "Después de descargar" para Tara; "Después de cargar" / "Antes de descargar" para Bruto) y Lugar de balanza (con opción "+ Nuevo Lugar..." y badge automático "Mismo Predio (Interna)" o "Balanza Externa"). Si el chofer reportó un peso, muestra alerta ámbar con el botón "Aprobar y usar este valor".',
      },
      {
        name: 'Sección C — Protocolo de Control de la Misión y "Enviar por WhatsApp"',
        type: 'button',
        description: 'Incluye "Ver Evidencias", "Enviar por WhatsApp" (abre WhatsAppModal con borrador editable listo para enviar al chofer), "Observaciones / Indicaciones Generales" y tarjetas por cada fase del viaje. Cada tarea permite: marcar realizada, editar valor numérico en línea, calificar de 1 a 5 estrellas, rechazar (X), enviar mensaje directo por esa tarea (Send), abrir evidencia (Eye), configurar "Minutos Gracia" / "Reintentos Máximos" (Sliders) y activar/desactivar asignación al chofer (Truck).',
      },
      {
        name: 'Aviso y Disclaimer de Recepción al Cliente (24hs)',
        type: 'modal',
        description: 'Permite elegir una plantilla de disclaimer activa, tildar hasta 3 correos del cliente y agregar otros manualmente, seleccionar personal de AC en copia (CC), definir fecha/hora prevista, revisar la previsualización en vivo con variables reemplazadas, pulsar "Guardar Configuración" o disparar "Enviar Disclaimer al Cliente Ahora" vía email.',
      },
      {
        name: 'Sección D — Configuración de Seguimiento (Override Bot por Remito)',
        type: 'toggle',
        description: 'Panel colapsable para sobreescribir la política estándar del bot solo para este remito: switch maestro "Monitoreo por Bot Activo", 6 parámetros de tiempos/intentos/anticipación, 4 switches de automatización, campo obligatorio "Motivo del cambio *", "Ver historial", "Volver a configuración estándar" y "Guardar configuración".',
      },
      {
        name: 'Barra Inferior ("Cancelar" y "Guardar y Confirmar Datos")',
        type: 'button',
        description: 'Guarda todos los datos logísticos, crea en caliente el chofer/camión/balanza nuevos si fueron cargados y confirma la configuración del remito. Si el chofer seleccionado no tiene celular: guarda automáticamente el número si fue tipeado en el campo rápido del aviso ámbar, o muestra una confirmación de advertencia no bloqueante antes de continuar. Se deshabilita si el remito está finalizado o bloqueado por Pago Anticipado.',
      }
    ],
    processFlow: [
      '1. Verificar si existe bloqueo por Pago Anticipado; de ser así, usar "Solicitar Validación a GF" y aguardar la aprobación de cobranza.',
      '2. Completar "A. Datos del Viaje": chofer (cargando su celular desde el aviso ámbar si le falta), patente de chasis (obligatoria), acoplado, personal, depósitos, fechas y switches de Reembolse o Flete Corto si aplica.',
      '3. Configurar "B. Configuración de Pesaje" (Tara y Bruto) y revisar el checklist de "C. Protocolo de Control de la Misión".',
      '4. Presionar "Guardar y Confirmar Datos" en la barra inferior flotante.',
      '5. Si corresponde, configurar y enviar el "Aviso y Disclaimer de Recepción al Cliente (24hs)" y supervisar evidencias desde "Fotos / Evidencias".'
    ],
    tipsAndWarnings: [
      'Si el remito requiere Pago Anticipado y Gerencia Financiera aún no aprobó la cobranza, el botón de guardado permanecerá bloqueado ("Bloqueado por Pago Anticipado").',
      'Si el chofer elegido no tiene celular cargado, el bot de WhatsApp no podrá iniciar el seguimiento automático hasta que se complete el número (puede cargarlo en el momento con el botón "Guardar celular" del aviso ámbar o desde Gestión de Choferes).',
      'Cambiar el "Tipo de Misión" en la sección FSM sobrescribe el protocolo de control y tareas actuales del remito previa confirmación.',
      'La patente de Camión (Chasis) es obligatoria para guardar. Si se ingresa una patente nueva, el sistema la registra automáticamente en el catálogo de camiones.'
    ]
  },

  // 1.5 INSPECCIONES DOCUMENTALES (KANBAN FSM 3)
  'inspecciones-kanban': {
    id: 'inspecciones-kanban',
    title: 'Inspecciones Documentales (Exportación · FSM 3)',
    category: 'operaciones',
    route: '/inspecciones',
    purpose: 'Tablero Kanban para el Control Documental de Exportación y auditorías de carga (FSM 3, estados 3.D0 a 3.D5). Permite crear inspecciones vinculadas a Pedidos AC o servicios externos, gestionar plantillas documentales para Inspector y Supervisor/Operador AC, notificarles mediante enlaces mágicos (/inspect/:token) por Email y WhatsApp, recibir planillas completadas y emitir el veredicto final (Aprobado o No Conforme).',
    whenToUse: 'Utilice esta pantalla para coordinar inspecciones de carga de exportación (Bolsas, Crudo o Contenedor), enviar planillas y alertas automáticas a inspectores/supervisores y validar la documentación final antes del cierre.',
    screenshots: [
      {
        src: '/manual-assets/inspecciones-kanban.png',
        caption: 'Tablero Kanban de Inspecciones Documentales (FSM 3: columnas 3.D0 a 3.D5), botón "Nueva Inspección" y barra de filtros por Servicio, Tipo de Carga, Inspector y Operador.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Botón "Nueva Inspección" (Panel Lateral)',
        type: 'button',
        description: 'Despliega el formulario de alta: "Tipo de Servicio *" (define si exige Pedidos AC con buscador multiselección o "Cliente / Referencia de Carga Externa"), "Inspector *", "Operador Responsable AC (Supervisor)", "Plantilla Documental (Inspector) *", "Plantilla Documental (Supervisor)", "Plantillas a Recibir" (cantidad de contenedores/camiones), "Tipo de Carga *" (Bolsas/Crudo/Contenedor), "Fecha / Hora Pactada *" y "Lugar de Carga *".',
      },
      {
        name: 'Barra de Filtros ("Servicio", "Tipo de Carga", "Inspector", "Operador") y "Actualizar"',
        type: 'filter',
        description: 'Filtra las tarjetas del tablero por servicio, tipo de carga, inspector u operador asignado, con botón "Limpiar filtros" y contador total. "Actualizar" recarga los datos (no usa Realtime).',
      },
      {
        name: 'Tablero Kanban (Columnas 3.D0 a 3.D5) y Modal "Excepción de Transición"',
        type: 'info',
        description: 'Columnas oficiales FSM 3: 3.D0 (Programado) → 3.D1 (Planilla Enviada) → 3.D2 (Esperando Planilla) → 3.D3 (Validación) → 3.D4 (Cierre OK) / 3.D5 (No Conforme). Cada tarjeta muestra #INS-ID, servicio (ej. "Inspección Documental de Exportación" con Pedido AC o "Servicio de Inspección Externa" sin Pedido AC), tipo de carga, inspector, operador, fecha pactada, pedidos vinculados y progreso de planillas recibidas (X/Y). Al arrastrar una tarjeta a otra columna se valida con el motor SQL; si es rechazada, se abre "Excepción de Transición" exigiendo un motivo obligatorio para forzarla.',
      },
      {
        name: 'Drawer "Detalle de Inspección" — Acciones de Estado (3.D1 y 3.D3)',
        type: 'modal',
        description: 'En estado 3.D1 muestra el botón "Confirmar Carga Terminada Físicamente" (avanza a 3.D2). En estado 3.D3 habilita el módulo de validación con enlaces "Ver Reporte", campo "NOTAS DE VALIDACIÓN" y botones "Aprobar" y "No Conforme" (las notas son obligatorias para marcar No Conforme). En fases 3.D0–3.D2 permite editar y guardar datos operativos.',
      },
      {
        name: 'Pestaña "Inspector" (Plantillas, Comunicación y Alertas T-24h / T+24h)',
        type: 'tab',
        description: 'En fases 3.D0–3.D2 permite descargar la plantilla maestra ("Bajar"), subir una planilla personalizada (.pdf/.xlsx/.xls), enviar correo ("Enviar Email") o WhatsApp ("Enviar WhatsApp" con Magic Link). En fases 3.D3–3.D5 gestiona el listado de planillas recibidas (editar etiqueta, ver/descargar, eliminar y adjuntar nuevas). Siempre muestra los botones "Probar Alerta T-24h" y "Probar Alerta T+24h".',
      },
      {
        name: 'Pestaña "Supervisor / Operador" (Plantillas, Comunicación y Alerta T+48h)',
        type: 'tab',
        description: 'Permite cambiar/descargar la plantilla de supervisor, subir planilla personalizada o completada (carga manual de contingencia), notificar por "Enviar Email" o "Enviar WhatsApp" con Magic Link propio y disparar "Probar Alerta T+48h Supervisor".',
      },
      {
        name: 'Botones "Probar Alerta Telegram" y "Zona de Peligro: Eliminar Inspección"',
        type: 'button',
        description: '"Probar Alerta Telegram" verifica las notificaciones logísticas por Telegram. "Eliminar Inspección" ejecuta un borrado físico definitivo (irreversible) previa confirmación.',
      }
    ],
    processFlow: [
      '1. Pulsar "Nueva Inspección", seleccionar servicio, pedidos (o referencia externa), inspector, supervisor, plantillas, tipo de carga, fecha pactada y lugar de carga.',
      '2. Abrir la tarjeta creada para descargar la plantilla maestra, subir la planilla personalizada y notificar al Inspector vía "Enviar Email" o "Enviar WhatsApp" (al enviar WhatsApp en 3.D0 el sistema intenta avanzar automáticamente a 3.D1).',
      '3. Cuando finaliza la carga física en estado 3.D1, pulsar "Confirmar Carga Terminada Físicamente".',
      '4. Supervisar la llegada de las planillas completadas y, en estado 3.D3, abrir los reportes, escribir observaciones si aplica y emitir veredicto con "Aprobar" o "No Conforme".'
    ],
    tipsAndWarnings: [
      'Si al crear una inspección la fecha pactada está dentro de las próximas 24 horas y tiene inspector asignado, el sistema dispara automáticamente en segundo plano la alerta previa T-24h.',
      'Enviar WhatsApp al Inspector mientras la inspección está en estado 3.D0 intenta transicionarla automáticamente a 3.D1 y marca como enviada la alerta T-24h.',
      'Marcar "No Conforme" en 3.D3 exige completar "NOTAS DE VALIDACIÓN". "Eliminar Inspección" borra el registro definitivamente de la base de datos.'
    ]
  },

  // ==========================================
  // SECCIÓN 2: DASHBOARDS Y ANALÍTICA
  // ==========================================

  // 2.1 RENDIMIENTO CHOFERES
  'dashboard-choferes': {
    id: 'dashboard-choferes',
    title: 'Dashboard de Desempeño de Choferes',
    category: 'dashboards',
    route: '/dashboards/choferes',
    purpose: 'Tablero analítico para monitorear el cumplimiento de protocolos, la autonomía digital (viajes sin insistencias del bot), la tasa de contención de IA y las calificaciones de 1 a 5 estrellas de toda la flota de choferes.',
    whenToUse: 'Úselo para auditar el desempeño de choferes y transportistas, identificar qué tareas del protocolo son las más omitidas y recalcular las notas históricas tras ajustar las ponderaciones.',
    screenshots: [
      {
        src: '/manual-assets/dashboard-choferes.png',
        caption: 'Dashboard de Desempeño de Choferes con las 4 tarjetas KPI, barra de distribución de calidad por nivel y tabla de Ranking de la flota.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Botones "Configurar Ponderaciones" y "Reevaluar Flota"',
        type: 'button',
        description: '"Configurar Ponderaciones" navega a /calificacion-config para editar los pesos de la fórmula. "Reevaluar Flota" ejecuta el recálculo global de todos los viajes registrados y muestra el conteo actualizado.',
      },
      {
        name: '4 Tarjetas KPI Superiores (Clickeables)',
        type: 'badge',
        description: '"Promedio de Flota" (estrellas / 5.00 y puntaje / 100 pts), "Cumplimiento Protocolo" (% efectividad y tareas críticas; clic abre pestaña Tareas), "Autonomía Digital" (% viajes sin alertas; clic abre pestaña Autonomía) y "Contención IA" (% viajes resueltos 100% por bot sin escalar a operador).',
      },
      {
        name: 'Pestaña 1 — "Ranking & Desempeño de Choferes"',
        type: 'tab',
        description: 'Incluye la barra y tarjetas clickeables de "Distribución de Calidad de la Flota" (Excelente, Bueno, Regular, Crítico, En Evaluación), filtros por buscador ("Buscar chofer, DNI..."), Transportista y Nivel, y tabla ordenable de 7 columnas (# con medallas, Chofer, Transportista, Nivel, Calificación & Desempeño, Viajes Evaluados y Acciones: botón "Historial" e ícono "Ir al ABM de Choferes").',
      },
      {
        name: 'Pestaña 2 — "Cuello de Botella de Tareas"',
        type: 'tab',
        description: 'Diagnostica qué pasos del protocolo se omiten más. Incluye buscador "Filtrar tarea...", checkbox "Solo Tareas Críticas", 3 tarjetas resumen y tabla de 8 columnas diferenciando "Omitidas Chofer" de "Impedimento Planta (Justificadas)" (que no penalizan la nota) y diagnóstico ("Cuello Crítico", "Atención", "Óptima").',
      },
      {
        name: 'Pestaña 3 — "Índice de Autonomía Digital & Escalamiento"',
        type: 'tab',
        description: 'Desglosa la proporción de viajes 100% proactivos sin recordatorios por demora de gracia y la tasa de contención autónoma del bot frente a viajes escalados a operadores humanos.',
      },
      {
        name: 'Modal "Historial de Desempeño" (por chofer)',
        type: 'modal',
        description: 'Se abre desde el botón "Historial" de la tabla. Lista todos los remitos del chofer (calificados y pendientes) con desglose de tareas, avisos, escalamiento, acordeón "Ver Tareas" para auditar cada paso individual y enlace directo "Abrir Remito".',
      }
    ],
    tipsAndWarnings: [
      'Las tareas marcadas como "NO_REALIZABLE" (impedimento de planta, ej. no permiten bajar al chofer) se contabilizan aparte y no penalizan el puntaje del conductor.',
      'Este dashboard muestra el consolidado de todos los viajes calificados registrados y no utiliza filtro de rango de fechas.'
    ]
  },

  // 2.2 CONTROL OCS Y PEDIDOS
  'dashboard-operaciones': {
    id: 'dashboard-operaciones',
    title: 'Control Operativo de OCs y Pedidos',
    category: 'dashboards',
    route: '/dashboards/operaciones',
    purpose: 'Tablero ejecutivo para analizar cuellos de botella por estado y SLA en tiempo real de Órdenes de Compra y Pedidos, realizar drill-down interactivo hasta el nivel de proveedor/cliente y documento individual, y comparar el balance mensual volumétrico (toneladas) y valorizado (pesos).',
    whenToUse: 'Utilice esta pantalla para análisis gerenciales de volumen e importes retenidos por estado, detección de alertas SLA mayores a 12h o 24h y evaluación mensual de cobertura de compras frente a ventas.',
    screenshots: [
      {
        src: '/manual-assets/dashboard-operaciones.png',
        caption: 'Control Operativo de OCs y Pedidos con pestañas, presets de fechas, filtros de instancia/mercado/eje Y y gráfico de barras apiladas por SLA.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Pestañas Principales ("Órdenes de Compra", "Pedidos", "Balance Mensual") y "Actualizar"',
        type: 'tab',
        description: 'Alterna entre el análisis por estados de OCs, el de Pedidos y la comparativa mensual Pedidos vs OCs. "Actualizar" recarga los datos desde Supabase.',
      },
      {
        name: 'Filtro de Fechas (Presets y Selectores Desde → Hasta)',
        type: 'filter',
        description: 'Aplica a las 3 pestañas sobre la fecha del documento. Ofrece accesos rápidos "30d", "3m", "6m", "12m" (por defecto), "Año actual" e "Histórico" (desde 01/01/2024), además de selectores manuales Desde y Hasta.',
      },
      {
        name: 'Filtros Nivel 2 (Estado Instancia, Mercado, Eje Y, Divisa ME, Buscador, Columnas)',
        type: 'filter',
        description: 'Permite filtrar por Estado Instancia ("Solo Activas", "Inactivas", "Todas"), Mercado ("Todas", "MI (Interno)", "ME (Expo)"), métrica del Eje Y ("Pesos/Dólares", "Toneladas (Tn)", "Cantidad"), "Divisa ME" (USD o ARS con T.C., visible en Mercado=ME y Eje Y=Importe), buscador de texto y toggle "Solo con registros" / "Todos los estados".',
        exampleOrNote: 'Aunque esta barra se oculta en "Balance Mensual", los filtros de Estado Instancia, Mercado y búsqueda que deje activos siguen aplicando sobre el cálculo del Balance Mensual.'
      },
      {
        name: 'Gráfico Interactivo de Barras Apiladas por SLA (con Drill-Down)',
        type: 'info',
        description: 'Apila bloques por SLA (< 12h verde, 12h–24h ámbar, > 24h rojo). Haga clic en un bloque de color para entrar al desglose por Proveedor/Cliente de esa criticidad, o en la base del estado para ver todos los colores. Dentro del desglose, hacer clic en cualquier segmento abre su Informe de Trazabilidad; use "Volver a Estados" para regresar.',
      },
      {
        name: 'Tabla "Detalle de Órdenes de Compra / Pedidos" (Sincronizada)',
        type: 'table',
        description: 'Muestra 9 columnas (Documento, Fecha, Mercado, Proveedor/Cliente, Estado Actual, Antigüedad SLA, Volumen, Importe y Acción "Trazabilidad"). Se sincroniza automáticamente con el filtro del gráfico, muestra 10 filas iniciales con botón "Ver todos los registros" y abre el Informe de Trazabilidad (con descarga HTML e impresión PDF) al hacer clic en cualquier fila.',
      },
      {
        name: 'Vista "Balance Mensual" (KPIs, Gráfico Comparativo y Tabla)',
        type: 'info',
        description: 'Presenta 4 tarjetas KPI (Pedidos Ventas, Órdenes de Compra, Balance Neto en Tn y Margen/Balance en $ con % cobertura), gráfico comparativo mensual Pedidos vs OCs alternable entre "Toneladas (Tn)" y "Pesos ($)" con saldo mensual en toneladas, y tabla "Detalle Numérico de Saldos Mensuales" de 8 columnas.',
      }
    ],
    tipsAndWarnings: [
      'Los precios de Mercado Externo (ME) se expresan originalmente en USD y se convierten a ARS usando el tipo de cambio o precio neto/kg registrado cuando se visualiza en Pesos o en "Todas".',
      'En el gráfico apilado puede hacer clic tanto en un bloque de color específico (SLA) como en la etiqueta inferior del estado para filtrar la tabla y profundizar por proveedor o cliente.'
    ]
  },

  // ==========================================
  // SECCIÓN 3: ENTIDADES MAESTRAS
  // ==========================================

  // 3.1 CLIENTES
  'clientes-manager': {
    id: 'clientes-manager',
    title: 'Gestión de Clientes',
    category: 'maestros',
    route: '/clientes',
    purpose: 'Administración de clientes activos (tabla clientes), incluyendo hasta 3 correos electrónicos (Email Principal y 2 Emails Secundarios utilizados en los avisos y disclaimers de entrega) y la gestión de contactos asociados.',
    whenToUse: 'Para dar de alta nuevos clientes, cargar o corregir los correos destinatarios de disclaimers de entrega, asignar un contacto principal o dar de baja lógica a un cliente.',
    screenshots: [
      {
        src: '/manual-assets/clientes-manager.png',
        caption: 'Gestión de Clientes: buscador por Razón Social o CUIT, botón "Nuevo Cliente" y listado con emails principal/secundarios (E2/E3) y acciones.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por Razón Social o CUIT...") y Botón "Nuevo Cliente"',
        type: 'input',
        description: 'Filtra el listado de clientes activos por razón social o CUIT. "Nuevo Cliente" abre el panel lateral de alta.',
      },
      {
        name: 'Tabla de Clientes (5 columnas)',
        type: 'table',
        description: 'Muestra Razón Social, CUIT, Email General (con badges E2 y E3 para los emails secundarios cargados), Teléfono General y Acciones ("Editar" y "Dar de baja").',
      },
      {
        name: 'Pestaña "Datos Generales" (Formulario)',
        type: 'input',
        description: 'Campos: "Razón Social *" (obligatorio), "CUIT", "Email Principal (General)", "Teléfono General", bloque de avisos con "Email Secundario 1" y "Email Secundario 2", y selector "Contacto Principal" (visible solo al editar, poblado con los contactos activos del cliente). Botones "Cancelar" y "Guardar Datos Generales".',
      },
      {
        name: 'Pestaña "Contactos" (en edición)',
        type: 'tab',
        description: 'Disponible una vez guardado el cliente. Permite ver contactos asociados, agregar nuevos ("Agregar Contacto": Nombre *, Email, Teléfono, Rol) y eliminarlos mediante baja lógica.',
      }
    ],
    tipsAndWarnings: [
      'Los 3 correos configurados en el cliente aparecen preseleccionables en la sección "Aviso y Disclaimer de Recepción al Cliente (24hs)" al editar un remito.',
      'La acción "Dar de baja" marca el cliente como INACTIVO tras confirmación y deja de mostrarse en el listado (no existe vista de reactivación en esta pantalla).'
    ]
  },

  // 3.2 PROVEEDORES
  'proveedores-manager': {
    id: 'proveedores-manager',
    title: 'Gestión de Proveedores',
    category: 'maestros',
    route: '/proveedores',
    purpose: 'Administración de proveedores activos (tabla proveedores) de donde se adquiere mercadería mediante Órdenes de Compra, junto con sus contactos asociados.',
    whenToUse: 'Para registrar nuevos proveedores, actualizar datos de contacto o correo general, definir el contacto principal o dar de baja un proveedor.',
    screenshots: [
      {
        src: '/manual-assets/proveedores-manager.png',
        caption: 'Gestión de Proveedores: buscador, botón "Nuevo Proveedor" y tabla de proveedores activos con acceso a edición y pestaña Contactos.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por Razón Social o CUIT...") y Botón "Nuevo Proveedor"',
        type: 'input',
        description: 'Filtra los proveedores activos por razón social o CUIT. "Nuevo Proveedor" abre el panel lateral de alta.',
      },
      {
        name: 'Tabla de Proveedores (5 columnas)',
        type: 'table',
        description: 'Muestra Razón Social, CUIT, Email General, Teléfono General y Acciones ("Editar" y "Dar de baja").',
      },
      {
        name: 'Pestañas "Datos Generales" y "Contactos"',
        type: 'input',
        description: 'En "Datos Generales": "Razón Social *" (obligatorio), "CUIT", "Email General", "Teléfono General" y "Contacto Principal" (visible solo en edición). En "Contactos" (al editar): alta y baja lógica de contactos vinculados.',
      }
    ],
    tipsAndWarnings: [
      'Primero guarde los "Datos Generales" del nuevo proveedor para habilitar la pestaña "Contactos" y luego poder elegir un "Contacto Principal".',
      'La baja es lógica (estado INACTIVO) y el listado solo muestra proveedores activos.'
    ]
  },

  // 3.3 EMPRESAS TRANSPORTISTAS
  'transportistas-manager': {
    id: 'transportistas-manager',
    title: 'Gestión de Empresas Transportistas',
    category: 'maestros',
    route: '/transportistas',
    purpose: 'Administración de empresas transportistas activas (tabla transportistas) vinculables a los choferes y utilizadas en la agregación de calificaciones, junto con sus contactos asociados.',
    whenToUse: 'Para registrar flotas o empresas fleteras, mantener sus datos fiscales y de contacto o gestionar las personas de contacto en cada transporte.',
    screenshots: [
      {
        src: '/manual-assets/transportistas-manager.png',
        caption: 'Gestión de Empresas Transportistas: listado de flotas fleteras activas, buscador y botón "Nuevo Transportista".'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por Razón Social o CUIT...") y Botón "Nuevo Transportista"',
        type: 'input',
        description: 'Filtra transportistas activos por razón social o CUIT. "Nuevo Transportista" abre el panel lateral de alta.',
      },
      {
        name: 'Tabla de Transportistas (5 columnas)',
        type: 'table',
        description: 'Columnas: Razón Social, CUIT, Email General, Teléfono General y Acciones ("Editar" y "Dar de baja").',
      },
      {
        name: 'Pestañas "Datos Generales" y "Contactos"',
        type: 'input',
        description: 'Campos: "Razón Social *" (obligatorio), "CUIT", "Email General", "Teléfono General" y "Contacto Principal" (solo en edición). La pestaña "Contactos" permite agregar y dar de baja contactos del transportista.',
      }
    ],
    tipsAndWarnings: [
      'Dar de baja un transportista aplica baja lógica (estado INACTIVO) previa confirmación.'
    ]
  },

  // 3.4 LUGARES DE PESAJE
  'lugares-pesaje-manager': {
    id: 'lugares-pesaje-manager',
    title: 'Lugares de Pesaje',
    category: 'maestros',
    route: '/lugares-pesaje',
    purpose: 'Catálogo de balanzas y lugares de pesaje activos (tabla lugares_pesaje), permitiendo vincular cada balanza a un depósito físico para distinguir automáticamente balanzas internas (en mismo predio) de balanzas públicas/externas.',
    whenToUse: 'Para dar de alta balanzas de plantas o básculas públicas en ruta, vincularlas con su depósito correspondiente y registrar su dirección o enlace de Google Maps.',
    screenshots: [
      {
        src: '/manual-assets/lugares-pesaje-manager.png',
        caption: 'Lugares de Pesaje: catálogo de balanzas indicando si son internas de un predio o externas/públicas y enlaces a Google Maps.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por nombre...") y Botón "Nuevo Lugar"',
        type: 'input',
        description: 'Filtra lugares de pesaje activos por nombre. "Nuevo Lugar" abre el formulario lateral.',
      },
      {
        name: 'Tabla de Lugares de Pesaje (5 columnas)',
        type: 'table',
        description: 'Columnas: Nombre, Depósito Asociado (Predio) con badge "Interna" o "Balanza Externa / Pública", Dirección, Ubicación Mapeada (enlace "Ver en Maps") y Acciones ("Editar" y "Dar de baja").',
      },
      {
        name: 'Formulario "Nuevo Lugar" / "Editar Lugar de Pesaje"',
        type: 'input',
        description: 'Campos: "Nombre de Balanza *" (obligatorio), "Depósito Asociado (Opcional)" (por defecto "Ninguno (Balanza pública / externa)" o un depósito activo), "Dirección" y "Enlace de Google Maps" (URL). Botones "Cancelar" y "Guardar".',
      }
    ],
    tipsAndWarnings: [
      'Asociar una balanza a un depósito permite que al editar un remito el sistema detecte automáticamente la balanza interna del predio y muestre la insignia "Mismo Predio (Interna)".',
      'La baja es lógica (estado INACTIVO) previa confirmación.'
    ]
  },

  // 3.5 ARTÍCULOS
  'articulos-manager': {
    id: 'articulos-manager',
    title: 'Catálogo de Artículos',
    category: 'maestros',
    route: '/articulos',
    purpose: 'Administración del catálogo de artículos activos (tabla articulos) con código único, tipo de mercado (Interno o Externo) y peso estándar por unidad/bolsa en kilogramos.',
    whenToUse: 'Para registrar nuevos productos/calidades utilizados en pedidos, edición de calidades y emisión de remitos largos, o actualizar su peso estándar.',
    screenshots: [
      {
        src: '/manual-assets/articulos-manager.png',
        caption: 'Catálogo de Artículos con código, nombre, tipo de mercado (MI/ME) y peso estándar en kilogramos.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por código o nombre...") y Botón "Nuevo Artículo"',
        type: 'input',
        description: 'Filtra artículos activos por código o nombre. "Nuevo Artículo" abre el panel de alta.',
      },
      {
        name: 'Tabla de Artículos (5 columnas)',
        type: 'table',
        description: 'Columnas: Código, Nombre, Mercado (badge "Mercado Interno" MI o "Mercado Externo" ME), Peso Std. (Kg) y Acciones ("Editar" y "Dar de baja").',
      },
      {
        name: 'Formulario "Nuevo Artículo" / "Editar Artículo"',
        type: 'input',
        description: 'Campos obligatorios: "Código de Artículo *" (se convierte automáticamente a mayúsculas y debe ser único), "Nombre *", "Tipo de Mercado *" (radio buttons "Mercado Interno (MI)" / "Mercado Externo (ME)") y "Peso Standard (Kg) *" (numérico con 2 decimales, mínimo 0).',
      }
    ],
    tipsAndWarnings: [
      'El "Peso Standard (Kg)" se utiliza automáticamente en el asistente de Remito Largo para calcular el tonelaje total según la cantidad de bolsas.',
      'Si el guardado falla, verifique que el código de artículo no esté duplicado.'
    ]
  },

  // 3.6 CHOFERES
  'choferes-manager': {
    id: 'choferes-manager',
    title: 'Gestión de Choferes',
    category: 'maestros',
    route: '/choferes',
    purpose: 'Administración del padrón de choferes (tabla choferes), su vínculo con empresas transportistas, normalización automática del teléfono WhatsApp (prefijo 549) y consulta del historial de viajes y calificaciones.',
    whenToUse: 'Para dar de alta nuevos conductores, corregir DNI/teléfono/empresa transportista o inspeccionar el historial de desempeño y cumplimiento de tareas de un chofer.',
    screenshots: [
      {
        src: '/manual-assets/choferes-manager.png',
        caption: 'Gestión de Choferes: padrón de conductores con DNI, teléfono WhatsApp, empresa transportista y botón de calificación/historial.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por nombre o DNI...") y Botón "Nuevo Chofer"',
        type: 'input',
        description: 'Filtra el listado completo de choferes por nombre completo o DNI. "Nuevo Chofer" abre el panel lateral.',
      },
      {
        name: 'Tabla de Choferes (7 columnas)',
        type: 'table',
        description: 'Columnas: Nombre Completo, DNI, Teléfono, Email, Transportista, Calificación (botón clickeable con estrellas, nivel y cantidad de viajes que abre el Modal de Historial) y Acciones ("Editar Chofer" y "Eliminar Chofer").',
      },
      {
        name: 'Formulario "Nuevo Chofer" / "Editar Chofer"',
        type: 'input',
        description: 'Campos: "Nombre Completo *" (obligatorio), "DNI" (solo números y puntos; único en BD), "Teléfono" (único campo usado para WhatsApp; al guardar elimina símbolos y antepone automáticamente "549" si no lo tiene), "Email" y "Empresa Transportista" (select opcional).',
      },
      {
        name: 'Modal "Historial de Calificaciones" (clic en la columna Calificación)',
        type: 'modal',
        description: 'Muestra promedio de estrellas, puntaje, lista de todos los remitos del chofer, acordeón "Ver Tareas" para auditar cada paso del protocolo/autonomía y enlace "Abrir Remito".',
      }
    ],
    tipsAndWarnings: [
      'El teléfono se normaliza automáticamente al formato internacional argentino (549...) al guardar; no existe un campo separado para WhatsApp.',
      'Al cargar o actualizar el teléfono de un chofer que ya tiene un remito activo asignado, el sistema crea o sincroniza automáticamente su conversación de WhatsApp para habilitar de inmediato el seguimiento del bot.',
      'Precaución: el botón "Eliminar Chofer" realiza una eliminación física definitiva (DELETE) que no se puede deshacer.'
    ]
  },

  // 3.7 DEPÓSITOS
  'depositos-manager': {
    id: 'depositos-manager',
    title: 'Gestión de Depósitos',
    category: 'maestros',
    route: '/depositos',
    purpose: 'Administración de depósitos y plantas (tabla depositos), indicando tipo (Propio, Proveedor, Cliente, Aduana o Reembolse), función logística (Carga, Descarga o Ambas), dirección, enlace de Google Maps y coordenadas geográficas, con activación/desactivación reversible.',
    whenToUse: 'Para configurar plantas de carga, destinos de descarga, estaciones intermedias de reembolse/fraccionamiento o activar/desactivar depósitos sin perder su historial.',
    screenshots: [
      {
        src: '/manual-assets/depositos-manager.png',
        caption: 'Gestión de Depósitos: plantas y depósitos clasificados por tipo (PROPIO, PROVEEDOR, CLIENTE, REEMBOLSE), función (CARGA/DESCARGA/AMBAS) y estado activo/inactivo.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador, Botón "Ver Inactivos" / "Ocultar Inactivos" y "Nuevo Depósito"',
        type: 'filter',
        description: 'El buscador filtra por nombre, tipo o localidad. "Ver Inactivos" muestra depósitos desactivados (ocultos por defecto) para poder reactivarlos. "Nuevo Depósito" abre el formulario lateral.',
      },
      {
        name: 'Tabla de Depósitos (7 columnas)',
        type: 'table',
        description: 'Columnas: Nombre, Tipo (badge), Función (CARGA/DESCARGA/AMBAS), Ubicación, Maps (enlace "Ver Mapa"), Estado (toggle interactivo "Activo"/"Inactivo" instantáneo sin confirmación) y Acciones ("Editar" y "Dar de baja" / "Dar de alta").',
      },
      {
        name: 'Formulario "Nuevo Depósito" / "Editar Depósito"',
        type: 'input',
        description: 'Campos obligatorios: "Nombre *", "Tipo *" (PROPIO, PROVEEDOR, CLIENTE, ADUANA, REEMBOLSE) y "Función *" (AMBAS, CARGA, DESCARGA). Opcionales: "Link de Google Maps", Dirección (Calle, Número, Localidad, Provincia, Código Postal, País) y Coordenadas Geográficas (Latitud, Longitud).',
      }
    ],
    tipsAndWarnings: [
      'Los depósitos marcados con tipo "REEMBOLSE" aparecen como Estaciones Intermedias de origen en el asistente "Cargar Remito Largo".',
      'Cambiar el estado mediante el toggle de la columna "Estado" o el botón de baja/alta se aplica de inmediato sin pedir confirmación. Editar y guardar un depósito lo deja en estado ACTIVO.'
    ]
  },

  // 3.8 PERSONAL AC
  'personal-manager': {
    id: 'personal-manager',
    title: 'Gestión de Personal (Personal AC)',
    category: 'maestros',
    route: '/personal',
    purpose: 'Administración del personal interno y externo (tabla personal_ac) y la asignación múltiple de roles operativos (tabla personal_ac_roles) que habilitan funciones como Inspector, Operador, Supervisor, Gerencia Financiera o Administrador.',
    whenToUse: 'Para dar de alta empleados o colaboradores, actualizar su correo/celular o asignar/revocar los roles con los que aparecen en selectores de remitos, inspecciones y copias CC.',
    screenshots: [
      {
        src: '/manual-assets/personal-manager.png',
        caption: 'Gestión de Personal AC: colaboradores internos y externos con sus roles operativos asignados (GG, GF, GL, GC, SUP, INSP, OP, AD).'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por nombre, email, DNI...") y Botón "Nuevo Empleado"',
        type: 'input',
        description: 'Filtra empleados por nombre completo, correo electrónico o DNI. "Nuevo Empleado" abre el panel de alta.',
      },
      {
        name: 'Tabla de Personal (5 columnas)',
        type: 'table',
        description: 'Columnas: Nombre (con DNI debajo), Contacto (email y celular), Tipo (badge "INTERNO" o "EXTERNO"), Roles (chips con código de rol y tooltip con nombre completo) y Acciones ("Editar" y "Eliminar").',
      },
      {
        name: 'Formulario "Nuevo Empleado" / "Editar Empleado"',
        type: 'input',
        description: 'Campos: "Nombre Completo *" (obligatorio), "Email *" (obligatorio), "DNI", "Celular", "Tipo de Contratación *" (radio "Interno" / "Externo") y lista de checkboxes "Roles Asignados".',
        exampleOrNote: 'Roles oficiales activos en BD: GG (Gerencia General), GF (Gerencia Financiera), GL (Gerencia Logística), GC (Gerencia Comercial), SUP (Supervisor), INSP (Inspector), OP (Operador) y AD (Admin).'
      }
    ],
    tipsAndWarnings: [
      'Los roles asignados determinan en qué selectores aparece cada persona (por ejemplo, Inspectores y Supervisores en Inspecciones Documentales, o permisos de override SUP/AD en Monitor de Instancias).',
      'Precaución: el botón "Eliminar" realiza un borrado físico definitivo (DELETE) previa confirmación.'
    ]
  },

  // 3.9 PLANTILLAS DOCUMENTALES
  'plantillas-manager': {
    id: 'plantillas-manager',
    title: 'Plantillas Documentales',
    category: 'maestros',
    route: '/plantillas',
    purpose: 'Administración del repositorio de archivos de plantillas descargables (PDF, XLSX, XLS, TXT) utilizadas en Inspecciones Documentales y controles (tabla inspeccion_templates y bucket Storage "templates").',
    whenToUse: 'Para subir nuevas planillas maestras de inspección, definir si las completa un Inspector o un Supervisor, reemplazar archivos por versiones nuevas o activar/desactivar plantillas.',
    screenshots: [
      {
        src: '/manual-assets/plantillas-manager.png',
        caption: 'Plantillas Documentales: administración de archivos PDF/XLSX/TXT con selectores editables en línea de Tipo y Responsable (Inspector/Supervisor).'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por código o nombre...") y Botón "Nueva Plantilla"',
        type: 'input',
        description: 'Filtra por código, nombre, tipo o responsable. "Nueva Plantilla" abre el panel lateral.',
      },
      {
        name: 'Tabla de Plantillas (7 columnas con edición inline)',
        type: 'table',
        description: 'Columnas: Código, Tipo (select editable inline: "Consolidación", "Reembolse", "Genérica"), Responsable (select editable inline: "Inspector" o "Supervisor"), Nombre, Estado (toggle inline "Activo"/"Inactivo"), Archivo (enlace con extensión para previsualizar) y Acciones (botón "Editar plantilla"; sin eliminación física).',
      },
      {
        name: 'Formulario "Nueva Plantilla" / "Editar Plantilla"',
        type: 'input',
        description: 'Campos: "Código *" (se convierte a mayúsculas con guiones bajos; bloqueado tras crearse), "Nombre *", "Tipo *", "Responsable *" (Inspector/Supervisor), toggle "Estado" y cargador "Archivo de Plantilla" (formatos aceptados: .pdf, .xlsx, .xls, .txt; obligatorio en creación).',
      }
    ],
    tipsAndWarnings: [
      'El código de plantilla debe ser único y no puede modificarse una vez creada.',
      'Al subir un nuevo archivo durante la edición, el sistema elimina automáticamente el archivo anterior del bucket Storage.'
    ]
  },

  // 3.10 PLANTILLAS DE DISCLAIMER
  'disclaimers-manager': {
    id: 'disclaimers-manager',
    title: 'Plantillas de Disclaimer',
    category: 'maestros',
    route: '/disclaimers',
    purpose: 'Administración de plantillas de texto para avisos de arribo y cláusulas legales de recepción de mercadería (plazo de reclamo 24hs) en la tabla disclaimer_templates, con inserción asistida de variables dinámicas y vista previa simulada.',
    whenToUse: 'Para redactar, actualizar o probar los textos de correo de disclaimer que luego se seleccionan y envían al cliente desde la pantalla de Edición de Remito.',
    screenshots: [
      {
        src: '/manual-assets/disclaimers-manager.png',
        caption: 'Plantillas de Disclaimer: gestión de avisos de arribo y cláusulas de recepción 24hs con estado editable y acceso al editor de variables dinámicas.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por título, código o contenido...") y Botón "Nueva Plantilla"',
        type: 'input',
        description: 'Filtra por título, código o cuerpo del texto (incluye botón X para limpiar). "Nueva Plantilla" abre el modal editor.',
      },
      {
        name: 'Tabla de Disclaimers (5 columnas)',
        type: 'table',
        description: 'Columnas: Título / Identificador (con fecha de actualización), Código, Extracto del Cuerpo, Estado (pill toggle inline "Activa"/"Inactiva") y Acciones ("Editar plantilla" y "Eliminar plantilla").',
      },
      {
        name: 'Modal Editor y Panel "Variables Dinámicas"',
        type: 'modal',
        description: 'Campos: "Título de la Plantilla *", "Código Identificador" (opcional, en mayúsculas), barra de 6 botones de variables clickeables ({cliente}, {remito}, {chofer}, {patente}, {deposito_descarga}, {fecha_arribo}), botón "Ver Vista Previa Simulada" / "Ocultar Vista Previa", textarea "Cuerpo del Disclaimer / Correo *" y checkbox "Plantilla activa para selección en remitos".',
      }
    ],
    tipsAndWarnings: [
      'Al hacer clic en cualquiera de las 6 variables dinámicas, el placeholder se agrega al final del texto y luego se reemplaza con datos reales del remito al enviarlo.',
      'La eliminación es física previa confirmación y puede fallar si la plantilla ya está referenciada por remitos existentes.'
    ]
  },

  // 3.11 CATÁLOGO DE TAREAS DE CONTROL
  'catalogo-tareas-manager': {
    id: 'catalogo-tareas-manager',
    title: 'Catálogo de Tareas de Control',
    category: 'maestros',
    route: '/catalogo-tareas',
    purpose: 'Administración de las tareas maestras de control asociadas a cada hito/estado del motor FSM de viajes (tabla catalogo_tareas_control), incluyendo el texto exacto que solicita el Bot de WhatsApp, los tiempos de gracia, reintentos máximos y si la tarea es crítica para la calificación.',
    whenToUse: 'Para crear o modificar tareas del protocolo de viaje, definir qué evidencia se pide al chofer (check, número o imagen), editar el mensaje del bot o marcar tareas críticas.',
    screenshots: [
      {
        src: '/manual-assets/catalogo-tareas-manager.png',
        caption: 'Catálogo de Tareas de Control: filtro por hito FSM, indicadores de foto/aviso y toggles en línea de Criticidad y Estado.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Filtros (Select "Todos los Estados (Hitos)", Buscador, "Ver Inactivos") y "Nueva Tarea"',
        type: 'filter',
        description: 'Permite filtrar por hito FSM, buscar por texto de tarea/tipo/hito y mostrar u ocultar tareas inactivas. "Nueva Tarea" abre el panel lateral.',
      },
      {
        name: 'Tabla de Tareas (9 columnas con toggles inline)',
        type: 'table',
        description: 'Columnas: Orden, Hito / Estado FSM, Tarea Template, Tipo Dato (CHECK/NUMERO/IMAGEN), Foto, Aviso, Criticidad (botón toggle inline "Crítica"/"Estándar"), Estado (toggle "Activo"/"Inactivo") y Acciones ("Editar" y "Dar de baja"/"Dar de alta").',
      },
      {
        name: 'Formulario "Nueva Tarea de Control" / "Editar Tarea"',
        type: 'input',
        description: 'Campos: "Hito / Estado FSM Asociado *", "Tarea Template *", "Tipo de Tarea" (Control General / Checklist, Pesaje Tara, Pesaje Bruto), "Orden Sugerido", "Dato Esperado *" (Check Sí/No, Valor Numérico, Captura de Imagen), "Template de Mensaje (Bot WhatsApp)", "Minutos Gracia por Defecto" (default 30), "Reintentos Max. por Defecto" (default 2) y 3 switches ("Requiere captura de foto", "Requiere aviso/notificación", "Tarea Crítica").',
      }
    ],
    tipsAndWarnings: [
      'Marcar una tarea como "Crítica" multiplica su peso en la calificación del chofer según el Multiplicador Tarea Crítica configurado en Políticas de Calificación.',
      'Editar y guardar una tarea inactiva la reactiva automáticamente (estado ACTIVO). Desactivar una tarea activa solicita confirmación.'
    ]
  },

  // ==========================================
  // SECCIÓN 4: CONFIGURACIÓN Y POLÍTICAS
  // ==========================================

  // 4.1 ESTADOS DE MISIÓN
  'mision-estados-manager': {
    id: 'mision-estados-manager',
    title: 'Estados de Misión',
    category: 'configuracion',
    route: '/mision-estados',
    purpose: 'Definición maestra de los hitos/estados de viaje utilizados por el motor FSM de misiones (tabla mision_estados_definicion) para armar Tipos de Misión y vincular tareas del Catálogo de Tareas.',
    whenToUse: 'Para incorporar nuevos hitos logísticos del viaje, ajustar su orden sugerido o actualizar su nombre y descripción.',
    screenshots: [
      {
        src: '/manual-assets/mision-estados-manager.png',
        caption: 'Estados de Misión: definición maestra de los 13 hitos FSM activos con su orden logístico sugerido y código.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador, Toggle "Ver Inactivos" y Botón "Nuevo Estado"',
        type: 'filter',
        description: 'Filtra por código, nombre o descripción y alterna la visualización de estados inactivos. "Nuevo Estado" abre el panel lateral.',
      },
      {
        name: 'Tabla de Estados (6 columnas)',
        type: 'table',
        description: 'Columnas: Orden Def., Código (FSM), Nombre, Descripción, Estado (toggle inline "Activo"/"Inactivo") y Acciones ("Editar" y "Dar de baja"/"Dar de alta").',
        exampleOrNote: 'Estados activos actuales en producción: Pendiente (1), Papeles (2), Tara Origen (3), Ir a lugar de carga / Carga (4), Bruto Origen (5), Esperando Documentos / Tránsito (6), Bruto Destino (7), Descarga (8), Entrega (9), Tara Destino (10) y Completada (11).'
      },
      {
        name: 'Formulario "Nuevo Estado de Misión" / "Editar Estado"',
        type: 'input',
        description: 'Campos: "Código (Único, Mayúsculas) *" (se normaliza con guiones bajos y queda bloqueado al editar), "Nombre legible *", "Orden Logístico por Defecto *" (entero ≥ 0) y "Descripción".',
      }
    ],
    tipsAndWarnings: [
      'El código FSM es el identificador técnico usado por el motor de transiciones y no puede modificarse una vez creado.',
      'Solo los estados activos aparecen disponibles para armar Tipos de Misión y asignar tareas.'
    ]
  },

  // 4.2 TIPOS DE MISIÓN
  'mision-tipos-manager': {
    id: 'mision-tipos-manager',
    title: 'Tipos de Misión',
    category: 'configuracion',
    route: '/mision-tipos',
    purpose: 'Configuración maestra de flujos de viaje (tabla mision_tipos) y su secuencia ordenada de hitos/hoja de ruta (tabla mision_tipo_pasos) que luego se selecciona al configurar cada remito.',
    whenToUse: 'Para definir plantillas de viaje diferenciadas (ej. Flete Corto, Flete Directo, Retiro por Cliente en Planta) estableciendo exactamente qué hitos FSM recorren y en qué orden.',
    screenshots: [
      {
        src: '/manual-assets/mision-tipos-manager.png',
        caption: 'Tipos de Misión: flujos de viaje configurados (Flete Corto, Pesaje en Origen, Pesaje en Destino, Retiro por Cliente) y acceso a sus hojas de ruta.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por nombre..."), "Ver Inactivos" y "Nuevo Tipo"',
        type: 'filter',
        description: 'Filtra tipos de misión por nombre o descripción, alterna visibilidad de inactivos y abre el panel lateral para crear un nuevo flujo.',
      },
      {
        name: 'Tabla de Tipos de Misión (4 columnas)',
        type: 'table',
        description: 'Columnas: Nombre del Flujo, Descripción, Estado (toggle inline "Activo"/"Inactivo") y Acciones ("Editar e Hitos" y "Dar de baja"/"Dar de alta").',
        exampleOrNote: 'Tipos de misión activos en producción: "Pesaje en Origen" (Escenario A), "Pesaje en Destino" (Escenario B), "Flete Corto" (entrega en depósito de reembolse) y "Retiro de Mercaderia por Cliente".'
      },
      {
        name: 'Formulario y Sub-CRUD "Hojas de Ruta (Pasos de la Misión)"',
        type: 'input',
        description: 'Campos principales: "Nombre del Tipo de Misión *" (único) y "Descripción". Debajo, selector "Hito / Estado FSM", "Orden Específico" y botón "Agregar Paso". La tabla de pasos permite reordenar con flechas Subir/Bajar (recalculando órdenes a 10, 20, 30...) o "Quitar paso". Botón "Guardar Flujo".',
      }
    ],
    tipsAndWarnings: [
      'Todo Tipo de Misión debe tener un nombre único y al menos 1 paso configurado para poder guardarse.',
      'No se puede agregar el mismo estado FSM más de una vez dentro del mismo Tipo de Misión.'
    ]
  },

  // 4.3 POLÍTICAS DE NOTIFICACIÓN LOGÍSTICA
  'logistica-politicas-manager': {
    id: 'logistica-politicas-manager',
    title: 'Políticas de Notificación Logística',
    category: 'configuracion',
    route: '/logistica-politicas',
    purpose: 'Administración de los perfiles de tiempos, umbrales y automatizaciones de avisos y recordatorios por WhatsApp a choferes (tabla logistica_politicas_notificacion). Estos perfiles actúan como política base del bot, pudiendo luego personalizarse puntualmente en cada remito.',
    whenToUse: 'Para definir perfiles de seguimiento (ej. Estricto, Estándar, Flexible) ajustando tiempos de espera, intervalos de recordatorio en cargas cortas o largas, gracia de documentación y reglas de escalamiento.',
    screenshots: [
      {
        src: '/manual-assets/logistica-politicas-manager.png',
        caption: 'Políticas de Notificación Logística: tabla de perfiles de tiempos, umbrales y recordatorios automáticos por WhatsApp.'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Buscador ("Buscar por nombre de política...") y Botón "Nueva Política"',
        type: 'input',
        description: 'Filtra las políticas por nombre. "Nueva Política" abre el panel lateral.',
      },
      {
        name: 'Tabla de Políticas (9 columnas)',
        type: 'table',
        description: 'Columnas: Nombre (y descripción), Activa (toggle inline instantáneo sin confirmación), Espera Rpta. (min), Gracia Doc. (min), Umbral Larga (min), Int. Corta (min), Int. Larga (min), Máx. Record. y Acciones ("Editar Política"; sin eliminación física).',
      },
      {
        name: 'Sección 1 — Identificación',
        type: 'input',
        description: '"Nombre de la política *" (único), "Descripción" y toggle "Política activa".',
      },
      {
        name: 'Sección 2 — Tiempos y Umbrales (6 parámetros numéricos)',
        type: 'input',
        description: '"Espera de respuesta (minutos)" (default 5, > 0), "Umbral de carga larga (minutos)" (default 180, > 0), "Int. recordatorio carga corta (minutos)" (default 60, > 0), "Int. recordatorio carga larga (minutos)" (default 90, > 0), "Gracia Documentación (minutos)" (default 30, > 0) y "Máximo de recordatorios sin respuesta" (default 2, ≥ 0).',
      },
      {
        name: 'Sección 3 — Automatizaciones (4 switches)',
        type: 'toggle',
        description: '"Pedir confirmación de fecha/hora de carga", "Pedir estimación de demora de carga", "Enviar recordatorios durante la carga" y "Escalar si no responde".',
      }
    ],
    tipsAndWarnings: [
      'Los 5 valores de tiempos/umbrales/gracia deben ser estrictamente mayores a 0; el máximo de recordatorios admite 0 o mayor.',
      'El nombre de la política debe ser único en el sistema.'
    ]
  },

  // 4.4 POLÍTICAS Y PESOS DE CALIFICACIÓN
  'calificacion-config-manager': {
    id: 'calificacion-config-manager',
    title: 'Políticas y Pesos de Calificación',
    category: 'configuracion',
    route: '/calificacion-config',
    purpose: 'Configurador de la fórmula matemática oficial que calcula las calificaciones de 1 a 5 estrellas (y puntaje sobre 100) para cada remito, chofer y transportista (tabla calificacion_config), con ejecución directa de reevaluación histórica.',
    whenToUse: 'Para calibrar el peso porcentual de cada dimensión de evaluación, ajustar multiplicadores de tareas críticas o penalizaciones por insistencias y recalcular el histórico de calificaciones.',
    screenshots: [
      {
        src: '/manual-assets/calificacion-config-manager.png',
        caption: 'Políticas y Pesos de Calificación: deslizadores de ponderación (suma 100%), multiplicadores/penalizaciones, ventana de viajes y botones "Reevaluar Histórico" / "Guardar Pesos".'
      }
    ],
    fieldsAndButtons: [
      {
        name: 'Botones "Reevaluar Histórico" y "Guardar Pesos"',
        type: 'button',
        description: '"Guardar Pesos" persiste la configuración (se habilita únicamente cuando los 3 pesos principales suman exactamente 100%). "Reevaluar Histórico" ejecuta el RPC reevaluar_calificaciones sobre todos los remitos, choferes y transportistas usando los pesos YA GUARDADOS en base de datos y muestra el banner con contadores procesados.',
      },
      {
        name: 'Tarjeta 1 — "Dimensiones Ponderadas del Viaje" (3 sliders + "Ajustar al 100%")',
        type: 'input',
        description: '3 deslizadores (0–100%) que deben sumar 100%: "Cumplimiento de Tareas" (default 55%), "Autonomía / Sin Avisos" (default 30%) y "Sin Escalamiento Humano" (default 15%). Cuando la suma difiere de 100%, aparece el botón "Ajustar al 100%" que compensa automáticamente el tercer peso.',
      },
      {
        name: 'Tarjeta 2A — "Multiplicadores y Penalizaciones" (3 sliders)',
        type: 'input',
        description: '"Multiplicador Tarea Crítica" (1.0x a 3.0x, default 2.0x), "Penalización por Recordatorio" (5% a 30%, default -15% sobre autonomía) y "Penalización Reintentos Agotados" (10% a 60%, default -40%).',
      },
      {
        name: 'Tarjeta 2B — "Agregación del Chofer y Transportista" (2 sliders + Escala)',
        type: 'input',
        description: '"Ventana de Viajes para el Promedio" (últimos 5 a 30 viajes, default 15) y "Mínimo de Viajes para Chofer Consolidado" (1 a 10 viajes, default 5; debajo se marca como "Nuevo"). Muestra la escala de niveles: Excelente (≥ 4.5), Bueno (3.5–4.4), Regular (2.5–3.4) y Crítico (< 2.5).',
      }
    ],
    tipsAndWarnings: [
      'Recuerde pulsar primero "Guardar Pesos" y recién después "Reevaluar Histórico", ya que el recálculo histórico toma los parámetros actualmente guardados en la base de datos.',
      'Los tres bloques principales (Cumplimiento + Autonomía + Sin Escalamiento) deben sumar exactamente 100% para habilitar el guardado.'
    ]
  },

  // ==========================================
  // SECCIÓN 5: AUTOMATIZACIONES EXTERNAS (n8n)
  // ==========================================

  // 5.1 WORKFLOW EXTERNO DE INGRESO Y PROCESAMIENTO POR CORREO (n8n)
  'n8n-email-workflow': {
    id: 'n8n-email-workflow',
    title: 'Ingreso Operativo por Correo Electrónico (Workflow n8n)',
    category: 'automatizaciones',
    purpose: 'Documenta la operativa logística que se realiza fuera de la aplicación web enviando correos electrónicos a la casilla monitoreada por el workflow inteligente "Administrador de correos entrantes v3" en n8n. Clasifica automáticamente archivos adjuntos (.txt y .pdf) e instrucciones de texto libre sin adjuntos, guarda copias en Supabase Storage y ejecuta los sub-workflows correspondientes respondiendo automáticamente al remitente.',
    whenToUse: 'Utilice el canal de correo electrónico para ingresar Órdenes de Compra (OC) y Pedidos exportados de Tango (.txt), Remitos o Cotizaciones (.pdf), y para enviar instrucciones operativas de texto libre (vincular Pedido-OC, aprobar rentabilidad, consultar instancias, asignar remito por letra/cantidad, actualizar datos o grabar instrucciones para el chofer).',
    fieldsAndButtons: [
      {
        name: 'Casilla de Correo del Sistema',
        type: 'info',
        description: 'Casilla monitoreada por IMAP en n8n y desde la cual se emiten las respuestas automáticas: ia-automatica@arquimedescarrizo.com.ar.',
      },
      {
        name: 'Adjuntos ".txt" (Exportación Tango: Órdenes de Compra y Pedidos)',
        type: 'input',
        description: 'Los archivos .txt pasan al agente "Gerente", que lee el contenido del archivo y lo deriva a "procesa_orden_de_compra_v3" (si el encabezado dice ORDEN DE COMPRA) o a "procesa_pedido_v3" (si el encabezado dice PEDIDO). Si un mismo correo trae .txt y .pdf juntos, el sistema ordena y procesa primero los .txt.',
        exampleOrNote: 'Verifique que el Asunto coincida con el adjunto (ej. Asunto con "OC" para Orden de Compra o "Pedido" para Pedido). Si hay contradicción flagrante, el agente rechaza el documento con error.'
      },
      {
        name: 'Adjuntos ".pdf" (Remitos y Cotizaciones)',
        type: 'input',
        description: 'El flujo extrae el texto de la 1ª página del PDF y clasifica en 3 categorías: 1) REMITO (Remito o Factura que ya incluya número de remito RXXXX-XXXXXXXX → dispara procesa_remito_v3), 2) COTIZACION (contiene términos como "CONSOLIDADO", "TONELADAS EMBARQUE", "PRECIO FOB", "PRECIO CAÑERO" → dispara procesa_cotizacion_v3), o 3) DESCONOCIDO (se ignora).',
        exampleOrNote: 'Excepción crítica: una Factura donde el campo Remito está vacío o dice "REMITO PEND" se clasifica como DESCONOCIDO y NO se procesa como remito.'
      },
      {
        name: 'Correos Sin Adjuntos — Intención "Vincular"',
        type: 'input',
        description: 'Vincula una OC con un Pedido indicando cantidad y unidad (normalizada a KG o TON). Dispara vincular_pedido_oc_v3.',
        exampleOrNote: 'Ejemplo: "Quiero vincular la OC 00001-0000001 al pedido 0000300000005, cantidad 600 kg."'
      },
      {
        name: 'Correos Sin Adjuntos — Intención "Asignar Remito"',
        type: 'input',
        description: 'Respuesta a un correo de asignación de remito indicando la letra de opción y la cantidad. Dispara asignar_remito_v3.',
        exampleOrNote: 'Ejemplo de asunto: "Re: Procesa el remito (Remito Ref: ## 45 ##)" | Cuerpo: "A: 3 Ton" o "H: 30".'
      },
      {
        name: 'Correos Sin Adjuntos — Intenciones "Aprobar", "Consultar", "Actualizar" e "Instrucciones"',
        type: 'input',
        description: '"Aprobar" autoriza manualmente una vinculación/excepción de rentabilidad (aprobar_v3). "Consultar" devuelve el estado de una instancia/pedido/OC (consultar). "Actualizar" modifica datos de pedido/remito como chofer o DNI (tool_actualizar_informacion_v3). "Instrucciones" graba indicaciones para el chofer de un remito (tool_instrucciones_chofer-v3).',
        exampleOrNote: 'Incluir "INSTANCIA: NNN" en el asunto o el ID compuesto facilita la identificación automática de la instancia.'
      }
    ],
    processFlow: [
      '1. ÓRDENES DE COMPRA Y PEDIDOS: Enviar correo con el archivo .txt exportado de Tango adjunto y un asunto coherente ("OC ..." o "Pedido ...").',
      '2. REMITOS Y COTIZACIONES: Enviar correo con el documento en formato .pdf (asegurándose en facturas de que figure el número de remito emitido RXXXX-XXXXXXXX).',
      '3. INSTRUCCIONES OPERATIVAS (SIN ADJUNTOS): Enviar o responder el correo escribiendo la instrucción en la parte superior del cuerpo (el workflow recorta automáticamente los hilos citados "De:/From:/Enviado el:").',
      '4. CONFIRMACIÓN: El sistema archiva el adjunto en Supabase Storage (bucket Archivos_entrada), ejecuta la acción correspondiente y responde el correo informando el resultado o si requiere datos adicionales.'
    ],
    tipsAndWarnings: [
      'Las extensiones válidas reconocidas por el workflow son únicamente .txt (OCs y Pedidos) y .pdf (Remitos y Cotizaciones). Otros adjuntos se ignoran y el correo se trata como texto sin adjuntos.',
      'Para correos PDF solo se lee la primera página del archivo para la clasificación inicial.',
      'Actualmente las intenciones de "anular" o "rechazar" por correo no tienen un flujo automático conectado en el Switch del workflow; para anular pedidos u OCs utilice el Monitor de Instancias en la web ("Anular para Corrección").'
    ],
    relatedWorkflow: {
      name: 'Administrador de correos entrantes v3',
      description: 'Workflow activo en n8n Cloud que escucha la casilla por IMAP (reconexión cada 7 min), archiva adjuntos en Supabase Storage, clasifica .txt (Gerente IA), .pdf (Extractor + LLM) y texto libre (Extractor de Intención + Switch) para invocar los webhooks v3 correspondientes.',
      url: 'https://hzerdan.app.n8n.cloud/workflow/AhrNjrNaOq9wvZ54',
      instructions: [
        'Rama .txt → Gerente → procesa_orden_de_compra_v3 / procesa_pedido_v3 → Email respuesta',
        'Rama .pdf → Extract from File (pág. 1) → Clasificador LLM → procesa_cotizacion_v3 / procesa_remito_v3',
        'Rama texto sin adjuntos → Limpieza de hilo → Detección de instancia → Extrae intención → vincular / actualizar / consultar / aprobar / asignar_remito / instrucciones'
      ]
    }
  }
};
