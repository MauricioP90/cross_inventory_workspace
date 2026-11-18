# Análisis Técnico Integral del Proyecto: Cross Inventory (Flota La Macarena)

Este documento presenta un análisis profundo de la estructura, arquitectura, dependencias y modelo de datos del sistema de inventario desarrollado para **Flota La Macarena**. El objetivo es facilitar la comprensión de las tecnologías implementadas, los flujos de información y asegurar la mantenibilidad a largo plazo del ecosistema de software.

---

## 🗺️ 1. Estructura General del Workspace

El proyecto está diseñado bajo una estrategia híbrida y desacoplada, compuesta por un backend robusto en Node.js, una interfaz moderna en Angular 21, y un sistema de automatización en la nube basado en Google Apps Script que utiliza Google Sheets como repositorio alterno.

### Árbol de Directorios Principal
* **`inventory-node/`**: Backend desarrollado en Node.js + TypeScript utilizando **Arquitectura Limpia / Hexagonal** con TypeORM y conexión a base de datos PostgreSQL.
* **`inventory-angular/`**: Frontend de última generación desarrollado en **Angular v21** y estilizado con **TailwindCSS v4**, con seguridad por Keycloak.
* **`appscript/`**: Módulo integrado con Google Workspace (Google Sheets + Google Drive) para sincronización, reportería y alertas automáticas mediante Apps Script.
* **`schema_pgmodeler.sql`**: Definición física del esquema de la base de datos relacional para importación en la herramienta pgModeler.
* **`openssl.cnf`**: Configuración de certificados y parámetros SSL/TLS.

---

## 🛠️ 2. Análisis del Backend (`inventory-node`)

El backend del sistema está construido sobre una arquitectura fuertemente tipada con TypeScript y orientada al dominio. Esto garantiza la separación de responsabilidades y la tolerancia al cambio de base de datos o de framework.

### 📐 Arquitectura Hexagonal & DDD (Domain-Driven Design)
La carpeta `src/` está organizada meticulosamente siguiendo principios de arquitectura limpia:

* **Capa de Dominio (`src/domain/`)**:
  - Contiene las entidades puras de negocio (`Activo`, `SIMCard`, `Location`, `Responsible`, `TipoActivo`, `ModeloActivo`, `SoftwareApp`, `SoftwareVersion`, `ActivoSoftwareHistory`, `ActivoDocumentHistory`, `Movement` y `MaintenanceReport`).
  - **Value Objects Inmutables (`src/domain/value-objects/`)**: `Placa`, `ICCID`, `Money`, `Coordinates` y `SoftwareVersionVO` (con motor de comparación semántica/decimal `0.01 < 1.02` para control de vigencia de aplicativos).
  - **Eventos de Dominio (`src/domain/events/`)**: `IDomainEvent`, `IEventBus`, `MovementDispatchedDomainEvent` y `MovementReceivedDomainEvent` para desacoplar las notificaciones externas del ciclo transaccional.
  - **`Movement`**: Modela el traslado de activos entre ubicaciones, incluyendo la auditoría de novedades o rechazos y tipos de traslados locales como `INGRESO_MANTENIMIENTO` y `SALIDA_MANTENIMIENTO`.
  - **`MaintenanceReport`**: Modela el ciclo de vida de una ficha de mantenimiento (con estados `PENDIENTE_DIAGNOSTICO`, `EN_PROCESO`, `REQUIERE_AUTORIZACION`, `ENVIADO_PROVEEDOR` y `CERRADO`).
  - **`SoftwareApp`, `SoftwareVersion` y `ActivoSoftwareHistory`**: Modelan el catálogo de aplicativos corporativos, sus versiones oficiales vigentes y la trazabilidad de instalaciones, actualizaciones y retiros en activos que admiten software (`TipoActivo.admiteSoftware = true`).
  - Define reglas de validación en los constructores de dominio para prevenir estados de datos inconsistentes (por ejemplo, obligatoriedad del Técnico Responsable para modalidad `INTERNO` o del Proveedor de Servicio para modalidad `EXTERNO`).
  - Define interfaces de repositorio (`IActivoRepository`, `IModeloActivoRepository`, `ISoftwareAppRepository`, `ISoftwareVersionRepository`, `IActivoSoftwareRepository`, `IMovementRepository`, `IMaintenanceReportRepository`, etc.) para desacoplar el negocio del mecanismo de almacenamiento.

* **Capa de Aplicación (`src/application/`)**:
  - Alberga los Casos de Uso del negocio (ej. `CreateActivo`, `DarDeBajaActivo`, `RegisterMovement`, `DispatchMovement`, `ReceiveMovement`, `RejectMovement`, `CancelMovement`, `CreateMaintenanceReport`, `UpdateMaintenanceReport`).
  - **Patrón Unit of Work & Transaccionalidad Atómica (ACID)**: Los flujos de mutación múltiple en movimientos están orquestados mediante el puerto `IUnitOfWork` (`runInTransaction`), asegurando que la actualización de estados de activos, vinculación/desvinculación de SIMs, fichas de mantenimiento y el propio movimiento se confirmen en un único `COMMIT` de PostgreSQL o se reviertan automáticamente (`ROLLBACK`) ante cualquier error.
  - **Regla de Bloqueo (`UpdateActivo`)**: Si un activo tiene una ficha de mantenimiento activa, el sistema bloquea cualquier cambio manual de estado fuera del flujo de mantenimiento. Además, automatiza la creación de movimientos de ingreso/salida locales cuando se cambia el estado del equipo.
  - **Trazabilidad en Recepción/Rechazo (`ReceiveMovement`/`RejectMovement`)**: En caso de un rechazo, se guarda el motivo en las notas del movimiento. Al recibirse de vuelta el activo (tipo `RETORNO_POR_RECHAZO`), se abre automáticamente una ficha de mantenimiento con el motivo de rechazo como diagnóstico inicial, registrando además el movimiento local `INGRESO_MANTENIMIENTO`.

* **Capa de Infraestructura (`src/infrastructure/`)**:
  - Implementa los Repositorios de almacenamiento concretos utilizando TypeORM y la unidad de trabajo `TypeORMUnitOfWork`.
  - Contiene los modelos físicos de base de datos (`entities/`) decorados para el mapeo a PostgreSQL.
  - Contiene los mappers (`mappers/`) para la conversión bidireccional entre el Dominio y la Persistencia (Patrón Data Mapper). Soporta de forma estricta los costos evaluados en cero (`0`) tanto para estimaciones como para cobros finales.
  - **Servicios Externos Desacoplados**:
    - **Almacenamiento S3 (MinIO)**: Mediante `StorageAdapterFactory`, gestiona soportes documentales y actas en MinIO S3 (o almacenamiento en disco local como respaldo).
    - **Notificaciones por WhatsApp (Wasapi)**: Implementación `WasapiNotificationService` con plantilla institucional aprobada por Meta (`notificacion_despacho_inventario`), enviando mensajes de utilidad con botón dinámico (CTA) de recepción directa (`/public/receive/:token`).
    - **Notificaciones por Correo Electrónico**: Implementado con fábrica `EmailServiceFactory` para soportar API interna de Sambetting y SMTP corporativo.
    - **Aislamiento de I/O**: Las llamadas de red a estos servicios externos se ejecutan de manera asíncrona estrictamente después del `COMMIT` de base de datos, garantizando tiempos de transacción ultra-bajos en milisegundos.
  - Gestiona el enrutamiento HTTP Express, controladores de API y middleware de autenticación integrado con Keycloak.
  - Expone la documentación interactiva en **Swagger / OpenAPI 3.0** (`swagger-schemas.ts` y anotaciones `@swagger` en controladores) disponible en el endpoint `/api-docs`.

---

## 🖥️ 3. Análisis del Frontend (`inventory-angular`)

La interfaz del usuario es una Single Page Application (SPA) moderna, fluida y con un diseño estético altamente pulido.

### 💎 Pila Tecnológica & Características
* **Angular v21.2.0**: Emplea el motor moderno de Angular con soporte nativo de inyección de dependencias optimizada, enrutamiento avanzado, y control de reactividad reactiva con RxJS y Signals.
* **TailwindCSS v4 + PostCSS**: Utiliza la última versión del framework de diseño utilitario, logrando una carga hiperveloz de estilos CSS y layouts flexibles.
* **Seguridad Integrada**: Emplea `keycloak-js` y `keycloak-angular` en su configuración global (`app.config.ts`), configurado como guardián de rutas (`AppRoutes`) para autenticar a los usuarios en el login corporativo antes de renderizar la aplicación.

### 📂 Módulos de Funcionalidad
* **Dashboard (`/dashboard`)**: Arquitectura desacoplada en 3 subcomponentes especializados:
  - `dashboard-banner.component.ts`: Explorador interactivo de parque con filtro en cascada (Tipo → Modelo) y gráfico Donut reactivo en SVG.
  - `dashboard-kpis.component.ts`: Cuadrícula de 6 KPIs operativos sincronizados en tiempo real y enlaces directos con filtros a inventario.
  - `dashboard-charts.component.ts`: Gráficas analíticas de inventario apilado, mantenimientos y bajas históricas con drill-down interactivo.
* **Inventario (`/products`)**: Control integral de hardware y dispositivos, completamente modularizado:
  - `inventory-filter-bar.component.ts`: Barra de búsqueda predictiva con debounce reactivo de 300ms, filtros de sede, tipo y estado, y barra contextual de filtros aplicados.
  - `inventory-table.component.ts`: Tabla reactiva de hardware con fila desplegable (acordeón `▼` / `▲`) para auditoría rápida de aplicativos instalados (con semáforo de vigencia en vivo), custodio y SIM Cards vinculadas, badges hipervinculados a `/movements` o `/maintenance` según el estado operacional del equipo, precio de compra condicional (rol Admin) y acción de edición.
  - `inventory-pagination.component.ts`: Paginador con conteo de registros, selector de filas por página (5, 10, 25, 50) y botones de navegación.
  - `add-activo-drawer.component.ts`: Cajón lateral con selectores homologados en cascada (`Tipo -> Marca -> Modelo`) y modularizado en 4 subcomponentes: `activo-software-section.component.ts` (instalación, actualización, retiro y pre-asignación de software en modo creación con semáforo de versiones), `activo-factura-section.component.ts` (subida asíncrona a MinIO y justificación obligatoria de auditoría ante cambios contables), `activo-maintenance-trigger.component.ts` (apertura de ficha técnica) y `activo-history-section.component.ts` (línea cronológica de mantenimientos y traza de facturas previas).
* **Catálogos Organizacionales (`/catalogs`)**: Módulo administrativo de alta cohesión estructurado en subcomponentes especializados por pestaña:
  - `tipos-tab.component.ts` & `tipo-modelos-modal.component.ts`: Normalización Title Case, validación insensible a mayúsculas, switch de soporte de software (`admiteSoftware`), registro de marca/modelo inicial al crear el tipo y modal maestro-detalle para homologación de Marcas y Modelos (alta, edición inline y baja) con conteo reactivo.
  - `notificaciones-tab.component.ts`: Matriz reactiva de destinatarios de correo y suscripción por chips/eventos de negocio.
  - `cargos-tab.component.ts`: Catálogo de cargos y puestos corporativos de Flota La Macarena.
  - `software-tab.component.ts`: Catálogo de aplicativos corporativos, historial de versiones, notas de lanzamiento y asignación de la versión oficial vigente (`⭐ VIGENTE OFICIAL`).
* **Movimientos / Traslados (`/movements`)**: Sistema logístico desacoplado en componentes de alta especialización:
  - **Orquestador Principal ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**: Control de estados globales (`PENDING`, `DISPATCHED`, `RECEIVED`, `CANCELLED`).
  - **Formulario Seccionado ([movement-create-form.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/movement-create-form.component.ts))**: Dividido en subcomponentes de activos (`movement-activo-section`), SIM cards (`movement-sim-section`), destinatarios (`movement-recipients-section`) y subida de soportes (`movement-document-upload`).
  - **Generador de Documentos Oficiales ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**: Con motor de impresión aislado (`DocumentPrintService`), plantillas impresas homologadas y 6 barras de parámetros específicas (`movement-document-top-bar`, `document-prestamo-toolbar`, `document-reintegro-toolbar`, `document-memorando-toolbar`, `document-comodato-toolbar`, `movement-document-header`).
  - **Modal de Acciones de Traslado ([movement-action-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-action-modal/movement-action-modal.component.ts))**: Desacoplado en `movement-route-view` (stepper y tracking de avance), `movement-summary-card` (tarjeta común de resumen), `movement-dispatch-view` (guía de envío y WhatsApp Wasapi) y `movement-receive-view` (custodio receptor, sede física y reporte de novedades/rechazos).
  - **Recepción Híbrida**: Generación de Códigos QR, enlaces únicos sin contraseña (`/public/receive/:token`) y notificación por WhatsApp (Wasapi) con botones interactivos.
* **Mantenimiento (`/maintenance`)**: Control de fichas técnicas orquestado con subcomponentes desacoplados:
  - `maintenance-create-form.component.ts`: Alta de ficha con selección de activo, modalidad y técnico/proveedor.
  - `maintenance-info-card.component.ts`: Resumen del estado actual, modalidad y ficha técnica.
  - `maintenance-workflow-actions.component.ts`: Las 4 etapas técnicas del ciclo de vida (diagnóstico/descarte, taller interno con alerta del 40%, escalación a proveedor con subida de cotizaciones y retorno de proveedor).
  - `maintenance-timeline.component.ts`: Trazabilidad cronológica de apertura, escalación, autorización y cierre.
* **Reportes y Auditoría Forense (`/reports`)**: Centro consolidado de búsqueda, auditoría y exportación contable:
  - `reports-export.service.ts`: Servicio inyectable agnóstico para serialización de CSV con BOM UTF-8 y descarga de Blob para Excel.
  - `reports-filter-bar.component.ts`: Barra de filtros avanzados de búsqueda por texto, sedes y rango de fechas con botón de exportación rápida.
  - `reports-pagination.component.ts`: Paginador modular con selector de filas por página.
  - `reports-movements-table.component.ts`: Auditoría detallada de traslados con acceso directo a comodatos, guías de envío y soportes de recepción.
  - `reports-altas-table.component.ts`: Historial contable de altas e ingresos con validación de precios de compra para rol Admin.
  - `reports-mantenimientos-table.component.ts`: Balance de costos de mantenimiento cerrado con acumulación de totales en pie de tabla.

---

## ☁️ 4. Análisis de Google Apps Script (`appscript`)

El proyecto contiene una suite de automatización en la nube alojada en la carpeta `appscript/`. Este módulo funciona como puente ágil o portal directo para procesos corporativos integrados con la ofimática de Google.

### 📊 Base de Datos Relacional sobre Google Sheets
El motor server-side de Apps Script (`codigo.gs`) gestiona de forma transaccional una base de datos relacional estructurada sobre la hoja de cálculo de Google con ID `1r4iElpaEOZTRyAXl3pADLSnVYawxETEswJUF4997cnw` (Spreadsheet ID).

Al inicializarse mediante la función `initializeSheets()`, el script valida, crea y formatea automáticamente las siguientes hojas:
1. **`Productos`**: Contiene la base de equipos con sus placas, tipos, números de SIMs asignadas, estado general y enlace directo al archivo de factura en Google Drive.
2. **`movimientos`**: Bitácora histórica inmutable de transferencias físicas, altas de activos y bajas, con tracking de usuario de origen, destino, fechas y soporte documental del envío.
3. **`SIMCARDS`**: Detalle de los ICCID, números, operadores y su asignación a equipos.
4. **`Ubicaciones`** & **`Responsables`**: Maestro de sedes de Flota La Macarena y custodios asociados.
5. **`Configuracion_Correos`**: Matriz de suscripción a alertas por correo.

### 🛡️ Transaccionalidad y Concurrencia
* **`LockService`**: Para evitar condiciones de carrera (Race Conditions) y duplicidades de registros al guardar datos de forma simultánea por múltiples operarios, el script implementa bloqueos exclusivos con `LockService.getScriptLock()` con tiempos de espera de hasta 30 segundos en operaciones críticas como la creación de responsables y asignación de activos.

---

## 🗄️ 5. Modelo de Datos (PostgreSQL)

El archivo `schema_pgmodeler.sql` y las entidades de persistencia de TypeORM definen la estructura relacional base en la base de datos PostgreSQL:

* **`responsables`**: Custodios de equipos con ID autogenerado, nombre, email único, teléfono, cargo (`cargo_id`), área (`area_id`), datos de identificación civil (`tipo_documento`, `numero_documento`, `fecha_expedicion_documento`, `direccion` obligatorios para Contratistas) y estado actual.
* **`locations`**: Sedes y ubicaciones físicas del sistema con su código, nombre, tipo de sede (`OFICINA`, `BODEGA`, `PROVEEDOR`, `REGIONAL`), coordenadas satelitales, municipio o ciudad (`ciudad`), áreas asociadas (`location_areas`) y estado (activa/inactiva).
* **`areas`** & **`cargos`**: Catálogos organizacionales para clasificación de departamentos funcionales y cargos oficiales de la compañía.
* **`activos`**: Tabla central del inventario que guarda placa única (formato `0000-000000`), marca, modelo, serial único, precio de compra, estado operacional (`OPERACION`, `DISPONIBLE`, `MANTENIMIENTO`, `BAJA`, `EN_TRANSITO`), fecha de ingreso y claves foráneas a `locations` (`location_id`), `areas` (`area_id`) y `responsables` (`responsible_id`).
* **`sim_cards`**: Tarjetas SIM del sistema asociadas opcionalmente a un activo (`activoId`) o en bodega de sede (`location_id`), con número de línea, ICCID, operador y estado (`BODEGA`, `ASIGNADA`, `MANTENIMIENTO`, `BAJA`).
* **`movements`**: Bitácora de traslados con `type` (18 tipos de movimiento logísticos y locales de SIM), sedes de origen y destino, responsable emisor y receptor, área destino, tokens seguros para recepción pública (`magic_link_token`), traza de auditoría de novedades o cancelaciones y **3 soportes documentales independientes** (`document_url` para Comodato/Acta inicial, `evidence_url` para Guía de Despacho y `received_evidence_url` para Soporte de Recepción).
* **`maintenance_reports`**: Fichas técnicas asociadas a un activo con su modalidad, tipo, estado actual, diagnóstico inicial, acciones realizadas, repuestos usados, costos asociados y bitácora de fechas (apertura, diagnóstico, escalación, cierre).
* **`activo_document_history`**: Tabla de auditoría forense inmutable que registra las modificaciones a facturas y precios de compra de los activos, guardando el valor anterior, el valor nuevo, usuario de Keycloak y justificación obligatoria.
* **`modelos_activos`**: Catálogo jerárquico de marcas y modelos homologados vinculados a cada `tipo_activo` (`tipo_activo_id`, `marca`, `modelo`, `estado`).
* **`software_apps`**, **`software_versions`** & **`activo_software_history`**: Esquema relacional para el control de aplicaciones corporativas, sus versiones (con bandera `es_vigente`) y el historial transaccional de instalaciones, actualizaciones y retiros de software por cada activo.

---

## 🏃 6. Instrucciones para Desarrollo y Despliegue

### ⚙️ Backend (`inventory-node`)
1. Instalar dependencias mediante **pnpm**:
   ```bash
   pnpm install
   ```
2. Asegurar que las credenciales de PostgreSQL en `src/data-source.ts` y las variables de sesión en un archivo `.env` estén configuradas correctamente.
3. Compilar archivos TypeScript a código JavaScript nativo:
   ```bash
   npx tsc
   ```
4. Iniciar el servidor de desarrollo:
   ```bash
   pnpm dev
   ```

### 🎨 Frontend (`inventory-angular`)
1. Instalar dependencias mediante **pnpm**:
   ```bash
   pnpm install
   ```
2. Asegurar que la instancia de Keycloak esté corriendo y configurada para el puerto de autenticación corporativa.
3. Iniciar el servidor local:
   ```bash
   pnpm start
   ```
   La aplicación estará expuesta en [http://localhost:4200](http://localhost:4200).

---

## 🧪 7. Marco de Pruebas Automatizadas E2E (Playwright)

El ecosistema cuenta con un proyecto de automatización **End-to-End (E2E)** completamente independiente ubicado en `/home/tecnologia17/desarrollo/inventory-e2e`:

* **Arquitectura Desacoplada**: No contamina las dependencias del código de producción de Angular ni de Node.
* **Autenticación Integrada con Keycloak**: Simula el inicio de sesión SSO con credenciales de prueba (`testuser` / `123456`).
* **Audit & Bug Sweep Engine (`global_audit_sweep.spec.ts`)**: Escanéa automáticamente los 8 módulos principales del sistema escuchando errores de consola JS (`console.error`), excepciones de Angular (`pageerror`) y respuestas fallidas de API (`HTTP ≥ 400`), generando el informe autogenerado `AUDIT_REPORT.md`.
* **Pruebas de Integridad Cruzada (`03_integridad_inactivacion.spec.ts`)**: Valida que el sistema bloquee la inactivación de SIM Cards vinculadas a equipos o de Activos que tengan tarjetas SIM asociadas.
* **Comandos de Ejecución**:
  - Pruebas en consola (Headless): `npm test`
  - Pruebas visuales en navegador (Headed): `npm run test:headed`
  - Interfaz interactiva de Playwright: `npm run test:ui`
  - Reporte web interactivo: `npm run report`
