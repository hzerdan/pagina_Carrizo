-- ============================================================================
-- Migración: fix_interaccion_chofer_papeles_monitoreo_balanza
-- Correcciones derivadas de la auditoría del Remito #96 (0000100005415):
-- 1. Aclarar que los papeles iniciales son los entregados por Arquímedes Carrizo (AC)
--    para poder ir a cargar (no el remito de salida del ingenio).
-- 2. Evitar bombardeo nocturno (22:00-07:00 AR sin carga inminente), respetar carga
--    futura en ESPERANDO_PAPELES si el chofer ya respondió, y no pisar mensajes
--    recientes de operadores humanos.
-- 3. Clasificar correctamente template_code en notify_n8n_whatsapp_requirement.
-- 4. Detectar tickets de balanza en procesar_media_buffer_y_generar_pregunta sin
--    enviar el menú 1..7 de fotos de carga.
-- ============================================================================

-- 1. Actualizar mensaje_template de Tarea ID 15 (Confirmar recepción de papeles)
UPDATE public.catalogo_tareas_control
SET mensaje_template = 'Hola {chofer}: ¿me confirmás si ya tenés en mano los papeles que te hizo llegar Arquímedes Carrizo (órdenes/documentación para poder ir a cargar, no el remito de salida del ingenio)?'
WHERE id = 15;

-- 2. Reemplazo canónico de notify_n8n_whatsapp_requirement
DROP FUNCTION IF EXISTS public.notify_n8n_whatsapp_requirement(bigint, text, text);

CREATE OR REPLACE FUNCTION public.notify_n8n_whatsapp_requirement(
  p_remito_id bigint,
  p_mensaje text,
  p_template_code text DEFAULT NULL::text
)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_chofer_id BIGINT;
  v_telefono TEXT;
  v_nombre_completo TEXT;
  v_fecha_hora TIMESTAMP WITH TIME ZONE;
  v_conversation_id BIGINT;
  v_clean_phone TEXT;
  v_payload JSONB;
  v_response extensions.http_response;
  v_status INT;
  v_nombre_chofer TEXT;
  v_hora_estimada TEXT;
  v_pregunta TEXT;
  v_remito_ref TEXT;
  v_num_remito TEXT;
  v_ref_visible TEXT;
  v_template_code_resolved TEXT;
  v_mision_estado TEXT;
BEGIN
  -- 1. Obtener chofer, teléfono, datos de carga, referencia externa y número de remito del JSON
  SELECT 
    r.chofer_id, 
    c.telefono, 
    c.nombre_completo, 
    r.fecha_hora_estimada_carga, 
    r.remito_ref_externa, 
    r.metadata_extraida->>'remito',
    r.mision_estado
  INTO 
    v_chofer_id, 
    v_telefono, 
    v_nombre_completo, 
    v_fecha_hora, 
    v_remito_ref, 
    v_num_remito,
    v_mision_estado
  FROM public.remitos r
  JOIN public.choferes c ON r.chofer_id = c.id
  WHERE r.id = p_remito_id;

  IF v_chofer_id IS NULL OR v_telefono IS NULL OR v_telefono = '' THEN
    RAISE EXCEPTION 'No se encontró chofer o teléfono para el remito %', p_remito_id;
  END IF;

  -- 2. Limpieza del teléfono (solo dígitos)
  v_clean_phone := regexp_replace(v_telefono, '\D', '', 'g');

  -- 3. Buscar si ya existe la conversación sin bloquear/modificar (MVCC SELECT)
  SELECT id INTO v_conversation_id
  FROM public.conversations
  WHERE conversation_key = v_clean_phone
    AND channel = 'whatsapp';

  -- 4. Si no existe, crear la conversación
  IF v_conversation_id IS NULL THEN
    INSERT INTO public.conversations (
      conversation_key,
      participant_id,
      participant_role,
      remito_actual_id,
      estado_atencion,
      channel
    ) VALUES (
      v_clean_phone,
      v_chofer_id,
      'chofer',
      p_remito_id,
      'bot_activo',
      'whatsapp'
    )
    RETURNING id INTO v_conversation_id;
  END IF;

  -- 5. Calcular variables limpias para plantillas
  v_nombre_chofer := initcap(split_part(v_nombre_completo, ' ', 1));
  IF v_fecha_hora IS NOT NULL THEN
    v_hora_estimada := to_char(v_fecha_hora AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY "a las" HH24:MI "hs"');
  ELSE
    v_hora_estimada := 'no establecida';
  END IF;

  -- Referencia humana/externa visible para el chofer
  v_ref_visible := COALESCE(NULLIF(v_remito_ref, ''), NULLIF(v_num_remito, ''), 'Servicio asignado');
  IF v_ref_visible NOT ILIKE 'remito%' AND v_ref_visible != 'Servicio asignado' THEN
    v_ref_visible := 'Remito ' || v_ref_visible;
  END IF;

  -- Determinar código de plantilla dinámicamente según el contenido del mensaje
  v_template_code_resolved := COALESCE(p_template_code, 
    CASE 
      WHEN p_mensaje ILIKE '%fecha y hora de carga%' OR p_mensaje ILIKE '%horario de carga%' THEN 'REQ_CONFIRMACION_HORARIO'
      WHEN p_mensaje ILIKE '%pesaje de TARA%' OR p_mensaje ILIKE '%TARA (vacío)%' THEN 'REQ_PESAJE_TARA'
      WHEN p_mensaje ILIKE '%pesaje BRUTO%' OR p_mensaje ILIKE '%BRUTO (lleno)%' THEN 'REQ_PESAJE_BRUTO'
      WHEN p_mensaje ILIKE '%remito firmado%' THEN 'REQ_REMITO_FIRMADO'
      WHEN p_mensaje ILIKE '%papeles%' OR p_mensaje ILIKE '%documentación%' THEN 'REQ_CONFIRMACION_DOCS'
      ELSE 'REQ_SEGUIMIENTO_MISION'
    END
  );

  -- Definir la pregunta de confirmación incorporando la Referencia Humana del Remito
  IF v_template_code_resolved = 'REQ_CONFIRMACION_HORARIO' THEN
    v_pregunta := v_ref_visible || E'\n¿el horario probable de carga registrado es ' || v_hora_estimada || '? ¿Es correcto o si ha cambiado pasame la nueva fecha y hora por aquí.';
  ELSE
    v_pregunta := v_ref_visible || E'\n¿me confirmás si ya tenés en mano los papeles que te hizo llegar Arquímedes Carrizo (órdenes/documentación para poder ir a cargar, no el remito de salida del ingenio)?';
  END IF;

  -- 6. Configurar el timeout HTTP a 15 segundos
  PERFORM extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '15000');

  -- 7. Construir payload para n8n con variables separadas y remito_ref_externa
  v_payload := jsonb_build_object(
    'conversation_id', v_conversation_id,
    'conversation_key', v_clean_phone,
    'action', 'send_instruction',
    'message', p_mensaje,
    'nombre_chofer', v_nombre_chofer,
    'pregunta_confirmacion', v_pregunta,
    'metadata', jsonb_build_object(
      'remito_id', p_remito_id,
      'remito_ref_externa', COALESCE(v_remito_ref, v_num_remito),
      'template_code', v_template_code_resolved
    )
  );

  -- 8. Realizar el HTTP POST a n8n
  BEGIN
    SELECT * INTO v_response
    FROM extensions.http_post(
      'https://hzerdan.app.n8n.cloud/webhook/whatsapp-salida-web',
      v_payload::text,
      'application/json'
    );
    v_status := v_response.status;
  EXCEPTION WHEN OTHERS THEN
    v_status := 500;
  END;

  RETURN jsonb_build_object(
    'status', v_status,
    'conversation_id', v_conversation_id
  )::json;
END;
$function$;

-- 3. Reemplazo canónico de simular_monitoreo_remito
DROP FUNCTION IF EXISTS public.simular_monitoreo_remito(bigint, timestamp with time zone);

CREATE OR REPLACE FUNCTION public.simular_monitoreo_remito(
  p_remito_id bigint,
  p_simulate_now timestamp with time zone DEFAULT NULL::timestamp with time zone
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_rec RECORD;
  v_nombre TEXT;
  v_mensaje TEXT;
  v_intervalo_minutos INT;
  v_reintentos_max INT;
  v_tarea jsonb;
  v_tarea_id INT;
  v_tarea_desc TEXT;
  v_lugar_str TEXT;
  v_lugar_carga_str TEXT;
  v_lugar_descarga_str TEXT;
  v_deposito_carga_nombre TEXT;
  v_deposito_descarga_nombre TEXT;
  v_now TIMESTAMPTZ;
  v_hora_ar INT;
  v_ultimo_mensaje_at TIMESTAMPTZ;
  v_diff_minutos INT;
  v_alerta_enviada_reciente BOOLEAN;
  v_operador_activo_reciente BOOLEAN;
  v_debe_alertar BOOLEAN;
  v_motivo TEXT;
  v_ref_visible TEXT;
  v_tara_en_predio BOOLEAN := false;
  v_bruto_en_predio BOOLEAN := false;
BEGIN
  IF p_simulate_now IS NOT NULL THEN
    v_now := p_simulate_now;
  ELSE
    v_now := NOW();
  END IF;

  v_hora_ar := EXTRACT(HOUR FROM (v_now AT TIME ZONE 'America/Argentina/Buenos_Aires'))::int;

  SELECT r.id, r.mision_estado, r.fecha_probable_entrega, r.fecha_hora_estimada_carga, 
         c.nombre_completo, c.telefono, r.ultimo_mensaje_chofer_at, r.retry_count, r.estado_asignacion,
         r.deposito_carga_id, r.deposito_descarga_id, r.tara_pesaje_lugar_id, r.bruto_pesaje_lugar_id,
         r.tara_pesaje_momento, r.bruto_pesaje_momento,
         r.remito_ref_externa, r.metadata_extraida->>'remito' AS metadata_remito,
         r.protocolo_control,
         lp_t.deposito_id AS lp_t_dep_id, lp_b.deposito_id AS lp_b_dep_id,
         COALESCE(public.get_remito_setting_bool(r.id, 'omitir_notificaciones_chofer', false), false) AS omitir_notif,
         COALESCE(public.get_remito_setting_bool(r.id, 'omitir_recordatorios_carga', false), false) AS omitir_recordatorios,
         COALESCE(public.get_remito_setting_int(r.id, 'anticipacion_monitoreo_horas', 6), 6) AS anticipacion_horas
  INTO v_rec
  FROM public.remitos r
  JOIN public.choferes c ON r.chofer_id = c.id
  LEFT JOIN public.lugares_pesaje lp_t ON r.tara_pesaje_lugar_id = lp_t.id
  LEFT JOIN public.lugares_pesaje lp_b ON r.bruto_pesaje_lugar_id = lp_b.id
  WHERE r.id = p_remito_id;

  IF v_rec.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'No se encontró el remito o no tiene chofer asignado.');
  END IF;

  IF v_rec.mision_estado IS NULL OR v_rec.mision_estado = 'MISION_COMPLETADA' THEN
    RETURN jsonb_build_object('success', true, 'debe_alertar', false, 'motivo', 'La misión está completada o no está inicializada.');
  END IF;

  IF v_rec.estado_asignacion <> 'ASIGNADO' THEN
    RETURN jsonb_build_object('success', true, 'debe_alertar', false, 'motivo', 'El remito no está en estado ASIGNADO.');
  END IF;

  IF v_rec.omitir_notif OR v_rec.omitir_recordatorios THEN
    RETURN jsonb_build_object('success', true, 'debe_alertar', false, 'motivo', 'Las notificaciones o recordatorios están desactivados por política.');
  END IF;

  -- VENTANA DE SILENCIO NOCTURNO (22:00 a 07:00 hs Argentina) salvo carga inminente (< 2h)
  IF (v_hora_ar >= 22 OR v_hora_ar < 7)
     AND (
       v_rec.fecha_hora_estimada_carga IS NULL
       OR v_rec.fecha_hora_estimada_carga > (v_now + INTERVAL '2 hours')
       OR v_rec.mision_estado = 'ESPERANDO_PAPELES'
     ) THEN
    RETURN jsonb_build_object(
      'success', true,
      'debe_alertar', false,
      'motivo', format('Horario nocturno (%02s hs AR) sin carga inminente. Se pospone el recordatorio automático para no molestar al chofer.', v_hora_ar)
    );
  END IF;

  IF v_rec.tara_pesaje_momento = 'Después de descargar' THEN
    v_tara_en_predio := (v_rec.deposito_descarga_id IS NOT NULL AND v_rec.lp_t_dep_id = v_rec.deposito_descarga_id);
  ELSE
    v_tara_en_predio := (v_rec.deposito_carga_id IS NOT NULL AND v_rec.lp_t_dep_id = v_rec.deposito_carga_id);
  END IF;

  IF v_rec.bruto_pesaje_momento = 'Antes de descargar' THEN
    v_bruto_en_predio := (v_rec.deposito_descarga_id IS NOT NULL AND v_rec.lp_b_dep_id = v_rec.deposito_descarga_id);
  ELSE
    v_bruto_en_predio := (v_rec.deposito_carga_id IS NOT NULL AND v_rec.lp_b_dep_id = v_rec.deposito_carga_id);
  END IF;

  v_nombre := initcap(split_part(v_rec.nombre_completo, ' ', 1));

  v_ref_visible := COALESCE(NULLIF(v_rec.remito_ref_externa, ''), NULLIF(v_rec.metadata_remito, ''), 'Servicio asignado');
  IF v_ref_visible NOT ILIKE 'remito%' AND v_ref_visible != 'Servicio asignado' THEN
    v_ref_visible := 'Remito ' || v_ref_visible;
  END IF;

  IF v_rec.mision_estado IN ('PESAJE_TARA_ORIGEN', 'PESAJE_TARA_DESTINO') THEN
    SELECT TRIM(CONCAT_WS(' ', NULLIF(nombre, ''), NULLIF('(' || NULLIF(direccion, '') || ')', '()'))) || COALESCE(' (Ubicación: ' || google_maps_link || ')', '')
    INTO v_lugar_str
    FROM public.lugares_pesaje WHERE id = v_rec.tara_pesaje_lugar_id;
  ELSIF v_rec.mision_estado IN ('PESAJE_BRUTO_ORIGEN', 'PESAJE_BRUTO_DESTINO') THEN
    SELECT TRIM(CONCAT_WS(' ', NULLIF(nombre, ''), NULLIF('(' || NULLIF(direccion, '') || ')', '()'))) || COALESCE(' (Ubicación: ' || google_maps_link || ')', '')
    INTO v_lugar_str
    FROM public.lugares_pesaje WHERE id = v_rec.bruto_pesaje_lugar_id;
  END IF;
  
  SELECT nombre, TRIM(CONCAT_WS(' ', NULLIF(nombre, ''), NULLIF('(' || CONCAT_WS(', ', NULLIF(TRIM(CONCAT_WS(' ', calle, numero)), ''), NULLIF(TRIM(localidad), ''), NULLIF(TRIM(provincia), '')) || ')', '()'))) || COALESCE(' (Ubicación: ' || google_maps_link || ')', '')
  INTO v_deposito_carga_nombre, v_lugar_carga_str
  FROM public.depositos WHERE id = v_rec.deposito_carga_id;

  SELECT nombre, TRIM(CONCAT_WS(' ', NULLIF(nombre, ''), NULLIF('(' || CONCAT_WS(', ', NULLIF(TRIM(CONCAT_WS(' ', calle, numero)), ''), NULLIF(TRIM(localidad), ''), NULLIF(TRIM(provincia), '')) || ')', '()'))) || COALESCE(' (Ubicación: ' || google_maps_link || ')', '')
  INTO v_deposito_descarga_nombre, v_lugar_descarga_str
  FROM public.depositos WHERE id = v_rec.deposito_descarga_id;

  -- Si está en ESPERANDO_PAPELES, el chofer ya respondió y la carga está prevista para más de 2 horas adelante, no bombardear
  IF v_rec.fecha_hora_estimada_carga IS NOT NULL
     AND v_rec.mision_estado = 'ESPERANDO_PAPELES'
     AND v_now < (v_rec.fecha_hora_estimada_carga - INTERVAL '2 hours')
     AND EXISTS (
       SELECT 1 FROM public.conversation_messages cm
       WHERE cm.remito_id = p_remito_id
         AND cm.direction = 'in'
     ) THEN
    RETURN jsonb_build_object(
      'success', true,
      'debe_alertar', false,
      'motivo', format('El chofer ya respondió y la carga está prevista para %s. Se aguarda hasta 2 horas antes para volver a consultar por los papeles.', to_char(v_rec.fecha_hora_estimada_carga AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY HH24:MI'))
    );
  END IF;

  IF v_rec.fecha_hora_estimada_carga IS NOT NULL 
     AND v_now < (v_rec.fecha_hora_estimada_carga - INTERVAL '30 minutes')
     AND v_rec.mision_estado IN ('PESAJE_TARA_ORIGEN', 'DIRIGIÉNDOSE_A_LUGAR_DE_CARGA', 'EN_CARGA') THEN
    RETURN jsonb_build_object(
      'success', true, 
      'debe_alertar', false, 
      'motivo', format('La fecha/hora estimada de carga es futura (%s). No corresponde enviar recordatorios de carga antes de los 30 minutos previos al horario programado.', to_char(v_rec.fecha_hora_estimada_carga AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY HH24:MI'))
    );
  END IF;

  IF v_rec.fecha_probable_entrega IS NOT NULL 
     AND v_now < (v_rec.fecha_probable_entrega - INTERVAL '15 minutes')
     AND v_rec.mision_estado IN ('EN_TRANSITO', 'CONTROL_ENTREGA', 'PESAJE_TARA_DESTINO', 'PESAJE_BRUTO_DESTINO') THEN
    RETURN jsonb_build_object(
      'success', true, 
      'debe_alertar', false, 
      'motivo', format('La fecha/hora estimada de entrega en destino es futura (%s). El chofer se encuentra en viaje o descanso. No corresponde solicitar remito firmado antes del arribo.', to_char(v_rec.fecha_probable_entrega AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY HH24:MI'))
    );
  END IF;

  -- Determinar tarea pendiente activa
  v_tarea := public.get_current_task_for_mision_state(p_remito_id, v_rec.mision_estado);
  
  IF v_tarea IS NOT NULL THEN
    v_intervalo_minutos := COALESCE((v_tarea->>'minutos_gracia')::int, 30);
    v_reintentos_max := COALESCE((v_tarea->>'reintentos_max')::int, 2);
    v_tarea_desc := v_tarea->>'tarea';
    v_tarea_id := (v_tarea->>'id')::int;
    v_mensaje := v_tarea->>'mensaje_template';
    
    IF (v_mensaje IS NULL OR v_mensaje = '') AND v_tarea_id IS NOT NULL THEN
      SELECT mensaje_template INTO v_mensaje FROM public.catalogo_tareas_control WHERE id = v_tarea_id;
    END IF;

    IF v_tarea_id = 2 AND v_tara_en_predio THEN
      v_mensaje := 'Hola {chofer}, por favor recordá realizar el pesaje de TARA (vacío) en la balanza de ingreso de ' || COALESCE(v_deposito_carga_nombre, 'la planta') || ' antes de cargar e informarlo por este medio.';
    ELSIF v_tarea_id = 11 AND v_tara_en_predio THEN
      v_mensaje := 'Hola {chofer}, por favor avanzá a la dársena/playa de carga dentro de ' || COALESCE(v_deposito_carga_nombre, 'la planta') || ' y confirmame cuando estés listo para cargar.';
    ELSIF v_tarea_id = 10 AND v_bruto_en_predio THEN
      v_mensaje := 'Hola {chofer}, terminada la carga recordá pasar por la balanza de salida de ' || COALESCE(v_deposito_carga_nombre, 'la planta') || ' para el pesaje BRUTO (lleno).';
    END IF;

    IF v_mensaje IS NOT NULL AND v_mensaje <> '' THEN
      v_mensaje := replace(v_mensaje, '{chofer}', v_nombre);
      v_mensaje := replace(v_mensaje, '{ chofer }', v_nombre);
      v_mensaje := replace(v_mensaje, '{lugar}', COALESCE(v_lugar_str, 'la balanza asignada'));
      v_mensaje := replace(v_mensaje, '{ lugar }', COALESCE(v_lugar_str, 'la balanza asignada'));
      v_mensaje := replace(v_mensaje, '{Lugar de carga}', COALESCE(v_lugar_carga_str, 'el depósito de carga'));
      v_mensaje := replace(v_mensaje, '{Lugar de descarga}', COALESCE(v_lugar_descarga_str, 'el depósito de descarga'));
      v_mensaje := replace(v_mensaje, '{destino}', COALESCE(v_lugar_descarga_str, 'el depósito de descarga'));
      v_mensaje := replace(v_mensaje, '{ destino }', COALESCE(v_lugar_descarga_str, 'el depósito de descarga'));
      v_mensaje := replace(v_mensaje, '{fecha_hora_estimada_carga}', COALESCE(to_char(v_rec.fecha_hora_estimada_carga AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM/YYYY HH24:MI'), 'no establecida'));
      
      IF v_mensaje NOT ILIKE '%' || v_ref_visible || '%' AND v_mensaje ILIKE 'Hola %' THEN
        v_mensaje := replace(v_mensaje, 'Hola ' || v_nombre || ',', 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || ':');
      END IF;
    ELSE
      -- Fallback conversacional directo: verificar si Tarea 15 sigue pendiente
      IF (v_rec.mision_estado = 'ESPERANDO_PAPELES' OR v_tarea_id = 15) AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_rec.protocolo_control) elem
        WHERE (elem->>'id')::int = 15 AND elem->>'estado' IN ('COMPLETADO', 'REPORTADO_CHOFER')
      ) THEN
        v_mensaje := 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || E':\n¿me confirmás si ya tenés en mano los papeles que te hizo llegar Arquímedes Carrizo (órdenes/documentación para poder ir a cargar, no el remito de salida del ingenio)?';
      ELSE
        v_mensaje := 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || E':\n¿me confirmás cuando avances con ' || v_tarea_desc || '?';
      END IF;
    END IF;
  ELSE
    -- Si no hay tareas pendientes en estados de origen/carga, no alertar
    IF v_rec.mision_estado IN ('PESAJE_TARA_ORIGEN', 'DIRIGIÉNDOSE_A_LUGAR_DE_CARGA', 'EN_CARGA', 'PESAJE_BRUTO_ORIGEN') THEN
      RETURN jsonb_build_object(
        'success', true,
        'debe_alertar', false,
        'motivo', 'Todas las tareas del estado actual (' || v_rec.mision_estado || ') ya han sido completadas o no tienen pendientes.'
      );
    END IF;

    IF v_rec.mision_estado IN ('CONTROL_ENTREGA', 'PESAJE_TARA_DESTINO', 'PESAJE_BRUTO_DESTINO') THEN
      RETURN jsonb_build_object(
        'success', true,
        'debe_alertar', false,
        'motivo', 'El chofer ya arribó a destino (' || v_rec.mision_estado || ') y no posee tareas pendientes activas para alertar.'
      );
    END IF;

    IF v_rec.mision_estado = 'EN_TRANSITO' 
       AND v_rec.fecha_probable_entrega IS NOT NULL 
       AND v_now >= (v_rec.fecha_probable_entrega - INTERVAL '15 minutes') THEN
      v_intervalo_minutos := 15;
      v_reintentos_max := 2;
      v_mensaje := 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || E':\nsegún lo estimado estabas por llegar al depósito de destino ' || COALESCE(v_lugar_descarga_str, 'de descarga') || '. ¿Nos confirmás si ya llegaste o si tuviste alguna demora en el viaje?';
    ELSE
      v_intervalo_minutos := 60;
      v_reintentos_max := 2;
      
      -- Fallback para estados generales:
      IF (v_rec.mision_estado = 'ESPERANDO_PAPELES' OR v_rec.mision_estado = 'OPERACION_PENDIENTE') AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_rec.protocolo_control) elem
        WHERE (elem->>'id')::int = 15 AND elem->>'estado' IN ('COMPLETADO', 'REPORTADO_CHOFER')
      ) THEN
        v_mensaje := 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || E':\n¿me confirmás si ya tenés en mano los papeles que te hizo llegar Arquímedes Carrizo (órdenes/documentación para poder ir a cargar, no el remito de salida del ingenio)?';
      ELSIF v_rec.mision_estado = 'EN_TRANSITO' THEN
        v_mensaje := 'Hola ' || v_nombre || ', sobre ' || v_ref_visible || E':\n¿cómo va el viaje al depósito de destino ' || COALESCE(v_lugar_descarga_str, '') || '? ¿Mantenés la fecha probable de entrega del ' || COALESCE(to_char(v_rec.fecha_probable_entrega AT TIME ZONE 'America/Argentina/Buenos_Aires', 'DD/MM HH24:MI'), 'viaje') || '?';
      ELSE
        RETURN jsonb_build_object(
          'success', true,
          'debe_alertar', false,
          'motivo', 'No hay tareas pendientes para alertar en el estado actual (' || v_rec.mision_estado || ').'
        );
      END IF;
    END IF;
  END IF;

  -- CONTROL ANTI-BUCLE: Si los reintentos ya fueron agotados y superados, silenciar el cron
  IF COALESCE(v_rec.retry_count, 0) > v_reintentos_max THEN
    RETURN jsonb_build_object(
      'success', true,
      'debe_alertar', false,
      'motivo', format('Reintentos máximos ya agotados (%s > %s). En espera de intervención humana o del chofer.', v_rec.retry_count, v_reintentos_max)
    );
  END IF;

  v_ultimo_mensaje_at := COALESCE(v_rec.ultimo_mensaje_chofer_at, v_now - INTERVAL '10 days');
  v_diff_minutos := (EXTRACT(EPOCH FROM (v_now - v_ultimo_mensaje_at))::int) / 60;

  SELECT EXISTS (
    SELECT 1 
    FROM public.conversation_messages cm
    WHERE cm.remito_id = p_remito_id
      AND cm.is_system_requirement = true
      AND cm.created_at BETWEEN (v_now - (v_intervalo_minutos * interval '1 minute')) AND v_now
  ) INTO v_alerta_enviada_reciente;

  -- NO pisar una conversación donde un operador humano intervino recientemente
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_messages cm
    WHERE cm.remito_id = p_remito_id
      AND cm.sender_role IN ('operador', 'humano')
      AND cm.created_at BETWEEN (v_now - (v_intervalo_minutos * interval '1 minute')) AND v_now
  ) INTO v_operador_activo_reciente;

  IF v_diff_minutos < v_intervalo_minutos THEN
    v_debe_alertar := false;
    v_motivo := format('El chofer estuvo activo hace %s min (límite de inactividad de tarea: %s min).', v_diff_minutos, v_intervalo_minutos);
  ELSIF v_operador_activo_reciente THEN
    v_debe_alertar := false;
    v_motivo := format('Un operador humano intervino en los últimos %s min. Se pausa el recordatorio automático para no pisar la atención humana.', v_intervalo_minutos);
  ELSIF v_alerta_enviada_reciente THEN
    v_debe_alertar := false;
    v_motivo := format('El tiempo de silencio se cumplió (%s min > %s min), pero ya se envió un recordatorio del sistema recientemente.', v_diff_minutos, v_intervalo_minutos);
  ELSE
    v_debe_alertar := true;
    IF v_rec.retry_count >= v_reintentos_max THEN
      v_motivo := format('ALERTA CRÍTICA: El chofer superó el tiempo de inactividad (%s min > %s min) y excedió el máximo de %s reintentos. Se escalará a Telegram.', v_diff_minutos, v_intervalo_minutos, v_reintentos_max);
    ELSE
      v_motivo := format('El chofer superó el tiempo de inactividad de la tarea (%s min > %s min). Se enviará recordatorio (Reintento: %s/%s).', v_diff_minutos, v_intervalo_minutos, v_rec.retry_count + 1, v_reintentos_max);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'remito_id', p_remito_id,
    'mision_estado', v_rec.mision_estado,
    'nombre_chofer', v_nombre,
    'telefono_chofer', v_rec.telefono,
    'ultimo_contacto_at', v_ultimo_mensaje_at,
    'diferencia_minutos', v_diff_minutos,
    'intervalo_limite_minutos', v_intervalo_minutos,
    'reintentos_maximo', v_reintentos_max,
    'retry_count_actual', v_rec.retry_count,
    'alerta_enviada_reciente', v_alerta_enviada_reciente,
    'operador_activo_reciente', v_operador_activo_reciente,
    'debe_alertar', v_debe_alertar,
    'motivo', v_motivo,
    'mensaje_a_enviar', v_mensaje,
    'tarea_id', v_tarea_id,
    'balanza_tara_en_mismo_predio', v_tara_en_predio,
    'balanza_bruto_en_mismo_predio', v_bruto_en_predio
  );
END;
$function$;

-- 4. Reemplazo canónico de ejecutar_monitoreo_mision_remitos
DROP FUNCTION IF EXISTS public.ejecutar_monitoreo_mision_remitos();

CREATE OR REPLACE FUNCTION public.ejecutar_monitoreo_mision_remitos()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_rec RECORD;
  v_nombre TEXT;
  v_mensaje TEXT;
  v_intervalo_minutos INT;
  v_reintentos_max INT;
  v_tarea_id INT;
  v_tarea_desc TEXT;
  v_siguiente_tarea_desc TEXT;
  v_payload JSONB;
  v_mensaje_telegram TEXT;
  v_mensaje_desbloqueo TEXT;
  v_remito_ref TEXT;
  v_supervisor_id INT;
  v_trigger_message_id BIGINT;
  v_response extensions.http_response;
  v_debe_alertar BOOLEAN;
  v_hora_ar INT;
BEGIN
  PERFORM extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '10000');
  v_hora_ar := EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires'))::int;

  -- RESPONSABILIDAD 1: ACTIVACIÓN (para remitos en OPERACION_PENDIENTE)
  -- Respeta franja horaria diurna (07:00 a 22:00 AR) salvo carga inminente (< 2 horas)
  FOR v_rec IN 
    SELECT r.id, r.fecha_hora_estimada_carga, r.remito_ref_externa, c.nombre_completo, c.telefono,
           TRIM(dep_c.nombre) AS deposito_carga_nombre,
           TRIM(dep_d.nombre) AS deposito_descarga_nombre
    FROM public.remitos r
    JOIN public.choferes c ON r.chofer_id = c.id
    LEFT JOIN public.depositos dep_c ON r.deposito_carga_id = dep_c.id
    LEFT JOIN public.depositos dep_d ON r.deposito_descarga_id = dep_d.id
    LEFT JOIN public.conversations conv ON (conv.participant_id = c.id AND conv.channel = 'whatsapp')
    WHERE r.mision_estado = 'OPERACION_PENDIENTE'
      AND r.estado_asignacion = 'ASIGNADO'
      AND COALESCE(conv.estado_atencion, 'bot_activo') = 'bot_activo'
      AND c.telefono IS NOT NULL AND c.telefono <> ''
      AND r.fecha_hora_estimada_carga IS NOT NULL
      AND NOW() >= (r.fecha_hora_estimada_carga - INTERVAL '6 hours')
      AND (
        (v_hora_ar >= 7 AND v_hora_ar < 22)
        OR NOW() >= (r.fecha_hora_estimada_carga - INTERVAL '2 hours')
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.conversation_messages cm
        WHERE cm.conversation_id = conv.id
          AND cm.remito_id = r.id
          AND cm.created_at >= NOW() - INTERVAL '6 hours'
      )
  LOOP
    UPDATE public.remitos
    SET mision_estado = 'ESPERANDO_PAPELES',
        ultimo_mensaje_chofer_at = NOW(),
        retry_count = 0
    WHERE id = v_rec.id;

    v_nombre := initcap(split_part(v_rec.nombre_completo, ' ', 1));
    v_mensaje := 'Hola ' || v_nombre || E'\n🤖 Te comento que soy el Asistente Automático de Arquímedes Carrizo (AC), supervisado en todo momento por nuestro equipo de logística humana.\nSobre tu viaje'
      || CASE WHEN NULLIF(v_rec.deposito_descarga_nombre, '') IS NOT NULL THEN ' a ' || v_rec.deposito_descarga_nombre ELSE '' END
      || ': ¿me confirmás si ya tenés en mano los papeles que te hizo llegar Arquímedes Carrizo (órdenes/documentación para poder ingresar y cargar'
      || CASE WHEN NULLIF(v_rec.deposito_carga_nombre, '') IS NOT NULL THEN ' en ' || v_rec.deposito_carga_nombre ELSE '' END
      || ', no el remito de salida del ingenio)?';
    PERFORM public.notify_n8n_whatsapp_requirement(v_rec.id, v_mensaje, 'REQ_CONFIRMACION_DOCS');
  END LOOP;

  -- RESPONSABILIDAD 2: SEGUIMIENTO (para remitos activos ya iniciados)
  FOR v_rec IN 
    SELECT r.id, r.retry_count, r.remito_ref_externa, c.nombre_completo, r.protocolo_control,
           r.mision_estado, dep_c.nombre AS deposito_carga_nombre,
           COALESCE(conv.estado_atencion, 'bot_activo') AS estado_atencion,
           COALESCE((r.metadata_extraida->>'supervisor_id')::INT, (r.metadata_extraida->>'operador_id')::INT, 4) AS supervisor_id
    FROM public.remitos r
    JOIN public.choferes c ON r.chofer_id = c.id
    LEFT JOIN public.depositos dep_c ON r.deposito_carga_id = dep_c.id
    LEFT JOIN public.conversations conv ON (conv.participant_id = c.id AND conv.channel = 'whatsapp')
    WHERE r.mision_estado IS NOT NULL 
      AND r.mision_estado <> 'OPERACION_PENDIENTE'
      AND r.mision_estado <> 'MISION_COMPLETADA'
      AND r.estado_asignacion = 'ASIGNADO'
      AND COALESCE(conv.estado_atencion, 'bot_activo') = 'bot_activo'
      AND c.telefono IS NOT NULL AND c.telefono <> ''
      AND COALESCE(public.get_remito_setting_bool(r.id, 'omitir_notificaciones_chofer', false), false) = false
      AND COALESCE(public.get_remito_setting_bool(r.id, 'omitir_recordatorios_carga', false), false) = false
      AND (r.ultimo_mensaje_chofer_at IS NULL OR r.ultimo_mensaje_chofer_at < NOW() - INTERVAL '1 minute')
  LOOP
    SELECT (v_sim->>'debe_alertar')::boolean, 
           v_sim->>'mensaje_a_enviar', 
           (v_sim->>'reintentos_maximo')::int, 
           (v_sim->>'intervalo_limite_minutos')::int,
           (v_sim->>'tarea_id')::int
    INTO v_debe_alertar, v_mensaje, v_reintentos_max, v_intervalo_minutos, v_tarea_id
    FROM public.simular_monitoreo_remito(v_rec.id) AS v_sim;

    IF COALESCE(v_debe_alertar, false) = true AND v_mensaje IS NOT NULL AND v_mensaje <> '' THEN
      IF v_rec.retry_count >= v_reintentos_max THEN
        v_nombre := initcap(split_part(v_rec.nombre_completo, ' ', 1));
        v_remito_ref := COALESCE(v_rec.remito_ref_externa, 'Servicio asignado');
        IF v_remito_ref NOT ILIKE 'remito%' AND v_remito_ref != 'Servicio asignado' THEN
          v_remito_ref := 'Remito ' || v_remito_ref;
        END IF;

        v_supervisor_id := v_rec.supervisor_id;
        v_tarea_desc := NULL;
        v_siguiente_tarea_desc := NULL;

        IF v_tarea_id IS NOT NULL THEN
          SELECT elem->>'tarea' INTO v_tarea_desc
          FROM jsonb_array_elements(v_rec.protocolo_control) AS elem
          WHERE (elem->>'id')::int = v_tarea_id;

          SELECT elem->>'tarea' INTO v_siguiente_tarea_desc
          FROM jsonb_array_elements(v_rec.protocolo_control) AS elem
          WHERE (elem->>'orden_sugerido')::int > (
            SELECT COALESCE((e->>'orden_sugerido')::int, 0)
            FROM jsonb_array_elements(v_rec.protocolo_control) AS e
            WHERE (e->>'id')::int = v_tarea_id
          ) AND elem->>'estado' = 'PENDIENTE'
          ORDER BY (elem->>'orden_sugerido')::int ASC
          LIMIT 1;
        END IF;

        SELECT id INTO v_trigger_message_id
        FROM public.conversation_messages
        WHERE remito_id = v_rec.id
          AND is_system_requirement = true
        ORDER BY created_at DESC
        LIMIT 1;

        IF v_trigger_message_id IS NULL THEN
          SELECT id INTO v_trigger_message_id
          FROM public.conversation_messages
          WHERE remito_id = v_rec.id
          ORDER BY created_at DESC
          LIMIT 1;
        END IF;
        
        IF v_trigger_message_id IS NOT NULL THEN
          INSERT INTO public.alertas_escalamiento (
            personal_id,
            rol_notificado,
            trigger_message_id
          ) VALUES (
            v_supervisor_id,
            'operador',
            v_trigger_message_id
          );
        END IF;

        v_mensaje_telegram := '🚨 *ALERTA FINAL (Reintentos Agotados)*' || E'\n' ||
                              '*Remito:* #' || v_remito_ref || ' (ID: #' || v_rec.id::text || ')' || E'\n' ||
                              '*Chofer:* ' || v_rec.nombre_completo || E'\n\n' ||
                              'El chofer no ha respondido tras ' || v_reintentos_max || ' reintentos a la tarea: "' || COALESCE(v_tarea_desc, 'Tarea pendiente') || '". Se cierra la insistencia automática.' || E'\n\n' ||
                              '💬 *Requerimiento no respondido:*' || E'\n' ||
                              '\"' || v_mensaje || '\"' || E'\n\n' ||
                              '💬 *Abrir Chat en Dashboard:*' || E'\n' ||
                              '[Ver Dashboard](https://pagina-carrizo.vercel.app/?remito_id=' || v_rec.id::text || ')';

        v_payload := jsonb_build_object('mensaje', v_mensaje_telegram);
        BEGIN
          SELECT * INTO v_response
          FROM extensions.http_post(
            'https://hzerdan.app.n8n.cloud/webhook/notificaciones-telegram',
            v_payload::text,
            'application/json'
          );
        EXCEPTION WHEN OTHERS THEN
          NULL;
        END;

        -- CASO A: TAREA 15 (PAPELES)
        IF v_tarea_id IS NOT NULL AND v_tarea_id = 15 THEN
          UPDATE public.remitos
          SET retry_count = v_reintentos_max + 1,
              ultimo_mensaje_chofer_at = NOW()
          WHERE id = v_rec.id;

          v_mensaje_desbloqueo := 'Hola ' || v_nombre || ', sobre ' || v_remito_ref || ': no recibimos confirmación de que ya tengas los papeles que entrega Arquímedes Carrizo para ir a cargar. Nuestro equipo de logística ha sido notificado para asistirte.';
          PERFORM public.notify_n8n_whatsapp_requirement(v_rec.id, v_mensaje_desbloqueo, 'REQ_CONFIRMACION_DOCS');

        -- CASO B: ETAPA DE CARGA (NO OMITIR TAREAS FÍSICAS A CIEGAS POR TIEMPO)
        ELSIF v_rec.mision_estado IN ('PESAJE_TARA_ORIGEN', 'DIRIGIÉNDOSE_A_LUGAR_DE_CARGA', 'EN_CARGA', 'PESAJE_BRUTO_ORIGEN')
           OR (v_tarea_id IS NOT NULL AND v_tarea_id IN (2, 11, 3, 4, 5, 6, 7, 8, 9, 10)) THEN
          UPDATE public.remitos
          SET retry_count = v_reintentos_max + 1,
              ultimo_mensaje_chofer_at = NOW()
          WHERE id = v_rec.id;

          v_mensaje_desbloqueo := 'Hola ' || v_nombre || ', sobre ' || v_remito_ref || ': la última noticia tuya es que estabas esperando para cargar en ' || COALESCE(v_rec.deposito_carga_nombre, 'planta') || '. ¿Podrías confirmarnos por favor en qué etapa estás o si ya te llamaron para entrar?';
          PERFORM public.notify_n8n_whatsapp_requirement(v_rec.id, v_mensaje_desbloqueo);

        -- CASO C: OTRAS ETAPAS (TRANSITO / DESTINO)
        ELSIF v_tarea_id IS NOT NULL THEN
          UPDATE public.remitos
          SET retry_count = 0,
              ultimo_mensaje_chofer_at = NOW(),
              protocolo_control = COALESCE((
                SELECT jsonb_agg(
                  CASE 
                    WHEN (elem->>'id')::int = v_tarea_id AND elem->>'estado' = 'PENDIENTE' THEN 
                      elem || jsonb_build_object('estado', 'OMITIDO_POR_INACTIVIDAD', 'chofer_reporto_at', NOW()::text)
                    ELSE elem
                  END
                )
                FROM jsonb_array_elements(protocolo_control) AS elem
              ), protocolo_control)
          WHERE id = v_rec.id;

          IF v_tarea_desc IS NOT NULL AND v_siguiente_tarea_desc IS NOT NULL THEN
            v_mensaje_desbloqueo := 'Hola ' || v_nombre || ', sobre ' || v_remito_ref || ': veo que no has realizado la tarea "' || v_tarea_desc || '". Por favor confírmanos si podés continuar con ' || v_siguiente_tarea_desc || '.';
          ELSIF v_tarea_desc IS NOT NULL THEN
            v_mensaje_desbloqueo := 'Hola ' || v_nombre || ', sobre ' || v_remito_ref || ': veo que no has realizado la tarea "' || v_tarea_desc || '". Por favor confírmanos tu estado actual o si podés avanzar con el siguiente paso de tu hoja de ruta.';
          ELSE
            v_mensaje_desbloqueo := 'Hola ' || v_nombre || ', sobre ' || v_remito_ref || ': para no demorar tu viaje, omitimos el reporte pendiente. Por favor confírmanos tu estado actual o si podés avanzar con el siguiente paso de tu hoja de ruta.';
          END IF;

          PERFORM public.notify_n8n_whatsapp_requirement(v_rec.id, v_mensaje_desbloqueo);
        ELSE
          UPDATE public.remitos
          SET retry_count = v_reintentos_max + 1,
              ultimo_mensaje_chofer_at = NOW()
          WHERE id = v_rec.id;
        END IF;
      ELSE
        UPDATE public.remitos
        SET retry_count = retry_count + 1,
            ultimo_mensaje_chofer_at = NOW()
        WHERE id = v_rec.id;

        PERFORM public.notify_n8n_whatsapp_requirement(v_rec.id, v_mensaje);
      END IF;
    END IF;
  END LOOP;
END;
$function$;

-- 5. Reemplazo canónico de procesar_media_buffer_y_generar_pregunta (manejo inteligente de ticket de balanza)
DROP FUNCTION IF EXISTS public.procesar_media_buffer_y_generar_pregunta(bigint, text);

CREATE OR REPLACE FUNCTION public.procesar_media_buffer_y_generar_pregunta(
  p_conversation_id bigint,
  p_consolidated_desc text
)
 RETURNS TABLE(
  out_text text,
  out_is_requirement boolean,
  out_waid text,
  out_profile_name text,
  out_conversation_id bigint
)
 LANGUAGE plpgsql
AS $function$
DECLARE
  v_remito_id BIGINT;
  v_mision_estado TEXT;
  v_protocolo JSONB;
  v_pending_tasks JSONB := '[]'::jsonb;
  v_task RECORD;
  v_option INT := 0;
  v_question TEXT;
  v_media_urls JSONB := '[]'::jsonb;
  v_buffer RECORD;
  v_waid TEXT;
  v_profile_name TEXT;
  v_es_ticket_balanza BOOLEAN := false;
  v_tara_pendiente BOOLEAN := false;
  v_bruto_pendiente BOOLEAN := false;
  v_tara_reportada BOOLEAN := false;
  v_desc_limpia TEXT;
BEGIN
  -- 1. Obtener el remito actual y el waid de la conversación
  SELECT r.id, r.mision_estado, c.conversation_key
  INTO v_remito_id, v_mision_estado, v_waid
  FROM public.conversations c
  LEFT JOIN public.remitos r ON c.remito_actual_id = r.id
  WHERE c.id = p_conversation_id;

  -- 2. Obtener el nombre del chofer
  SELECT c.nombre_completo INTO v_profile_name
  FROM public.choferes c
  WHERE c.id = (SELECT participant_id FROM public.conversations WHERE id = p_conversation_id);

  -- 3. Recopilar URLs de fotos en el buffer no procesado
  FOR v_buffer IN 
    SELECT mb.storage_path 
    FROM public.media_buffer mb
    WHERE mb.conversation_id = p_conversation_id AND mb.processed = false
    ORDER BY mb.id ASC
  LOOP
    v_media_urls := jsonb_insert(
      v_media_urls,
      '{-1}',
      to_jsonb('https://inatvoknxfzcobnmrjpk.supabase.co/storage/v1/object/public/evidencias/' || v_buffer.storage_path)
    );
  END LOOP;

  -- 4. Marcar buffer como procesado
  UPDATE public.media_buffer 
  SET processed = true 
  WHERE conversation_id = p_conversation_id AND processed = false;

  -- Si no hay remito, no podemos buscar checklist
  IF v_remito_id IS NULL THEN
    RETURN QUERY SELECT p_consolidated_desc, false, v_waid, v_profile_name, p_conversation_id;
    RETURN;
  END IF;

  -- 5. Obtener protocolo del remito
  SELECT protocolo_control INTO v_protocolo
  FROM public.remitos
  WHERE id = v_remito_id;

  IF v_protocolo IS NULL OR jsonb_array_length(v_protocolo) = 0 THEN
    RETURN QUERY SELECT p_consolidated_desc, false, v_waid, v_profile_name, p_conversation_id;
    RETURN;
  END IF;

  -- 5.5 Detectar si la foto es un ticket / vale de balanza para NO enviar el menú 1..7 de fotos de carga
  v_es_ticket_balanza := (
    p_consolidated_desc ~* '\[TICKET_BALANZA\]'
    OR p_consolidated_desc ~* '(ticket|vale|comprobante|boleta).*(peso|pesaje|pesada|balanza)'
    OR p_consolidated_desc ~* 'pesaje de (tara|bruto)'
  );

  IF v_es_ticket_balanza THEN
    SELECT
      EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_protocolo) e
        WHERE e->>'tipo_tarea' = 'PESAJE_TARA'
          AND e->>'estado' IN ('PENDIENTE', 'RECHAZADO', 'OMITIDO_POR_AVANCE', 'OMITIDO_POR_INACTIVIDAD')
      ),
      EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_protocolo) e
        WHERE e->>'tipo_tarea' = 'PESAJE_TARA'
          AND e->>'estado' IN ('REPORTADO_CHOFER', 'COMPLETADO')
      ),
      EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_protocolo) e
        WHERE e->>'tipo_tarea' = 'PESAJE_BRUTO'
          AND e->>'estado' IN ('PENDIENTE', 'RECHAZADO', 'OMITIDO_POR_AVANCE', 'OMITIDO_POR_INACTIVIDAD')
      )
    INTO v_tara_pendiente, v_tara_reportada, v_bruto_pendiente;

    IF v_tara_pendiente OR v_bruto_pendiente THEN
      v_desc_limpia := TRIM(regexp_replace(p_consolidated_desc, '\[TICKET_BALANZA\]\s*', '', 'gi'));

      IF v_tara_pendiente AND NOT v_tara_reportada AND v_mision_estado IN ('ESPERANDO_PAPELES', 'PESAJE_TARA_ORIGEN', 'DIRIGIÉNDOSE_A_LUGAR_DE_CARGA') THEN
        v_question := v_desc_limpia || E'\n\n¿Me confirmás si este ticket corresponde al pesaje de TARA (camión vacío) y si el peso en kilos leído es correcto? (Si algún dato no se ve bien, pasame el valor en kilos por acá).';
      ELSIF v_tara_reportada AND v_bruto_pendiente THEN
        v_question := v_desc_limpia || E'\n\n¿Me confirmás si este ticket corresponde al pesaje de BRUTO (camión cargado) y si el peso en kilos leído es correcto? (Si algún dato no se ve bien, pasame el valor en kilos por acá).';
      ELSE
        v_question := v_desc_limpia || E'\n\nPara registrarlo bien, ¿me confirmás si corresponde al pesaje de TARA (vacío) o BRUTO (cargado) y el valor en kilos?';
      END IF;

      -- Retornamos is_requirement = false para que el nodo "Graba Respuesta Consolidada" lo guarde como respuesta normal del sistema
      -- sin abrir un requerimiento bloqueante REQ_VINCULAR_FOTO de fotos de carga.
      RETURN QUERY SELECT v_question, false, v_waid, v_profile_name, p_conversation_id;
      RETURN;
    END IF;
  END IF;

  -- 6. Buscar tareas que requieren foto y están pendientes, rechazadas u omitidas por inactividad (para permitir vinculación tardía)
  v_question := p_consolidated_desc || E'\n\n¿A qué tarea del protocolo corresponde esta foto?';
  
  FOR v_task IN 
    SELECT (elem->>'id')::INT AS id,
           elem->>'tarea' AS tarea
    FROM jsonb_array_elements(v_protocolo) AS elem
    WHERE (elem->>'requiere_foto')::BOOLEAN = true
      AND elem->>'estado' IN ('PENDIENTE', 'RECHAZADO', 'OMITIDO_POR_INACTIVIDAD')
    ORDER BY (elem->>'orden_sugerido')::INT ASC, (elem->>'id')::INT ASC
  LOOP
    v_option := v_option + 1;
    v_pending_tasks := jsonb_insert(
      v_pending_tasks,
      '{-1}',
      jsonb_build_object('option', v_option, 'task_id', v_task.id)
    );
    v_question := v_question || E'\n' || v_option || E'️⃣ ' || v_task.tarea;
  END LOOP;

  -- 7. Si no hay tareas pendientes que requieran foto, retornar solo la descripción consolidada
  IF v_option = 0 THEN
    RETURN QUERY SELECT p_consolidated_desc, false, v_waid, v_profile_name, p_conversation_id;
    RETURN;
  END IF;

  -- Completar el texto de la pregunta
  v_question := v_question || E'\n0️⃣ Ninguna de las anteriores / Foto general' || E'\n\nResponde con el o los números separados por coma (ej. 1 o 1,2).';

  -- 8. Insertar el mensaje de requerimiento en conversation_messages
  INSERT INTO public.conversation_messages (
    conversation_id,
    direction,
    sender_role,
    message_type,
    body_text,
    provider,
    remito_id,
    is_system_requirement,
    template_code,
    requirement_status,
    raw_payload
  ) VALUES (
    p_conversation_id,
    'out',
    'sistema',
    'text',
    v_question,
    'whatsapp',
    v_remito_id,
    true,
    'REQ_VINCULAR_FOTO',
    'PENDIENTE',
    jsonb_build_object(
      'pending_tasks', v_pending_tasks,
      'media_urls', v_media_urls
    )
  );

  RETURN QUERY SELECT v_question, true, v_waid, v_profile_name, p_conversation_id;
END;
$function$;
