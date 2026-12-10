-- ============================================================================
-- Migración:
--   1. Habilitar extensión pg_net para despacho HTTP asíncrono post-COMMIT.
--   2. Agregar trigger en public.choferes (AFTER UPDATE OF telefono) para
--      crear/sincronizar la conversación WhatsApp apenas se carga el celular
--      de un chofer con remito activo asignado.
--   3. Migrar notify_n8n_whatsapp_requirement a net.http_post (pg_net) para
--      garantizar que n8n reciba el webhook estrictamente después del COMMIT
--      y nunca vuelva a fallar por FK en conversation_messages.
-- ============================================================================

-- 1. Habilitar pg_net
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- 2. Trigger en public.choferes al cargar o modificar teléfono
DROP TRIGGER IF EXISTS trg_sync_chofer_phone_to_conversation ON public.choferes;
DROP FUNCTION IF EXISTS public.trg_fn_sync_chofer_phone_to_conversation();

CREATE OR REPLACE FUNCTION public.trg_fn_sync_chofer_phone_to_conversation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_clean_phone TEXT;
  v_active_remito_id BIGINT;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.telefono IS NOT DISTINCT FROM NEW.telefono THEN
    RETURN NEW;
  END IF;

  v_clean_phone := regexp_replace(COALESCE(NEW.telefono, ''), '\D', '', 'g');
  IF v_clean_phone IS NULL OR v_clean_phone = '' THEN
    RETURN NEW;
  END IF;

  -- Buscar el remito activo más reciente asignado a este chofer
  SELECT r.id INTO v_active_remito_id
  FROM public.remitos r
  WHERE r.chofer_id = NEW.id
    AND r.estado_asignacion = 'ASIGNADO'
    AND COALESCE(r.mision_estado, '') <> 'MISION_COMPLETADA'
  ORDER BY r.id DESC
  LIMIT 1;

  -- Si el chofer tiene un remito activo, crear o sincronizar la conversación de inmediato
  IF v_active_remito_id IS NOT NULL THEN
    INSERT INTO public.conversations (
      conversation_key,
      participant_id,
      participant_role,
      remito_actual_id,
      estado_atencion,
      channel
    ) VALUES (
      v_clean_phone,
      NEW.id,
      'chofer',
      v_active_remito_id,
      'bot_activo',
      'whatsapp'
    )
    ON CONFLICT (channel, conversation_key)
    DO UPDATE SET
      participant_id = EXCLUDED.participant_id,
      participant_role = 'chofer',
      remito_actual_id = COALESCE(EXCLUDED.remito_actual_id, public.conversations.remito_actual_id);
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_sync_chofer_phone_to_conversation
AFTER UPDATE OF telefono ON public.choferes
FOR EACH ROW
EXECUTE FUNCTION public.trg_fn_sync_chofer_phone_to_conversation();

-- 3. Actualizar notify_n8n_whatsapp_requirement para usar net.http_post (pg_net)
DROP FUNCTION IF EXISTS public.notify_n8n_whatsapp_requirement(bigint, text);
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
  v_request_id BIGINT;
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

  -- 4. Si no existe, crear la conversación de forma idempotente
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
    ON CONFLICT (channel, conversation_key)
    DO UPDATE SET
      participant_id = EXCLUDED.participant_id,
      remito_actual_id = EXCLUDED.remito_actual_id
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

  -- 6. Construir payload para n8n con variables separadas y remito_ref_externa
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

  -- 7. Encolar el HTTP POST asíncrono vía pg_net (se envía estrictamente DESPUÉS del COMMIT)
  BEGIN
    SELECT net.http_post(
      url := 'https://hzerdan.app.n8n.cloud/webhook/whatsapp-salida-web',
      body := v_payload,
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 15000
    ) INTO v_request_id;
    v_status := 202;
  EXCEPTION WHEN OTHERS THEN
    v_status := 500;
    v_request_id := NULL;
  END;

  RETURN jsonb_build_object(
    'status', v_status,
    'request_id', v_request_id,
    'conversation_id', v_conversation_id
  )::json;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.notify_n8n_whatsapp_requirement(bigint, text, text) TO anon, authenticated, service_role;
