# 📘 Manual de Usuario Operativo — Cross Inventory (Flota La Macarena)

> **Propósito de este documento**: Servir como **guía operativa paso a paso** para los usuarios del sistema y, al mismo tiempo, como **libreto estructurado para NotebookLM** (con marcas exactas de capturas de pantalla `📸` y clips de video `🎬` que debes grabar y adjuntar para producir el material visual e interactivo).

---

## 👥 Perfiles a los que aplica este manual

| Rol en el Sistema | Alcance Principal |
| :--- | :--- |
| **Consultor** | Consulta en modo solo lectura de Dashboard, Activos, Ubicaciones, Movimientos, SIM Cards, Responsables y Reportes (incluye exportación CSV). |
| **Auxiliar de Inventario** | Operación logística diaria: consultar inventario, gestionar responsables, crear/despachar/recibir movimientos, generar formatos oficiales y radicar Paso 1 de hurtos. |
| **Técnico** | Todo lo operativo en movimientos y edición técnica de activos, **instalación/actualización de software en equipos** y **gestión de tickets de mantenimiento**. |
| **Coordinador** | Coordinación regional: edición de activos, creación/edición de **Sedes** y **Responsables**, registro y control de traslados y consulta de reportes. |
| **Administrador** | Mismos flujos operativos diarios con visibilidad financiera (`Valor de Compra`), gestión de SIM Cards y aprobación final de bajas (`Paso 2` de Hurto / `BAJA_ACTIVO`). *(La configuración del sistema se documenta en el [Manual de Administrador](./MANUAL_ADMINISTRADOR.md)).* |

---

## 🎬 Inventario de Evidencia Visual para Capturar y Subir a NotebookLM

Antes de generar los videos y guías en **NotebookLM**, graba o toma las siguientes piezas en tu entorno de pruebas (usuario sugerido: `testuser` o un usuario real de cada perfil para mostrar cómo cambian los permisos):

### 📸 Lista de Capturas de Pantalla (`1920x1080` recomendadas)
| ID | Pantalla / Ruta | Qué debe verse exactamente |
| :--- | :--- | :--- |
| **`USR-01`** | `/login` ➔ Keycloak | Pantalla corporativa de inicio de sesión de Keycloak (Flota La Macarena). |
| **`USR-02`** | `/` (`Dashboard`) | Barra lateral izquierda con logo, menú según rol, tarjeta inferior con nombre + badge de rol, y las tarjetas/gráficas del Dashboard. |
| **`USR-03`** | `/products` (`Activos`) | Tabla de inventario con barra de búsqueda, filtros y botones visibles (`+ Nuevo Activo`, exportar CSV). |
| **`USR-04`** | `/products` (Detalle de Activo) | Ficha completa de un equipo: datos técnicos, software instalado, SIM vinculada y sección de última ubicación/telemetría (si aplica). |
| **`USR-05`** | `/sim-cards` (`SIM Cards`) | Listado de tarjetas SIM mostrando número, ICCID, operador, estado y activo asociado. |
| **`USR-06`** | `/locations` (`Ubicaciones`) | Lista/mapa de sedes con ciudad detectada, coordenadas GPS y botón `+ Nueva Sede`. |
| **`USR-07`** | `/responsables` (`Responsables`) | Directorio de funcionarios con cédula, cargo, área y sedes asignadas. |
| **`USR-08`** | `/movements` (Vista Tabla) | Vista compacta en tabla (`☰ Tabla`), filtros facetados y chips rápidos (`Hurtos por aprobar`, `Sin soporte`). |
| **`USR-09`** | `/movements` (Formulario `+ Nuevo Movimiento`) | Formulario abierto mostrando selección de tipo de movimiento, sede origen/destino, receptor y buscador de placa. |
| **`USR-10`** | `/movements` (Modal de Documentos Oficiales) | Modal de impresión abierto mostrando el selector de los **7 formatos oficiales** (`GF-FO-29`, `DP-PR-01`, `DP-RD-01`, `GR-MEM-26`, `COM-01`, `FOR-TIC-004`). |
| **`USR-11`** | `/public/receive/:token` (*Magic Link*) | Pantalla pública de recepción de traslado vista por el funcionario receptor (sin necesidad de login). |
| **`USR-12`** | `/movements` (Flujo Hurto Paso 1) | Modal/formulario de `HURTO_PERDIDA` mostrando el campo obligatorio de denuncio policial y badge `PENDING` (en espera de aprobación). |
| **`USR-13`** | `/maintenance` (`Mantenimiento`) | Listado de tickets de mantenimiento y ficha de apertura/cierre de soporte técnico. |
| **`USR-14`** | `/reports` (`Reportes`) | Las 3 pestañas (`Auditoría de Traslados`, `Altas e Ingresos`, `Costos de Mantenimiento`) y el botón de exportación CSV. |

### 🎬 Lista de Clips Cortos de Pantalla (`20–45 s`, sin audio obligatorio — NotebookLM narra encima)
| ID | Flujo a Grabar | Recorrido Exacto en Pantalla |
| :--- | :--- | :--- |
| **`VID-USR-01`** | **Ingreso y recorrido general (`30 s`)** | Login en Keycloak ➔ aterrizaje en `Dashboard` ➔ clic rápido por 3 módulos del menú lateral ➔ cierre mostrando tarjeta de usuario/rol abajo a la izquierda. |
| **`VID-USR-02`** | **Alta y consulta de Activo + Software (`40 s`)** | Ir a `Activos` ➔ buscar una placa ➔ abrir ficha técnica ➔ mostrar pestaña/bloque de software instalado y cómo agregar/retirar un aplicativo. |
| **`VID-USR-03`** | **Ciclo completo de un Traslado (`45 s`)** | `Movimientos` ➔ `+ Nuevo Movimiento` ➔ elegir `TRASLADO_REGIONAL` ➔ agregar activo y receptor ➔ Guardar (`PENDING`) ➔ clic en **Despachar** (`EN_TRANSIT`) ➔ clic en **Recibir** (`RECEIVED`). |
| **`VID-USR-04`** | **Recepción externa por Enlace Mágico (`30 s`)** | Copiar o abrir URL `/public/receive/:token` en ventana incógnito ➔ revisar equipos listados ➔ escribir observación ➔ confirmar recepción exitosa. |
| **`VID-USR-05`** | **Generar e imprimir Acta / Comodato (`35 s`)** | En un movimiento recibido, abrir **Documentos Oficiales** ➔ cambiar entre `GF-FO-29` y `COM-01` (mostrar cómo autocompleta marca, serial, valor y custodio) ➔ clic en imprimir/PDF. |
| **`VID-USR-06`** | **Reportar Hurto (Paso 1) y Consultar Reportes (`35 s`)** | En `Movimientos` registrar `HURTO_PERDIDA` con denuncio ➔ mostrar estado pendiente de aprobación ➔ ir a `Reportes` ➔ filtrar por fecha/sede y exportar CSV. |

> [!TIP]
> **Seguridad al capturar**: Si tomas capturas o videos, hazlo preferiblemente en tu entorno local/QA con datos de prueba (`testuser`, activos de prueba). Si grabas en producción, evita mostrar cédulas, direcciones reales o valores sensibles si el video se distribuirá públicamente.

---

## Módulo 1: Inicio de Sesión y Navegación General

### Paso 1.1 — Ingresar con Keycloak (SSO)
1. Abre la URL corporativa de **Cross Inventory** en Chrome o Edge.
2. El sistema redirige automáticamente a la pantalla de autenticación de **Keycloak** (`/login` ➔ SSO).
3. Ingresa tu **usuario corporativo** y **contraseña** y haz clic en **Iniciar sesión**.
4. *(Si tu cuenta aún no tiene rol asignado en Keycloak, la barra lateral mostrará `🔒 Sin acceso · Tu cuenta no tiene ningún rol asignado en Keycloak`. En ese caso, solicita al Administrador la asignación de tu perfil).*

> 📸 **Insertar Captura `USR-01` (Login Keycloak) y Clip `VID-USR-01` (Ingreso y menú lateral).**

### Paso 1.2 — Entender el Menú Lateral y tu Rol
En la barra lateral izquierda verás únicamente las secciones autorizadas para tu perfil:
- **Dashboard** (`/`)
- **Activos** (`/products`)
- **Ubicaciones** (`/locations`)
- **Movimientos** (`/movements`)
- **SIM Cards** (`/sim-cards`) *(si tienes permiso `sim_cards:view`)*
- **Responsables** (`/responsables`)
- **Mantenimiento** (`/maintenance`) *(si tienes permiso `maintenance:view`)*
- **Catálogos** (`/catalogs`) *(solo perfiles autorizados como Super Admin / Catálogos)*
- **Reportes** (`/reports`)

En la parte inferior izquierda aparece tu **nombre** y tu **insignia de rol** (`Administrador`, `Coordinador`, `Técnico`, `Auxiliar Inv.`, `Consultor`). Para terminar tu jornada, haz clic en **Salir**.

> 📸 **Insertar Captura `USR-02` (Dashboard y barra lateral).**

---

## Módulo 2: Dashboard Ejecutivo (`/`)

El **Dashboard** ofrece una fotografía en tiempo real del inventario:
- Totales de activos por estado (disponibles, asignados, en tránsito, en mantenimiento, dados de baja).
- Alertas o movimientos recientes pendientes de gestión.
- Usa las tarjetas resumen para identificar rápidamente equipos en tránsito o novedades operativas.

---

## Módulo 3: Inventario de Activos (`/products`)

### Paso 3.1 — Buscar, Filtrar y Consultar Hoja de Vida
1. Haz clic en **Activos** en el menú lateral.
2. Usa la barra de búsqueda superior (por **placa**, **serial**, **marca**, **modelo**) o los filtros por sede, tipo de activo y estado.
3. Haz clic sobre un activo para abrir su **ficha / hoja de vida**:
   - Datos técnicos (placa, serial, tipo, marca, modelo, estado).
   - **Custodio y sede actual**.
   - **SIM Card vinculada** (si el tipo de activo admite SIM).
   - **Software instalado** (versión, aplicativo corporativo).
   - **Historial de telemetría GPS** (última ubicación reportada y estado de geocerca, en equipos con telemetría activa).
   - *(Nota de privacidad: el campo **Valor de Compra ($)** solo es visible para roles con permiso financiero `activos:view_precio_compra`; para los demás roles aparece oculto por política corporativa).*

> 📸 **Insertar Captura `USR-03` (Listado de Activos) y `USR-04` (Ficha técnica del activo).**

### Paso 3.2 — Registrar o Editar un Activo *(según permisos)*
1. Si tu rol tiene habilitado **`+ Nuevo Activo`**, haz clic en el botón superior derecho.
2. Selecciona el **Tipo de Activo** (solo se listan tipos activos), **Modelo**, **Placa de inventario**, **Serial**, **Sede inicial** y **Observaciones**.
3. Guarda el registro. Para corregir seriales o datos técnicos posteriormente, abre el activo y usa la opción de **Editar**.

### Paso 3.3 — Gestionar Software en un Equipo *(Técnico / Administrador)*
1. Desde la ficha del activo (en tipos que admiten software), abre la sección de **Software Instalado**.
2. Selecciona el **Aplicativo** del catálogo, indica la **versión** y fecha, y haz clic en **Instalar / Actualizar**.
3. Si un aplicativo fue desinstalado del equipo, usa la acción **Retirar** para dejar trazabilidad en la hoja de vida.

> 🎬 **Insertar Clip `VID-USR-02` (Consulta de activo y gestión de software).**

---

## Módulo 4: Tarjetas SIM (`/sim-cards`)

1. Ingresa a **SIM Cards** en el menú lateral.
2. Consulta el listado de líneas y chips por **número telefónico**, **ICCID**, **operador** y **estado** (`DISPONIBLE`, `ASIGNADA`, `POR_REPOSICION`, etc.).
3. Los roles con permiso de gestión pueden crear nuevas SIMs (`+ Nueva SIM Card`), editar sus datos o cambiar su estado cuando un chip entra a reposición tras un daño o hurto.
4. *(Importante: la asignación o retiro formal de una SIM sobre un equipo POS/handheld también queda trazada en el módulo de **Movimientos**).*

> 📸 **Insertar Captura `USR-05` (Inventario de SIM Cards).**

---

## Módulo 5: Ubicaciones (`/locations`) y Responsables (`/responsables`)

### Paso 5.1 — Sedes y Coordenadas GPS (`/locations`)
1. Consulta todas las sedes/oficinas registradas, su código, ciudad y coordenadas GPS (`latitud` / `longitud`).
2. Si cuentas con permiso de gestión (`+ Nueva Sede`):
   - Ingresa nombre, código, dirección y coordenadas de la sede.
   - El sistema apoya la detección automática de la **Ciudad / Municipio** (geocodificación) para garantizar que las actas legales y geocercas GPS usen el municipio correcto.
   - Las sedes `INACTIVO` quedan bloqueadas para nuevos traslados.

> 📸 **Insertar Captura `USR-06` (Ubicaciones y coordenadas).**

### Paso 5.2 — Directorio de Responsables (`/responsables`)
1. Busca funcionarios por nombre, cédula, cargo o sede.
2. Para crear o editar un responsable (`+ Nuevo Responsable`):
   - Completa **Tipo y Número de Documento**, **Fecha de expedición**, **Nombre completo**, **Correo electrónico**, **Teléfono/WhatsApp**, **Dirección de notificación**, **Cargo**, **Área** y **Sedes asignadas** (un funcionario puede tener múltiples oficinas asignadas).
   - Estos datos alimentan automáticamente las actas de entrega, memorandos y contratos de comodato.

> 📸 **Insertar Captura `USR-07` (Directorio de Responsables).**

---

## Módulo 6: Movimientos, Traslados y Documentos Oficiales (`/movements`)

Este es el núcleo operativo del sistema. Por defecto abre en **vista Tabla compacta**, con opción de cambiar a **Tarjetas** (`☰ Tabla` / `⊞ Tarjetas`), buscador libre, filtro por tipo, estado, sede, rango de fechas y accesos rápidos (**`Hurtos por aprobar`**, **`Sin soporte`**).

> 📸 **Insertar Captura `USR-08` (Vista Tabla y filtros de Movimientos).**

### Paso 6.1 — Crear y Completar un Traslado Estándar
1. Haz clic en **`+ Nuevo Movimiento`** (se despliega el formulario superior).
2. Selecciona el **Tipo de Movimiento**:
   - **Activos**: `TRASLADO_REGIONAL`, `ASIGNACION_OFICINA`, `SALIDA_PRESTAMO`, `RETORNO_SOPORTE` (*Retorno de Préstamo*), `ENVIO_PROVEEDOR`, `RETORNO_PROVEEDOR`, `INGRESO_MANTENIMIENTO`, `SALIDA_MANTENIMIENTO`, `TRASLADO_AREA` (dentro de una misma sede).
   - **SIM Cards**: `SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO`, `SIM_RETIRO_TOTAL`, `SIM_TRASLADO`.
3. Selecciona el/los **Activos** (por placa) o **SIM Cards**, **Sede Origen**, **Sede Destino** (o Área destino si es traslado interno) y el **Receptor**.
4. Haz clic en **Guardar Movimiento**:
   - El movimiento nace en estado **`PENDING`** (listo para despacho).
5. **Despachar**: haz clic en **Despachar** cuando el equipo salga físicamente. El estado cambia a **`EN_TRANSIT`** y el sistema envía la notificación automática (Correo / WhatsApp) con el **Enlace Mágico** al receptor.
6. **Confirmar Recepción**:
   - **Interna**: el operador con permiso hace clic en **Recibir** y adjunta el soporte firmado (si aplica). El estado pasa a **`RECEIVED`** y el activo actualiza automáticamente su sede/responsable.
   - **Externa por Enlace Mágico (`/public/receive/:token`)**: el funcionario receptor abre el enlace recibido en su correo o WhatsApp (sin requerir usuario Keycloak), verifica el detalle del equipo, escribe sus observaciones y confirma la recepción (o rechaza la entrega generando un **`RETORNO_POR_RECHAZO`**).
7. **Anular**: si un movimiento en `PENDING` o `EN_TRANSIT` se creó por error, un usuario autorizado puede **Anularlo** (`CANCELLED`) registrando el motivo obligatorio de auditoría.

> 📸 **Insertar Captura `USR-09` (Formulario) y `USR-11` (Magic Link).**
> 🎬 **Insertar Clips `VID-USR-03` (Ciclo completo de traslado) y `VID-USR-04` (Recepción por Magic Link).**

### Paso 6.2 — Reporte de Hurto / Pérdida (*Flujo Maker-Checker en 2 Pasos*)
Para proteger los activos de la empresa, ningún usuario operativo puede dar de baja un equipo unilateralmente sin control:
1. **Paso 1 (Operador / Auxiliar / Coordinador / Técnico)**:
   - En `+ Nuevo Movimiento`, elige **`HURTO_PERDIDA`**.
   - Selecciona el activo comprometido e ingresa **obligatoriamente** los datos del **denuncio policial** (número de noticia criminal / radicado y observaciones).
   - Al guardar, el movimiento queda en estado **`PENDING`** (aparece bajo el chip **`Hurtos por aprobar`**) y el activo **todavía no cambia a estado Baja**.
2. **Paso 2 (Administrador / Super Admin)**:
   - Revisa el reporte pendiente, valida el soporte/denuncio y aprueba la baja definitiva (`RECEIVED` ➔ el activo pasa a `BAJA` y su SIM vinculada pasa a `POR_REPOSICION`).

> 📸 **Insertar Captura `USR-12` (Registro de Hurto Paso 1).**

### Paso 6.3 — Generar e Imprimir Formatos Oficiales
Desde cualquier movimiento, haz clic en el botón de **Documentos / Formatos Oficiales** para abrir el modal de generación documental. Selecciona según el caso:
- **`GF-FO-29`** — *Acta de Entrega de Activos* (con selector de estado físico `B/R/M`, lote `"Marcar todos (B)"` y selector de oficina si el custodio tiene varias sedes).
- **`FOR-TIC-004`** — *Guía de Remisión Técnica a Proveedor / Taller Externo*.
- **`DP-PR-01`** — *Entrega de Dispositivo en Calidad de Préstamo* (incluye placa/serial de equipo averiado, cargador y forro).
- **`DP-RD-01`** — *Reintegro de Dispositivo y/o Devolución* (con toggle opcional para solicitar devolución del equipo prestado).
- **`GR-MEM-26`** — *Memorandos a Líder de Oficina* (Reintegro o Préstamo).
- **`COM-01`** — *Contrato de Comodato de Bien Mueble* (autocompleta bien entregado, valor de reposición en letras y números, ficha técnica y custodio en estructura oficial de 2 páginas).

> 📸 **Insertar Captura `USR-10` (Modal de Documentos) y Clip `VID-USR-05` (Generación de formatos).**

---

## Módulo 7: Mantenimiento (`/maintenance`)

*(Visible para roles con `maintenance:view`: Técnico, Coordinador, Administrador, Super Admin).*
1. Ingresa a **Mantenimiento** en el menú lateral.
2. Consulta tickets abiertos, en proceso o cerrados.
3. Para registrar un fallo técnico (`+ Nuevo Mantenimiento`, perfiles `maintenance:manage`): selecciona el activo, describe el diagnóstico, proveedor/taller si aplica y costo estimado.
4. Registra avances técnicos y realiza el **Cierre del ticket** una vez el equipo vuelve a operar normalmente.

> 📸 **Insertar Captura `USR-13` (Módulo de Mantenimiento).**

---

## Módulo 8: Reportes y Auditoría (`/reports`)

1. Ingresa a **Reportes** en el menú lateral.
2. Filtra por **búsqueda**, **sede** y **rango de fechas** (`Inicio` / `Fin`).
3. Cambia entre las tres pestañas principales:
   - **`🚛 Auditoría de Traslados`**: trazabilidad histórica de envíos, recepciones, estados y responsables.
   - **`📦 Altas e Ingresos`**: inventario incorporado en el periodo.
   - **`🔧 Costos de Mantenimiento`**: consolidado de intervenciones y costos técnicos.
4. Haz clic en **Exportar CSV** para descargar exactamente la vista filtrada para análisis en Excel o auditoría interna.

> 📸 **Insertar Captura `USR-14` (Reportes con 3 pestañas) y Clip `VID-USR-06` (Hurto Paso 1 + Reportes CSV).**

---

## 🤖 Prompts Sugeridos para NotebookLM (Manual de Usuario)

Cuando cargues este archivo junto con tus capturas y clips en **NotebookLM**, puedes usar estas instrucciones:

1. **Para el Video Explicativo / Capacitación de Inducción**:
   > *"Usa `MANUAL_USUARIO_OPERATIVO.md` y los clips adjuntos para generar un guion y resumen visual de inducción de máximo 5 minutos dirigido a auxiliares de inventario y técnicos de Flota La Macarena. Usa lenguaje claro, práctico y destaca la secuencia correcta de traslados (Crear ➔ Despachar ➔ Recibir por Magic Link), la regla de 2 pasos para hurtos y dónde descargar los formatos oficiales GF-FO-29 y COM-01."*
2. **Para la Guía Rápida Interactiva (FAQ)**:
   > *"Construye una guía de preguntas frecuentes por tarea ('¿Cómo entrego un equipo en préstamo?', '¿Qué hago si me hurtan una terminal?', '¿Por qué no veo el módulo de Catálogos o el precio de compra?') basada estrictamente en `MANUAL_USUARIO_OPERATIVO.md`."*
