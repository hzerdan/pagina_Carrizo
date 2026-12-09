---
name: actualizar-manual-arquimedes
description: Actualiza de forma auditada y fiel al código el Manual Oficial de Logística (/manual, PDF y Word), la ayuda contextual en pantalla (F1) y las capturas reales (public/manual-assets/) cuando se agregan o modifican pantallas, botones, modales, catálogos en Supabase o workflows en n8n.
---

# Skill: Actualización Auditada del Manual y Ayuda F1 (`actualizar-manual-arquimedes`)

Esta skill estandariza el mantenimiento del sistema de documentación viva de **Página Arquímedes** (Fuente Única de Verdad que alimenta el panel contextual `F1`, la vista imprimible `/manual` en **PDF** y la exportación offline a **Word `.doc`** con capturas embebidas en base64).

---

## 🎯 Cuándo Activar esta Skill

Activa esta skill cuando:
- Se agregue una pantalla nueva en `src/pages/` o una nueva ruta en `src/App.tsx` / `Sidebar.tsx`.
- Se modifique significativamente una pantalla existente (nuevos botones, filtros, switches, pestañas, modales, validaciones o columnas).
- Cambien catálogos maestros relevantes en Supabase (`state_definitions`, `roles`, `mision_estados_definicion`, `mision_tipos`, `servicios`).
- Se modifique el workflow de ingreso de correos en n8n (`AhrNjrNaOq9wvZ54` — *Administrador de correos entrantes v3*).
- El usuario pida actualizar el manual, la ayuda `F1` o refrescar alguna captura de pantalla.

---

## ⚠️ Regla de Oro (Prohibido Adivinar)

**NUNCA** redactes o actualices una ficha basándote únicamente en el nombre del menú o en suposiciones. Toda descripción debe estar respaldada al 100% por:
1. **Lectura directa del código fuente** (`.tsx` de la página y TODOS sus modales/subcomponentes importados), usando herramientas nativas de lectura (`read_file`).
2. **Consultas de solo lectura en Supabase** (`supabase-pagina-arquimedes`, proyecto `inatvoknxfzcobnmrjpk`) si la pantalla depende de estados FSM, roles, tipos de misión o servicios.
3. **Inspección de solo lectura en n8n** (`n8n-arquimedes` → `get_workflow_details` sobre `AhrNjrNaOq9wvZ54`) si cambió la lógica de correos entrantes.

---

## 🗺️ Mapa de Archivos (Fuente Única de Verdad)

| Archivo | Rol | Cuándo editarlo |
| :--- | :--- | :--- |
| `src/docs/helpTypes.ts` | Tipos `HelpSection`, `HelpItemField`, `HelpScreenshot` | Solo si se amplía el esquema de metadatos |
| `src/docs/helpRegistry.ts` | **Registro central** de todos los capítulos y fichas | **Siempre** al modificar o agregar documentación |
| `src/contexts/HelpContext.tsx` | Mapeo `ROUTE_TO_HELP_MAP` + atajo global `F1` | Al agregar una **ruta nueva** (o ruta dinámica con regex como `/remitos/:id`) |
| `src/components/Help/HelpDrawer.tsx` | Panel lateral `F1`, selector agrupado `<select>` y lightbox | Al agregar una **pantalla nueva** (sumar `<option>` en su `<optgroup>`) |
| `src/pages/Manual/ManualCompletoPage.tsx` | Vista editorial `/manual`, impresión PDF y exportador Word (`.doc`) | Solo si cambia la portada, versión o formato de exportación |
| `public/manual-assets/<id>.png` | Capturas reales servidas en `/manual-assets/*.png` | Al crear una pantalla nueva o cambiar el diseño visual de una existente |

---

## 🔄 Procedimiento en 4 Pasos

### Paso 1: Auditoría Quirúrgica de los Cambios
1. Identificar las pantallas o flujos afectados (revisando `git diff` o los archivos `.tsx` modificados).
2. Relevar con exactitud desde el código real:
   - Propósito real y cuándo usarla.
   - Etiquetas **exactas** en pantalla de botones, inputs, selects, switches/toggles, pestañas, badges, columnas de tabla y modales.
   - Reglas de negocio, validaciones y advertencias reales (ej. si una baja es lógica o `DELETE` físico irreversible, si un bloqueo impide guardar, si un botón exige motivo obligatorio, si usa Realtime o actualización manual).
3. Si hubo cambios en estados/catálogos o correo n8n, confirmar los valores reales vía MCP de solo lectura.

### Paso 2: Actualización del Registro y Enrutamiento
1. Editar la ficha correspondiente en `src/docs/helpRegistry.ts` (o agregar una nueva entrada respetando `category`: `'operaciones' | 'dashboards' | 'maestros' | 'configuracion' | 'automatizaciones'`).
2. **Si es una pantalla nueva**:
   - Agregar su ruta en `ROUTE_TO_HELP_MAP` dentro de `src/contexts/HelpContext.tsx` (sin romper el fallback de prefijos que excluye `'/'`).
   - Agregar la `<option value="...">` en el `<optgroup>` correspondiente de `src/components/Help/HelpDrawer.tsx`.
3. Verificar que todo tipo importado desde `helpTypes.ts` o `react` utilice **`import type`** (el proyecto tiene `verbatimModuleSyntax` habilitado en TypeScript).

### Paso 3: Actualización Incremental de Capturas (Solo Pantallas Modificadas)
No es necesario recapturar todo el sistema: actualizar únicamente el/los `.png` de las pantallas afectadas.
1. Confirmar con el usuario que el servidor local (`npm run dev` en `http://localhost:5173`) esté corriendo y autenticado.
2. Usar el subagente `browser` (`Model: "flash"`) con viewport de escritorio **`1600x940`** para navegar a la pantalla puntual, esperar a que desaparezcan los spinners (`spinners: 0`) y se muestren datos reales, y finalizar el turno con una captura limpia (el host guarda la captura verificada en `browser_evidence/<subagent-id>/final_step_N.png`).
   - *Nota*: Capturar **una pantalla por turno** del subagente `browser` para que el host copie cada `final_step_N.png` a la carpeta de evidencia accesible por el sandbox.
3. Copiar la captura a `public/manual-assets/<section-id>.png` (sobrescribiendo la anterior si ya existía) y verificar visualmente con `read_file`.
4. Verificar que la propiedad `screenshots` de la ficha en `src/docs/helpRegistry.ts` apunte a `/manual-assets/<section-id>.png` con un `caption` preciso.

### Paso 4: Verificación y Despliegue Limpio
1. Ejecutar el build completo de producción:
   ```powershell
   npm run build
   ```
   Confirmar que `tsc -b && vite build` finalice con código `0` (0 errores de tipos ni imports sin usar).
2. Si se agregaron o reemplazaron capturas, verificar en `http://localhost:5173/manual` que las imágenes respondan **HTTP 200** sin errores de consola.
3. Al hacer `git add` / `git commit` / `git push`, incluir **únicamente** los archivos modificados del manual y `public/manual-assets/` (sin arrastrar archivos temporales locales como `presentacion_arquimedes*.html`, `scratch/` o `scripts/`).
