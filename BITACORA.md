# 📓 Bitácora de Desarrollo - Cross Inventory (Flota La Macarena)

Este documento registra el historial de cambios, decisiones de diseño clave y el estado actual de los desarrollos para el sistema de gestión de inventario y traslados de **Flota La Macarena**.

> [!NOTE]  
> El directorio `appscript/` (Google Apps Script / Sheets) sirvió únicamente como referencia inicial para la estructuración y reglas de negocio del sistema actual. No forma parte del desarrollo activo ni se integra en los flujos del backend o frontend.

---

## 📡 1. Estado Actual de la Infraestructura
* **Base de Datos, Autenticación & Storage S3 (Docker)**:
  * Contenedor `inventario-postgres` (PostgreSQL en el puerto `5433` local) -> **Activo**.
  * Contenedor `keycloak` (Keycloak en el puerto `8180` local con tema `flota-macarena`) -> **Activo**.
  * Contenedor `minio` (MinIO S3 en el puerto `9000` API / `9001` Consola Web, bucket `inventario-docs`) -> **Activo**.
* **Base de Datos (PostgreSQL)**:
  * 28 migraciones aplicadas correctamente en el orden correspondiente (desde esquema inicial hasta catálogo de `cargos` y desvinculación de roles).
* **Proyectos Locales**:
  * **Backend (`inventory-node`)**: Compilación exitosa (`tsc --noEmit` sin advertencias).
  * **Frontend (`inventory-angular`)**: Compilación exitosa para producción (`ng build` completado).

---

## 🕒 2. Historial de Cambios Recientes

### A. Mapeo del Catálogo de Áreas (Backend & Frontend)
* **Backend**:
  * Implementación de la entidad de dominio `Area` con reglas de validación en su constructor.
  * Validación del campo `code` para asegurar que sea de formato numérico (soportando jerarquías futuras como `101.1` y bloqueando caracteres alfabéticos).
  * Relación **Muchos a Muchos (Many-to-Many)** entre Ubicaciones y Áreas mediante la tabla intermedia `location_areas`.
  * Relación **Muchos a Uno (Many-to-One)** de Responsables hacia Áreas (`responsibles.area_id`).
  * Inyección en migración de las 7 áreas principales del negocio.
* **Frontend**:
  * Integración en el formulario de creación/edición de Responsables para asignar su Área de trabajo.
  * Modificación del formulario de Ubicaciones para asociar y buscar múltiples Áreas mediante checkboxes.
  * Visualización de las áreas asignadas en la vista de lista de ubicaciones mediante etiquetas/badges y en la columna de responsables como "Rol / Área".
  * Soporte de transferencias de custodia basadas en áreas asociadas a los traslados.

### B. Mantenimiento, Trazabilidad y Recepción Directa
* **Backend**:
  * Implementación de fichas de mantenimiento (`MaintenanceReport`) con ciclo de vida (`PENDIENTE_DIAGNOSTICO`, `EN_PROCESO`, `REQUIERE_AUTORIZACION`, `ENVIADO_PROVEEDOR`, `CERRADO`).
  * Control del estado del activo: bloqueo de actualizaciones manuales del estado de un equipo si tiene un reporte de mantenimiento activo.
  * Trazabilidad automática en devoluciones/rechazos: al recibir de vuelta un traslado rechazado (`RETORNO_POR_RECHAZO`), se abre automáticamente una ficha de mantenimiento con la descripción del rechazo como diagnóstico inicial.
  * Normalización del término `'ENVIO_GARANTIA'` a **`'ENVIO_PROVEEDOR'`** para uniformidad con los reportes externos.
* **Frontend**:
  * Integración de una línea de tiempo (timeline) del historial de mantenimiento en el cajón de edición de activos.
  * Integración del flujo de **Descarte Rápido (Sin Fallas)** desde la fase de diagnóstico inicial, permitiendo liberar el activo al estado `DISPONIBLE` directamente.
  * Soporte estricto de costos evaluados en cero (`0`) tanto para estimaciones como para cobros reales de mantenimiento.
  * Generación y descarga de códigos QR para la autenticación única de recepción directa (anteriormente conocido como "enlace mágico").
  * Visualización de las notas de rechazo y justificaciones en las pantallas de traslados y en la tabla de reportes generales.

### C. Ajustes de UI, Rendimiento y UX
* **Frontend**:
  * Rediseño visual premium del Dashboard con indicadores métricos.
  * Integración de mapa OpenStreetMap (OSM) mediante cliente de geocodificación inversa para las ubicaciones físicas.
  * Bloqueo de scroll en el viewport principal (`viewport height locked`) para evitar desborde del sidebar y gráficos del dashboard.
  * Normalización del despliegue del tipo de movimiento `SUPPORT_RETURN` como *"Retorno de Préstamo"* en la interfaz de usuario.
  * Ajuste de altura dinámica del sidebar y corrección de desbordamientos visuales.
  * Ajuste de etiqueta en el selector de ubicación del formulario de activos ([add-activo-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts)), renombrando "Seleccionar bodega" a *"Ubicación Inicial"* para mayor claridad al crear nuevos equipos.
  * Integración de la tarjeta *"Disponibles (En bodega)"* en los KPIs principales del Dashboard ([dashboard.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/dashboard.component.ts)) y reestructuración responsiva de la cuadrícula de KPIs a 6 columnas en pantallas extra grandes (`xl:grid-cols-6`).

### D. Refactorización y Arquitectura Limpia
* **Backend**:
  * Normalización del uso del término `responsible` en lugar del término en español `responsable` a nivel de propiedades y clases.
  * Corrección en la carga y mapeo de las relaciones de SIMCard y activos en consultas históricas.
* **Frontend**:
  * Migración del cliente de geocodificación inversa a clases de repositorio (`GeocodingRepository`) y casos de uso (`ReverseGeocodeUseCase`) siguiendo principios DDD.

### E. Botones de Actualización (Refresh) en Listados
* **Frontend**:
  * Se añadieron botones de actualizar (refresh/reload) en los encabezados de los 4 listados principales:
    * **Ubicaciones** ([locations-list.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts))
    * **Responsables** ([responsibles.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/presentation/pages/responsables/responsables.component.ts))
    * **SIM Cards** ([sim-cards.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/presentation/pages/sim-cards/sim-cards.component.ts))
    * **Inventario de Activos** ([inventory.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/pages/inventory/inventory.component.ts))
  * Los botones están diseñados estéticamente para alinear con los botones de creación (w-10 h-10 flex items-center justify-center), usan la flecha estándar de Lucide `refresh-cw`, e implementan una micro-animación premium (`animate-spin`) que rota el icono de flechas mientras la carga de datos está activa (`loading()`).
  * Se modularizó la lógica de carga de SIM Cards en el método `fetchSimCards()` para poder ser llamado tanto en la inicialización como en la recarga manual.

### F. Resaltado Temporal en Verde para Registros Creados/Editados
* **Frontend**:
  * Se modificaron los componentes Drawer de creación y edición para emitir el identificador único del registro guardado en su evento de guardado (`saved` / `onSave`):
    * [add-activo-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts) (emite la `placa` del activo).
    * [add-location-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/location-drawer/add-location-drawer.component.ts) (emite el `code` de la ubicación).
    * [add-sim-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-sim-drawer.component.ts) (emite el `numero` de la SIM).
    * [add-responsable-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/responsable-drawer/add-responsable-drawer.component.ts) (emite el `email` del responsable).
  * Los componentes del listado capturan este evento, guardan el identificador en una señal temporal y aplican dinámicamente un fondo verde suave (`bg-emerald-50/70`) y de transición suave (`transition-all duration-500`) sobre la fila correspondiente en la tabla.
  * El resaltado se remueve automáticamente después de 4 segundos a través de un temporizador de limpieza (`setTimeout`), permitiendo al usuario identificar visualmente el registro creado o modificado sin saturar la interfaz.

### G. Paginación Local Reactiva en Listados
* **Frontend**:
  * Se implementó un motor de paginación local usando Angular Signals (`currentPage`, `pageSize` y señales computadas de control) para evitar la sobrecarga visual y mejorar la renderización en el DOM.
  * Se integró en los 4 listados principales:
    * **Ubicaciones** ([locations-list.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts))
    * **Responsables** ([responsibles.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/presentation/pages/responsables/responsables.component.ts))
    * **SIM Cards** ([sim-cards.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/presentation/pages/sim-cards/sim-cards.component.ts))
    * **Inventario de Activos** ([inventory.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/pages/inventory/inventory.component.ts))
  * **Reset Reactivo**: Mediante `effect` en el constructor de cada componente, la página activa vuelve automáticamente a la página 1 cuando el usuario realiza búsquedas o cambia cualquier filtro de selección.
  * **Diseño Premium**: Se diseñó una barra de paginación interactiva al pie de las tablas que incluye: indicador del rango actual (*"Mostrando X a Y de Z registros"*), selector de cantidad de registros por página (5, 10, 25 o 50) y botones de navegación (anterior/siguiente) con estados deshabilitados automáticos.

### H. Módulo de Catálogos y Normalización de Tipos / Placas
* **Backend (`inventory-node`)**:
  * **Casos de uso `CreateTipoActivo` y `UpdateTipoActivo`**: Se añadió normalización a **Title Case** (`"laptop"` → `"Laptop"`) y validación **case-insensitive** para prevenir nombres duplicados en base de datos.
  * **Repositorio**: Método `findByNombreInsensitive()` implementado con `ILike`.
  * **API REST**: Se añadieron endpoints `GET /api/activos/types` y `PUT /api/activos/types/:id` para gestión de tipos.
* **Frontend (`inventory-angular`)**:
  * **Nuevo Módulo de Catálogos (`/catalogs`)**: Componente `CatalogsComponent` con listado, buscador, edición inline de nombre, alternancia de estado (ACTIVO/INACTIVO) y paginación.
  * **Control de Acceso (RBAC)**: Guard `adminGuard` y filtro en `SidebarComponent` para restringir el acceso a Catálogos exclusivamente a usuarios con rol `admin`.
  * **Formulario de Activos (`AddActivoDrawerComponent`)**: Se eliminó la creación inline de tipos de activo para canalizar la gestión a través de Catálogos.
  * **Validación de Placa**: Auto-formateo dinámico `0000-000000` al escribir y validación por expresión regular `^\d{4}-\d{6}$`.

### I. Ajuste de Contenedor de Notas en Traslados y Paginación en Reportes
* **Ajuste de Notas en Traslados**:
  * En [movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts), se redujo la altura del textarea de observaciones de `4` a `2` filas (`rows="2"`), liberando espacio vertical en el formulario.
  * En el modal de detalle/despacho/recepción de traslados, se añadió scroll interno y tamaño de texto compacto (`text-xs max-h-24 overflow-y-auto`) al contenedor de notas/rechazo para evitar desbordar el modal.
* **Paginación Reactiva en Reportes**:
  * En [reports.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/reports.component.ts), se integró el motor de paginación reactiva por señales (`currentPage`, `pageSize`, `paginatedMovements`, `paginatedAltas`, `paginatedMantenimientos`).
  * Se añadió un `effect()` con `untracked()` para resetear automáticamente a la página 1 cuando el usuario cambia de pestaña o modifica los filtros de búsqueda, fechas o sedes.
  * Se añadió la barra de controles de paginación al pie de las tablas (filas por página 5/10/25/50, rango de registros y botones anterior/siguiente).

### J. Gestión y Reemplazo de Archivos Adjuntos (Facturas / Soportes)
* **Frontend (`AddActivoDrawerComponent` y `MovementsPageComponent`)**:
  * Se unificó la tarjeta interactiva para archivos cargados en **Activos** y **Movimientos**, mostrando el nombre del documento con enlace directo para **Ver / Descargar**.
  * Se integró un botón **Reemplazar** para subir un nuevo archivo en caliente si el usuario se equivocó de documento.
  * Se integró un botón **Quitar** (🗑️) para limpiar la selección si no se desea adjuntar archivo.
### K. Actualización de Identidad Visual (Logo de Flota La Macarena)
* **Frontend (`inventory-angular`)**:
  * Se sustituyeron los iconos abstractos en forma de cubo/caja por el logo oficial ilustrado del bus de **Flota La Macarena** con fondo transparente ([logo-bus.png](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/public/logo-bus.png)).
  * **Sidebar**: Integración en el encabezado superior del menú lateral sobre fondo oscuro ([sidebar.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/sidebar/sidebar.component.ts)) con la estructura `Flota La Macarena` y subtítulo `Sistema de Inventario`.
  * **Topbar / Header**: Texto tipográfico limpio `Flota La Macarena · Sistema de Inventario` en la barra superior ([layout.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/layout/layout.component.ts)), reservando el icono del bus exclusivamente para el Sidebar y Login para evitar redundancia visual.
  * **Login Page**: Integración centrada del logo ilustrado en la tarjeta de inicio de sesión ([login.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/auth/presentation/pages/login.component.ts)).
* **Keycloak Custom Theme (`flota-macarena`)**:
  * Se creó la plantilla y tema visual de Keycloak en `inventory-node/themes/flota-macarena/login` con herencia de `keycloak` base.
  * Estilos personalizados ([style.css](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena/login/resources/css/style.css)) con fondo oscuro, tarjeta blanca redondeada, botones indigo y el logo ilustrado del bus (`flota.png`).
  * Montaje de volumen en [docker-compose-keycloak.yml](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/docker-compose-keycloak.yml) (`./themes:/opt/keycloak/themes`) para persistencia en Docker.
* **Diseño Responsivo (Adaptabilidad Móvil)**:
  * **Keycloak Theme**: Reglas CSS `@media (max-width: 640px)` en [style.css](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena/login/resources/css/style.css) para escalar dinámicamente la tarjeta de login, campos de texto con tamaño anti-zoom en iOS Safari, y botones táctiles optimizados.
### L. Almacenamiento de Archivos S3-Compatible (MinIO / SeaweedFS / Local)
* **Backend (`inventory-node`)**:
  * **Puerto de Dominio ([IFileStorageService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/services/IFileStorageService.ts))**: Mantiene el contrato agnóstico para `uploadBase64()`, `delete()` y `getSignedUrl()`.
  * **Adaptador S3 ([S3StorageAdapter.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/S3StorageAdapter.ts))**: Implementación con `@aws-sdk/client-s3` compatible con MinIO, SeaweedFS, Cloudflare R2 y AWS S3 real.
  * **Adaptador Local ([LocalDiskStorageAdapter.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/LocalDiskStorageAdapter.ts))**: Mantiene el soporte de guardado en la carpeta física `/uploads` para pruebas o entornos sin servidor S3.
  * **Factory de Selección ([StorageAdapterFactory.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/StorageAdapterFactory.ts))**: Alternancia automática del proveedor mediante la variable de entorno `STORAGE_PROVIDER=s3` o `STORAGE_PROVIDER=local`.
  * **Infraestructura Docker ([docker-compose-keycloak.yml](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/docker-compose-keycloak.yml))**: Integración del contenedor `minio` (`:9000` API S3 / `:9001` Consola Web) y `minio-init` para la creación automática del bucket `inventario-docs`.
* **Frontend (`inventory-angular`)**:
  * **Acceso Directo a Factura en Inventario**: Integración de botón badge `📄 Factura` posicionado verticalmente debajo del código de la Placa ([inventory.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/pages/inventory/inventory.component.ts)) para mantener la alineación horizontal limpia de la tabla y abrir directamente la factura en una nueva pestaña.
  * **Visualización de Soportes en Traslados**: Integración del bloque de *"📎 Soportes Adjuntos"* en las tarjetas de movimientos ([movement-item.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-item/movement-item.component.ts)) con acceso a `🚚 Soporte Envío` y `📦 Soporte Recepción`.
  * **Centro de Auditoría y Reportes**:
    * **Pestaña Auditoría de Traslados**: Se agregó la columna **"Soportes"** en la tabla de reportes ([reports.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/reports.component.ts)) mostrando botones directos para `🚚 Envío` y `📦 Recepción`.
    * **Pestaña Altas e Ingresos**: Se agregó la columna **"Factura Adjunta"** con acceso directo `📄 Factura`.
    * **Exportación CSV**: Se incluyeron las columnas `'Soporte Envío URL'`, `'Soporte Recepción URL'` y `'URL Factura'` en la generación y descarga dinámica de archivos CSV.

### M. Auditoría Forense de Documentos y Prevención de Fraude (`activo_document_history`)
* **Backend (`inventory-node`)**:
  * **Tabla `activo_document_history` ([ActivoDocumentHistoryEntity.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/ActivoDocumentHistoryEntity.ts))**: Registra imborrablemente el historial de cambios en facturas o precios de compra, incluyendo la URL anterior, URL nueva, precio anterior, precio nuevo, usuario de Keycloak, justificación y estampa de tiempo.
  * **Trazabilidad Automática ([UpdateActivo.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/UpdateActivo.ts))**: Intercepta modificaciones a `facturaUrl` o `precioCompra` y exige una justificación de auditoría obligatoria.
  * **Persistencia de Documento Soporte en Movimientos ([RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts))**: Mapeo y guardado explícito del campo `documentUrl` enviado en el registro inicial a `evidenceUrl` en PostgreSQL para visibilidad inmediata en tarjetas y reportes.
  * **Endpoint REST ([ActivoController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts))**: Habilitado `GET /api/activos/:id/audit-history`.
* **Infraestructura Docker ([docker-compose-keycloak.yml](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/docker-compose-keycloak.yml))**:
  * Habilitado el versionado automático de objetos en MinIO (`mc version enable myminio/inventario-docs`), asegurando que ningún binario pasado se destruya en el repositorio S3.
* **Frontend (`inventory-angular`)**:
  * **Justificación Obligatoria ([add-activo-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts))**: Se despliega un bloque de justificación auditada de color ámbar al detectar modificaciones a la factura o precio en activos existentes.
  * **Sección de Traza de Auditoría**: Visualización de la línea de tiempo **"📜 Traza de Auditoría de Facturas"** en el cajón de edición, permitiendo revisar y abrir soportes pasados.
  * **Carga Directa de Archivo en Modal Despachar/Recibir ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**: Se transformó el campo del modal de despacho/recepción de una caja simple de texto a una caja interactiva de carga de archivos (PDF, PNG, JPG, WEBP, etc.) guardando directamente en MinIO/S3 con opción secundaria de pegar URL si fuera requerido.

### N. Independencia y Separación de 3 Soportes Documentales en Traslados (`document_url`, `evidence_url`, `received_evidence_url`)
* **Backend (`inventory-node`)**:
  * **Migración `1782000000000-AddDocumentUrlToMovements.ts`**: Creación de la columna `document_url TEXT NULL` en la tabla `movements`.
  * **Entidad de Dominio ([Movement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Movement.ts))**: Separación explícita de `documentUrl` (Comodato / Acta inicial al registrar) de `evidenceUrl` (Guía de Envío al despachar) y `receivedEvidenceUrl` (Foto / Acta al recibir).
  * **Caso de Uso ([RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts))**: Asignación de `documentUrl` en el registro inicial dejando `evidenceUrl` intacto para la fase de despacho.
* **Frontend (`inventory-angular`)**:
  * **Tarjeta de Movimiento ([movement-item.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-item/movement-item.component.ts))**: Visualización de los 3 chips de descarga por separado (`📋 Comodato/Acta`, `🚚 Soporte Envío`, `📦 Soporte Recepción`).
  * **Modal de Despacho ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**: Muestra el Comodato inicial en modo lectura y solicita la Guía de Despacho en un campo de carga independiente sin sobreescribir el documento previo.
  * **Centro de Reportes y CSV ([reports.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/reports.component.ts))**: Inclusión del chip `📋 Comodato ↗` y exportador CSV con la columna `'Comodato/Acta URL'`.

### O. Reglas Estrictas de Integridad Logística (Inactivación Cruzada de SIM Cards y Activos)
* **Regla 1 (SIM Card → Activo)**:
  * **Backend ([UpdateSIMCard.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/sim-card/UpdateSIMCard.ts) & [SIMCard.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/SIMCard.ts))**: Validación que impide cambiar el estado a `BAJA` / Inactiva si la tarjeta SIM tiene un `activoId` asociado, retornando error descriptivo con la placa del equipo.
  * **Frontend ([add-sim-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-sim-drawer.component.ts))**: Deshabilitación de la opción `Inactiva (Baja)` y despliegue de alerta en amarillo exigiendo desvincularla del equipo previamente.
* **Regla 2 (Activo → SIM Cards)**:
  * **Backend ([UpdateActivo.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/UpdateActivo.ts))**: Validación antes de cambiar el estado a `BAJA` verificando si posee tarjetas SIM asignadas (`activo.simCards`).
  * **Frontend ([add-activo-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts))**: Bloqueo y aviso al usuario para desvincular las SIM Cards del dispositivo antes de darlo de baja.
* **Limpieza Diagnóstica de Compilación**:
  * Resolución de 5 advertencias extendidas de Angular `NG8107` en [add-sim-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-sim-drawer.component.ts) mediante la simplificación de llamadas de encadenamiento opcional dentro del contexto garantizado `@if (simCard)`.

### P. Proyecto Independiente de Pruebas Automatizadas E2E (Playwright)
* **Proyecto Desacoplado (`/home/tecnologia17/desarrollo/inventory-e2e`)**:
  * Estructura 100% aislada fuera del workspace de `cross_Inventory` para no alterar el paquete de producción.
  * Integración con Chromium en modo `headless`, `headed` y `ui`.
  * **Manejador de Autenticación Reutilizable**: Intercepción de SSO en Keycloak (`testuser` / `123456`).
  * **Fixtures Reales (`fixtures/`)**: Binarios PDF, PNG y JPG para simular la subida y descarga de archivos en MinIO/S3.
  * **Motor de Auditoría Global (`global_audit_sweep.spec.ts`)**: Escanéo automatizado de los 8 módulos principales capturando errores de consola JS (`console.error`), excepciones no controladas en Angular (`pageerror`) y errores de red HTTP (`≥ 400`), produciendo el informe autogenerado `AUDIT_REPORT.md` (`8 passed - 33.5s`).
  * **Pruebas de Integridad de Inactivación (`03_integridad_inactivacion.spec.ts`)**: Cobertura E2E de las reglas de bloqueo cruzado de SIM Cards y Activos (`2 passed - 11.5s`).

### Q. Proveedor de Correos Corporativo (API REST Interna & SMTP), Auditoría Forense & Selector Contextual
* **Backend (`inventory-node`)**:
  * **Adaptador API REST ([HttpApiEmailService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/HttpApiEmailService.ts))**: Integración con el microservicio interno de correo de Flota La Macarena (`http://10.10.20.123:8016/send-mail`) enviando payload JSON estructurado con `concepto`, `uuid`, `to`, `cc`, `bcc`, `subject`, `body` (HTML) y soporte de archivos adjuntos en Base64 con fallback obligatorio `[{ filename: "", mimetype: "", content: "" }]`.
  * **Auditoría Forense (`notification_uuid`)**: Migración `1782100000000-AddNotificationUuidToMovements.ts` y persistencia en la tabla `movements` del UUID devuelto por la API de correo tras el registro exitoso del movimiento.
  * **Copias Administrativas Globales**: Soporte en backend (`MAIL_DEFAULT_CC` y `MAIL_DEFAULT_BCC`) para incluir destinatarios clave de TI/Auditoría en copia oculta sin saturar el selector visual del frontend.
  * **Adaptador SMTP ([NodemailerEmailService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NodemailerEmailService.ts))**: Adaptador SMTP con `nodemailer` preservado como respaldo.
  * **Plantilla HTML Corporativa**: Diseño responsivo premium con identidad de Flota La Macarena, resumen de ruta, tabla de activos, observaciones, enlaces directos a soportes adjuntos y pie de página institucional.
  * **Fábrica de Inyección ([EmailServiceFactory.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/EmailServiceFactory.ts))**: Alternancia dinámica vía `EMAIL_PROVIDER=api | smtp | console`.
### R. Matriz de Notificaciones Automáticas por Tipo de Evento & Notificación de Recepción
* **Persistencia PostgreSQL (`inventory-node`)**:
  * Migración `1782200000000-CreateNotificationRecipientsTable.ts` que crea la tabla `notification_recipients` (`id`, `email`, `nombre`, `area`, `tipo_copia`, `is_active`, `created_at`, `updated_at`).
  * Migración `1782300000000-AddEventosToNotificationRecipients.ts` agregando la columna `eventos text` (array serializado) para suscripción granular por evento.
* **Catálogo de Eventos del Negocio**:
  * `DESPACHO_TRASLADO`: Envío o salida de traslado/reasignación.
  * `RECEPCION_TRASLADO`: Confirmación de entrega física en destino con acta/firma digital.
  * `BAJA_ACTIVO`: Baja definitiva de activos (Contabilidad y Activos Fijos).
  * `HURTO_PERDIDA`: Reporte de hurto/pérdida con denuncio legal obligatorio (Restringido a rol `ADMIN`, notifica a Jurídica y Seguridad).
  * `MANTENIMIENTO`: Ingreso o salida técnica de taller.
  * `TODOS`: Suscripción global para buzones de Auditoría / Control Interno.
* **Notificación de Recepción y Cierre ([ReceiveMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveMovement.ts))**:
  * Al completar la recepción física en destino, se despacha automáticamente el correo de confirmación de entrega con sello verde, detalle de custodias y el soporte digital firmado adjunto en Base64 a los buzones suscritos a `RECEPCION_TRASLADO`.
* **Flujo Transaccional de Hurto / Pérdida (`HURTO_PERDIDA`)**:
  * **Seguridad y Acceso**: Restringido exclusivamente al rol `ADMIN` en la interfaz (`movements.component.ts`) y validado en el caso de uso (`RegisterMovement.ts`).
  * **Reglas de Negocio**:
    1. Exige obligatoriamente el soporte de denuncio policial (Fiscalía / Policía Nacional) cargado a MinIO/S3.
    2. Cambia automáticamente el estado del activo a `BAJA` (inactivado de forma permanente).
    3. Cierra de forma inmediata el movimiento con estado `RECEIVED` en la misma sede del custodio.
    4. Despacha notificación automática con asunto `🚨 [Seguridad/Inventario] Reporte de Hurto / Pérdida` y el denuncio adjunto a todos los buzones suscritos a `HURTO_PERDIDA`.
* **Frontend Angular (`/catalogs` y `/movements`)**:
  * [catalogs.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/pages/catalogs/catalogs.component.ts) actualizado con:
    - Selector interactivo de chips/checkboxes para eventos con descripciones claras.
    - Columna de eventos suscritos con badges codificados por color.
    - Búsqueda en vivo por nombre, correo, área o tipo de evento.
  * [movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts) actualizado con:
    - Opción `🚨 Reporte de Hurto / Pérdida` disponible solo para administradores.
    - Banner de advertencia legal rojo y bloqueo de campos irrelevantes de traslado.
    - Validación de adjunto de denuncio antes del envío.

### S. Control de Acceso basado en Roles (RBAC con Keycloak) & Arquitectura Zero-Trust
* **Frontend (`inventory-angular`)**:
  * **Servicio Centralizado de Roles (`RoleService`)**:
    * Lectura directa y reactiva de los roles del token JWT de Keycloak (`realm_access.roles`) con señales computadas (`isAdmin`, `isCoordinador`, `isTecnico`, `isConsultor`, `hasAnyRole`).
    * Asignación dinámica de etiquetas legibles y esquemas de color por rol (`admin` = Rose/Rojo, `coordinador` = Ámbar, `tecnico` = Índigo, `consultor` = Esmeralda, `Sin Rol` = Slate/Gris).
  * **Visibilidad Condicional de Módulos (`SidebarComponent`)**:
    * Se añadió la propiedad `visible?: () => boolean` a los elementos de navegación.
    * Módulo `SIM Cards` oculto para usuarios con rol `tecnico`.
    * Módulo `Mantenimiento` oculto para usuarios con rol `consultor`.
    * Módulo `Catálogos` restringido exclusivamente al rol `admin`.
  * **Seguridad Zero-Trust para Cuentas sin Rol Asignado**:
    * En `SidebarComponent`: Cuando `!roleService.hasAnyRole()`, la lista de navegación retorna vacía y se presenta una tarjeta con candado de advertencia ("Sin acceso - Tu cuenta no tiene ningún rol asignado en Keycloak").
    * En `LayoutComponent`: Cuando `!roleService.hasAnyRole()`, se bloquea el renderizado de `<router-outlet />` en el contenedor `<main>`, mostrando una vista informativa de "Acceso no autorizado" con los pasos para solicitar roles al administrador.

### T. Desacople y Eliminación Definitiva de la Tabla `roles` en Base de Datos
* **Base de Datos (`inventory-node`)**:
  * **Migración `1782400000000-DropRolesTableAndRemoveRoleIdFromResponsables.ts`**:
    * Eliminación de la clave foránea `FK_3e139c8e888b43ab5ac5d2b94ce` en `responsables`.
    * Eliminación de la columna `role_id` en `responsables`.
    * Eliminación definitiva de la tabla `roles` con `DROP TABLE IF EXISTS "roles"`.
* **Backend (`inventory-node`)**:
  * **Dominio & Casos de Uso**:
    * Remoción de la propiedad y validación obligatoria de `role` en la entidad [`Responsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Responsible.ts).
    * Actualización de [`CreateResponsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/responsible/CreateResponsible.ts) y [`UpdateResponsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/responsible/UpdateResponsible.ts) desacoplándolos de `IRoleRepository`.
  * **Persistencia TypeORM**:
    * Desacople en [`ResponsibleEntity.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/ResponsibleEntity.ts) y [`data-source.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/data-source.ts).
    * Limpieza de relaciones y `leftJoinAndSelect` hacia `role` en los repositorios de Responsables, Activos, SIM Cards y Movimientos.
    * Eliminación de las rutas obsoletas `/api/responsibles/roles`.
* **Frontend (`inventory-angular`)**:
  * **Formulario de Responsable ([add-responsable-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/responsable-drawer/add-responsable-drawer.component.ts))**:
    * Eliminación del campo y selector de Rol de sistema.
    * Reorganización visual uniendo **Teléfono** y **Área / Departamento** en una cuadrícula equilibrada de dos columnas.
  * **Listado de Responsables ([responsables.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/presentation/pages/responsables/responsables.component.ts))**:
    * Sustitución del filtro "Cualquier Rol" por **"Cualquier Área"** conectado con `GetAllAreasUseCase`.
    * Encabezado de columna actualizado a **"Área / Departamento"** con badges codificados por área.
  * **Módulo de Movimientos ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
    * Limpieza de los selectores de destinatario mostrando `Nombre — Área` sin dependencias de rol.

### U. Protección de Rutas por URL (Route Guards) & Purgado de Código Huérfano de Roles
* **Route Guards en Frontend (`inventory-angular`)**:
  * [role-guards.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/auth/guards/role-guards.ts):
    * `simCardGuard`: Impide el acceso a usuarios con rol `tecnico` a la URL directa `/sim-cards`, redirigiendo automáticamente a `/inventory`.
    * `maintenanceGuard`: Impide el acceso a usuarios con rol `consultor` a la URL directa `/maintenance`, redirigiendo automáticamente a `/inventory`.
  * [app.routes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.routes.ts): Protegidas las rutas `/sim-cards` con `[simCardGuard]` y `/maintenance` con `[maintenanceGuard]`.
* **Purgado Completo de Código Huérfano de Roles**:
  * **Backend (`inventory-node`)**:
    * Eliminados archivos de capas obsoletas: `RoleEntity.ts`, `RoleMapper.ts`, `TypeORMRoleRepository.ts`, `Role.ts`, `IRoleRepository.ts`, y la carpeta `src/application/use-cases/role/`.
  * **Frontend (`inventory-angular`)**:
    * Eliminados: `role.model.ts`, `get-all-roles.use-case.ts`, y referencias residuales en `responsable.repository.ts` y `http-responsable.repository.ts`.

### V. Catálogo de Cargos / Puestos Organizacionales (Backend, Frontend & Base de Datos)
* **Diferenciación Arquitectural Clave**:
  * **Roles (Keycloak)**: Privilegios de acceso y seguridad dentro de la aplicación (`admin`, `coordinador`, `tecnico`, `consultor`).
  * **Cargos (PostgreSQL / App)**: Puestos de trabajo de los empleados en la empresa Flota La Macarena (*Auxiliar*, *Analista*, *Coordinador*, *Conductor*, *Técnico*, etc.).
* **Base de Datos (`inventory-node`)**:
  * **Migración `1782500000000-CreateCargosTableAndAddCargoIdToResponsables.ts`**:
    * Creación de tabla `cargos` (`id uuid PRIMARY KEY`, `nombre varchar UNIQUE`, `estado varchar DEFAULT 'ACTIVO'`, timestamps).
    * Poblado inicial (Seed) con 8 cargos estándar de la compañía.
    * Alteración de la tabla `responsables` agregando la columna `cargo_id uuid NULL` con restricción de clave foránea `FK_responsables_cargo_id` hacia `cargos(id)` configurada con `ON DELETE SET NULL`.
* **Backend (`inventory-node`)**:
  * **Clean Architecture en Módulo de Cargos**:
    * Dominio: [`Cargo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Cargo.ts), [`ICargoRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/ICargoRepository.ts).
    * Casos de uso: `GetAllCargos`, `CreateCargo` (normalización Title Case e insensitive duplicate check), `UpdateCargo`, `ToggleCargoStatus`.
    * Infraestructura & Persistencia: `CargoEntity`, `CargoMapper`, `TypeORMCargoRepository`, registrado en `data-source.ts`.
    * API HTTP: `CargoController` y `CargoRoutes` montadas en `/api/cargos` protegidas con JWT.
  * **Asociación en Responsables**:
    * Relación `@ManyToOne(() => CargoEntity)` en `ResponsibleEntity`.
    * Soporte para `cargo` en `Responsible` (dominio), `ResponsibleMapper` (persistencia con soporte para nulidad), y casos de uso `CreateResponsible` y `UpdateResponsible`.
    * Consultas de repositorio actualizadas para cargar la relación `cargo` vía `leftJoinAndSelect`.
* **Frontend (`inventory-angular`)**:
  * **Capa de Dominio & Casos de Uso**:
    * `Cargo`, `CargoRepository`, `HttpCargoRepository`, `GetAllCargosUseCase`, `CreateCargoUseCase`, `UpdateCargoUseCase`, `ToggleCargoStatusUseCase`.
  * **Módulo de Catálogos ([catalogs.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/pages/catalogs/catalogs.component.ts))**:
    * Tercera pestaña interactiva `"Cargos / Puestos"` con conteo reactivo de registros.
    * Formulario inline de alta de cargos con normalización a Title Case.
    * Tabla con edición inline de nombres, buscador reactivo en vivo, switches de estado Activo/Inactivo y paginación.
  * **Drawer de Responsable ([add-responsable-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/responsable-drawer/add-responsable-drawer.component.ts))**:
    * Selector desplegable de Cargo enlazado al formulario reactivo (`cargo`).
    * Filtro reactivo que muestra solo cargos con estado `ACTIVO`.
    * Soporte para selección, edición y limpieza de cargo.
  * **Listado de Responsables ([responsables.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/presentation/pages/responsables/responsables.component.ts))**:
    * Encabezado de columna actualizado a **"Área / Cargo"**.
    * Despliegue de badge estilizado para el área y badge con icono para el cargo asignado.
    * Búsqueda en tiempo real habilitada para filtrar también por nombre de cargo.

### W. Patrón de Búsqueda Unificada (Unified Search Pattern) en Módulo de Activos
* **Estrategia Arquitectónica de Cero Disrupción ("Expand and Contract")**:
  * Para prevenir la proliferación excesiva de endpoints redundantes y optimizar la forma en que se realizan las consultas, se unificó la búsqueda y filtrado de activos en un único endpoint enriquecido: `GET /api/activos`.
  * **Retrocompatibilidad Absoluta (Cero "Corte de Cables")**:
    * Si se invoca `GET /api/activos` sin parámetros en la query string, el backend conserva el comportamiento heredado retornando el arreglo plano `Activo[]`, garantizando que módulos como Responsables, Reportes y Movimientos continúen operando con total normalidad.
    * Si se invoca `GET /api/activos` con al menos un parámetro de búsqueda (`search`, `tipoActivoId`, `locationId`, `responsibleId`, `estado`, `page`, `limit`), el backend ejecuta la consulta server-side en PostgreSQL y retorna la estructura paginada `{ data: Activo[], total, page, limit, totalPages }`.
* **Backend (`inventory-node`)**:
  * **Capa de Dominio**:
    * Contratos `SearchActivosQuery` y `SearchActivosResult` en [SearchActivosQuery.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/SearchActivosQuery.ts).
    * Extensión de la interfaz de dominio [IActivoRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/IActivoRepository.ts) con el método `search(query: SearchActivosQuery): Promise<SearchActivosResult>`.
    * Nuevo caso de uso [SearchActivos.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/SearchActivos.ts).
  * **Persistencia TypeORM**:
    * Implementación en [TypeORMActivoRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMActivoRepository.ts) usando `createQueryBuilder`, con `ILIKE` en placa, serial, marca y modelo, filtros exactos por tipo, sede, custodio y estado, ordenación cronológica descendente y paginación con `skip()`, `take()` y `getManyAndCount()`.
  * **Controlador HTTP y Swagger OpenAPI**:
    * [ActivoController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) actualizado con el método `getAll()` unificado.
    * Documentación exhaustiva en Swagger OpenAPI con todos los query parameters y esquemas de respuesta `oneOf` (plano vs paginado).
* **Frontend (`inventory-angular`)**:
  * **Dominio & Casos de Uso**:
    * Modelos `SearchActivosFilters` y `SearchActivosResponse` en [activo.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/activo.model.ts).
    * Repositorio abstracto [activo.repository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/repositories/activo.repository.ts) y adaptador [http-activo.repository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/infrastructure/adapters/http-activo.repository.ts) con soporte para `HttpParams`.
    * Nuevo caso de uso [search-activos.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/application/use-cases/search-activos.use-case.ts).
  * **Vista de Inventario ([inventory.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/pages/inventory/inventory.component.ts))**:
    * Búsqueda y paginación conectadas directamente al servidor PostgreSQL.
    * Búsqueda en texto con debounce reactivo de 300 ms (`Subject`, `debounceTime`, `distinctUntilChanged`) para optimizar el tráfico de red.
    * Reinicio automático de la paginación a la página 1 ante cambios de filtros o tamaño de página.
    * Conexión fluida con los contadores de paginación (`totalActivos`, `startIndex`, `endIndex`, `totalPages`).

### X. Nuevo Perfil de Acceso: Auxiliar de Inventario (`AUXILIAR_INVENTARIO`)
* **Propósito Operativo**:
  * Perfil diseñado específicamente para la logística de traslados y custodia de activos, otorgando acceso completo al registro y confirmación de movimientos y a la administración de responsables, pero protegiendo el inventario base en modo de solo consulta.
* **Frontend (`inventory-angular`)**:
  * **Servicio de Roles ([role.service.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/auth/services/role.service.ts))**:
    * Soporte para el rol `auxiliar_inventario` / `AUXILIAR_INVENTARIO` en Keycloak.
    * Identidad visual: Etiqueta **"Auxiliar de Inventario"** con avatar y badge en color **Púrpura / Violeta** (`bg-purple-600`).
    * Permisos:
      * `canRegisterMovement`: Habilitado para registro y flujo operativo de traslados (excluyendo Hurto/Pérdida reservado a `admin`).
      * `canManageResponsables`: Habilitado para crear y editar colaboradores, áreas y cargos.
      * `canCreateActivo`, `canEditActivo`, `canDeleteActivo`: Deshabilitados (solo consulta).
      * `canManageLocations`: Deshabilitado (solo consulta).
      * `canRegisterMaintenance`: Deshabilitado.
      * `canAccessCatalogs`: Deshabilitado.
  * **Menú Lateral ([sidebar.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/sidebar/sidebar.component.ts))**:
    * Visible: Dashboard, Activos, Ubicaciones, Movimientos, SIM Cards, Responsables y Reportes.
    * Oculto: Mantenimiento y Catálogos.
  * **Route Guards ([role-guards.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/auth/guards/role-guards.ts))**:
    * Bloqueo por URL hacia `/maintenance` para usuarios con rol `auxiliar_inventario`.
  * **Layout ([layout.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/layout/layout.component.ts))**:
    * Actualizado el mensaje de advertencia para cuentas sin rol reconociendo `auxiliar_inventario`.

### Y. Actualización de Favicon e Identidad de Navegador (Favicon FLM)
* **Frontend (`inventory-angular`)**:
  * Sustitución del icono predeterminado de Angular por el favicon oficial de Flota La Macarena ([favico_flm.png](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/assets/favico_flm.png)).
  * Sincronización en la carpeta estática `public/` (`public/favico_flm.png`, `public/favicon.png` y reemplazo de `public/favicon.ico`).
  * [index.html](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/index.html) actualizado con enlaces de icono `<link rel="icon" type="image/png" href="favico_flm.png" />` e icono alternativo para máxima compatibilidad cross-browser, además del título limpio `Flota La Macarena · Sistema de Inventario`.

### Z. Remediación de Seguridad, QA y Preparación para Producción (Production Readiness)
* **Frontend (`inventory-angular`)**:
  * **Entorno de Producción ([environment.prod.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/environments/environment.prod.ts))**: Creación de configuración productiva con resolución dinámica de host (`window.location.hostname` y protocolo), garantizando compatibilidad tanto en despliegues con Nginx/Reverse Proxy (vía `/api`) como en servidores con puertos directos.
  * **Reemplazo de Archivos ([angular.json](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/angular.json))**: Configurado `fileReplacements` en la configuración `production` para sustituir automáticamente `environment.ts` por `environment.prod.ts` al compilar el bundle final.
* **Backend (`inventory-node`)**:
  * **CORS y Red Dinámica ([index.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/index.ts))**:
    * Soporte para `process.env.CORS_ORIGIN` admitiendo múltiples orígenes separados por coma (ej. `http://localhost:4200,https://inventario.flotalamacarena.com`) o comodín.
    * Soporte para puerto dinámico `process.env.PORT || 3000`.
    * Advertencia de seguridad en consola si `SESSION_SECRET` se encuentra en su valor por defecto en entornos de producción.
  * **Persistencia TypeORM & PostgreSQL ([data-source.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/data-source.ts))**:
    * **Confirmación de Motor**: Se ratifica a **PostgreSQL** como motor de base de datos definitivo para producción, aprovechando la indexación nativa de UUIDs (16 bytes), soporte nativo de extensiones y las 22 migraciones activas sin necesidad de refactorización ni riesgos de dialecto SQL.
    * Carga de `.env` vía `dotenv.config()`.
    * Parametrización dinámica con variables de entorno (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_LOGGING`) conservando fallbacks locales seguros para desarrollo.
    * Creación de la plantilla documentada [inventory-node/.env.example](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env.example) para despliegues productivos.
    * Desactivación automática del logging SQL en producción (`logging: false`) para evitar saturación de I/O y exposición de datos en consola.
    * Configuración de rutas de migraciones para código compilado en `dist/` en producción.
  * **Validación SSL ([NominatimGeocodingService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NominatimGeocodingService.ts))**:
    * Eliminado el bypass incondicional de certificados SSL (`NODE_TLS_REJECT_UNAUTHORIZED = '0'`), condicionándolo exclusivamente a `ALLOW_INSECURE_TLS === 'true'`.
  * **Automatización de Build ([package.json](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/package.json))**:
    * Añadido el script oficial `"build": "tsc"` para integración continua y contenedores Docker.

### AA. Drill-Down Interactivo por Modelo en Dashboard (Tipo → Modelo)
* **Problema de Negocio**:
  * La gráfica de "Inventario por tipo" agrupaba los activos solo por tipo (ej. *Smart Pos: 141*), ocultando la distribución por modelo (CS10: 60, CS30: 25, Apollo: 40, Top Wise: 16), información crítica para la gestión de stock en producción.
* **Backend (`inventory-node`)**:
  * **Caso de Uso ([GetDashboardSummary.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/GetDashboardSummary.ts))**:
    * Nuevo campo `modelStacked` en la interfaz `DashboardSummary`: estructura jerárquica `Record<tipo, Record<modelo, { disponible, asignado }>>` que agrupa cada activo por su `tipoActivo.nombre` y luego por su `modelo`.
    * Cero breaking change: el campo se añade aditivamente sin alterar los datos existentes (`typeStacked`, `typeBaja`, `typeMantenimiento`).
* **Frontend (`inventory-angular`)**:
  * **Modelo ([dashboard.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/domain/models/dashboard.model.ts))**:
    * Extensión de la interfaz `DashboardMetrics` con el campo `modelStacked`.
  * **Dashboard ([dashboard.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/dashboard.component.ts))**:
    * **Drill-Down interactivo**: Al hacer clic en una barra de tipo, la gráfica transiciona con animación `slideIn` al desglose por modelo dentro de ese tipo.
    * **Botón "← Volver a Tipos"**: Badge indigo que regresa a la vista original con animación fluida.
    * **Señal computada `activeChartData()`**: Alterna entre `deviceTypeStacked()` y `modelDrillDownData()` según el estado del drill-down.
    * **Señal `drillDownType`**: Controla qué tipo está expandido; `null` indica la vista principal por tipo.
    * **Tooltips contextuales**: En la vista por tipo muestran el hint *"Clic para ver modelos →"*; en la vista drill-down muestran solo los conteos.
    * **Ordenamiento**: Los modelos se ordenan descendentemente por total de stock para priorizar los de mayor volumen.

### BB. Explorador Dinámico en Hero Banner y Sincronización de KPIs Operativos (Tipo ➔ Modelo)
* **Objetivo y Necesidad Operativa**:
  * Permitir al usuario consultar la salud operativa y distribución por estados (En uso, Disponible, En mantenimiento, Dados de baja, Rechazados, En tránsito) tanto a nivel global como filtrando ágilmente por una categoría tecnológica (Tipo) o por un modelo específico (ej. *CS10, CS30, Apollo*), reflejando estos datos tanto en el banner principal como en las 6 tarjetas de KPIs operativas.
* **Backend (`inventory-node`)**:
  * **Caso de Uso ([GetDashboardSummary.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/GetDashboardSummary.ts))**:
    * Agregada la interfaz `StateDistribution` con el desglose de los 6 estados.
    * Incorporados los campos `stateDistributionByType` y `stateDistributionByModel` a `DashboardSummary`, procesados en una sola pasada $O(N)$ sobre los activos para máxima eficiencia en memoria.
* **Frontend (`inventory-angular`)**:
  * **Modelo ([dashboard.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/domain/models/dashboard.model.ts))**:
    * Exportada la interfaz `StateDistribution` e integrados los campos a `DashboardMetrics`.
  * **Dashboard ([dashboard.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/dashboard.component.ts))**:
    * **Filtros en cascada en Banner Hero**: Controles estilizados con temática oscura/glassmorphism para seleccionar Tipo y Modelo, con botón píldora para restablecer a Global.
    * **Banner Reactivo**: El total numérico, la gráfica de dona SVG y la tabla de desglose por estados se adaptan en 0 ms de latencia gracias a Signals (`activeBannerDistribution`, `bannerStatesLegend`).
    * **Sincronización Total de KPIs**: Las 6 tarjetas inferiores (Tasa de Utilización con gráfico radial, Disponibles, En Mantenimiento, Dados de Baja, Rechazado/Novedad, En Tránsito) computan dinámicamente sus valores y textos descriptivos contextuales según el filtro activo.

### CC. Filtro y Visualización por Tipo de Ubicación (Oficina, Bodega, Regional, Proveedor)
* **Objetivo**:
  * Permitir filtrar y agrupar las ubicaciones por su tipo desde la barra de filtros de la lista de ubicaciones, facilitando la distinción entre oficinas administrativas/agencias, bodegas de stock y otros puntos físicos.
* **Backend (`inventory-node`)**:
  * **Entidad de Dominio ([Location.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Location.ts))**:
    * Garantizada la serialización consistente del atributo `tipo` en el método `toJSON()`, asegurando que el frontend reciba siempre la clasificación sin depender de valores por defecto en memoria.
* **Frontend (`inventory-angular`)**:
  * **Componente ([locations-list.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts))**:
    * **Filtro reactivo**: Añadida la señal `typeFilter` y el selector en la barra superior junto al buscador y filtro de estado.
    * **Columna "Tipo" en la tabla**: Nueva columna con badges estilizados por categoría.
    * **Reinicio automático de paginación**: El `effect()` de paginación reacciona a cambios en `typeFilter()` restableciendo a la página 1.
    * **Colspan dinámico**: Ajustado el `colspan` de las filas expandibles para adaptarse a la nueva columna sin desalinear la estructura.

### DD. Rediseño y Alineación del Modelo Operativo de Sedes / Oficinas
* **Contexto y Necesidad de Negocio**:
  * Las categorías genéricas previas no reflejaban la operación real de la empresa:
    * Las bodegas registradas no eran almacenes genéricos, sino puntos técnicos de TI donde se reciben equipos comprados y se realiza soporte y mantenimiento (`Calle 127` y `Calle 24`).
    * Las terminales (Salitre y Villavicencio) y agencias principales operan con las mismas atribuciones que oficinas de la empresa.
    * Se diferencian claramente las sedes propias de las agencias de contratistas externos y talleres/proveedores.
  * Se acordó la siguiente taxonomía de negocio:
    1. **`PUNTO_TI`** (*Punto TI / Soporte* 🛠️)
    2. **`OFICINA_PROPIA`** (*Oficina Propia* 🏢 - incluye terminales y oficinas directas)
    3. **`CONTRATISTA`** (*Agencia Contratista* 🤝)
    4. **`PROVEEDOR`** (*Proveedor Externo* 🏬)
* **Base de Datos (PostgreSQL)**:
  * Migradas las 96 sedes existentes:
    * Las 2 bodegas de TI actualizadas a `PUNTO_TI`.
    * Las 92 oficinas actualizadas a `OFICINA_PROPIA`.
    * Proveedores y regionales existentes preservados.
* **Backend (`inventory-node`)**:
  * **Entidad de Dominio ([Location.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Location.ts))**:
    * Actualizado el enum `TipoLocation` con los nuevos valores y valor por defecto `OFICINA_PROPIA`.
  * **Persistencia TypeORM ([LocationEntity.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/LocationEntity.ts))**:
    * Columna `@Column({ default: 'OFICINA_PROPIA' })`.
  * **Casos de Uso ([UpdateActivo.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/UpdateActivo.ts), [RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts), [GetActivoMetadata.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/GetActivoMetadata.ts))**:
    * Actualizadas las validaciones de mantenimiento, traslados y recepción de compras para validar contra `TipoLocation.PUNTO_TI` y `TipoLocation.PROVEEDOR` (manteniendo retrocompatibilidad con registros `'BODEGA'`).
* **Frontend (`inventory-angular`)**:
  * **Modelos ([location.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/domain/models/location.model.ts))**:
    * Tipo `LocationTipo` con soporte completo de `'PUNTO_TI' | 'OFICINA_PROPIA' | 'CONTRATISTA' | 'PROVEEDOR'`.
  * **Filtro y Tabla ([locations-list.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts))**:
    * Selector de tipo con etiqueta por defecto concisa: `🏢 Todas las Sedes`.
    * Badges estilizados por color: Ámbar para *Punto TI / Soporte*, Azul para *Oficina Propia*, Púrpura para *Agencia Contratista* y Gris para *Proveedor Externo*.
  * **Drawer de Creación/Edición ([add-location-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/location-drawer/add-location-drawer.component.ts))**:
    * Opciones actualizadas en el formulario reactivo y valor por defecto `OFICINA_PROPIA`.
  * **Módulo de Traslados y Movimientos ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
    * Reglas de validación y filtros de destino alineados para permitir movimientos hacia y desde Puntos TI / Soporte en flujos de mantenimiento y traslados.

---




## 🎯 3. Lineamientos y Convenciones para Futuros Cambios
1. **Exclusión de Google Apps Script**: Cualquier cambio funcional o de persistencia se realiza exclusivamente sobre PostgreSQL y las APIs de Node/Angular.
2. **Clean Architecture**: Las entidades de persistencia no deben usarse directamente en la capa HTTP. Se deben usar los mapeadores (`*Mapper.ts`) para mantener el desacoplamiento con el dominio.
3. **Control de Estado de Activos**: Mantener la regla de negocio que restringe el cambio de estado del activo si se encuentra en flujo de mantenimiento.
4. **Reactividad Angular**: Todo componente UI nuevo o editado debe implementarse mediante **Standalone Components** y usar **Signals** en lugar de suscripciones complejas de RxJS siempre que sea posible.
5. **Sustitución o Migración de ORM / Persistencia**:
   * Gracias a la Arquitectura Hexagonal, el Dominio depende de interfaces puras en `src/domain/repositories/` (ej: `IActivoRepository`).
   * Para migrar de **TypeORM** a otro ORM (Prisma, Kysely, Drizzle) o controlador SQL nativo:
     1. Crear el nuevo directorio del adaptador en `src/infrastructure/persistence/<nuevo_orm>/repositories/`.
     2. Crear las clases concretas que implementen las interfaces de dominio (`class NuevoOrmActivoRepository implements IActivoRepository`).
     3. Actualizar la instanciación de dependencias únicamente en los archivos de rutas HTTP (`src/infrastructure/http/routes/*.ts`) o en un archivo contenedor de inyección (`container.ts`).
     4. **Regla de oro**: Ningún caso de uso (`application/use-cases/`) ni modelo de dominio (`domain/entities/`) debe ser modificado durante la migración de persitencia.
