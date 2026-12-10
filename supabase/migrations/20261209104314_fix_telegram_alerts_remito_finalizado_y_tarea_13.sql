-- ============================================================================
-- Migración: Evitar alertas Telegram en remitos FINALIZADOS y evitar
--            auto-omisión/auto-finalización de Tarea #13 (remito firmado)
-- ============================================================================

-- 1. verificar_inactividad_requerimientos()
--    - Expira en silencio requerimientos PENDIENTE de remitos ya FINALIZADOS / MISION_COMPLETADA
--    - Solo dispara alertas a Telegram para remitos activos
DROP FUNCTION IF EXISTS public.verificar_inactividad_requerimientos();

CREATE OR REPLACE FUNCTION public.verificar_inactividad_requerimientos()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_rec RECORD;
  v_nombre_chofer TEXT;
  v_supervisor_id INT;
  v_remito_ref TEXT;
  v_mensaje_telegram TEXT;
  v_payload JSONB;
  v_response extensions.http_response;
BEGIN
  -- Configurar el timeout HTTP a 10 segundos para evitar colgar la base de datos
  PERFORM extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '10000');

  -- 1. Expirar en silencio cualquier requerimiento pendiente de remitos ya finalizados o completados
  UPDATE public.conversation_messages cm
  SET requirement_status = 'EXPIRADO'
  FROM public.remitos r
  WHERE cm.remito_id = r.id
    AND cm.is_system_requirement = true
    AND cm.requirement_status = 'PENDIENTE'
    AND (
      r.estado_asignacion = 'FINALIZADO'
      OR r.mision_estado = 'MISION_COMPLETADA'
    );

  -- 2. Buscar requerimientos pendientes con más de 30 minutos de inactividad solo en remitos activos
  FOR v_rec IN
    SELECT
      cm.id AS message_id,
      cm.conversation_id,
      cm.remito_id,
      cm.body_text,
      cm.created_at,
      cm.template_code
    FROM public.conversation_messages cm
    LEFT JOIN public.remitos r ON r.id = cm.remito_id
    WHERE cm.is_system_requirement = true
      AND cm.requirement_status = 'PENDIENTE'
      AND cm.created_at < (now() - interval '30 minutes')
      AND (
        r.id IS NULL
        OR (
          COALESCE(r.estado_asignacion, '') <> 'FINALIZADO'
          AND COALESCE(r.mision_estado, '') <> 'MISION_COMPLETADA'
        )
      )
  LOOP
    -- Obtener datos del chofer, supervisor y número de remito externo
    SELECT
      COALESCE(r.metadata_extraida->>'nombre_chofer', 'Desconocido') AS nombre_chofer,
      COALESCE((r.metadata_extraida->>'supervisor_id')::INT, (r.metadata_extraida->>'operador_id')::INT, 4) AS supervisor_id,
      COALESCE(r.remito_ref_externa, 'Sin Nro') AS remito_ref
    INTO v_nombre_chofer, v_supervisor_id, v_remito_ref
    FROM public.remitos r
    WHERE r.id = v_rec.remito_id;

    -- Si no se encuentra el remito, usar valores por defecto
    IF v_nombre_chofer IS NULL THEN
      v_nombre_chofer := 'Desconocido';
      v_supervisor_id := 4;
      v_remito_ref := 'Sin Nro';
    END IF;

    -- Actualizar el estado del requerimiento a 'EXPIRADO'
    UPDATE public.conversation_messages
    SET requirement_status = 'EXPIRADO'
    WHERE id = v_rec.message_id;

    -- Registrar la alerta en alertas_escalamiento
    INSERT INTO public.alertas_escalamiento (
      trigger_message_id,
      personal_id,
      rol_notificado
    ) VALUES (
      v_rec.message_id,
      v_supervisor_id,
      'operador'
    );

    -- Construir el mensaje para Telegram
    v_mensaje_telegram := '⚠️ *Alerta de Inactividad (Sin Respuesta)*' || E'\n' ||
                          '*Remito:* #' || v_remito_ref || ' (ID: #' || COALESCE(v_rec.remito_id::text, 'Sin ID') || ')' || E'\n' ||
                          '*Chofer:* ' || v_nombre_chofer || E'\n\n' ||
                          'El chofer no ha respondido al requerimiento del bot hace más de 30 minutos.' || E'\n\n' ||
                          '💬 *Requerimiento enviado:*' || E'\n' ||
                          '"' || COALESCE(v_rec.body_text, '') || '"' || E'\n\n' ||
                          '💬 *Responder en la Web:*' || E'\n' ||
                          '[Abrir Chat en Dashboard](https://pagina-carrizo.vercel.app/?remito_id=' || COALESCE(v_rec.remito_id::text, '') || ')';

    -- Enviar el HTTP POST a n8n
    v_payload := jsonb_build_object(
      'mensaje', v_mensaje_telegram
    );

    BEGIN
      SELECT * INTO v_response
      FROM extensions.http_post(
        'https://hzerdan.app.n8n.cloud/webhook/notificaciones-telegram',
        v_payload::text,
        'application/json'
      );
    EXCEPTION WHEN OTHERS THEN
      -- Silenciar errores HTTP para no interrumpir el bucle de procesamiento
      NULL;
    END;

  END LOOP;
END;
$function$;


-- 2. trg_fn_remito_mision_completada_sync()
--    - Al finalizar un remito (manual o automáticamente), cierra cualquier
--      requerimiento de WhatsApp que haya quedado en PENDIENTE para ese remito
DROP TRIGGER IF EXISTS trg_remito_mision_completada ON public.remitos;
DROP FUNCTION IF EXISTS public.trg_fn_remito_mision_completada_sync();

CREATE OR REPLACE FUNCTION public.trg_fn_remito_mision_completada_sync()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Evitar ejecución recursiva si ya estamos dentro de un trigger
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Solo actuar si efectivamente la misión pasó a MISION_COMPLETADA o el remito a FINALIZADO
  IF (NEW.mision_estado = 'MISION_COMPLETADA' OR NEW.estado_asignacion = 'FINALIZADO') THEN
    IF NEW.estado_asignacion <> 'FINALIZADO' THEN
      UPDATE public.remitos
      SET estado_asignacion = 'FINALIZADO'
      WHERE id = NEW.id AND estado_asignacion <> 'FINALIZADO';
    END IF;

    -- Expirar silenciosamente cualquier requerimiento de WhatsApp pendiente para este remito
    -- para que no dispare alertas tardías en Telegram tras el cierre de la operación
    UPDATE public.conversation_messages
    SET requirement_status = 'EXPIRADO'
    WHERE remito_id = NEW.id
      AND is_system_requirement = true
      AND requirement_status = 'PENDIENTE';

    -- Si es un flete corto que finalizó y tiene remito padre asociado:
    -- Transferir automáticamente la conversación activa del chofer al remito padre
    IF NEW.es_flete_corto IS TRUE AND NEW.parent_remito_id IS NOT NULL AND NEW.chofer_id IS NOT NULL THEN
      UPDATE public.conversations
      SET remito_actual_id = NEW.parent_remito_id,
          estado_atencion = 'bot_activo',
          last_activity_at = NOW()
      WHERE (participant_id = NEW.chofer_id OR remito_actual_id = NEW.id)
        AND channel = 'whatsapp';
    END IF;

    -- Sincronizar pedidos asociados
    PERFORM public.fn_finalizar_pedidos_de_remito(NEW.id);

    -- Evaluar y asentar la calificación del chofer y transportista en tiempo real
    PERFORM public.reevaluar_calificaciones(NEW.id);
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_remito_mision_completada
  AFTER UPDATE ON public.remitos
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_remito_mision_completada_sync();


-- 3. ejecutar_monitoreo_mision_remitos()
--    - No auto-omita ni auto-finaliza la Tarea #13 (Enviar foto del remito firmado) / CONTROL_ENTREGA
--      al agotar reintentos: la deja en PENDIENTE, frena las insistencias (retry_count = max + 1)
--      y no envía un requerimiento extra de "siguiente paso".
--    - Deduplica la lectura de public.conversations por chofer (LEFT JOIN LATERAL ... LIMIT 1)
--      para evitar evaluaciones duplicadas cuando un chofer cambió de teléfono.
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
    LEFT JOIN LATERAL (
      SELECT conv_inner.id, conv_inner.estado_atencion
      FROM public.conversations conv_inner
      WHERE conv_inner.participant_id = c.id
        AND conv_inner.channel = 'whatsapp'
      ORDER BY
        (conv_inner.conversation_key = regexp_replace(c.telefono, '\D', '', 'g')) DESC,
        conv_inner.last_activity_at DESC NULLS LAST,
        conv_inner.id DESC
      LIMIT 1
    ) conv ON true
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
    LEFT JOIN LATERAL (
      SELECT conv_inner.id, conv_inner.estado_atencion
      FROM public.conversations conv_inner
      WHERE conv_inner.participant_id = c.id
        AND conv_inner.channel = 'whatsapp'
      ORDER BY
        (conv_inner.conversation_key = regexp_replace(c.telefono, '\D', '', 'g')) DESC,
        conv_inner.last_activity_at DESC NULLS LAST,
        conv_inner.id DESC
      LIMIT 1
    ) conv ON true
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
                              '"' || v_mensaje || '"' || E'\n\n' ||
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

        -- CASO B2: CONTROL DE ENTREGA / REMITO FIRMADO (TAREA 13)
        -- No auto-omitir ni auto-finalizar el remito por silencio del chofer:
        -- queda en PENDIENTE esperando la foto del chofer o cierre manual del operador.
        -- Se silencia el cron (retry_count = max + 1) y NO se envía requerimiento extra de "siguiente paso".
        ELSIF v_rec.mision_estado = 'CONTROL_ENTREGA'
           OR (v_tarea_id IS NOT NULL AND v_tarea_id = 13) THEN
          UPDATE public.remitos
          SET retry_count = v_reintentos_max + 1,
              ultimo_mensaje_chofer_at = NOW()
          WHERE id = v_rec.id;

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
