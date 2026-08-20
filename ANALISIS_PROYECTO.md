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
  - Contiene las entidades puras de negocio (`Activo`, `SIMCard`, `Location`, `Responsible`, `TipoActivo`, `Movement` y `MaintenanceReport`).
  - **`Movement`**: Modela el traslado de activos entre ubicaciones, incluyendo la auditoría de novedades o rechazos y tipos de traslados locales como `INGRESO_MANTENIMIENTO` y `SALIDA_MANTENIMIENTO`.
  - **`MaintenanceReport`**: Modela el ciclo de vida de una ficha de mantenimiento (con estados `PENDIENTE_DIAGNOSTICO`, `EN_PROCESO`, `REQUIERE_AUTORIZACION`, `ENVIADO_PROVEEDOR` y `CERRADO`).
  - Define reglas de validación en los constructores de dominio para prevenir estados de datos inconsistentes (por ejemplo, obligatoriedad del Técnico Responsable para modalidad `INTERNO` o del Proveedor de Servicio para modalidad `EXTERNO`).
  - Define interfaces de repositorio (`IActivoRepository`, `IMovementRepository`, `IMaintenanceReportRepository`, etc.) para desacoplar el negocio del mecanismo de almacenamiento.

* **Capa de Aplicación (`src/application/`)**:
  - Alberga los Casos de Uso del negocio (ej. `CreateActivo`, `DarDeBajaActivo`, `RegisterMovement`, `ReceiveMovement`, `RejectMovement`, `CreateMaintenanceReport`, `UpdateMaintenanceReport`).
  - **Regla de Bloqueo (`UpdateActivo`)**: Si un activo tiene una ficha de mantenimiento activa, el sistema bloquea cualquier cambio manual de estado fuera del flujo de mantenimiento. Además, automatiza la creación de movimientos de ingreso/salida locales cuando se cambia el estado del equipo.
  - **Trazabilidad en Recepción/Rechazo (`ReceiveMovement`/`RejectMovement`)**: En caso de un rechazo, se guarda el motivo en las notas del movimiento. Al recibirse de vuelta el activo (tipo `RETORNO_POR_RECHAZO`), se abre automáticamente una ficha de mantenimiento con el motivo de rechazo como diagnóstico inicial, registrando además el movimiento local `INGRESO_MANTENIMIENTO`.

* **Capa de Infraestructura (`src/infrastructure/`)**:
  - Implementa los Repositorios de almacenamiento concretos utilizando TypeORM.
  - Contiene los modelos físicos de base de datos (`entities/`) decorados para el mapeo a PostgreSQL.
  - Contiene los mappers (`mappers/`) para la conversión bidireccional entre el Dominio y la Persistencia (Patrón Data Mapper). Soporta de forma estricta los costos evaluados en cero (`0`) tanto para estimaciones como para cobros finales.
  - Gestiona el enrutamiento HTTP Express, controladores de API y middleware de autenticación integrado con Keycloak.
  - Expone la documentación interactiva en **Swagger** (`swagger-schemas.ts` y anotaciones `@swagger` en controladores).

---

## 🖥️ 3. Análisis del Frontend (`inventory-angular`)

La interfaz del usuario es una Single Page Application (SPA) moderna, fluida y con un diseño estético altamente pulido.

### 💎 Pila Tecnológica & Características
* **Angular v21.2.0**: Emplea el motor moderno de Angular con soporte nativo de inyección de dependencias optimizada, enrutamiento avanzado, y control de reactividad reactiva con RxJS y Signals.
* **TailwindCSS v4 + PostCSS**: Utiliza la última versión del framework de diseño utilitario, logrando una carga hiperveloz de estilos CSS y layouts flexibles.
* **Seguridad Integrada**: Emplea `keycloak-js` y `keycloak-angular` en su configuración global (`app.config.ts`), configurado como guardián de rutas (`AppRoutes`) para autenticar a los usuarios en el login corporativo antes de renderizar la aplicación.

### 📂 Módulos de Funcionalidad
* **Dashboard**: Gráficas e indicadores generales del estado de la flota de activos.
* **Inventario**: Control detallado de equipos, asignación de responsables e historial.
* **Movimientos / Traslados**: Sistema para registrar envíos, tránsitos, confirmaciones de recepción y auditoría de rechazos. Incluye tarjetas de detalles con notas de novedades y un resumen superior interactivo en la recepción. Soporta la generación y descarga en formato PNG de **Códigos QR de autenticación única** (antes "enlace mágico") para facilitar la recepción directa offline o móvil de los traslados.
* **Mantenimiento**: Control de fichas técnicas. Permite registrar diagnósticos iniciales, derivación a proveedores externos y el cierre definitivo. Cuenta con la opción de **Descarte rápido / Sin Fallas** desde la fase de diagnóstico que libera el activo a estado `DISPONIBLE` de forma directa. La interfaz del historial fue optimizada para mostrar el Técnico/Proveedor asignado de forma compacta debajo de la fecha de creación, maximizando el espacio de pantalla disponible.
* **Reportes**: Pestaña de auditoría general que despliega una tabla con todo el historial de movimientos de los equipos, incluyendo una columna dedicada de **Notas** para visualizar las justificaciones de traslados y rechazos.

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

* **`responsables`**: Custodios de equipos con ID autogenerado, nombre, email único, teléfono y estado actual.
* **`locations`**: Sedes y ubicaciones físicas del sistema con su código, dirección y estado (activa/inactiva).
* **`activos`**: Tabla central del inventario que guarda placa única, marca, modelo, serial único, estado operacional (`OPERACION`, `DISPONIBLE`, `MANTENIMIENTO`, `BAJA`), fecha de ingreso y claves foráneas a `locations` (`location_id`) y `responsables` (`responsible_id`).
* **`sim_cards`**: Tarjetas SIM del sistema asociadas opcionalmente a un activo (`activoId`), con número de línea, ICCID y operador de telefonía.
* **`movements`**: Bitácora de traslados con `type` (ej: `TRASLADO`, `INGRESO_MANTENIMIENTO`, `SALIDA_MANTENIMIENTO`, `RETORNO_POR_RECHAZO`), sedes de origen y destino, responsable, lista de activos asociados, notas y **3 soportes documentales independientes** (`document_url` para Comodato/Acta inicial, `evidence_url` para Guía de Despacho y `received_evidence_url` para Soporte de Recepción).
* **`maintenance_reports`**: Fichas técnicas asociadas a un activo con su modalidad, tipo, estado actual, diagnóstico inicial, acciones realizadas, repuestos usados, costos asociados y bitácora de fechas (apertura, diagnóstico, escalación, cierre).
* **`activo_document_history`**: Tabla de auditoría forense inmutable que registra las modificaciones a facturas y precios de compra de los activos, guardando el valor anterior, el valor nuevo, usuario de Keycloak y justificación obligatoria.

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
