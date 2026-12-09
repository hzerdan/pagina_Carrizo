-- Fix f_val_p_153: Calcular el margen de rentabilidad comparando únicamente el precio neto/kg del azúcar
-- (excluyendo servicios adicionales como flete, palletizado o fraccionado en pedidos).

DROP FUNCTION IF EXISTS public.f_val_p_153(bigint, jsonb);

CREATE OR REPLACE FUNCTION public.f_val_p_153(p_instancia_id bigint, p_json_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_precio_compra_neto NUMERIC;
    v_precio_venta_tabla NUMERIC;
    v_precio_venta_neto NUMERIC;
    v_servicios_neto_kg NUMERIC := 0;
    v_margen_requerido NUMERIC := 4.0;
    v_margen_calculado NUMERIC;
    v_cumple_rentabilidad BOOLEAN;

    v_oc_id_raiz INT;
    v_pedido_data JSONB;
BEGIN
    -- 1. Obtener Precio Venta de tabla (respaldo), JSON del Pedido y OC raíz vinculada
    SELECT
        o.id, p.precio_neto_kg, pi.current_data
    INTO
        v_oc_id_raiz, v_precio_venta_tabla, v_pedido_data
    FROM pedido_instancias pi
    JOIN vinculaciones_pedido_oc v ON v.pedido_instance_id = pi.id
    JOIN oc_instancias oi ON oi.id = v.oc_instance_id
    JOIN ordenes_compra o ON o.id = oi.oc_id
    JOIN pedidos p ON pi.pedido_id = p.id
    WHERE pi.id = p_instancia_id;

    -- 1b. Calcular Precio Venta NETO/KG SOLO AZÚCAR desde current_data->'productos'
    SELECT
        SUM(
            COALESCE((prod->>'cantidad')::NUMERIC, (prod->>'cantidad_bolsas')::NUMERIC)
            * (prod->>'precio_unitario_neto')::NUMERIC
        )
        / NULLIF(
            SUM(
                CASE
                    WHEN lower(trim(COALESCE(prod->>'unidad_cantidad', 'bolsas'))) IN ('kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos') THEN
                        COALESCE((prod->>'cantidad')::NUMERIC, (prod->>'cantidad_bolsas')::NUMERIC)
                    WHEN lower(trim(COALESCE(prod->>'unidad_cantidad', 'bolsas'))) IN ('ton', 'tons', 'tn', 'tns', 't', 'tonelada', 'toneladas') THEN
                        COALESCE((prod->>'cantidad')::NUMERIC, (prod->>'cantidad_bolsas')::NUMERIC) * 1000.0
                    ELSE
                        COALESCE((prod->>'cantidad')::NUMERIC, (prod->>'cantidad_bolsas')::NUMERIC)
                        * COALESCE((prod->>'peso_por_bolsa_kg')::NUMERIC, (prod->>'peso_bolsa_kg')::NUMERIC, 50.0)
                END
            ),
            0
        )
    INTO v_precio_venta_neto
    FROM jsonb_array_elements(COALESCE(v_pedido_data->'productos', '[]'::jsonb)) AS prod
    WHERE (prod->>'precio_unitario_neto') IS NOT NULL
      AND COALESCE((prod->>'cantidad')::NUMERIC, (prod->>'cantidad_bolsas')::NUMERIC, 0) > 0;

    -- 1c. Fallback si productos no trae precio_unitario_neto: descontar servicios del precio de tabla
    IF v_precio_venta_neto IS NULL AND v_precio_venta_tabla IS NOT NULL THEN
        SELECT COALESCE(SUM((serv->>'precio_unitario_neto')::NUMERIC), 0)
        INTO v_servicios_neto_kg
        FROM jsonb_array_elements(COALESCE(v_pedido_data->'servicios', '[]'::jsonb)) AS serv
        WHERE (serv->>'precio_unitario_neto') IS NOT NULL;

        IF (v_precio_venta_tabla - v_servicios_neto_kg) > 0 THEN
            v_precio_venta_neto := v_precio_venta_tabla - v_servicios_neto_kg;
        ELSE
            v_precio_venta_neto := v_precio_venta_tabla;
        END IF;
    END IF;

    -- 2. Obtener Precio de Compra NETO/KG desde la tabla OC raíz (solo azúcar)
    SELECT oc.precio_neto_kg INTO v_precio_compra_neto
    FROM ordenes_compra oc WHERE oc.id = v_oc_id_raiz;

    -- 3. Obtener Margen Requerido (si fue modificado en Pedido JSON)
    IF (v_pedido_data->>'margen_rentabilidad_requerido')::NUMERIC IS NOT NULL THEN
        v_margen_requerido := (v_pedido_data->>'margen_rentabilidad_requerido')::NUMERIC;
    END IF;

    -- 4. Chequeo de datos críticos antes del cálculo
    IF v_precio_compra_neto IS NULL OR v_precio_venta_neto IS NULL OR v_precio_compra_neto <= 0 THEN
        RETURN jsonb_build_object(
            'status', 'FAILURE',
            'message', 'Fallo: No se encontraron precios NETOS persistidos para la Rentabilidad.',
            'is_blocking', TRUE
        );
    END IF;

    -- 5. Cálculo de margen (azúcar vs. azúcar)
    v_margen_calculado := ((v_precio_venta_neto - v_precio_compra_neto) / v_precio_compra_neto) * 100;
    v_cumple_rentabilidad := v_margen_calculado >= v_margen_requerido;

    IF v_cumple_rentabilidad THEN
        UPDATE vinculaciones_pedido_oc
        SET margen_rentabilidad_calculado = ROUND(v_margen_calculado::NUMERIC, 4),
            estado_vinculacion = 'APROBADA'
        WHERE pedido_instance_id = p_instancia_id;

        RETURN jsonb_build_object(
            'status', 'SUCCESS',
            'message', 'Éxito: Rentabilidad OK (' || ROUND(v_margen_calculado::NUMERIC, 2) || '%).',
            'checked_value', jsonb_build_object(
                'margen_calculado', ROUND(v_margen_calculado::NUMERIC, 2),
                'precio_venta_azucar_neto_kg', ROUND(v_precio_venta_neto::NUMERIC, 4),
                'precio_compra_azucar_neto_kg', ROUND(v_precio_compra_neto::NUMERIC, 4)
            )
        );
    ELSE
        UPDATE vinculaciones_pedido_oc
        SET margen_rentabilidad_calculado = ROUND(v_margen_calculado::NUMERIC, 4),
            estado_vinculacion = 'RECHAZADA'
        WHERE pedido_instance_id = p_instancia_id;

        RETURN jsonb_build_object(
            'status', 'FAILURE',
            'message', 'Fallo: Rentabilidad BAJA (' || ROUND(v_margen_calculado::NUMERIC, 2) || '% < ' || v_margen_requerido || '%).',
            'checked_value', jsonb_build_object(
                'margen_calculado', ROUND(v_margen_calculado::NUMERIC, 2),
                'precio_venta_azucar_neto_kg', ROUND(v_precio_venta_neto::NUMERIC, 4),
                'precio_compra_azucar_neto_kg', ROUND(v_precio_compra_neto::NUMERIC, 4)
            ),
            'is_blocking', TRUE
        );
    END IF;
END;
$function$;
