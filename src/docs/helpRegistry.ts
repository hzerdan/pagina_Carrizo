import type { HelpSection } from './helpTypes';

export const HELP_REGISTRY: Record<string, HelpSection> = {
  // ==========================================
  // SECCIÓN 1: OPERACIONES PRINCIPALES
  // ==========================================

  // 1.1 ATENCIÓN DE CHAT
  'chat-atencion': {
    id: 'chat-atencion',
    title: 'Atención de Chat y Asistente Operativo',
    category: 'operaciones',
    route: '/',
    purpose: 'Canal de interacción directa y asistencia en lenguaje natural para consultar estados de remitos, auditar conversaciones con choferes, consultar pedidos u órdenes de compra y disparar acciones operativas guiadas.',
    whenToUse: 'Úselo para realizar consultas rápidas en lenguaje natural, pedir resúmenes de viaje de un chofer o interactuar con el agente de asistencia de Arquímedes.',
    fieldsAndButtons: [
      {
        name: 'Caja de Mensaje / Prompt',
        type: 'input',
        description: 'Campo de texto para escribir consultas operativas (ej: "¿Cuál es el estado del remito R90001-00005248?" o "Consultar chofer Carlos Ruiz").',
      },
      {
        name: 'Botón Enviar',
        type: 'button',
        description: 'Envía el mensaje al agente de IA para su procesamiento y respuesta inmediata.',
      },
      {
        name: 'Historial de Conversación',
        type: 'info',
        description: 'Panel central donde se visualizan las respuestas estructuradas, tarjetas de remitos y tablas de datos generadas.',
      }
    ],
    processFlow: [
      '1. Escribir la consulta o solicitud en el cuadro de texto inferior.',
      '2. Presionar Enter o el botón Enviar.',
      '3. Revisar la respuesta contextual, enlaces y acciones sugeridas que ofrece el asistente.'
    ]
  },

  // 1.2 MONITOR DE INSTANCIAS
  'monitor-instancias': {
    id: 'monitor-instancias',
    title: 'Monitor de Instancias y Operaciones',
    category: 'operaciones',
    route: '/monitor',
    purpose: 'Tablero de supervisión integral de las instancias comerciales y operativas generadas por la vinculación entre Pedidos de clientes y Órdenes de Compra (OC). Permite seguir el ciclo de vida completo de cada operación.',
    whenToUse: 'Para verificar el estado global de cumplimiento de pedidos, instancias en carga, pendientes de vinculación, aprobaciones manuales o análisis de rentabilidad.',
    fieldsAndButtons: [
      {
        name: 'Filtros por Estado de Instancia',
        type: 'filter',
        description: 'Permite segmentar las instancias en: Pendientes, En Carga, Finalizadas o Anuladas.',
      },
      {
        name: 'Buscador de Pedido / OC',
        type: 'input',
        description: 'Búsqueda por número de pedido de cliente (ej. 0000300000020) o número de OC comercial.',
      },
      {
        name: 'Tabla de Instancias',
        type: 'table',
        description: 'Muestra las columnas de Cliente, Proveedor, Cantidad pactada, Cantidad despachada, Margen/Rentabilidad y Estado operativo.',
      },
      {
        name: 'Botón "Ver Detalle / Trazabilidad"',
        type: 'button',
        description: 'Abre el detalle completo de los movimientos asociados, remitos vinculados y registro de auditoría.',
      }
    ]
  },

  // 1.3 MONITOR DE REMITOS
  'remitos-list': {
    id: 'remitos-list',
    title: 'Monitor de Remitos y Despachos',
    category: 'operaciones',
    route: '/remitos',
    purpose: 'Es el centro de control operativo del sistema de logística. Permite visualizar, monitorear y gestionar todos los remitos emitidos, su estado de despacho, la asignación de transporte/chofer y la sincronización con Tango Gestión y n8n.',
    whenToUse: 'Utilice esta pantalla diariamente para verificar qué cargas están pendientes de asignación de chofer, cuáles ya salieron a ruta, cuáles fueron entregadas o si existen remitos con observaciones.',
    fieldsAndButtons: [
      {
        name: 'Buscador General',
        type: 'input',
        description: 'Filtra remitos en tiempo real por número de comprobante (ej: R0001-00012345), nombre de cliente, chofer o patente.',
        exampleOrNote: 'Puede escribir parte del nombre del chofer o número de remito para acotar la lista.'
      },
      {
        name: 'Filtro por Estado Logístico',
        type: 'select',
        description: 'Permite filtrar el listado según el estado de la carga: Todos, Pendientes de Asignación, En Tránsito, Entregados o Anulados.',
      },
      {
        name: 'Filtro por Rango de Fechas',
        type: 'filter',
        description: 'Permite acotar los remitos por fecha de emisión o fecha pactada de entrega.',
      },
      {
        name: 'Botón "Actualizar / Refrescar"',
        type: 'button',
        description: 'Recarga los datos desde Supabase para obtener las últimas modificaciones o remitos recién ingresados por correo.',
      },
      {
        name: 'Botón "Editar Datos Logísticos" (por fila)',
        type: 'button',
        description: 'Abre el formulario de asignación y transporte para el remito seleccionado (chofer, patente, depósito origen/destino, pesaje).',
      },
      {
        name: 'Botón "Ver Documento / PDF"',
        type: 'button',
        description: 'Abre el PDF original del remito digitalizado almacenado en Supabase Storage.',
      },
      {
        name: 'Insignia de Estado (Badge)',
        type: 'badge',
        description: 'Código de colores que indica el avance del remito (Verde: Entregado, Amarillo: En tránsito, Azul: Asignado, Gris: Pendiente).',
      }
    ],
    processFlow: [
      '1. Ingresar al Monitor de Remitos al inicio de la jornada.',
      '2. Filtrar por estado "Pendiente de Asignación" para detectar las cargas del día.',
      '3. Hacer clic en "Editar Datos Logísticos" en cada fila para asignar chofer y unidad.',
      '4. Supervisar el avance a medida que el chofer confirma o actualiza el estado por WhatsApp o n8n.'
    ],
    tipsAndWarnings: [
      'Si un remito recién generado no aparece en la lista, utilice el botón de refrescar.',
      'Presione F1 en cualquier momento para volver a consultar esta guía detallada.'
    ]
  },

  // 1.4 EDICIÓN DE DATOS LOGÍSTICOS
  'remito-edit-logistics': {
    id: 'remito-edit-logistics',
    title: 'Edición de Datos Logísticos de Remito',
    category: 'operaciones',
    route: '/remitos/editar',
    purpose: 'Permite asignar o modificar los datos operativos de transporte de un remito: chofer asignado, vehículo/patente, transportista, lugares de pesaje, depósitos de retiro/entrega y observaciones de despacho.',
    whenToUse: 'Se utiliza cuando un remito ya ingresó al sistema y se requiere coordinar el transporte físico, asignar un chofer o corregir datos antes del despacho.',
    fieldsAndButtons: [
      {
        name: 'Selector de Chofer',
        type: 'select',
        description: 'Permite buscar y seleccionar el chofer habilitado en el padrón de choferes. Al elegirlo, se asocia su DNI y teléfono para notificaciones.',
        exampleOrNote: 'Si el chofer no existe, debe darse de alta previamente en el Padrón de Choferes.'
      },
      {
        name: 'Selector de Transportista',
        type: 'select',
        description: 'Empresa de transporte contratada o perteneciente a la flota propia.',
      },
      {
        name: 'Patente Chasis / Acoplado',
        type: 'input',
        description: 'Campos para registrar la matrícula del camión y del semirremolque/acoplado para control de accesos e inspección.',
      },
      {
        name: 'Depósito Origen / Retiro',
        type: 'select',
        description: 'Indica desde qué planta o depósito sale la mercadería (ej. Planta Central, Depósito Externo).',
      },
      {
        name: 'Lugar de Pesaje',
        type: 'select',
        description: 'Báscula o lugar donde se efectuará el pesaje de tara y bruto de la unidad.',
      },
      {
        name: 'Observaciones de Despacho',
        type: 'input',
        description: 'Notas operativas especiales para el chofer o el cliente (horario de recepción, precintos, requisitos de seguridad).',
      },
      {
        name: 'Botón "Guardar Cambios"',
        type: 'button',
        description: 'Registra los cambios en la base de datos y deja el remito listo para su seguimiento operativo.',
      },
      {
        name: 'Botón "Cancelar / Volver"',
        type: 'button',
        description: 'Cierra el formulario sin aplicar modificaciones y regresa al Monitor de Remitos.',
      }
    ],
    processFlow: [
      '1. Seleccionar el transportista y chofer correspondiente.',
      '2. Verificar o completar las patentes de chasis y acoplado.',
      '3. Indicar el depósito de origen y el lugar de pesaje pactado.',
      '4. Cargar notas o requerimientos de entrega en Observaciones.',
      '5. Presionar "Guardar Cambios".'
    ]
  },

  // 1.5 INSPECCIONES DOCUMENTALES (KANBAN)
  'inspecciones-kanban': {
    id: 'inspecciones-kanban',
    title: 'Inspecciones Documentales y Auditoría de Choferes',
    category: 'operaciones',
    route: '/inspecciones',
    purpose: 'Tablero Kanban visual para auditar y validar la documentación fotográfica enviada por los choferes durante el viaje (fotos de remitos firmados, tickets de pesaje de balanza, fotos de precintos y comprobantes de entrega).',
    whenToUse: 'Úselo durante el transcurso y cierre de los viajes para revisar que los comprobantes subidos por los choferes sean legibles y válidos antes de liquidar el flete.',
    fieldsAndButtons: [
      {
        name: 'Columnas Kanban por Estado',
        type: 'info',
        description: 'Organiza las inspecciones en: Pendiente de Envío, En Revisión, Aprobado y Rechazado/Observado.',
      },
      {
        name: 'Tarjetas de Inspección',
        type: 'info',
        description: 'Muestran el número de remito, nombre del chofer, fecha y tipo de documento adjunto.',
      },
      {
        name: 'Visor de Imágenes / Documentos',
        type: 'button',
        description: 'Permite abrir y hacer zoom sobre las fotos del remito o ticket de pesaje enviado.',
      },
      {
        name: 'Botones "Aprobar" / "Rechazar"',
        type: 'button',
        description: 'Valida la documentación o solicita una nueva toma al chofer notificándolo de la observación.',
      }
    ]
  },

  // ==========================================
  // SECCIÓN 2: DASHBOARDS Y ANALÍTICA
  // ==========================================

  // 2.1 RENDIMIENTO CHOFERES
  'dashboard-choferes': {
    id: 'dashboard-choferes',
    title: 'Dashboard: Rendimiento y Calificación de Choferes',
    category: 'operaciones',
    route: '/dashboards/choferes',
    purpose: 'Panel de métricas analíticas e indicadores clave de desempeño (KPIs) sobre la flota de choferes: puntualidad, cumplimiento de documentación fotográfica, tiempos de respuesta y calificaciones globales.',
    whenToUse: 'Para evaluar la calidad del servicio de los choferes y transportistas, premiar el cumplimiento o identificar desvíos operativos frecuentes.',
    fieldsAndButtons: [
      {
        name: 'Selector de Rango Temporal',
        type: 'filter',
        description: 'Filtra las métricas por mes, trimestre o año.',
      },
      {
        name: 'Tarjetas de Resumen (KPIs)',
        type: 'badge',
        description: 'Total de viajes completados, tasa de remitos conformados a tiempo, porcentaje de tickets de pesaje válidos y score promedio.',
      },
      {
        name: 'Ranking de Choferes',
        type: 'table',
        description: 'Tabla comparativa con puntuaciones de estrellas y desglose por motivo de penalización o bonificación.',
      }
    ]
  },

  // 2.2 CONTROL OCS Y PEDIDOS
  'dashboard-operaciones': {
    id: 'dashboard-operaciones',
    title: 'Dashboard: Control de Órdenes de Compra y Pedidos',
    category: 'operaciones',
    route: '/dashboards/operaciones',
    purpose: 'Panel de control ejecutivo y comercial para analizar el volumen de compras versus pedidos de clientes, toneladas pendientes de entrega y márgenes económicos.',
    whenToUse: 'Para reuniones de gerencia, análisis de desbalances entre compras y despachos o control de toneladas restantes por proveedor.',
    fieldsAndButtons: [
      {
        name: 'Gráficos de Toneladas (Pedido vs Despacho)',
        type: 'info',
        description: 'Visualización comparativa del volumen comprometido versus el efectivamente entregado.',
      },
      {
        name: 'Filtro por Cliente / Proveedor',
        type: 'select',
        description: 'Permite enfocar el análisis en una cuenta comercial específica.',
      }
    ]
  },

  // ==========================================
  // SECCIÓN 3: ENTIDADES MAESTRAS
  // ==========================================

  // 3.1 CLIENTES
  'clientes-manager': {
    id: 'clientes-manager',
    title: 'Padrón Maestro de Clientes',
    category: 'maestros',
    route: '/clientes',
    purpose: 'Administra el catálogo de clientes comerciales de Arquímedes, sus razones sociales, CUIT, domicilios fiscales y plantas de entrega habilitadas.',
    whenToUse: 'Para registrar nuevos clientes, modificar direcciones de entrega o verificar información impositiva.',
    fieldsAndButtons: [
      { name: 'Razón Social / Nombre', type: 'input', description: 'Nombre oficial de la empresa cliente.' },
      { name: 'CUIT', type: 'input', description: 'Identificación tributaria fiscal.' },
      { name: 'Dirección de Entrega', type: 'input', description: 'Ubicación física para el ruteo de despachos.' },
      { name: 'Botón "Nuevo Cliente"', type: 'button', description: 'Abre el formulario para ingresar un nuevo cliente.' }
    ]
  },

  // 3.2 PROVEEDORES
  'proveedores-manager': {
    id: 'proveedores-manager',
    title: 'Padrón Maestro de Proveedores',
    category: 'maestros',
    route: '/proveedores',
    purpose: 'Catálogo de proveedores de mercadería y acopios donde se retira producto bajo Órdenes de Compra (OC).',
    whenToUse: 'Para dar de alta nuevos orígenes de carga, teléfonos de contacto en planta y depósitos de retiro autorizados.',
    fieldsAndButtons: [
      { name: 'Razón Social', type: 'input', description: 'Nombre del proveedor o ingenio/planta de origen.' },
      { name: 'CUIT', type: 'input', description: 'Clave tributaria fiscal.' },
      { name: 'Contacto y Teléfono', type: 'input', description: 'Datos del responsable de despacho en planta proveedora.' }
    ]
  },

  // 3.3 EMPRESAS TRANSPORTISTAS
  'transportistas-manager': {
    id: 'transportistas-manager',
    title: 'Padrón de Empresas Transportistas',
    category: 'maestros',
    route: '/transportistas',
    purpose: 'Administra las empresas y flotas fleteras contratadas por la organización.',
    whenToUse: 'Para registrar empresas fleteras, números de CUIT, condiciones comerciales o datos de contacto administrativo.',
    fieldsAndButtons: [
      { name: 'Razón Social / Nombre Comercial', type: 'input', description: 'Nombre legal de la empresa de transporte.' },
      { name: 'CUIT', type: 'input', description: 'Identificación tributaria fiscal del transportista.' },
      { name: 'Contacto y Teléfono', type: 'input', description: 'Canal de comunicación directa con el despachador o dueño de la flota.' }
    ]
  },

  // 3.4 LUGARES DE PESAJE
  'lugares-pesaje-manager': {
    id: 'lugares-pesaje-manager',
    title: 'Lugares de Pesaje y Balanzas',
    category: 'maestros',
    route: '/lugares-pesaje',
    purpose: 'Gestiona el catálogo de básculas públicas y privadas autorizadas para certificar el pesaje de cargas (tara y bruto).',
    whenToUse: 'Para dar de alta balanzas autorizadas en ruta o plantas de acopio, registrando ubicación, horarios y contacto.',
    fieldsAndButtons: [
      { name: 'Nombre de la Balanza / Lugar', type: 'input', description: 'Denominación operativa (ej: Balanza Municipal Ramallo, Báscula Planta San Nicolás).' },
      { name: 'Dirección / Ubicación GPS', type: 'input', description: 'Ubicación física para coordinar el desvío o parada del chofer.' }
    ]
  },

  // 3.5 ARTÍCULOS
  'articulos-manager': {
    id: 'articulos-manager',
    title: 'Catálogo Maestro de Artículos y Productos',
    category: 'maestros',
    route: '/articulos',
    purpose: 'Administra el listado de productos, códigos comerciales, unidades de medida estándar (KG / TON) y equivalencias con Tango Gestión.',
    whenToUse: 'Para verificar los códigos internos de mercaderías que se incluyen en los pedidos y órdenes de compra.',
    fieldsAndButtons: [
      { name: 'Código de Artículo', type: 'input', description: 'Identificador único en el sistema de gestión.' },
      { name: 'Descripción / Nombre', type: 'input', description: 'Nombre comercial del producto.' },
      { name: 'Unidad de Medida', type: 'select', description: 'Unidad por defecto (Toneladas, Kilogramos, Bolsas).' }
    ]
  },

  // 3.6 CHOFERES
  'choferes-manager': {
    id: 'choferes-manager',
    title: 'Gestión y Padrón de Choferes',
    category: 'maestros',
    route: '/choferes',
    purpose: 'Permite administrar el registro de choferes autorizados para realizar viajes y fletes en la empresa.',
    whenToUse: 'Para dar de alta nuevos choferes, actualizar números de teléfono para contacto de WhatsApp, registrar números de DNI o deshabilitar choferes inactivos.',
    fieldsAndButtons: [
      { name: 'Nombre y Apellido', type: 'input', description: 'Identificación completa del conductor.' },
      { name: 'DNI / Identificación', type: 'input', description: 'Documento nacional de identidad para ingresos a planta y pesajes.' },
      { name: 'Teléfono Celular', type: 'input', description: 'Número de WhatsApp habilitado con código de área para avisos automáticos.' },
      { name: 'Botón "Nuevo Chofer"', type: 'button', description: 'Despliega el formulario de alta de chofer.' }
    ],
    tipsAndWarnings: [
      'Verificar siempre el formato internacional del número telefónico para asegurar que las notificaciones automatizadas de viajes lleguen sin error.'
    ]
  },

  // 3.7 DEPÓSITOS
  'depositos-manager': {
    id: 'depositos-manager',
    title: 'Maestro de Depósitos y Plantas',
    category: 'maestros',
    route: '/depositos',
    purpose: 'Catálogo de depósitos propios y de terceros donde se acopia, carga o descarga mercadería.',
    whenToUse: 'Para configurar nuevos puntos de carga o descarga, horarios de recepción y responsables de depósito.',
    fieldsAndButtons: [
      { name: 'Nombre del Depósito', type: 'input', description: 'Nombre identificatorio de la planta o depósito.' },
      { name: 'Dirección', type: 'input', description: 'Dirección física.' },
      { name: 'Tipo de Depósito', type: 'select', description: 'Propio, Cliente o Proveedor.' }
    ]
  },

  // 3.8 PERSONAL AC
  'personal-manager': {
    id: 'personal-manager',
    title: 'Personal y Operadores de Arquímedes (Personal AC)',
    category: 'maestros',
    route: '/personal',
    purpose: 'Gestiona los usuarios internos de la empresa (despachadores, operadores logísticos, administradores) y sus roles en el sistema.',
    whenToUse: 'Para habilitar accesos de personal, asignar roles o actualizar datos de contacto corporativo.',
    fieldsAndButtons: [
      { name: 'Nombre y Apellido', type: 'input', description: 'Datos del colaborador.' },
      { name: 'Email Corporativo', type: 'input', description: 'Correo de acceso vinculado a Supabase Auth.' },
      { name: 'Rol / Cargo', type: 'select', description: 'Despachador, Auditor, Administrador.' }
    ]
  },

  // 3.9 PLANTILLAS DOCUMENTALES
  'plantillas-manager': {
    id: 'plantillas-manager',
    title: 'Plantillas Documentales',
    category: 'maestros',
    route: '/plantillas',
    purpose: 'Configura las plantillas para la generación de reportes, remitos proforma y comprobantes de despacho.',
    whenToUse: 'Para modificar encabezados, logos institucionales o textos legales que se imprimen en los documentos oficiales.',
    fieldsAndButtons: [
      { name: 'Nombre de la Plantilla', type: 'input', description: 'Identificador del modelo de documento.' },
      { name: 'Editor de Contenido', type: 'input', description: 'Editor visual para personalizar el formato.' }
    ]
  },

  // 3.10 PLANTILLAS DISCLAIMER
  'disclaimers-manager': {
    id: 'disclaimers-manager',
    title: 'Plantillas de Disclaimer y Términos Legales',
    category: 'maestros',
    route: '/disclaimers',
    purpose: 'Administra las cláusulas legales, términos de conformidad y disclaimers que deben aceptar choferes y clientes en los portales públicos de inspección y validación.',
    whenToUse: 'Para actualizar requisitos de seguros, deslindes de responsabilidad por mermas o condiciones de entrega.',
    fieldsAndButtons: [
      { name: 'Título del Disclaimer', type: 'input', description: 'Identificación de la cláusula legal.' },
      { name: 'Texto de la Cláusula', type: 'input', description: 'Cuerpo legal que se presenta para firma o aceptación.' }
    ]
  },

  // 3.11 CATÁLOGO DE TAREAS
  'catalogo-tareas-manager': {
    id: 'catalogo-tareas-manager',
    title: 'Catálogo de Tareas Operativas',
    category: 'maestros',
    route: '/catalogo-tareas',
    purpose: 'Define las tareas y checklist obligatorios que debe cumplir un chofer o despachador durante la ejecución de una misión o viaje.',
    whenToUse: 'Para agregar pasos obligatorios (ej: "Foto de precinto en origen", "Control de lona", "Pesaje de tara").',
    fieldsAndButtons: [
      { name: 'Nombre de la Tarea', type: 'input', description: 'Descripción de la acción requerida.' },
      { name: 'Tipo de Verificación', type: 'select', description: 'Foto obligatoria, firma digital o confirmación de texto.' }
    ]
  },

  // 3.12 ESTADOS DE MISIÓN
  'mision-estados-manager': {
    id: 'mision-estados-manager',
    title: 'Configuración de Estados de Misión',
    category: 'configuracion',
    route: '/mision-estados',
    purpose: 'Administra la máquina de estados de los viajes y misiones logísticas (Asignada, En Camino, En Planta, Cargado, En Tránsito, Finalizado).',
    whenToUse: 'Para modificar o agregar transiciones de estado en el ciclo de vida del transporte.',
    fieldsAndButtons: [
      { name: 'Nombre del Estado', type: 'input', description: 'Identificador del estado (ej. "En Espera de Báscula").' },
      { name: 'Color / Badge', type: 'input', description: 'Código visual asignado para el monitor.' }
    ]
  },

  // 3.13 TIPOS DE MISIÓN
  'mision-tipos-manager': {
    id: 'mision-tipos-manager',
    title: 'Tipos de Misión y Modalidades de Flete',
    category: 'configuracion',
    route: '/mision-tipos',
    purpose: 'Clasifica los distintos tipos de viaje (Flete directo proveedor-cliente, Traslado interdepósito, Retiro de acopio propio).',
    whenToUse: 'Para parametrizar los requisitos documentales según el tipo de viaje que realice el chofer.',
    fieldsAndButtons: [
      { name: 'Denominación', type: 'input', description: 'Nombre de la modalidad operativa.' }
    ]
  },

  // 3.14 POLÍTICAS DE LOGÍSTICA
  'logistica-politicas-manager': {
    id: 'logistica-politicas-manager',
    title: 'Políticas Operativas de Logística',
    category: 'configuracion',
    route: '/logistica-politicas',
    purpose: 'Establece los parámetros globales del sistema: tolerancias de pesaje (porcentaje de diferencia admitido entre balanza y remito), tiempos máximos de viaje y reglas de debounce en comunicaciones.',
    whenToUse: 'Para ajustar las tolerancias operativas o definir alertas automáticas ante sobrecargas o mermas excesivas.',
    fieldsAndButtons: [
      { name: 'Tolerancia de Pesaje (%)', type: 'input', description: 'Porcentaje máximo aceptado de diferencia de kilos antes de bloquear o requerir aprobación.' },
      { name: 'Tiempo Máximo de Espera', type: 'input', description: 'Horas antes de marcar un viaje como demorado.' }
    ]
  },

  // 3.15 POLÍTICAS DE CALIFICACIÓN
  'calificacion-config-manager': {
    id: 'calificacion-config-manager',
    title: 'Políticas y Criterios de Calificación',
    category: 'configuracion',
    route: '/calificacion-config',
    purpose: 'Configura las reglas matemáticas y de puntaje que alimentan el ranking de choferes y transportistas.',
    whenToUse: 'Para calibrar los puntos que se suman o restan por entrega a tiempo, remito firmado nítido o ticket de pesaje faltante.',
    fieldsAndButtons: [
      { name: 'Puntos por Remito Conforme', type: 'input', description: 'Bonificación por documentación fotográfica perfecta.' },
      { name: 'Penalización por Retraso', type: 'input', description: 'Descuento de puntaje por demora no justificada.' }
    ]
  },

  // ==========================================
  // SECCIÓN 4: AUTOMATIZACIONES EXTERNAS (n8n)
  // ==========================================

  // 4.1 WORKFLOW EXTERNO DE INGRESO Y PROCESAMIENTO POR CORREO (n8n)
  'n8n-email-workflow': {
    id: 'n8n-email-workflow',
    title: 'Ingreso Operativo por Correo Electrónico (Workflow n8n)',
    category: 'automatizaciones',
    purpose: 'Describe la parte de la operativa logística que no se realiza dentro de la aplicación web, sino enviando correos electrónicos a la casilla del sistema procesada automáticamente por el flujo inteligente de n8n.',
    whenToUse: 'Se utiliza para el ingreso inicial de Órdenes de Compra (OC), Pedidos comerciales de clientes, Remitos digitalizados e instrucciones de texto (vincular, aprobar, actualizar datos o instrucciones a choferes).',
    fieldsAndButtons: [
      {
        name: 'Dirección de Destino',
        type: 'info',
        description: 'Casilla de correo del sistema de despacho de Arquímedes monitoreada en tiempo real por el agente IA de n8n.',
      },
      {
        name: 'Asunto del Correo',
        type: 'input',
        description: 'Debe contener palabras clave claras que identifiquen el documento o la acción: "OC", "Pedido", "Remito", "Vincular", "Aprobar", "Actualizar".',
        exampleOrNote: 'Ejemplos: "OC 00003-00000032", "Pedido 0000300000020", "Re: Procesa el remito (Remito Ref: 45)".'
      },
      {
        name: 'Archivos Adjuntos Admitidos',
        type: 'info',
        description: 'Archivos en formato PDF (para Órdenes de Compra, Remitos o Cotizaciones) o formato TXT (para Pedidos de Tango).',
      },
      {
        name: 'Cuerpo del Correo con Instrucciones',
        type: 'input',
        description: 'En caso de no adjuntar archivo, el cuerpo del correo puede enviar órdenes directas al agente inteligente.',
        exampleOrNote: 'Ejemplo: "Quiero vincular la OC 00001-0000001 al pedido 0000300000005, cantidad 600 kg".'
      }
    ],
    processFlow: [
      '1. INGRESO DE ÓRDENES DE COMPRA (OC): Enviar correo con el PDF adjunto y la sigla "OC" en el asunto. El flujo valida encabezados y registra la OC en Supabase.',
      '2. INGRESO DE PEDIDOS COMERCIALES: Enviar correo con el archivo TXT/PDF del pedido. El agente lo clasifica automáticamente y crea la entidad comercial.',
      '3. INGRESO DE REMITOS: Enviar el remito escaneado o digital en PDF. El workflow extrae el número R-XXXX y lo sincroniza.',
      '4. INSTRUCCIONES OPERATIVAS: Si se requiere vincular un pedido con una OC o aprobar una operación que no cumple rentabilidad, responder o enviar un correo con la instrucción expresa (ej. "Aprobar", "Cambio de chofer a Carlos Ruiz", "Asignar opción A 3 Ton").',
      '5. RESPUESTA AUTOMÁTICA: El agente inteligente responde el correo confirmando el éxito del procesamiento o indicando si faltó algún dato.'
    ],
    tipsAndWarnings: [
      'Importante: El Asunto del correo debe ser coherente con el archivo adjunto. Si el asunto dice "OC" pero se adjunta un "Pedido", el agente rechazará el procesamiento por seguridad para evitar inconsistencias contables.',
      'Para respuestas de asignación de remito, indique la opción y la cantidad claramente (ej: "A: 3 Ton" o "H: 30 KG").'
    ],
    relatedWorkflow: {
      name: 'Administrador de correos entrantes v3',
      description: 'Workflow alojado en n8n Cloud que analiza metadatos, extrae texto de PDFs/TXTs, almacena copias en Supabase Storage y utiliza un modelo LLM para categorizar y ejecutar las herramientas correspondientes.',
      url: 'https://hzerdan.app.n8n.cloud/workflow/AhrNjrNaOq9wvZ54'
    }
  }
};
