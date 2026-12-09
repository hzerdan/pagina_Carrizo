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
  v_carga_inminente BOOLEAN := false;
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

  -- VENTANA DE SILENCIO NOCTURNO (22:00 a 07:00 hs Argentina) salvo carga inminente en curso/próxima ([-1h, +2h])
  v_carga_inminente := (
    v_rec.fecha_hora_estimada_carga IS NOT NULL
    AND v_rec.mision_estado IN ('PESAJE_TARA_ORIGEN', 'DIRIGIÉNDOSE_A_LUGAR_DE_CARGA', 'EN_CARGA', 'PESAJE_BRUTO_ORIGEN')
    AND v_rec.fecha_hora_estimada_carga BETWEEN (v_now - INTERVAL '1 hour') AND (v_now + INTERVAL '2 hours')
  );

  IF (v_hora_ar >= 22 OR v_hora_ar < 7) AND NOT v_carga_inminente THEN
    RETURN jsonb_build_object(
      'success', true,
      'debe_alertar', false,
      'motivo', format('Horario nocturno (%s:00 hs AR) sin carga inminente. Se pospone el recordatorio automático para no molestar al chofer.', lpad(v_hora_ar::text, 2, '0'))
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
