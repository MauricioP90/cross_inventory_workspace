# 🛠️ Control de Novedades, Fallas y Checklist de Validación
**Cross-Inventory — Flota La Macarena S.A.**

Este documento sirve como **tablero táctico y checklist de QA** para registrar incidencias, comportamientos anómalos, ajustes finos y verificar su resolución en los diferentes módulos del sistema.

> [!NOTE]
> Para detalles arquitectónicos, migraciones de base de datos o análisis profundo de Clean Architecture, consultar [BITACORA.md](file:///home/tecnologia17/desarrollo/cross_Inventory/BITACORA.md).

---

## 📊 Tablero de Estado Rápido

| Indicador | Cantidad |
| :--- | :---: |
| **Total Novedades Registradas** | 20 |
| ✅ **Resueltas y Verificadas** | 20 |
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

---

## 📌 Guía Rápida de Convenciones
* `[ ]` **Pendiente**: Novedad detectada, pendiente de análisis o desarrollo.
* `[-]` **En Progreso**: En proceso de corrección o en pruebas locales.
* `[x]` **Resuelto**: Solucionado, probado en dev server y verificado por el usuario.
