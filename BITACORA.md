# 📓 Bitácora de Desarrollo - Cross Inventory (Flota La Macarena)

Este documento registra el historial de cambios, decisiones de diseño clave y el estado actual de los desarrollos para el sistema de gestión de inventario y traslados de **Flota La Macarena**.

> [!NOTE]  
> El directorio `appscript/` (Google Apps Script / Sheets) sirvió únicamente como referencia inicial para la estructuración y reglas de negocio del sistema actual. No forma parte del desarrollo activo ni se integra en los flujos del backend o frontend.

---

## 📡 1. Estado Actual de la Infraestructura
* **Base de Datos & Autenticación (Docker)**:
  * Contenedor `inventario-postgres` (PostgreSQL en el puerto `5433` local) -> **Activo**.
  * Contenedor `keycloak` (Keycloak en el puerto `8180` local) -> **Activo**.
* **Base de Datos (PostgreSQL)**:
  * 22 migraciones aplicadas correctamente en el orden correspondiente.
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

### Q. Proveedor de Correos SMTP Corporativo & Selector Contextual Inteligente
* **Backend (`inventory-node`)**:
  * **Adaptador SMTP ([NodemailerEmailService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NodemailerEmailService.ts))**: Implementación desacoplada con `nodemailer` compatible con Google Workspace (Gmail SMTP), Office 365 y servidores SMTP internos.
  * **Plantilla HTML Corporativa**: Diseño responsivo premium con identidad de Flota La Macarena, resumen de ruta, tabla de activos, observaciones, enlaces directos a soportes adjuntos y pie de página institucional.
  * **Fábrica de Inyección ([EmailServiceFactory.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/EmailServiceFactory.ts))**: Alternancia dinámica vía `EMAIL_PROVIDER=smtp | console`.
* **Frontend (`inventory-angular`)**:
  * **Filtro Contextual por Sedes ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**: Muestra únicamente los responsables de la sede origen y destino para evitar ruido cognitivo.
  * **Preselección Inteligente (Zero-click)**: Marca automáticamente al responsable receptor seleccionado con badge `✓ Receptor` y al custodio actual con `👤 Custodio Origen`.
  * **Controles Rápidos**: Botón toggle para alternar entre ver solo las sedes involucradas o todos los responsables de la empresa.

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
