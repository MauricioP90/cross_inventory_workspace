# 🛠️ Control de Novedades, Fallas y Checklist de Validación
**Cross-Inventory — Flota La Macarena S.A.**

Este documento sirve como **tablero táctico y checklist de QA** para registrar incidencias, comportamientos anómalos, ajustes finos y verificar su resolución en los diferentes módulos del sistema.

> [!NOTE]
> Para detalles arquitectónicos, migraciones de base de datos o análisis profundo de Clean Architecture, consultar [BITACORA.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/BITACORA.md).

---

## 📊 Tablero de Estado Rápido

| Indicador | Cantidad |
| :--- | :---: |
| **Total Novedades Registradas** | 42 |
| ✅ **Resueltas y Verificadas** | 42 |
| ⏳ **En Revisión / Pruebas** | 0 |
| ❌ **Pendientes / Abiertas** | 0 |

---

## 🗂️ Registro por Módulos

### 1. 📄 Formatos Oficiales y Modal de Documentos

- [x] **FALLA-DOC-001 (08/Oct) — Pérdida de datos del trabajador al guardar observaciones**
  * **Síntoma**: Al hacer clic en "Guardar" notas en el modal del acta de entrega, se borraba la cédula, nombre y cargo del receptor en la vista previa y en la sección de firmas.
  * **Causa Raíz**: El método `update()` de `TypeORMMovementRepository` ejecutaba `repository.save()`, el cual en TypeORM retorna solo las columnas escalares sin las entidades relacionadas (`responsible`, `receiver`).
  * **Solución**: Se agregó una recarga obligatoria con `findById()` tras el guardado en base de datos y una fusión defensiva en el frontend Angular.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-002 (08/Oct) — Imposibilidad de seleccionar estado físico del activo en el acta**
  * **Síntoma**: En el acta GF-FO-29 el cuadro mostraba columnas fijas para `BUENO`, `REGULAR`, `MALO`, pero el usuario no tenía cómo cambiar el estado para cada activo antes de imprimir.
  * **Solución**: Se implementaron badges interactivos por cada activo con dropdown rápido `(B) Bueno`, `(R) Regular`, `(M) Malo`, y un botón de acción en lote *"Marcar todos (B)"*.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-003 (09/Oct) — Ruido visual en selector de sedes del modal**
  * **Síntoma**: El selector de sedes mostraba más de 80 sedes de todo el país, dificultando la selección de la oficina específica para colaboradores con múltiples terminales asignadas.
  * **Solución**: Se retiró el selector de la cabecera general (dejando limpia el acta GF-FO-29). En la carta de préstamo, se limitó exclusivamente a las sedes asignadas formalmente al colaborador (`recipientAssignedLocations`).
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-004 (09/Oct) — Bloqueo de búsqueda por placa averiada y modelo estático**
  * **Síntoma**: Al intentar buscar el equipo averiado por placa, la búsqueda fallaba o quedaba bloqueada cargando un modelo fijo.
  * **Causa Raíz**: En el backend, `ActivoController.getOne` leía `req.params.id` cuando la ruta estaba configurada como `/:placa`. Además, en frontend el modelo averiado era un div no editable.
  * **Solución**: Corrección del controlador backend (`req.params.placa || req.params.id`), integración de buscador flotante typeahead (idéntico a la página de movimientos) sobre todo el catálogo de activos sin restricción de estados, e input de modelo editable.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-005 (09/Oct) — Textos y seriales en Carta de Préstamo de Dispositivo**
  * **Síntoma**: El formato requería reemplazar `(Serial No. xxxxxxx)` por `(Placa de inventario: XXXXX)` en el párrafo causal y en la ficha técnica poner `Placa de Inventario: [placa] (Serial: [serial])`.
  * **Solución**: Textos actualizados literalmente en la plantilla de acuerdo con la norma de la compañía, agregando pie de página con cargo del usuario autenticado (`Elaboró: [Nombre] - [Cargo]`).
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-006 (13/Oct) — Inclusión de pie de página de elaboración en Acta GF-FO-29**
  * **Síntoma**: El acta de entrega general carecía de la identificación del funcionario autenticado que elaboró el documento.
  * **Solución**: Se incorporó el pie institucional `Elaboró: [Nombre] — [Cargo]` con referencia `GF-FO-29` y NIT institucional idéntico a la carta de préstamo.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-007 (13/Oct) — Campo DEPENDENCIA y selector de oficinas en Acta GF-FO-29**
  * **Síntoma**: En el acta aparecía el campo `DEPENDENCIA` tomando el área administrativa en lugar de la sede física, y no se permitía cambiar de oficina cuando el custodio tenía múltiples sedes asignadas.
  * **Solución**: Se reubicó el selector de sede en la barra superior (distribución 4-3-5: Formato, Sede, Observaciones) filtrado por las sedes asignadas del custodio (`recipientAssignedLocations`), y se vinculó `DEPENDENCIA` a la sede física.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-008 (13/Oct) — Implementación del Formato Oficial de Reintegro de Dispositivo y/o Devolución (DP-RD-01)**
  * **Síntoma**: No existía la plantilla oficial `Reintegro de dispositivo y-o devolución.docx` en el sistema para devolver el equipo reparado al partícipe y gestionar la devolución del equipo temporal entregado en préstamo.
  * **Solución**: Se implementó el tipo `REINTEGRO_DISPOSITIVO` con código `DP-RD-01`, consecutivo `REI-YYYY-XXXXXX`, campos editables para fecha de contrato, cargador, forro, toggle reactivo de solicitud de devolución de equipo en préstamo con buscador typeahead del activo prestado, pie oficial `Elaboró: [Nombre] — [Cargo]` y soporte completo de impresión y PDF.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-009 (13/Oct) — Depuración de formatos provisionales FOR-TIC-002 y FOR-TIC-003**
  * **Síntoma**: Los formatos provisionales iniciales `FOR-TIC-002` (Comodato) y `FOR-TIC-003` (Paz y Salvo) permanecían en el selector del modal y en las políticas, generando ruido frente a los formatos aprobados por la compañía (`GF-FO-29`, `DP-PR-01` y `DP-RD-01`).
  * **Solución**: Se eliminaron completamente los tipos `COMODATO` y `PAZ_Y_SALVO` del modelo `TipoDocumentoOficial`, del diccionario `OFFICIAL_DOCUMENT_TEMPLATES`, del servicio de reglas `DocumentPolicyService` y de las opciones desplegables del modal.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-010 (13/Oct) — Implementación de Formatos Oficiales de Memorandos Internos (MEMORANDOS.docx / GR-MEM-26)**
  * **Síntoma**: No existían las plantillas formales de memorando dirigidas a Líderes de Oficina para soportar el Reintegro de equipos reparados o la Entrega en calidad de préstamo temporal para la expedición de tiquetes.
  * **Solución**: Se incorporaron los tipos `MEMORANDO_REINTEGRO` y `MEMORANDO_PRESTAMO` con referencia `GR-MEM-26`, consecutivo `GR-MEM-YY-XXXXXX`, barra interactiva con switch rápido, typeahead para el equipo averiado, selectores de cargador y forro, cuerpo contractual para líder de oficina y pie de elaboración `Elaboró: [Nombre] — [Cargo]`.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-011 (15/Oct) — Reemplazo de "Serial / Identificación" por "Placa de Inventario" en Memorandos**
  * **Síntoma**: En los formatos de memorandos (`MEMORANDOS.docx` / `GR-MEM-26`), la ficha técnica desplegaba `Serial / Identificación: [Serial] (Placa: [Placa])` y en los párrafos causales se colocaba primero el serial antes que la placa, a diferencia de la norma institucional adoptada en `DP-PR-01`.
  * **Solución**: Se actualizó la ficha técnica para mostrar formalmente `Placa de Inventario: [Placa] (Serial: [Serial])` y se ajustaron los párrafos causales de Reintegro y Préstamo para priorizar la placa: `(Placa de inventario: [Placa] - Serial: [Serial])`.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-DOC-012 (15/Oct) — Implementación y Ajustes del Contrato Oficial de Comodato de Bien Mueble (COM-01)**
  * **Síntoma**: Se requería integrar el contrato formal de comodato (`docs/formatos_oficiales/COMODATO CS30_.docx`) generalizándolo para cualquier bien mueble (monitores, impresoras, terminales POS, etc.) sin valores fijos ni dependencias a un solo modelo. El campo "Bien Entregado" no debía ser un filtro manual, sino un valor calculado automáticamente al seleccionar o filtrar la "Placa de Inventario" del activo, al igual que el precio de compra y todas las menciones del modelo a lo largo del contrato.
  * **Solución**:
    1. **Filtro de Placa de Inventario y Autocompletado**: Se implementó un buscador tipo typeahead sobre todo el inventario para la *Placa de Inventario*. Al seleccionar o ingresar la placa:
       - **Bien Entregado (Automático)**: Se llena de forma automática y reactiva con `[Tipo] + [Modelo]` del activo (ej. `Monitor Minion45`, `Dispositivo CS30`, `Terminal Sunmi V2`). Es un campo visual informativo, no un filtro manual editable.
       - **Precio de Compra ($)**: Se autocompleta con el `precioCompra` registrado del activo y se traduce instantáneamente a letras y formato moneda (`$ 40.000` / `CUARENTA MIL PESOS`).
       - **Ficha Técnica (Tabla 1)**: Marca, Serial, Placa y Operador/Número SIM se sincronizan en tiempo real con el activo elegido.
    2. **Menciones Dinámicas del Modelo en Todo el Documento**: Se sustituyeron todas las menciones estáticas (`CS-30`, etc.) por la función reactiva `getDenominacionDispositivo(doc, variante)`, de modo que si el usuario selecciona una placa cuyo modelo es `Minion45`, `CS30`, `Z91`, etc., todas las cláusulas (PRIMERA, TERCERA a-h, CUARTA, SEXTA, OCTAVA, NOVENA) reflejan gramaticalmente dicho modelo (`el dispositivo [Modelo]`, `Dispositivo [Modelo]`, `un dispositivo [Modelo]`). Ningún modelo queda hardcodeado.
    3. **Filtro de Estado**: Dropdown con opciones `BUENO`, `EXCELENTE`, `REGULAR` que actualiza la fila de estado en la Tabla Resumen (Table 0).
    4. **Cláusula de Pérdida con Valor de Compra**: En la cláusula TERCERA c) se carga el valor de reposición del activo en letras y números: `[PRECIO EN LETRAS] ([PRECIO EN NÚMEROS]) incluye IVA`.
    5. **Estructura Estricta en 2 Páginas sin Cursivas**: Segmentado en dos páginas independientes con salto forzado de impresión (`break-before: page`), tipografía corporativa sans-serif uniforme y eliminación absoluta de cursivas.
    6. **Membrete Exclusivo**: En el encabezado superior de este formato únicamente, se removió la línea *"Dirección Nacional de Transporte de Pasajeros"*.
    7. **Exclusión de Filtros de Dirección y Email del Comodatario**: Se eliminaron los campos de entrada de dirección y correo de la barra del modal. Dichos datos se cargan automáticamente desde el custodio asignado (`movement.receiver || movement.responsible`) y son editables exclusivamente desde el módulo central de Responsables (`/responsables`).
  * **Estado**: ✅ **Resuelto**.

---

### 2. 📍 Sedes y Ubicaciones (`Locations`)

- [x] **FALLA-LOC-001 (07/Oct) — Falta del dato obligatorio de Ciudad / Municipio en documentos**
  * **Síntoma**: Las cartas legales y comodatos exigen el nombre del municipio (ej. Bogotá, Villavicencio, Melgar), pero la entidad de sedes solo almacenaba coordenadas y código.
  * **Solución**: Nueva columna `ciudad` en base de datos (migración TypeORM), auto-detección por geocodificación inversa satelital (Nominatim) con normalización colombiana y campo editable en drawer de sedes.
  * **Estado**: ✅ **Resuelto**.

---

### 3. 👥 Responsables y Personal (`Responsibles`)

- [x] **FALLA-RESP-001 (07/Oct) — Ausencia de cédula y dirección en constancias de entrega**
  * **Síntoma**: Los formatos de entrega y comodato exigen número de cédula y dirección física de notificación del custodio.
  * **Solución**: Migración en base de datos para `tipo_documento`, `numero_documento`, `fecha_expedicion_documento` y `direccion`. Integración en drawers de Angular y precarga automática en actas.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-RESP-002 (09/Oct) — Sedes asignadas no accesibles en entidad de traslados**
  * **Síntoma**: Cuando un funcionario tenía múltiples oficinas asignadas, no se podían listar para elegir la oficina en los formatos.
  * **Solución**: Se agregaron las relaciones `'responsible.locations'` y `'receiver.locations'` a todas las consultas del repositorio TypeORM de movimientos y en el mapeador de dominio.
  * **Estado**: ✅ **Resuelto**.

---

### 4. 🔄 Movimientos y Traslados (`Movements`)

- [x] **FALLA-MOV-001 (06/Oct) — Falta de flujo de cancelación con auditoría**
  * **Síntoma**: Un traslado creado por error no podía anularse, dejando los activos atascados en estado de pendiente o tránsito.
  * **Solución**: Caso de uso `CancelMovement` con motivo obligatorio de auditoría, reversión de estados de activos y registro en historial. Modal interactivo en frontend con confirmación y toasts.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-MOV-002 (06/Oct) — Operaciones de SIM Cards en traslados**
  * **Síntoma**: Las operaciones de cambio o retiro de SIM generaban inconsistencias de sedes.
  * **Solución**: Validación estricta que exige que la SIM y el dispositivo pertenezcan a la misma sede física, y reglas automáticas para dejar la SIM saliente en bodega de la sede actual.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-MOV-003 (16/Oct) — Desbordamiento visual de botones en tarjetas de movimiento**
  * **Síntoma**: En la cuadrícula de movimientos, la fila de botones secundarios forzaba 4 acciones en una sola línea horizontal (`Formato`, `Soporte`, `Ruta`, `Anular`), haciendo que el botón "Anular" sobresaliera del recuadro blanco de la tarjeta.
  * **Causa Raíz**: En estado `Pendiente`, el botón `Soporte` era redundante (la guía se adjunta en el modal de despacho y no existe evidencia de recepción antes de salir de origen). Además, el contenedor flex horizontal carecía de distribución responsiva por columnas fijas.
  * **Solución**: Se eliminó el botón redundante `Soporte` para traslados pendientes y se estructuró la fila en una cuadrícula simétrica `grid-cols-3` (`Formato`, `Ruta`, `Anular`). Para estados posteriores se configuró `grid-cols-3` (`Formato`, `Soporte`, `Ruta`), garantizando cero desbordamiento visual.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-MOV-004 (16/Oct) — Superposición de modal de operaciones al copiar Magic Link**
  * **Síntoma**: Al hacer clic en "Copiar Link" en la barra destacada del movimiento, se abría una segunda ventana modal borrosa a la espalda del modal de "Autenticación única".
  * **Causa Raíz**: El método `copyMagicLink()` asignaba `this.selectedMovementForAction = movement;`, lo que activaba simultáneamente en el template la condición `@if (selectedMovementForAction)` (modal de despacho/recepción) y `@if (magicLinkUrl())`.
  * **Solución**: Se desvinculó `selectedMovementForAction` del flujo de copia del enlace mágico, permitiendo que el modal de autenticación única se abra de forma limpia y aislada.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-MOV-005 (16/Oct) — Falta de visibilidad de error y ruta inactiva en guardado de soportes**
  * **Síntoma**: Al presionar "Guardar Soportes" en el modal de soportes oficiales, el botón no guardaba ni actualizaba, y no se mostraba retroalimentación al usuario.
  * **Causa Raíz**: El servidor Node.js no se había reiniciado tras compilar la nueva ruta `PATCH /api/movements/:id/documents` respondiendo con `404 Not Found`. Adicionalmente, el frontend capturaba el error y lo asignaba a `showError()`, el cual se renderiza en la parte superior de la página y quedaba totalmente oculto tras el fondo oscuro del modal.
  * **Solución**: Reinicio del backend (`node`), integración de la alerta `attachModalError` directamente dentro del cuerpo del modal de soportes para visibilidad inmediata, e invocación de `loadMovements()` tras el guardado exitoso.
  * **Estado**: ✅ **Resuelto**.

- [x] **FALLA-MOV-006 (19/Nov) — Integridad de `TipoActivo`: tipos `INACTIVO`, UUIDs en UI y bloqueo de `admiteSoftware`**
  * **Síntoma**: El backend permitía registrar nuevos activos bajo un `TipoActivo` `INACTIVO` y no validaba `admiteSoftware` en `InstallActivoSoftware`; además `UpdateTipoActivo` dejaba apagar `admiteSoftware` con software `INSTALADO`, y la UI mostraba UUIDs crudos para equipos con tipos descontinuados.
  * **Solución**: Se implementó la política "Opción A" bloqueando nuevas altas sobre tipos `INACTIVO` (`CreateActivo`), bloqueando desactivar `admiteSoftware` con registros `INSTALADO` (`UpdateTipoActivo`), exigiendo `admiteSoftware = true` en `InstallActivoSoftware`, y priorizando `tipoActivo.nombre` en tablas, reportes, CSV y cajón de edición.
  * **Estado**: ✅ **Resuelto y Verificado** (`test_security_suite.ts`).

- [x] **FALLA-MOV-007 (19/Nov) — Tipos huérfanos en `MovementType` sin mapeo de recepción**
  * **Síntoma**: Los valores `ENTREGA_COMISION`, `PRESTAMO_PARTICIPE` y `REINTEGRO_PARCIAL` existían en el enum de backend y Swagger sin soporte en frontend ni en `Activo.aplicarRecepcionDeMovimiento()`, lo que dejaba el equipo atascado en `EN_TRANSITO` al recibirse por API.
  * **Solución**: Retiro completo de los 3 valores huérfanos en `Movement.ts` y `swagger-schemas.ts`, con validación en tiempo de ejecución en `Movement.validar(isNew)`.
  * **Estado**: ✅ **Resuelto y Verificado** (`test_security_suite.ts`).

- [x] **FALLA-MOV-008 (19/Nov) — Sincronización Partícula-Molécula de SIMs, `SIM_TRASLADO` grupal y resumen WhatsApp**
  * **Síntoma**: Al recibir activos con SIMs adheridas no se sincronizaba `sim_cards.location_id`; el formulario de `SIM_TRASLADO` solo permitía seleccionar 1 chip a la vez pese a que el backend soporta lotes; la vista pública Magic Link no listaba SIMs; y el mensaje de WhatsApp reportaba `"0 equipo(s)"` en traslados exclusivos de SIM.
  * **Solución**: Sincronización ACID de `sim.locationId` en `ReceiveMovement`, `ReceiveByMagicLink`, `UpdateActivo`, `SIMCard.asignarAActivo` y `SIMCardMapper`; selección multi-SIM y validación de lote en `SIM_TRASLADO`; renderizado de SIMs en Magic Link y resumen descriptivo de SIMs en `SendMovementDispatchedNotificationHandler`.
  * **Estado**: ✅ **Resuelto y Verificado** (`test_security_suite.ts`).

- [x] **FALLA-MOV-009 (19/Nov) — Elegibilidad `admiteSim`, estado `POR_REPOSICION` en hurtos y blindaje CRUD de SIMs**
  * **Síntoma**: Cualquier tipo de equipo podía recibir SIMs al no existir `admiteSim`; `HURTO_PERDIDA` dejaba la SIM atrapada en `ASIGNADA` sobre un equipo `BAJA`; `CreateSIMCard` no exigía `locationId` obligatorio y `UpdateSIMCard` permitía alterar estado a `ASIGNADA`/`BODEGA` o editar SIMs con `SIM_TRASLADO` activo.
  * **Solución**: Migración e interruptor `admite_sim` con candado contra SIMs asignadas y validación en `RegisterMovement`; transición automática a estado `POR_REPOSICION` ante `HURTO_PERDIDA` con banner de alerta en `/sim-cards`; y blindaje estricto de estado/sede/tránsito en `CreateSIMCard`, `UpdateSIMCard` y `AddSimDrawerComponent`.
  * **Estado**: ✅ **Resuelto y Verificado** (`test_security_suite.ts`).

---

### 5. 🏗️ Arquitectura y Refactorización de Monolitos (`Architecture & Maintainability`)

- [x] **FALLA-ARCH-001 (27/Oct) — Monolito "God Component" en Catálogos Organizacionales (`catalogs.component.ts`)**
  * **Síntoma**: Un único archivo de 1.618 líneas concentraba la lógica de 4 dominios de negocio completamente desacoplados (Cargos, Áreas, Tipos de Activos, Destinatarios de Notificaciones), con 4 modales, 4 tablas y mezclas de estado.
  * **Solución**: Se modularizó el componente reduciéndolo a **208 líneas** (-87%), creando 3 subcomponentes especializados: `tipos-tab.component.ts` (405 líneas), `notificaciones-tab.component.ts` (685 líneas) y `cargos-tab.component.ts` (408 líneas), dejando el componente padre como coordinador exclusivo de pestañas y conteos reactivos.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-002 (27/Oct) — Formulario Monolítico en Creación de Movimientos (`movement-create-form.component.ts`)**
  * **Síntoma**: Componente de casi 2.000 líneas (1.998 líneas) que combinaba en un solo archivo: typeahead predictivo de activos con tags, selector de SIMs con 5 operaciones logísticas (traslado a bodega, asignación, swap, retiro y retiro total), matriz de correos por evento y uploader de documentos legales con validación de 5 MB.
  * **Solución**: Se modularizó el componente reduciéndolo a **436 líneas** (-78%), extrayendo 4 subcomponentes: `movement-activo-section.component.ts` (761 líneas), `movement-sim-section.component.ts` (1.069 líneas), `movement-recipients-section.component.ts` (166 líneas) y `movement-document-upload.component.ts` (128 líneas), preservando reactividad mediante señales e inputs/outputs bidireccionales.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-003 (27/Oct) — Acoplamiento Monolítico en Modal de Documentos Oficiales (`movement-document-modal.component.ts`)**
  * **Síntoma**: Archivo de 1.498 líneas que orquestaba 6 formatos de acta oficiales diferentes, lógica de impresión silenciosa con clonación manual de iframes, buscador typeahead de reemplazos averiados y guardado asíncrono de observaciones.
  * **Solución**: Se redujo a **678 líneas** (-55%), extrayendo el servicio inyectable `document-print.service.ts` (121 líneas) y 6 subcomponentes de barra de herramientas: `movement-document-header.component.ts`, `movement-document-top-bar.component.ts`, `document-prestamo-toolbar.component.ts`, `document-reintegro-toolbar.component.ts`, `document-memorando-toolbar.component.ts` y `document-comodato-toolbar.component.ts`.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-004 (27/Oct) — Monolito en Cajón de Mantenimiento (`maintenance-drawer.component.ts`)**
  * **Síntoma**: Archivo de 863 líneas que orquestaba el modo creación de fichas, tarjeta de información técnica, 4 etapas de ciclo de vida técnico (diagnóstico, taller interno con alerta de viabilidad del 40%, escalación y retorno de proveedor) y la línea de tiempo.
  * **Solución**: Se redujo a **156 líneas** (-82%), extrayendo 4 subcomponentes: `maintenance-create-form.component.ts` (166 líneas), `maintenance-info-card.component.ts` (66 líneas), `maintenance-workflow-actions.component.ts` (510 líneas) y `maintenance-timeline.component.ts` (80 líneas).
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-005 (27/Oct) — Monolito en Página Principal de Dashboard (`dashboard.component.ts`)**
  * **Síntoma**: Archivo de 1.000 líneas que combinaba en un solo componente el explorador dinámico de parque con filtros jerárquicos (Tipo -> Modelo) y Donut chart en SVG, la fila de 6 KPIs operativos y los 3 gráficos analíticos con interactividad drill-down.
  * **Solución**: Se redujo a **152 líneas** (-85%), extrayendo 3 subcomponentes en `src/app/features/dashboard/presentation/components/`: `dashboard-banner.component.ts` (277 líneas), `dashboard-kpis.component.ts` (185 líneas) y `dashboard-charts.component.ts` (455 líneas).
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-006 (27/Oct) — Monolito en Centro de Auditoría y Reportes (`reports.component.ts`)**
  * **Síntoma**: Archivo de 936 líneas con 3 tablas completas (traslados, altas, mantenimientos cerrados), paginador y exportador manual de CSV.
  * **Solución**: Se redujo a **443 líneas** (-53%), extrayendo el servicio inyectable `reports-export.service.ts` y 5 subcomponentes bajo `reports/components/`: `reports-filter-bar.component.ts`, `reports-pagination.component.ts`, `reports-movements-table.component.ts`, `reports-altas-table.component.ts` y `reports-mantenimientos-table.component.ts`.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-007 (27/Oct) — Monolito en Cajón de Registro de Activo (`add-activo-drawer.component.ts`)**
  * **Síntoma**: Archivo de 734 líneas que mezclaba formulario técnico, subida de archivos base64 con FileReader, justificación contable de auditoría, formulario dinámico de mantenimiento e historiales.
  * **Solución**: Se redujo a **521 líneas** (-29%), extrayendo 3 subcomponentes en `shared/components/drawer/activo-components/`: `activo-factura-section.component.ts`, `activo-maintenance-trigger.component.ts` y `activo-history-section.component.ts`.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-008 (27/Oct) — Monolito en Modal de Acciones de Movimientos (`movement-action-modal.component.ts`)**
  * **Síntoma**: Archivo de 640 líneas que concentraba la vista de ruta/tracking, vista de despacho (con guías y toggle de WhatsApp Wasapi), vista de recepción con evidencias y formulario de rechazo/novedad.
  * **Solución**: Se redujo a **252 líneas** (-61%), extrayendo 4 subcomponentes bajo `movement-action-modal/components/`: `movement-route-view.component.ts`, `movement-summary-card.component.ts`, `movement-dispatch-view.component.ts` y `movement-receive-view.component.ts`.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-009 (27/Oct) — Monolito en Página Principal de Inventario (`inventory.component.ts`)**
  * **Síntoma**: Archivo de 633 líneas que agrupaba encabezado, selector y breadcrumbs de filtros activos, tabla completa de activos con badges de redirección y paginación.
  * **Solución**: Se redujo a **390 líneas** (-38%), extrayendo 3 subcomponentes en `features/inventory/presentation/components/`: `inventory-filter-bar.component.ts`, `inventory-table.component.ts` e `inventory-pagination.component.ts`.
  * **Estado**: ✅ **Resuelto y Verificado**.

---

### 6. 🏛️ Matriz de Baches y Fugas Arquitectónicas (Clean Architecture + Hexagonal + DDD)

- [x] **FALLA-ARCH-010 (27/Oct) — Inversión Inversa en Casos de Uso del Frontend (`HttpMaintenanceRepository` y `HttpCargoRepository`)**
  * **Síntoma / Defecto**: Los casos de uso de la capa de aplicación (`MaintenanceUseCases`, `CreateCargoUseCase`, `UpdateCargoUseCase`, `ToggleCargoStatusUseCase`, `GetAllCargosUseCase`) importaban e inyectaban directamente adaptadores de infraestructura (`HttpMaintenanceRepository`, `HttpCargoRepository`), violando el Principio de Inversión de Dependencias (DIP) y la Regla de Dependencia de Clean Architecture.
  * **Solución**:
    1. Se creó el puerto de dominio abstracto [`MaintenanceRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/domain/repositories/maintenance.repository.ts) y se implementó en `HttpMaintenanceRepository`.
    2. Se refactorizó [`MaintenanceUseCases`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/application/use-cases/maintenance.use-cases.ts) para depender estrictamente de `MaintenanceRepository`.
    3. Se refactorizaron los 4 casos de uso de cargos (`CreateCargoUseCase`, `UpdateCargoUseCase`, `ToggleCargoStatusUseCase`, `GetAllCargosUseCase`) para inyectar [`CargoRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/domain/repositories/cargo.repository.ts).
    4. Se registraron los providers `{ provide: MaintenanceRepository, useClass: HttpMaintenanceRepository }` y `{ provide: CargoRepository, useClass: HttpCargoRepository }` en [`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts).
    5. Se eliminó la dependencia de infraestructura en [`cargos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/cargos-tab/cargos-tab.component.ts).
  * **Severidad**: 🔴 **Alta**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-011 (27/Oct) — Caso de Uso `UpdateActivoUseCase` con `HttpClient` directo y URLs hardcodeadas**
  * **Síntoma / Defecto**: `UpdateActivoUseCase` inyectaba directamente el cliente HTTP de Angular (`HttpClient`) y ejecutaba `PUT ${environment.apiUrl}/activos/${placa}` omitiendo el puerto de repositorio `ActivoRepository`.
  * **Solución**:
    1. Se actualizó [`activo.model.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/activo.model.ts) enriqueciendo `CreateActivoDto` y `UpdateActivoDto` con los atributos de auditoría y mantenimiento (`justification`, `changedByUser`, `maintenance*`).
    2. Se refactorizó [`UpdateActivoUseCase`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/application/use-cases/update-activo.use-case.ts) retirando la inyección de `HttpClient` e inyectando la abstracción de dominio [`ActivoRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/repositories/activo.repository.ts), delegando la operación en `this.activoRepository.update(placa, data)`.
  * **Severidad**: 🔴 **Alta**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-012 (27/Oct) — Fuga de Transporte HTTP en Componentes UI para Subida de Archivos Base64**
  * **Síntoma / Defecto**: Componentes de presentación visual (`activo-factura-section.component.ts`, `movement-document-upload.component.ts`, `movement-action-modal.component.ts`, `movement-attach-doc-modal.component.ts`, `maintenance-workflow-actions.component.ts`) inyectaban `HttpClient` directamente y realizaban peticiones a `${environment.apiUrl}/files/upload` con serialización Base64 en el hilo del componente.
  * **Solución**:
    1. Se creó el servicio centralizado [`FileUploadService`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/services/file-upload.service.ts) en el core del frontend, encapsulando `HttpClient`, la URL de subida, la validación de tamaño (5MB) y la conversión asíncrona de `File` a Base64 con Promises/Observables RxJS.
    2. Se refactorizaron los 5 componentes UI ([`activo-factura-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/activo-components/activo-factura-section.component.ts), [`movement-document-upload.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-document-upload.component.ts), [`movement-action-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-action-modal/movement-action-modal.component.ts), [`movement-attach-doc-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-attach-doc-modal/movement-attach-doc-modal.component.ts), [`maintenance-workflow-actions.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-workflow-actions.component.ts)) para inyectar `FileUploadService`, retirando toda referencia a `HttpClient` y `environment`.
  * **Severidad**: 🟠 **Media-Alta**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-013 (27/Oct) — Obsesión Primitiva en Dominio Backend (Ausencia de Value Objects)**
  * **Síntoma / Defecto**: Únicamente existía `Coordinates.ts` en `domain/value-objects/`. Conceptos clave del negocio como `Placa` (`0000-000000`), `ICCID` y `Money`/`PrecioCompra` eran tratados como tipos primitivos (`string`, `number`), dispersando validaciones regex por toda la base de código.
  * **Solución**:
    1. Se crearon los Value Objects inmutables con auto-validación en [`inventory-node/src/domain/value-objects/`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/):
       - [`Placa.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/Placa.ts): Valida formato corporativo (`0000-000000`), prefijos alfanuméricos (`ACID-XXXXXX`) y compatibilidad legacy.
       - [`ICCID.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/ICCID.ts): Valida estructura numérica de SIM cards (10 a 22 dígitos) y estándar ITU-T E.118 (`89...`).
       - [`Money.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/Money.ts): Valida no negatividad, redondeo a 2 decimales, operaciones aritméticas inmutables y formateo localizado en pesos colombianos (`es-CO`).
       - [`index.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/index.ts): Barrel export de Value Objects.
    2. Se integraron en las entidades de dominio [`Activo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Activo.ts) y [`SIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/SIMCard.ts) defendiendo sus invariantes de negocio, y en los casos de uso [`CreateActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/CreateActivo.ts) y [`CreateSIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/sim-card/CreateSIMCard.ts).
    3. Verificado con suite de pruebas ACID y validación unitaria de invariantes.
  * **Severidad**: 🟡 **Media**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-014 (27/Oct) — Orquestación Procedimental de Notificaciones en Casos de Uso sin Eventos de Dominio**
  * **Síntoma / Defecto**: `DispatchMovement.ts` y `ReceiveMovement.ts` orquestaban de manera síncrona y procedimental el envío de correos (`IEmailService`) y WhatsApp (`IWhatsAppNotificationService`) dentro del flujo transaccional principal, acoplando los casos de uso a hasta 7 dependencias y demorando la respuesta transaccional ante demoras de red externas.
  * **Solución**:
    1. Se implementó la infraestructura de eventos de dominio en [`src/domain/events/`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/):
       - [`IDomainEvent.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/IDomainEvent.ts): Contrato base de eventos.
       - [`IEventBus.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/IEventBus.ts): Contrato del bus de eventos desacoplado.
       - [`MovementDispatchedDomainEvent.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/MovementDispatchedDomainEvent.ts): Evento emitido al despachar.
       - [`MovementReceivedDomainEvent.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/MovementReceivedDomainEvent.ts): Evento emitido al recibir.
       - [`index.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/index.ts): Barrel export unificado.
    2. Se implementó el adaptador en memoria [`InMemoryEventBus.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/events/InMemoryEventBus.ts) con manejo resiliente de errores.
    3. Se crearon los suscriptores de aplicación [`SendMovementDispatchedNotificationHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendMovementDispatchedNotificationHandler.ts) y [`SendMovementReceivedNotificationHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendMovementReceivedNotificationHandler.ts), aislando las llamadas de red externas a correo y WhatsApp.
    4. Se purificaron los casos de uso [`DispatchMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts) y [`ReceiveMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveMovement.ts), reduciendo sus dependencias a la persistencia y al `eventBus`.
    5. Se configuró el cableado en [`MovementRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MovementRoutes.ts).
  * **Severidad**: 🟡 **Media**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-015 (27/Oct) — Contaminación con Tipos `any` en Modelo de Dominio de Frontend (`movement.model.ts`)**
  * **Síntoma / Defecto**: En `movement.model.ts`, las propiedades `originLocation`, `destinationLocation`, `responsible`, `receiver`, `activos` y `simCards` estaban tipadas con `any` y `any[]`, degradando la seguridad estática de TypeScript en toda la capa de traslados y reportes.
  * **Solución**: Se sustituyeron los tipos débiles por los modelos formales de dominio ([`Location`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/domain/models/location.model.ts), [`Responsable`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/domain/models/responsable.model.ts), [`Activo[]`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/activo.model.ts) y [`SimCard[]`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/domain/models/sim-card.model.ts)) en [`movement.model.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/movement.model.ts), alineando y robusteciendo la tipificación en `Activo` y `Responsable`.
  * **Severidad**: 🟡 **Media**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-016 (27/Oct) — Bypass de Caso de Uso en Endpoint de Auditoría de Documentos (`ActivoController.ts`)**
  * **Síntoma / Defecto**: En `ActivoController.ts:L240`, el método `getAuditHistory` consultaba directamente la instancia `this.documentHistoryRepo.findByActivoId(id)` sin invocar un caso de uso específico de aplicación, violando la regla de capas de Clean Architecture.
  * **Solución**:
    1. Se creó el caso de uso formal [`GetActivoDocumentHistory.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/GetActivoDocumentHistory.ts) en la capa de aplicación.
    2. Se refactorizó [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) eliminando la inyección de `IActivoDocumentHistoryRepository` y delegando en `getActivoDocumentHistoryUC.execute({ activoId })`.
    3. Se actualizó [`ActivoRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/ActivoRoutes.ts) instanciando e inyectando `GetActivoDocumentHistory` en el controlador.
  * **Severidad**: 🟢 **Baja**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-017 (29/Oct) — Desconexión Parcial de `ModeloActivo` al Crear un Nuevo `TipoActivo` y `UpdateModeloUseCase` Huérfano**
  * **Síntoma / Defecto**: Al integrar la administración de Marcas y Modelos dentro de `TipoActivo`, el formulario de creación de un nuevo Tipo solo guardaba el nombre y `admiteSoftware`, dejando el nuevo tipo con `0` modelos. Adicionalmente, `onModelosChanged()` estaba vacío (sin actualizar conteos en la tabla) y `UpdateModeloUseCase` no estaba conectado en el modal de modelos.
  * **Solución**:
    1. En [`tipos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipos-tab/tipos-tab.component.ts), se integraron los campos de **Marca Inicial** y **Modelo Inicial** en el alta de un nuevo Tipo, encadenando la creación del primer `ModeloActivo` y abriendo automáticamente el modal de gestión (`openModelosModal(created)`).
    2. Se conectó `GetAllModelosUseCase` y `onModelosChanged()` para mostrar en tiempo real el badge con el conteo de modelos homologados por tipo en la tabla.
    3. En [`tipo-modelos-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipo-modelos-modal/tipo-modelos-modal.component.ts), se conectó [`UpdateModeloUseCase`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/application/use-cases/update-modelo.use-case.ts) habilitando la edición inline (`✎`) de cada chip de modelo.
  * **Severidad**: 🟡 **Media**.
  * **Estado**: ✅ **Resuelto y Verificado**.

- [x] **FALLA-ARCH-018 (29/Oct) — Fugas Periféricas de Adaptadores HTTP en Componentes de Mantenimiento, Catálogos y Cajón de Activos**
  * **Síntoma / Defecto**: Los componentes de mantenimiento (`maintenance-list`, `maintenance-drawer`, `maintenance-create-form`) inyectaban directamente `HttpActivoRepository`; `tipos-tab` y `notificaciones-tab` importaban `HttpCatalogsRepository` y `HttpNotificationRecipientRepository` localmente; `inventory-table` inyectaba `SoftwareRepository` en lugar del caso de uso; y `add-activo-drawer` conservaba `HttpClient` directo para consultar historiales.
  * **Solución**:
    1. Se centralizaron `CatalogsRepository` y `NotificationRecipientRepository` en [`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts), retirando las importaciones de infraestructura de las pestañas de catálogos.
    2. Se reemplazó `HttpActivoRepository` por [`GetAllActivosUseCase`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/application/use-cases/get-all-activos.use-case.ts) en los 3 componentes de mantenimiento y `SoftwareRepository` por `GetActivoInstalledSoftwareUseCase` en [`inventory-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/components/inventory-table.component.ts).
    3. Se retiró `HttpClient` de [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts), delegando en `MaintenanceUseCases.getHistory()` y `ActivoRepository.getAuditHistory()` (manteniendo intacto el portal público `MagicLinkReceiveComponent` por su naturaleza sin sesión de Keycloak).
  * **Severidad**: 🟢 **Baja-Media**.
  * **Estado**: ✅ **Resuelto y Verificado**.

---

## 📝 Registro de Nuevas Novedades (Sesión Actual)

*Anotar aquí cualquier incidencia o ajuste fino que detectemos durante la revisión de hoy:*

| ID | Fecha | Módulo | Descripción / Comportamiento Esperado | Estado |
| :---: | :---: | :---: | :--- | :---: |
| **FALLA-DOC-006** | 13/Oct | Formato Acta GF-FO-29 | Incorporar pie de página de elaboración (`Elaboró: [Nombre] — [Cargo]`) igual a DP-PR-01 | `[x]` |
| **FALLA-DOC-007** | 13/Oct | Formato Acta GF-FO-29 | Diligenciar campo `DEPENDENCIA` con la oficina/sede y habilitar selector reactivo de sedes asignadas | `[x]` |
| **FALLA-DOC-008** | 13/Oct | Formato Reintegro y Devolución | Implementar formato oficial `Reintegro de dispositivo y-o devolución.docx` con filtros, notas y elaboración | `[x]` |
| **FALLA-DOC-009** | 13/Oct | Formatos Oficiales | Retirar formatos provisionales descontinuados FOR-TIC-002 (Comodato) y FOR-TIC-003 (Paz y Salvo) | `[x]` |
| **FALLA-DOC-010** | 13/Oct | Formato Memorandos Internos | Implementar formatos oficiales `MEMORANDOS.docx` (Reintegro y Préstamo a Líderes de Oficina - GR-MEM-26) | `[x]` |
| **FALLA-DOC-011** | 15/Oct | Formato Memorandos Internos | Cambiar `Serial / Identificación` por `Placa de Inventario` en ficha técnica y causales | `[x]` |
| **FALLA-DOC-012** | 15/Oct | Formato Comodato CS30 | Implementar formato oficial `COMODATO CS30_.docx` (COM-CS30) para entrega de dispositivos POS | `[x]` |
| **FALLA-MOV-003** | 16/Oct | Movimientos | Desbordamiento de botones en tarjetas de movimiento (cuadrícula simétrica 3 cols) | `[x]` |
| **FALLA-MOV-004** | 16/Oct | Movimientos | Modal fantasma superpuesto de fondo al abrir el enlace mágico de recepción | `[x]` |
| **FALLA-MOV-005** | 16/Oct | Movimientos | Alerta de error in-modal y sincronización en guardado de soportes oficiales | `[x]` |
| **FALLA-ARCH-001** | 27/Oct | Arquitectura Catálogos | Desacople de `catalogs.component.ts` (1.618 -> 208 líneas) en 3 subcomponentes | `[x]` |
| **FALLA-ARCH-002** | 27/Oct | Formulario Movimientos | Desacople de `movement-create-form.component.ts` (1.998 -> 436 líneas) en 4 secciones | `[x]` |
| **FALLA-ARCH-003** | 27/Oct | Modal Documentos | Desacople de `movement-document-modal.component.ts` (1.498 -> 678 líneas) con print service y 6 toolbars | `[x]` |
| **FALLA-ARCH-004** | 27/Oct | Cajón Mantenimiento | Desacople de `maintenance-drawer.component.ts` (863 -> 156 líneas) en 4 subcomponentes | `[x]` |
| **FALLA-ARCH-005** | 27/Oct | Dashboard General | Desacople de `dashboard.component.ts` (1.000 -> 152 líneas) en Banner, KPIs y Charts | `[x]` |
| **FALLA-ARCH-006** | 27/Oct | Reportes y Auditoría | Desacople de `reports.component.ts` (936 -> 443 líneas) con export service y 5 subcomponentes | `[x]` |
| **FALLA-ARCH-007** | 27/Oct | Cajón Activos | Desacople de `add-activo-drawer.component.ts` (734 -> 521 líneas) en 3 subcomponentes | `[x]` |
| **FALLA-ARCH-008** | 27/Oct | Modal Acciones Mov. | Desacople de `movement-action-modal.component.ts` (640 -> 252 líneas) en 4 subcomponentes | `[x]` |
| **FALLA-ARCH-009** | 27/Oct | Inventario General | Desacople de `inventory.component.ts` (633 -> 390 líneas) en 3 subcomponentes | `[x]` |
| **FALLA-ARCH-010** | 27/Oct | Frontend Clean Arch | Inversión inversa en casos de uso (`HttpMaintenanceRepo`, `HttpCargoRepo`) | `[x]` |
| **FALLA-ARCH-011** | 27/Oct | Frontend Clean Arch | `UpdateActivoUseCase` con `HttpClient` directo y URLs hardcodeadas | `[x]` |
| **FALLA-ARCH-012** | 27/Oct | Frontend UI Transport | Fuga de transporte HTTP en componentes UI para carga de archivos | `[x]` |
| **FALLA-ARCH-013** | 27/Oct | Backend DDD | Obsesión primitiva en dominio (Value Objects: Placa, ICCID, Money) | `[x]` |
| **FALLA-ARCH-014** | 27/Oct | Backend Event-Driven | Desacople de notificaciones con Eventos de Dominio y EventBus | `[x]` |
| **FALLA-ARCH-015** | 27/Oct | Frontend DDD Types | Contaminación con tipos `any` en relaciones de `movement.model.ts` | `[x]` |
| **FALLA-ARCH-016** | 27/Oct | Backend Clean Arch | Bypass de caso de uso en endpoint de auditoría (`ActivoController.ts`) | `[x]` |
| **FALLA-ARCH-017** | 29/Oct | Catálogos Modelos | Conexión integral de `ModeloActivo` al crear `TipoActivo`, conteo en vivo y edición inline (`UpdateModeloUseCase`) | `[x]` |
| **FALLA-ARCH-018** | 29/Oct | Frontend Clean Arch | Erradicación de adaptadores HTTP directos en Mantenimiento, Catálogos y Drawer de Activos (preservando Magic Link público) | `[x]` |
| **FALLA-NOTIF-001** | 05/Nov | Notificaciones WhatsApp | Sincronización de plantilla de telemetría Meta-Wasapi, soporte de cabeceras multimedia diferenciadas (Logo vs Monitoreo) y validación en vivo | `[x]` |
| **FALLA-DASH-001** | 06/Nov | Dashboard Métricas | Reactividad de filtros de Banner (tipo y modelo) y sincronización con distribución total de estados en gráficas | `[x]` |
| **FALLA-REP-001** | 06/Nov | Reportes UX/UI | Sub-filas expandibles (acordeón on-demand) para notas de movimientos y ficha técnica de mantenimientos sin saturar la cuadrícula | `[x]` |
| **FALLA-TEL-001** | 12/Nov | Telemetría / Seguridad | Centralización de autenticación administrativa de TI en backend (`POST /api/telemetry/admin-auth`) con caso de uso DDD | `[x]` |
| **FALLA-SEC-001** | 17/Nov | Backend / TypeScript | Error TS7006 en Express 5 por sobrecarga de tipos al retornar `RequestHandler[]` en `requireRoles`. Resuelto encapsulando `protect()` dentro de una sola función `RequestHandler`. | `[x]` |
| **FALLA-SEC-002** | 17/Nov | Backend / Almacenamiento | Límite global `express.json({ limit: '2mb' })` rechazaba cargas Base64 de 10 MB antes de llegar al controlador. Resuelto con middleware dinámico que eleva el límite a 15 MB exclusivamente para `/api/files/upload` y `/receive`. | `[x]` |
| **FALLA-MOV-006** | 19/Nov | Catálogos / Activos | Blindaje Opción A de `TipoActivo` (`INACTIVO` bloquea altas nuevas, nombres legibles en UI/CSV y candado en `admiteSoftware` / `InstallActivoSoftware`). | `[x]` |
| **FALLA-MOV-007** | 19/Nov | Backend / Movimientos | Retiro de enums huérfanos (`ENTREGA_COMISION`, `PRESTAMO_PARTICIPE`, `REINTEGRO_PARCIAL`) que no estaban mapeados en `aplicarRecepcionDeMovimiento()`. | `[x]` |
| **FALLA-MOV-008** | 19/Nov | Movimientos / SIM Cards | Sincronización Partícula-Molécula de `sim.locationId`, soporte multi-SIM en UI (`SIM_TRASLADO`), Magic Link y resumen de SIMs en WhatsApp Wasapi. | `[x]` |
| **FALLA-MOV-009** | 19/Nov | SIM Cards / Catálogos | Soporte `TipoActivo.admiteSim`, nuevo estado `POR_REPOSICION` en `HURTO_PERDIDA` con alerta visual, y blindaje CRUD en `CreateSIMCard`/`UpdateSIMCard`. | `[x]` |
| **FALLA-MOV-010** | 19/Nov | Backend / SIM Retiro Total | `SIMCard.update({ activoId: undefined, estado: 'BAJA' })` conservaba `this.props.activoId` bloqueando `SIM_RETIRO` / `SIM_RETIRO_TOTAL` hacia `BAJA`, y `SIM_RETIRO_TOTAL` no respetaba el orden `dto.simCardIds` al aplicar `simStates`. Resuelto con `SIMCard.retirarDeActivo()` y ordenamiento explícito en `RegisterMovement` + `MovementCreateFormComponent`. | `[x]` |
| **FALLA-MNT-001** | 20/Nov | Frontend / Mantenimiento | En `maintenance-drawer.component.ts`, `activoAsociado` era una propiedad plana mutada dentro de un `.subscribe()`, impidiendo en Angular 21 *zoneless* propagar el activo a `app-maintenance-workflow-actions` y encender la Alerta de Viabilidad Financiera (>40% del precio de compra). Resuelto convirtiendo `activoAsociado` en `signal<Activo | null>(null)` y agregando `:host { display: block; }` a `maintenance-create-form.component.ts`. | `[x]` |
| **FALLA-LOC-002** | 20/Nov | Backend / Ubicaciones | `NominatimGeocodingService` lanzaba excepción HTTP 500 en `GET /api/locations/reverse-geocode` cuando OpenStreetMap/Nominatim fallaba o tardaba demasiado. Resuelto con `AbortSignal.timeout(4000)` y degradación controlada a `{ address: "", city: "" }`. | `[x]` |

---

## 📌 Guía Rápida de Convenciones
* `[ ]` **Pendiente**: Novedad detectada, pendiente de análisis o desarrollo.
* `[-]` **En Progreso**: En proceso de corrección o en pruebas locales.
* `[x]` **Resuelto**: Solucionado, probado en dev server y verificado por el usuario.
