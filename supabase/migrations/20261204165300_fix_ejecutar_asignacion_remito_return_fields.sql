-- Migración: Restaurar campos faltantes en el JSON de retorno de ejecutar_asignacion_remito
-- Contexto: El workflow tool_Asignar_remito_v3 (nodo "Prepara HTML Asignación") lee
--           identificador_nuevo, cantidad_asignada y nuevo_estado_code.
--           Se agregan al retorno manteniendo los campos existentes por retrocompatibilidad.

DROP FUNCTION IF EXISTS public.ejecutar_asignacion_remito(bigint, text, bigint, numeric);

CREATE OR REPLACE FUNCTION public.ejecutar_asignacion_remito(
    p_remito_id bigint,
    p_origen_type text,
    p_origen_instance_id bigint,
    p_cantidad_asignada numeric
)
RETURNS jsonb
LANGUAGE plpgsql
AS $function$
DECLARE
    v_remito_data RECORD;
    v_saldo_actual NUMERIC;
    v_nueva_instancia_id BIGINT;
    v_nuevo_estado_id INT;
    v_nuevo_estado_code TEXT;
    v_identificador_nuevo TEXT;
    v_parent_data JSONB;
    v_pedido_id_raiz INT;
    v_oc_id_raiz INT;
    v_identificador_padre TEXT;
    v_tipo_mercado TEXT;
    v_saldo_final_madre NUMERIC;
    v_origen_state_code TEXT := NULL;
    v_es_origen_reembolse BOOLEAN := false;
    v_total_ya_asignado NUMERIC := 0;
    v_nuevo_estado_remito TEXT;
    v_short_remito RECORD;
BEGIN
    SELECT * INTO v_remito_data FROM public.remitos WHERE id = p_remito_id;
    IF v_remito_data.id IS NULL THEN 
        RETURN jsonb_build_object('status', 'ERROR', 'message', 'Remito no encontrado.'); 
    END IF;

    -- Validar si el remito ya fue completado en su totalidad
    SELECT COALESCE(SUM(cantidad), 0) INTO v_total_ya_asignado 
    FROM public.remito_items 
    WHERE remito_id = p_remito_id;

    IF v_total_ya_asignado >= v_remito_data.cantidad_total THEN 
        RETURN jsonb_build_object('status', 'ERROR', 'message', 'El remito ya fue asignado en su totalidad.'); 
    END IF;

    IF p_origen_type = 'PEDIDO' THEN
        SELECT pi.saldo_pendiente, pi.current_data, pi.pedido_id, pi.identificador_compuesto, p.tipo_mercado, sd.state_code
        INTO v_saldo_actual, v_parent_data, v_pedido_id_raiz, v_identificador_padre, v_tipo_mercado, v_origen_state_code
        FROM pedido_instancias pi 
        JOIN pedidos p ON pi.pedido_id = p.id 
        LEFT JOIN state_definitions sd ON pi.current_state_id = sd.id
        WHERE pi.id = p_origen_instance_id;

        IF v_origen_state_code = '5.5' THEN
            v_nuevo_estado_code := '5.1';
            v_es_origen_reembolse := true;
        ELSIF v_tipo_mercado = 'MI' THEN 
            v_nuevo_estado_code := '3.2'; 
        ELSE 
            v_nuevo_estado_code := '3.1.5'; 
        END IF;

        SELECT id INTO v_nuevo_estado_id FROM state_definitions WHERE (fsm_id=1 OR fsm_id=2) AND state_code=v_nuevo_estado_code LIMIT 1;

    ELSIF p_origen_type = 'OC' THEN
        SELECT oi.cantidad_disponible, oi.current_data, oi.oc_id, oi.identificador_compuesto, oc.tipo_operatoria
        INTO v_saldo_actual, v_parent_data, v_oc_id_raiz, v_identificador_padre, v_tipo_mercado
        FROM oc_instancias oi JOIN ordenes_compra oc ON oi.oc_id = oc.id WHERE oi.id = p_origen_instance_id;
        v_nuevo_estado_code := '2.6';

        SELECT id INTO v_nuevo_estado_id FROM state_definitions WHERE (fsm_id=1 OR fsm_id=2) AND state_code=v_nuevo_estado_code LIMIT 1;

    ELSIF p_origen_type = 'FLETE_CORTO' THEN
        SELECT r.id, r.cantidad_total, r.remito_ref_externa, r.parent_remito_id, r.es_flete_corto, r.deposito_carga_id, r.deposito_descarga_id
        INTO v_short_remito
        FROM public.remitos r
        WHERE r.id = p_origen_instance_id;

        IF v_short_remito.id IS NULL THEN
            RETURN jsonb_build_object('status', 'ERROR', 'message', 'Flete Corto no encontrado.');
        END IF;

        IF v_short_remito.parent_remito_id IS NOT NULL AND v_short_remito.parent_remito_id <> p_remito_id THEN
            RETURN jsonb_build_object('status', 'ERROR', 'message', 'El Flete Corto ya fue vinculado al remito #' || v_short_remito.parent_remito_id);
        END IF;

        v_saldo_actual := v_short_remito.cantidad_total;
        v_identificador_padre := 'FC_' || v_short_remito.remito_ref_externa;
        v_nuevo_estado_code := 'CONSOLIDADO';
    ELSE
        RETURN jsonb_build_object('status', 'ERROR', 'message', 'Tipo de origen no soportado: ' || p_origen_type);
    END IF;

    IF v_saldo_actual < p_cantidad_asignada THEN 
        RETURN jsonb_build_object('status', 'ERROR', 'message', 'Saldo insuficiente en ' || p_origen_type || '.'); 
    END IF;

    v_saldo_final_madre := v_saldo_actual - p_cantidad_asignada;
    
    IF p_origen_type = 'PEDIDO' THEN
        INSERT INTO pedido_instancias (pedido_id, parent_instance_id, current_state_id, saldo_pendiente, status, current_data, cantidad_requerida_original) 
        VALUES (v_pedido_id_raiz, p_origen_instance_id, v_nuevo_estado_id, p_cantidad_asignada, 'ACTIVA'::instance_status, v_parent_data, p_cantidad_asignada) 
        RETURNING id INTO v_nueva_instancia_id;
        
        UPDATE pedido_instancias 
        SET saldo_pendiente = v_saldo_final_madre,
            status = CASE WHEN v_saldo_final_madre <= 0 THEN 'COMPLETADA'::instance_status ELSE 'ACTIVA'::instance_status END
        WHERE id = p_origen_instance_id;
        
        INSERT INTO historial_eventos (pedido_instance_id, event_type, description, user_actor, details)
        VALUES (
            v_nueva_instancia_id, 
            'STATE_TRANSITION', 
            'Nueva instancia generada por Remito ' || v_remito_data.remito_ref_externa || CASE WHEN v_es_origen_reembolse THEN ' (Flete Largo desde Reembolse 5.5)' ELSE '' END, 
            'SISTEMA', 
            jsonb_build_object('from_state', COALESCE(v_origen_state_code, 'NEW'), 'to_state', v_nuevo_estado_code)
        );

        v_identificador_nuevo := COALESCE(v_identificador_padre, 'ROOT') || '_REM-' || v_remito_data.remito_ref_externa || '_' || v_nueva_instancia_id;
        UPDATE pedido_instancias SET identificador_compuesto = v_identificador_nuevo WHERE id = v_nueva_instancia_id;

    ELSIF p_origen_type = 'OC' THEN 
        INSERT INTO oc_instancias (oc_id, parent_instance_id, current_state_id, cantidad_total, cantidad_disponible, status, current_data) 
        VALUES (v_oc_id_raiz, p_origen_instance_id, v_nuevo_estado_id, p_cantidad_asignada, p_cantidad_asignada, 'ACTIVA'::instance_status, v_parent_data) 
        RETURNING id INTO v_nueva_instancia_id;

        UPDATE oc_instancias 
        SET cantidad_disponible = v_saldo_final_madre,
            status = CASE WHEN v_saldo_final_madre <= 0 THEN 'COMPLETADA'::instance_status ELSE 'ACTIVA'::instance_status END
        WHERE id = p_origen_instance_id;
        
        INSERT INTO historial_eventos (oc_instance_id, event_type, description, user_actor, details)
        VALUES (v_nueva_instancia_id, 'STATE_TRANSITION', 'Nueva instancia generada por Remito ' || v_remito_data.remito_ref_externa, 'SISTEMA', jsonb_build_object('from_state', 'NEW', 'to_state', v_nuevo_estado_code));

        v_identificador_nuevo := COALESCE(v_identificador_padre, 'ROOT') || '_REM-' || v_remito_data.remito_ref_externa || '_' || v_nueva_instancia_id;
        UPDATE oc_instancias SET identificador_compuesto = v_identificador_nuevo WHERE id = v_nueva_instancia_id; 

    ELSIF p_origen_type = 'FLETE_CORTO' THEN
        -- Asentar el parent_remito_id en el Flete Corto para vincular padre-hijo
        UPDATE public.remitos
        SET parent_remito_id = p_remito_id,
            updated_at = NOW()
        WHERE id = p_origen_instance_id;

        v_nueva_instancia_id := p_origen_instance_id;
        v_identificador_nuevo := 'FC_' || v_short_remito.remito_ref_externa || '_CONSOLIDADO_EN_' || v_remito_data.remito_ref_externa;

        INSERT INTO public.historial_eventos (
            event_type,
            description,
            user_actor,
            details
        ) VALUES (
            'STATE_TRANSITION',
            'Flete Corto #' || v_short_remito.remito_ref_externa || ' consolidado en Remito Troncal #' || v_remito_data.remito_ref_externa || ' por ' || p_cantidad_asignada || ' TN',
            'SISTEMA',
            jsonb_build_object(
                'flete_corto_id', p_origen_instance_id,
                'remito_troncal_id', p_remito_id,
                'cantidad', p_cantidad_asignada
            )
        );
    END IF;

    INSERT INTO remito_items (remito_id, origen_type, origen_instance_id, destino_instance_id, cantidad) 
    VALUES (p_remito_id, p_origen_type, p_origen_instance_id, v_nueva_instancia_id, p_cantidad_asignada);

    -- Si completó el total pasa a 'ASIGNADO', de lo contrario permanece en 'PENDIENTE'
    IF (v_total_ya_asignado + p_cantidad_asignada) >= (v_remito_data.cantidad_total - 0.01) THEN
        v_nuevo_estado_remito := 'ASIGNADO';
    ELSE
        v_nuevo_estado_remito := 'PENDIENTE';
    END IF;

    IF v_es_origen_reembolse OR COALESCE(v_remito_data.tipo_flete, '') = 'LARGO_FINAL' THEN
        UPDATE public.remitos 
        SET estado_asignacion = v_nuevo_estado_remito,
            tipo_flete = COALESCE(tipo_flete, 'LARGO_FINAL'),
            gf_pago_aprobado = true,
            gf_pago_aprobado_at = NOW(),
            gf_pago_aprobado_por = 'Sistema (Superado en Reembolse)'
        WHERE id = p_remito_id;
    ELSE
        UPDATE public.remitos SET estado_asignacion = v_nuevo_estado_remito WHERE id = p_remito_id;
    END IF;

    RETURN jsonb_build_object(
        'status', 'SUCCESS',
        'nueva_instancia_id', v_nueva_instancia_id,
        'identificador_nuevo', v_identificador_nuevo,
        'cantidad_asignada', p_cantidad_asignada,
        'nuevo_estado', v_nuevo_estado_code,
        'nuevo_estado_code', v_nuevo_estado_code,
        'saldo_restante_madre', v_saldo_final_madre,
        'auto_aprobado_gf', v_es_origen_reembolse
    );
END;
$function$;

GRANT ALL ON FUNCTION public.ejecutar_asignacion_remito(bigint, text, bigint, numeric) TO anon, authenticated, service_role;
