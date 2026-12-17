# 📓 Bitácora de Desarrollo - Cross Inventory (Flota La Macarena)

Este documento registra el historial de cambios, decisiones de diseño clave y el estado actual de los desarrollos para el sistema de gestión de inventario y traslados de **Flota La Macarena**.

> [!NOTE]  
> El directorio `appscript/` (Google Apps Script / Sheets) sirvió únicamente como referencia inicial para la estructuración y reglas de negocio del sistema actual. No forma parte del desarrollo activo ni se integra en los flujos del backend o frontend.

---

## 📡 1. Estado Actual de la Infraestructura
* **Base de Datos, Autenticación & Storage S3 (Docker)**:
  * Contenedor `inventario-postgres` (PostgreSQL en el puerto `5433` local) -> **Activo**.
  * Contenedor `keycloak` (Keycloak `26.4.1` en el puerto `8180` local con tema `flota-macarena` migrado a `keycloak.v2`) -> **Activo**.
  * Contenedor `minio` (MinIO S3 en el puerto `9000` API / `9001` Consola Web, bucket `inventario-docs`) -> **Activo**.
* **Base de Datos (PostgreSQL)**:
  * **40 migraciones en código fuente** aplicables en limpio (incluyendo `AddTelemetryDeviceDiagnostics1783600000000` y `CreateTelemetryDeviceAuthTables1783700000000`).
* **Proyectos Locales y QA Automatizado**:
  * **Backend (`inventory-node`)**: Compilación `pnpm run build` (**0** errores) y suite `pnpm run test:security` (**97/97** pruebas exitosas).
  * **Frontend (`inventory-angular`)**: Verificación estricta de tipos (`npx tsc -p tsconfig.app.json --noEmit`) y compilación (`npm run build`) exitosas con **0** errores.
  * **E2E (`inventory-e2e`)**: Suite Playwright ampliada a **16 archivos / 59 pruebas** (corrida previa de **55/55** + nuevas **4/4** de seguridad multi-rol/Swagger/archivos/rate-limit + regresión **12/12** en RBAC/9 módulos tras blindaje de guards).

---

## 🕒 2. Historial de Cambios Recientes

### I. Compatibilidad Garage S3 (`v2.6.0`), Acceso Autenticado de Soportes y Desacoplamiento Total de URLs (17/Dic/2026) [COMPLETADA]
* **Pruebas de Compatibilidad con Garage (`v2.6.0` en Docker local `:3900`/`:3902`/`:3903`) y Migración Real MinIO ➔ Garage**:
  - Verificada la obligatoriedad de `FILE_STORAGE_REGION=garage` (`AuthorizationHeaderMalformed` con `us-east-1` por defecto) y endurecido [`S3StorageAdapter.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/S3StorageAdapter.ts) con `requestChecksumCalculation: 'WHEN_REQUIRED'`, `responseChecksumValidation: 'WHEN_REQUIRED'` y normalización de barras finales.
  - Migrados `468` objetos (`60.9 MiB`) desde `minio` hacia `garage-test` vía `mc mirror` (`minio/mc:latest`), comprobando operación completa con `minio` apagado y con `[s3_web]` deshabilitado (`Website access: false`, bucket privado).
* **Arquitectura Desacoplada y Seguridad OWASP A01 (`GET /api/files/view`)**:
  - Añadido `getFile(fileRef)` en [`IFileStorageService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/services/IFileStorageService.ts), [`StorageKeyHelper.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/StorageKeyHelper.ts) (helper único sin duplicación para normalizar claves canónicas `<carpeta>/<uuid>.<ext>`, `/uploads/...` y URLs S3 históricas bloqueando *Path Traversal*) y `GET /api/files/view` en [`FileController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/FileController.ts) / [`FileRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/FileRoutes.ts) protegido por Keycloak con cabeceras `nosniff` y `Content-Security-Policy: default-src 'none'`.
  - Actualizado [`HttpApiEmailService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/HttpApiEmailService.ts) para leer adjuntos directamente vía `IFileStorageService` (eliminando dependencia de HTTP público y manteniendo control anti-SSRF).
  - Implementados [`file-viewer.service.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/services/file-viewer.service.ts) y [`secure-file.directive.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/directives/secure-file.directive.ts) (`a[appSecureFile]`) en `inventory-angular`, reemplazando los 12 componentes con enlaces directos de documentos respetando el límite `< 600` líneas por archivo.
* **Validación y Documentación**: `inventory-node` (`tsc` + `test:security` **97/97** con Bloque 18), `inventory-angular` (`tsc --noEmit` + `ng build` **0** errores), prueba cruzada `MinIO ➔ Garage privado`, y actualización de [`GUIA_MIGRACION_ANTIGRAVITY.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/GUIA_MIGRACION_ANTIGRAVITY.md), [`MANUAL_ADMINISTRADOR.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/MANUAL_ADMINISTRADOR.md) y [`.env.example`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env.example).

---

### H. Alistamiento Keycloak Corporativo (`26.4.1`) y Migración de Tema `flota-macarena` a `keycloak.v2` (14/Dic/2026) [EN PROGRESO - ESPERA DOMINIO PRODUCCIÓN]
* **Configuración de Keycloak Corporativo (`https://keycloak.flotalamacarena.com:7443/` — versión `26.4.1`, certificado SSL válido)**:
  - Creados en consola web el Realm `Inventory-realm`, el cliente público OIDC `inventory-backend` (preparado para `https://inventario.flotalamacarena.com`), los 6 roles de Realm (`super_admin`, `admin`, `coordinador`, `tecnico`, `auxiliar_inventario`, `consultor`) y usuario inicial `super_admin` con flujo de contraseña temporal (`Temporal = Activado`, al no habilitarse SMTP corporativo).
  - Ajustada cabecera CSP `frame-ancestors 'self' https://inventario.flotalamacarena.com` bajo *Defensas de seguridad ➔ Cabeceras* (requerida para `silentCheckSsoRedirectUri` con `onLoad: 'check-sso'`) y habilitada detección de fuerza bruta en modo **Bloqueo temporal**.
* **Alineación de URLs de Producción (`inventory-angular` e `inventory-node`)**:
  - Actualizado `inventory-angular/src/environments/environment.prod.ts` (`b76bb13`) para usar `https://keycloak.flotalamacarena.com:7443` en producción (`:8180` solo en `localhost`/`127.0.0.1`), verificado con `tsc --noEmit` + `pnpm run build` (`0` errores).
  - Actualizado `inventory-node/.env.example` (`5a14c22`) con `KEYCLOAK_SERVER_URL=https://keycloak.flotalamacarena.com:7443`.
* **Nivelación Local a `26.4.1` y Migración del Tema `flota-macarena` (`b2840de` / `657dccc`)**:
  - Actualizado [`docker-compose-keycloak.yml`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/docker-compose-keycloak.yml) de `24.0.0` a `quay.io/keycloak/keycloak:26.4.1` (migrando variables de arranque a `KC_BOOTSTRAP_ADMIN_USERNAME`/`KC_BOOTSTRAP_ADMIN_PASSWORD`, con respaldo previo de datos v24 en `/tmp/keycloak_data_v24_backup` tras incompatibilidad H2 `[28000-230]`).
  - Migrado [`themes/flota-macarena`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena) de `parent=keycloak` (legado deprecado) a `parent=keycloak.v2` (PatternFly 5) en [`theme.properties`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena/login/theme.properties) (`styles=css/styles.css css/style.css`, `darkMode=false`) y [`style.css`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena/login/resources/css/style.css) (fondo `#020617` con textura geométrica `var(--keycloak-bg-logo-url)`, tarjeta limpia sin borde superior de acento, y título de marca acotado a `body[data-page-id="login-login"]` para conservar títulos reales en *Actualizar contraseña* y alertas).
  - Validado HTTP `200` en login/CSS/SVG/assets locales y aprobado visualmente por el usuario.
* **Pendientes para Salida en `svcoinv`**:
  - Asignación DNS del dominio `https://inventario.flotalamacarena.com` en `svcoinv` para configurar `.env`, Nginx SSL y arranque con `pm2`.
  - Activar localización `es` en `Inventory-realm` y, en ventana de mantenimiento con Infraestructura (1 reinicio), desplegar [`themes/flota-macarena`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/themes/flota-macarena) en `/opt/keycloak/themes/` (o `.jar` en `/opt/keycloak/providers/`).

---

### G. Matriz RBAC de 6 Roles, Rediseño UX Movimientos, Ciclo de Controversias GPS y Certificación E2E (26–27/Nov/2026) [COMPLETADA]
* **Gobernanza RBAC Dinámica y *Maker-Checker***:
  - Matriz dinámica de 6 perfiles (`super_admin` inmutable, `admin`, `coordinador`, `tecnico`, `auxiliar_inventario`, `consultor`) persistida en tabla `role_permissions` con pestaña `🔐 Roles y Permisos` en `/catalogs`, flujo *Maker-Checker* de 2 pasos en `HURTO_PERDIDA` y restricción `BAJA_ACTIVO`.
  - Corregido en `RoleMiddleware.ts` (`toPlainEntityClone`) para invocar `.toJSON()` al sanitizar `precioCompra` en entidades de dominio (incluyendo vistas públicas por *Magic Link*).
* **Modularización y Lineamiento `< 600` Líneas**:
  - Refactorizados componentes y servicios extensos en módulos < 500 líneas (`HttpApiEmailService` + `EmailHtmlTemplates`, `role-permissions.defaults`, `sim-transfer-section` + `sim-device-ops-section`, componentes de vista/paginación/filtros de Movimientos y templates `.html` externos).
* **UX de Movimientos (`/movements`) y Controversias GPS (`/catalogs` ➔ Telemetría)**:
  - Vista por defecto en Tabla compacta con conmutador `☰ Tabla` / `⊞ Tarjetas`, formulario `+ Nuevo Movimiento` colapsable (auto-abierto con `?new=1&search=`), filtros facetados y paginación.
  - Bandeja paginada de Controversias (`⏳ Pendientes` / `✅ Resueltas`), modal de cierre auditado (`PATCH /api/telemetry/controversies/:id/resolve`) y auto-normalización automática tras latido `CONFORME`.
  - Corregida reactividad Signal de `#search-tipos` (`searchTiposTerm = signal('')`) en `TiposTabComponent` y límites configurables en `RateLimitMiddleware.ts`.
* **Cierre Pre-Producción, Swagger 1-Clic y Sanitización de Logs (`30/Nov–01/Dic/2026`)**:
  - Agregados `GET /api/health` (con ping real a PostgreSQL `SELECT 1`), manejador global de errores JSON en `index.ts`, `FRONTEND_URL` y `FILE_STORAGE_FORCE_PATH_STYLE` en `.env.example`/`NodemailerEmailService.ts`, y `super_admin` en `keycloak-realm-dev.json`.
  - Blindados `RoleService.ensureMatrixLoaded()`, `adminGuard`, `simCardGuard` y `maintenanceGuard` (espera asíncrona de `role_permissions` en recarga y redirección corregida de `/inventory` a `/products`).
  - Certificados en `inventory-e2e` (`16_seguridad_rbac_multiroles_y_limites.spec.ts`) los ítems `QA-SEC-02`, `QA-SEC-03`, `QA-SEC-05` y `QA-SEC-06` (**100% de la Matriz QA en estado `✅ Certificado`**).
  - Implementado acceso **Swagger 1-Clic endurecido** (`POST /api/docs/session` ticket opaco single-use ➔ cookie `HttpOnly` HMAC `flm_docs_auth` en `/api/docs`, modo solo lectura en producción y botón `#btn-open-swagger` en `/catalogs` bajo permiso `swagger:access`).
  - Endurecimiento de logs (`LogSanitizer.ts`): `dotenv.config({ quiet: true })`, redacción de tokens de *Magic Link* (`maskTokenInUrl`) y teléfonos (`maskPhone`) en `WasapiNotificationService.ts`, restricción de `email_preview_latest.html` solo fuera de producción y silenciamiento de banners de arquitectura en `NODE_ENV=production`.
  - Corrección de rutas de migraciones por runtime en `data-source.ts` (`__filename.endsWith(".js")`) para soportar `pnpm start` sin error ESM de `MigrationInterface` en Node 24; depuración de `616` activos `99xx-*`, `177` SIMs, `569` movimientos, `20` sedes y `14` responsables sintéticos de pruebas E2E conservando intactos los `16` activos reales `1528-*`, aislando el script `db:clean-e2e` (`scripts/cleanup-e2e-data.mjs`) exclusivamente en `inventory-e2e` (fuera de `inventory-node` por seguridad en producción, con candado a host/puerto local `5433`, modo seguro `--dry-run` por defecto y regla obligatoria de validación previa del usuario antes de `--confirm`).
  - **Tipado Estricto en Entidades y Modelos (`02/Dic/2026`)**: Eliminados los últimos campos `any` de entidades/modelos de dominio en `Movement.ts` (`originLocation`, `destinationLocation`, `responsible`, `receiver`, `activos`, `simCards`), `activo.model.ts` (`simCards`, `simCard`) y `responsable.model.ts` (`role`, `locations`, unificando `Location`); actualizado `test_security_suite.ts` para instanciar `SIMCard` real y documentada la regla *"Cero `any` en entidades y modelos"* en `ARQUITECTURA_Y_LINEAMIENTOS.md`.
  - **Compactación de Latidos `CONFORME` (ADR-009) y Sincronización Telemetría (`09/Dic/2026`)**: Implementado `refreshConformingSnapshot()` en `IActivoTelemetryRepository` / `TypeORMActivoTelemetryRepository` (con `ormRepo.update(...)` explícito sobre `reportedAt`) y consulta única en `RegisterDeviceHeartbeat.ts` para compactar latidos `CONFORME` consecutivos en misma sede manteniendo `INSERT` en transiciones, cambios de sede o sabotaje; cubierto en Bloque 14 de `test_security_suite.ts` (**72/72**) y normalizado completamente `AGENTE_TELEMETRIA_MOVIL.md` (procedimiento de `TelemetryController.ts`, ciclo de controversias y acuerdos entre ambos repositorios).
  - **Enrolamiento QR por Dispositivo (`dtv1.`), RBAC `telemetry:enroll` e Historial/CSV en Activos (ADR-010 / Fase 5.15, `09/Dic/2026`)**:
    - Migración `1783700000000` (`telemetry_device_tokens` + `telemetry_enrollment_tickets`), criptografía `TelemetryTokenCrypto.ts` (`ENR-XXXX-XXXX` single-use + tokens `dtv1.<uuid>.<secret>` en SHA-256), `TelemetryDeviceController.ts` (`/devices/:activoId/enrollment-ticket`, `/devices/enroll` con `deviceEnrollRateLimiter` 20/15m, `/devices/tokens`, `/devices/:activoId/tokens`, `/devices/tokens/:tokenId/revoke`), validación `timingSafeEqual` en `createDeviceOrKeycloakAuth` (`RoleMiddleware.ts`) y bloqueo anti-suplantación HTTP `403` por placa en `TelemetryController.registerHeartbeat()`.
    - Permiso granular `telemetry:enroll` en catálogo Backend + Frontend (habilitado por defecto en `super_admin`, `admin` y `tecnico`), tabla centralizada `TelemetryFleetTableComponent` en `/catalogs` ➔ Telemetría, modal QR reusable `TelemetryEnrollModalComponent` (con `qrcode` y temporizador `10:00`) y panel modular `ActivoTelemetryPanelComponent` en `/products` con botón de enrolamiento, vista compacta scrollable (~5 filas visibles hasta 200 registros) y descarga CSV UTF-8; Bloque 15 de `test_security_suite.ts` (**86/86**) y build Angular verde (`0` errores).
    - **Certificación E2E Playwright (`09/Dic/2026`)**: Añadidos `TEL-06` (compactación ADR-009, historial scrollable 8 filas, badge resuelto y CSV UTF-8 en `/products`) y `TEL-07` (enrolamiento QR `ENR-...`, canje `dtv1.`, anti-suplantación `403`, tabla flota y revocación `401`) en `13_telemetria_gps_y_antisabotaje.spec.ts` (**5/5** pasando), más `RBAC-TEL-01` (`telemetry:enroll` para `tecnico` vs `coordinador`) en `16_seguridad_rbac_multiroles_y_limites.spec.ts`, cerrando en `✅ Certificado` al 100% [`MATRIZ_QA_PROCESOS.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/MATRIZ_QA_PROCESOS.md).
    - **Desvinculación Sincronizada desde Móvil (ADR-011, `10/Dic/2026`)**: Implementado `POST /api/telemetry/devices/unenroll` en `TelemetryRoutes.ts` + `TelemetryDeviceController.ts` (`deviceOrKeycloakAuth`, revocando token `dtv1.` como `device:<placa>`) y etiqueta `DISPOSITIVO DESVINCULADO MANUALMENTE` en `RegisterDeviceHeartbeat.ts`; cubierto en Bloque 17 de `test_security_suite.ts` (**91/91**) y certificado en E2E `TEL-08` (`13_telemetria_gps_y_antisabotaje.spec.ts`, **6/6**).
    - **Nivelación Arquitectónica, Fail-Closed y Pulido UI (`10/Dic/2026`)**: Deshabilitada por defecto la clave compartida legada (`ALLOW_LEGACY_SHARED_TELEMETRY_KEY === 'true'` en `RoleMiddleware.ts`), inyección hexagonal de `IPasswordHasher` en `VerifyTelemetryAdminAuth.ts`, `@swagger` en `FileController.ts`, `SwaggerSessionService` en Angular `core/`, extracción de `TelemetryControversiesTableComponent` (`telemetria-tab.component.html` reducido a `481` líneas; **0** archivos productivos `.ts`/`.html` `>= 600` líneas) y simplificación de `TelemetryEnrollModalComponent` (retirado copiar JSON QR).
* **Validación Final**: `test:security` (**92/92**), migraciones (`40/40`), build Angular (`0` errores) y Playwright E2E (`13_telemetria` **6/6** + `16_seguridad` **5/5** + `global_audit_sweep` **9/9** = **20/20** pasando tras nivelación final).

---

### F. Migración y Despliegue en Servidor de Producción (`svcoinv`) (13/Nov/2026) [EN PAUSA - RETOMA EL MARTES]
* **Servidor**: `user180@svcoinv`
* **Directorio de Trabajo**: `~/desarrollo/cross_Inventory`
* **Arquitectura de Despliegue Definida**:
  - Servidor de Aplicaciones Web ligero (sin Docker local ni bases de datos locales).
  - Conexión directa a servicios corporativos de producción: **PostgreSQL remoto**, **Keycloak SSO corporativo** y **Almacenamiento S3**.
* **Estado de Avance (Viernes 13/Nov/2026)**:
  1. ✅ **Software Base del SO Instalado y Verificado al 100%**:
     - Node.js `v24.22.3` (LTS — actualizado el 23/Nov/2026 desde `v22.23.5` por parches de seguridad de nov/2026 y ciclo de soporte hasta abril de 2028)
     - pnpm `12.18.0`
     - PM2 `7.1.2` (Demonio inicializado)
     - Nginx `1.28.3`
     - Git `2.53.0`
  2. ✅ **Estructura de Repositorios**: Clonados exitosamente en `~/desarrollo/cross_Inventory`:
     - `inventory-node`
     - `inventory-angular`
  3. ✅ **Dependencias Backend**: `pnpm install` ejecutado con éxito en `inventory-node`.
  4. ⏸️ **Punto de Pausa (Paso 2 - Variables de Entorno)**:
     - El archivo `.env` fue copiado desde `.env.example` en `~/desarrollo/cross_Inventory/inventory-node/.env`.
     - **Pendiente para el martes**: Ingresar las credenciales oficiales de producción:
       * `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (PostgreSQL de producción).
       * `KEYCLOAK_SERVER_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID` (Keycloak de producción).
       * `FILE_STORAGE_ENDPOINT`, `FILE_STORAGE_ACCESS_KEY`, `FILE_STORAGE_SECRET_KEY`, `FILE_STORAGE_BUCKET` (S3).
* **Hoja de Ruta Inmediata para el Martes**:
  1. Guardar credenciales en `~/desarrollo/cross_Inventory/inventory-node/.env`.
  2. Ejecutar migraciones TypeORM: `npm run migration:run`.
  3. Compilar e iniciar Backend con PM2: `npm run build && pm2 start dist/index.js --name "inventory-backend" && pm2 save`.
  4. Configurar URL de Keycloak en `~/desarrollo/cross_Inventory/inventory-angular/src/environments/environment.prod.ts`.
  5. Instalar y compilar Frontend: `cd ../inventory-angular && pnpm install && npm run build`.
  6. Configurar Nginx (`/etc/nginx/sites-available/inventario`) para servir el frontend y proxiar `/api/` al puerto 3000.

---

### E. Plan de Trabajo: Detección Activa de Sabotaje (Permisos Revocados / GPS Apagado) y Adaptación de Plantilla Meta Wasapi (12/Nov/2026) [COMPLETADA 18/Nov/2026]
* **Objetivo**: Detectar proactivamente cuando un operario intente burlar el monitoreo revocando permisos de ubicación en Android o apagando el interruptor de GPS, emitiendo de inmediato un latido de emergencia hacia el backend y disparando la alerta de WhatsApp reutilizando la plantilla oficial aprobada en Meta (`alerta_desviacion_inventario`) sin necesidad de solicitar nuevas aprobaciones a Meta/Facebook.
* **Estado en Agente Móvil (`inventory-telemetry-agent`)**: ✅ **100% Implementado y Verificado** (Commit en rama `main` del agente móvil, APK compilado e instalado en dispositivo).
  - La app monitorea activamente `hasLocationPermission()` (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`) y `isLocationEnabled()`.
  - Si los permisos son revocados o el sensor es apagado, `SendHeartbeatUseCase` no falla silenciosamente: empaqueta un latido de alerta con `tamperingAlert: "PERMISOS_UBICACION_REVOCADOS"` o `"GPS_DESACTIVADO"`, adjuntando las últimas coordenadas GPS registradas en memoria segura y la dirección IP actual de la red Wi-Fi/4G.
  - Como los permisos de red (`INTERNET` y `ACCESS_NETWORK_STATE`) no pueden ser revocados por el usuario en Android, la app garantiza la salida de la alerta hacia el servidor.
* **Estado en Backend (`inventory-node`)**: ✅ **100% Implementado y Verificado (18/Nov/2026)**:
  - Integrado `tamperingAlert` e `isMock` en [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts), [`RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts), [`UnauthorizedLocationDetectedDomainEvent.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/UnauthorizedLocationDetectedDomainEvent.ts) y [`SendUnauthorizedLocationAlertHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendUnauthorizedLocationAlertHandler.ts).
  - Adaptadas las variables dinámicas `{{2}}` y `{{4}}` en [`WasapiNotificationService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts) y plantillas de correo (`HttpApiEmailService.ts` / `NodemailerEmailService.ts`).
  - Verificado mediante suite automatizada `npm run test:security` (20/20 pruebas exitosas).

---

#### 📱 1. Adaptación de Diálogos sobre la Plantilla Aprobada en Meta (`alerta_desviacion_inventario`)

La plantilla oficial de Meta tiene la siguiente estructura fija aprobada:
```text
¡ALERTA DE UBICACIÓN!
• Monitoreo en Tiempo Real
[Imagen de celular con advertencia]

Sr(a). {{1}}, se ha detectado un encendido fuera del perímetro autorizado para el equipo:
Placa {{2}}.
📍 Sede Asignada: {{3}}
📡 Ubicación Detectada: {{4}}
🕒 Fecha/Hora: {{5}}
Por favor verifique la ubicación física del dispositivo o repórtelo de inmediato con el área de Tecnología.

[Ver en Google Maps]
```

Aprovechando que las 5 variables son dinámicas (`{{1}}` al `{{5}}`), se adaptan los diálogos según el tipo de evento:

| Variable | 1. Desviación Fuera de Geocerca (Normal) | 2. Sabotaje: Permisos GPS Revocados | 3. Sabotaje: Interruptor GPS Apagado | 4. Sabotaje: GPS Simulado (Mock) |
| :--- | :--- | :--- | :--- | :--- |
| `{{1}}` (Destinatario) | `Mauricio Parra` | `Mauricio Parra` | `Mauricio Parra` | `Mauricio Parra` |
| `{{2}}` (Activo y Placa) | `1528-003000 (Smart POS CS30)` | `1528-003000 (Smart POS CS30) ⚠️ [SABOTAJE DETECTADO]` | `1528-003000 (Smart POS CS30) ⚠️ [SENSOR APAGADO]` | `1528-003000 (Smart POS CS30) ⚠️ [GPS SIMULADO]` |
| `{{3}}` (Sede Asignada) | `Terminal del Sur - Bogotá` | `Terminal del Sur - Bogotá` | `Terminal del Sur - Bogotá` | `Terminal del Sur - Bogotá` |
| `{{4}}` (Ubicación Detectada) | `Terminal Villavicencio (a 75.4 km de su sede)` | `🚨 PERMISOS REVOCADOS EN DISPOSITIVO (Última IP: 192.168.1.155)` | `🚨 GPS APAGADO MANUALMENTE (Última IP: 192.168.1.155)` | `🚨 MOCK LOCATION FALSO: Lat 4.1500, Lng -73.6300` |
| `{{5}}` (Fecha/Hora) | `05/11/2026, 11:48 AM` | `12/11/2026, 01:30 PM` | `12/11/2026, 01:30 PM` | `12/11/2026, 01:30 PM` |
| **Botón CTA Maps** | Ubicación detectada fuera de sede | Última ubicación conocida registrada | Última ubicación conocida registrada | Coordenadas simuladas reportadas |

##### 👁️ Vista Previa del Diálogo de WhatsApp al Detectar Sabotaje:
```text
¡ALERTA DE UBICACIÓN!
• Monitoreo en Tiempo Real

Sr(a). Mauricio Parra, se ha detectado un encendido fuera del perímetro autorizado para el equipo:
Placa 1528-003000 (Smart POS CS30) ⚠️ [SABOTAJE DETECTADO].
📍 Sede Asignada: Terminal del Sur - Bogotá
📡 Ubicación Detectada: 🚨 PERMISOS REVOCADOS EN DISPOSITIVO (Última IP: 192.168.1.155)
🕒 Fecha/Hora: 12/11/2026, 01:30 PM
Por favor verifique la ubicación física del dispositivo o repórtelo de inmediato con el área de Tecnología.

[Ver en Google Maps]
```

---

#### 🛠️ 2. Implementación Ejecutada en Backend (`inventory-node`) [✅ COMPLETADO]

##### Paso 1: Actualizar la interfaz de entrada del caso de uso
* **Archivo**: [`src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts)
* **Cambio en `RegisterDeviceHeartbeatInput`**:
  ```typescript
  export interface RegisterDeviceHeartbeatInput {
      placa: string;
      latitud: number;
      longitud: number;
      precisionMetros?: number;
      bateriaNivel?: number;
      bateriaCargando?: boolean;
      redTipo?: string;
      ipAddress?: string;
      proveedor?: string;
      isMock?: boolean;
      tamperingAlert?: string; // 👈 Agregar campo opcional
  }
  ```

##### Paso 2: Evaluar la alerta de sabotaje en la lógica del caso de uso
* **Archivo**: [`src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts)
* **Lógica**:
  ```typescript
  // Si el dispositivo reporta sabotaje explícito (permisos revocados, GPS apagado o Mock)
  const isTampered = Boolean(input.tamperingAlert || input.isMock);

  if (isTampered) {
      status = 'CONTROVERSIA_UBICACION';
      const motivo = input.tamperingAlert === 'PERMISOS_UBICACION_REVOCADOS'
          ? 'PERMISOS_REVOCADOS'
          : (input.tamperingAlert === 'GPS_DESACTIVADO' ? 'GPS_APAGADO' : 'MOCK_DETECTADO');

      observaciones = `🚨 ALERTA DE SEGURIDAD: Intento de sabotaje (${motivo}) reportado por el dispositivo. IP: ${input.ipAddress || 'Desconocida'}.`;
      // Forzar el disparo de la alerta de WhatsApp inmediatamente
  }
  ```

##### Paso 3: Adaptar las variables en `WasapiNotificationService.ts`
* **Archivo**: [`src/infrastructure/services/WasapiNotificationService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts)
* **Ajuste en `sendUnauthorizedLocationAlert`**:
  Permitir recibir opcionalmente `tamperingType?: string` e inyectar el texto correspondiente en `body_vars[1]` (`{{2}}`) y `body_vars[3]` (`{{4}}`):
  ```typescript
  let equipoDescFormatted = `Placa ${params.placa} (${params.equipoDesc})`;
  let ubicacionDetectadaFormatted = `${params.detectedLocationName} (a ${params.distanceKm} km de su sede)`;

  if (params.tamperingType === 'PERMISOS_UBICACION_REVOCADOS') {
      equipoDescFormatted += ' ⚠️ [SABOTAJE DETECTADO]';
      ubicacionDetectadaFormatted = `🚨 PERMISOS REVOCADOS EN DISPOSITIVO (Última IP: ${params.ipAddress || 'Local'})`;
  } else if (params.tamperingType === 'GPS_DESACTIVADO') {
      equipoDescFormatted += ' ⚠️ [SENSOR APAGADO]';
      ubicacionDetectadaFormatted = `🚨 SENSOR GPS APAGADO MANUALMENTE (Última IP: ${params.ipAddress || 'Local'})`;
  } else if (params.tamperingType === 'MOCK_LOCATION_DETECTED') {
      equipoDescFormatted += ' ⚠️ [GPS SIMULADO]';
      ubicacionDetectadaFormatted = `🚨 SIMULACIÓN MOCK GPS DETECTADA: ${params.reportedCoords}`;
  }
  ```

---

### D. Autenticación de Administración TI Centralizada (`inventory-node`) (12/Nov/2026) [COMPLETADA]
* **Objetivo**: Evitar el secuestro de terminales (*Device Takeover*) centralizando la verificación de la clave técnica en el backend `inventory-node`. Si la clave de TI llega a filtrarse, el administrador la cambia en el servidor y de inmediato surte efecto en todas las terminales del país, sin riesgo de que un operario bloquee a TI.
* **Estado**: ✅ **Implementada y Verificada al 100% bajo Clean Architecture**:
  1. **Capa de Aplicación (Caso de Uso)**: Creado [`VerifyTelemetryAdminAuth.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/VerifyTelemetryAdminAuth.ts) con validación estricta de presencia de credencial y comparación contra `process.env.TELEMETRY_ADMIN_PASSWORD || 'FLM#Admin2026'`.
  2. **Capa de Infraestructura (Controlador & Swagger)**: Implementado `verifyAdminAuth` en [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts) con anotaciones `@swagger` completas respondiendo `200 OK` (`authorized: true`), `401 Unauthorized` (`authorized: false`) o `400 Bad Request`.
  3. **Ruta HTTP Segura**: Vinculada en [`TelemetryRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts) bajo `POST /api/telemetry/admin-auth` con middleware híbrido `deviceOrKeycloakAuth`.
  4. **Variables de Entorno**: Registradas en [`.env`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env) y [`.env.example`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env.example) (`DEVICE_TELEMETRY_API_KEY` y `TELEMETRY_ADMIN_PASSWORD`).
  5. **Verificación**: Ejecutada suite unitaria de validación automatizada confirmando respuestas 200, 401 y 400. Compilación limpia `tsc --noEmit` (0 errores). Commit: `54b2f68`.
  6. **Persistencia en BD y Gestión Web en Catálogos ([`telemetria-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/telemetria-tab/telemetria-tab.component.ts))**:
     - Migración TypeORM [`1783100000000-AddAdminPasswordToTelemetrySettings.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/migrations/1783100000000-AddAdminPasswordToTelemetrySettings.ts) agregando la columna `admin_password` a la tabla `telemetry_settings`.
     - [`TypeORMActivoTelemetryRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMActivoTelemetryRepository.ts) y [`VerifyTelemetryAdminAuth.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/VerifyTelemetryAdminAuth.ts) conectados para consultar la clave persistida en base de datos de manera dinámica con fallback a `TELEMETRY_ADMIN_PASSWORD`.
     - Campo visual interactivo en la pestaña **`📡 Telemetría y Geocerca`** de Catálogos con selector de visibilidad (icono de ojito corporativo SVG / ojo tachado) y guardado centralizado para que el Administrador pueda actualizar la clave de todas las terminales del país con un solo clic. Commits: `f2b8be5` (Backend) y `0f9e3da` (Frontend).
* **Contrato de Integración**:
  * **Método y Ruta**: `POST /api/telemetry/admin-auth`
  * **Middleware**: `deviceOrKeycloakAuth` (requiere `X-Device-Api-Key` o sesión Keycloak).
  * **Payload Solicitud (`JSON`)**:
    ```json
    {
      "placa": "1528-007885",
      "password": "FLM#Admin2026"
    }
    ```
  * **Respuestas del Servidor**:
    * `200 OK` (Credencial válida):
      ```json
      {
        "authorized": true,
        "message": "Autenticación administrativa autorizada."
      }
      ```
    * `401 Unauthorized` (Credencial inválida):
      ```json
      {
        "authorized": false,
        "message": "Credencial administrativa inválida."
      }
      ```
* **Pasos de Ejecución para el Desarrollador en `inventory-node`**:
  1. **Configuración en `.env` y `.env.example`**:
     * Agregar la variable de entorno corporativa:
       ```env
       TELEMETRY_ADMIN_PASSWORD=FLM#Admin2026
       ```
  2. **Actualizar `src/infrastructure/http/controllers/TelemetryController.ts`**:
     * Implementar el método `verifyAdminAuth`:
       ```typescript
       public async verifyAdminAuth(req: Request, res: Response): Promise<Response> {
           try {
               const { password, placa } = req.body;
               if (!password) {
                   return res.status(400).json({
                       authorized: false,
                       message: 'El campo password es requerido.'
                   });
               }

               const expectedPassword = process.env.TELEMETRY_ADMIN_PASSWORD || 'FLM#Admin2026';
               if (password === expectedPassword) {
                   return res.status(200).json({
                       authorized: true,
                       message: 'Autenticación administrativa autorizada.'
                   });
               }

               return res.status(401).json({
                   authorized: false,
                   message: 'Credencial administrativa inválida.'
               });
           } catch (error: any) {
               return res.status(500).json({
                   authorized: false,
                   message: 'Error interno validando credencial administrativa.',
                   error: error.message
               });
           }
       }
       ```
  3. **Vincular la Ruta en `src/infrastructure/http/routes/TelemetryRoutes.ts`**:
     * Añadir la ruta protegida por el middleware de dispositivo:
       ```typescript
       telemetryRouter.post('/admin-auth', deviceOrKeycloakAuth, (req, res) => controller.verifyAdminAuth(req, res));
       ```
  4. **Verificación Rápida con cURL**:
     ```bash
     # Caso Éxito (200 OK)
     curl -i -X POST http://localhost:3000/api/telemetry/admin-auth \
       -H "Content-Type: application/json" \
       -H "X-Device-Api-Key: flm-telemetry-secret-key-2026" \
       -d '{"placa":"1528-007885","password":"FLM#Admin2026"}'

     # Caso Rechazo (401 Unauthorized)
     curl -i -X POST http://localhost:3000/api/telemetry/admin-auth \
       -H "Content-Type: application/json" \
       -H "X-Device-Api-Key: flm-telemetry-secret-key-2026" \
       -d '{"placa":"1528-007885","password":"clave-falsa"}'
     ```

* **🔑 ¿Dónde y Cómo se Actualiza la Contraseña de las Terminales?**:
  1. **Nivel 1 — Directo en el Servidor Backend (Operación Inmediata)**:
     * **Ubicación**: Archivo [`.env`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env) en el backend `inventory-node`.
     * **Variable**: `TELEMETRY_ADMIN_PASSWORD=TuNuevaContraseña2027`
     * **Efecto Inmediato**: Al guardar el cambio en el `.env` y recargar el backend (`docker restart` o `pm2 reload`), **todas las terminales POS y smartphones del país exigen la nueva clave en su siguiente intento de login técnico**, dejando la clave anterior revocada al instante sin tener que tocar ningún dispositivo físico.
  2. **Nivel 2 — Desde el Portal Web de Inventarios (Desde la Intranet)**:
     * En el frontend web `inventory-angular`, dentro del módulo **Catálogos -> 📡 Telemetría y Geocerca**, el formulario de parámetros globales (`PUT /api/telemetry/settings`) puede incorporar el campo `"Contraseña Maestra de Terminales"`.
     * Al guardarse en base de datos (`telemetry_settings`), el backend toma la clave de la base de datos con fallback al `.env`, permitiendo que el Administrador de TI cambie la clave directamente desde el navegador web sin necesidad de acceder a la consola o terminal del servidor.

### C. Ecosistema de Telemetría: Agente Móvil Android (`inventory-telemetry-agent`) (10/Nov/2026)
* **Repositorio Remoto Oficial**: Conectado y publicado en [`https://github.com/MauricioP90/inventory-telemetry-agent`](https://github.com/MauricioP90/inventory-telemetry-agent) (Rama: `main`, todo sincronizado y al día).
* **Documento Puente Sincronizado**: [`AGENTE_TELEMETRIA_MOVIL.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/AGENTE_TELEMETRIA_MOVIL.md).
* **Hitos Culminados al 100% (Fases 0 a 5.3)**:
  * **Fase 0**: Planeación, Arquitectura Limpia y Roles de Agentes.
  * **Fase 1**: Gradle Kotlin DSL (`minSdk 29`, `targetSdk 35`), permisos en `AndroidManifest.xml` y `network_security_config.xml`.
  * **Fase 2**: Capa de dominio puro, casos de uso, credenciales de seguridad de TI y persistencia cifrada (`SecureConfigRepository`).
  * **Fase 3**: Proveedor de ubicación híbrido (`HybridLocationProvider` con soporte AOSP para terminales POS **Topwise T6D** y **Ciontek CS30**), detector Anti-Mock GPS, cliente `HttpTelemetryGateway` hacia `POST /api/telemetry/heartbeat` y [`GUIA_QA_PRUEBAS.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/GUIA_QA_PRUEBAS.md).
  * **Fase 4**: Demonio de arranque en frío `BootReceiver` (`BOOT_COMPLETED`) y `TelemetryWorker` (`WorkManager` con política de reintento exponencial y restricción `NetworkType.CONNECTED`).
  * **Fase 5**: Interfaz gráfica corporativa (`MainActivity`), gestión escalonada de permisos y Gradle Wrapper 8.7 con Java 17 toolchain.
  * **Fase 5.1**: Flujo de inspección visual en monitor de alta velocidad mediante `scrcpy` (60 FPS) + túnel inverso `adb reverse tcp:3000 tcp:3000` sin consumo excesivo de RAM.
  * **Fase 5.2**: Camuflaje Anti-Tampering (*Security by Camouflage*): identidad camuflada a **`Servicios FLM`**, login corporativo oscuro con microbús de La Macarena, bloqueo total a operarios y panel técnico oculto.
  * **Fase 5.3**: Blindaje Criptográfico SHA-256 + Salt (`FLM_TELEMETRY_SALT_2026_MACARENA`) para la credencial maestra `FLM#Admin2026`, protección activa contra fuerza bruta (bloqueo estricto de 300s tras 3 intentos fallidos), mensaje neutral de seguridad y suite de pruebas unitarias al 100%.
* **Certificación E2E de Campo en Vivo**:
  * Activo `1528-007885` probado en smartphone físico (Android 17).
  * Coordenadas GPS en Bogotá (`4.70945, -74.06176`) vs Sede asignada en BD **ACACIAS** (`3.9866, -73.7645`).
  * Desviación detectada: **86.87 km**. Estado: `CONTROVERSIA_UBICACION`. Alerta Meta Wasapi enviada exitosamente (`UUID: 9a54d1b8-c001-4efc-b4ea-b5e2e815b89b`).
* **Instalador Compilado Disponible**:
  * En PC: [`/home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk) *(18 MB)*.
  * En teléfono celular: `/sdcard/Download/ServiciosFLM.apk`.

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

### EE. Arquitectura DDD y Módulo de Actas, Comodatos y Documentos Oficiales de Traslado
* **Motivación y Necesidad de Negocio**:
  * Necesidad de formalizar la entrega, comodato y devolución de activos tecnológicos mediante documentos oficiales con respaldo legal, membrete corporativo y firmas de responsabilidad (Elaborado por TI vs Recibido a conformidad).
  * Control total por parte del usuario: no se impone la generación obligatoria en cada traslado, sino que el usuario decide cuándo generar, visualizar e imprimir el documento.
* **Capa de Dominio DDD (`src/app/features/movements/domain/`)**:
  * **Modelos ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts))**:
    * Definido el tipo `TipoDocumentoOficial` (`ACTA_ENTREGA`, `COMODATO`, `PAZ_Y_SALVO`, `GUIA_REMISION`).
    * Estructuras formales para partes involucradas, ítems técnicos (con soporte de SIM Cards) y cláusulas legales.
  * **Plantillas Modulares Centralizadas ([document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts))**:
    * Diccionario de plantillas desacoplado del código HTML para fácil edición de cláusulas por parte de Jurídica o Calidad sin alterar la interfaz.
  * **Servicio de Dominio Puro ([DocumentPolicyService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts))**:
    * Lógica pura de decisión: Si la sede destino es `CONTRATISTA` sugiere `COMODATO`; si es `PROVEEDOR` sugiere `GUIA_REMISION`; si es retorno a `PUNTO_TI` sugiere `PAZ_Y_SALVO`; para sedes propias directas sugiere `ACTA_ENTREGA`.
    * Generador de consecutivo formal auditado (`TIPO-AÑO-ID6`).
* **Capa de Aplicación (`src/app/features/movements/application/`)**:
  * **Caso de Uso ([build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
    * Orquesta los datos del movimiento, la sugerencia de la política de dominio y captura automáticamente los datos de quien elabora (`elaboradoPor`) desde la sesión activa de Keycloak.
* **Capa de Presentación (`src/app/features/movements/presentation/`)**:
  * **Componente Modal ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    * Modal interactivo con previsualización en pantalla completa.
    * Selector para alternar el tipo de documento o añadir observaciones particulares.
    * Estilos vectoriales de alta definición optimizados para impresión física o guardado en PDF (`@media print`, tamaño Carta, sin márgenes residuales ni elementos de interfaz).
  * **Integración en Tarjeta ([movement-item.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-item/movement-item.component.ts), [movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
    * Botón de acción `📄 Acta/Doc` que abre la previsualización bajo demanda.
* **Pruebas y Automatización E2E**:
  * Creado script unificado en la raíz ([test-e2e.sh](file:///home/tecnologia17/desarrollo/cross_Inventory/test-e2e.sh)) para ejecutar Playwright en modo silencioso, headed o UI directamente desde el directorio principal.
  * Verificación automatizada con Playwright: 13 de 13 pruebas aprobadas con 0 hallazgos de consola, 0 excepciones y 0 errores HTTP.

### FF. CICLO DE VIDA DE DOCUMENTOS, DESPACHO Y ANULACIÓN DE MOVIMIENTOS (AUDITORÍA E INTEGRIDAD)
* **Desacoplamiento y Secuencia Lógica del Soporte (Alternativa 1)**:
  * **Creación de Movimiento**: Se clarificó la naturaleza del adjunto en el formulario inicial: pasa a ser *"Soporte Externo / Solicitud previa (Opcional)"* (tickets, correos de jefatura o denuncio policial en caso de hurto/pérdida).
  * **Generación del Acta**: El acta o comodato oficial se genera a partir del movimiento ya registrado en estado `PENDIENTE`. El técnico puede ajustar observaciones y utilizar el motor de impresión con membrete.
  * **Despacho y Notificación ([DispatchMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts))**: Al realizar la salida física de los equipos, el usuario adjunta el acta firmada o la guía de transporte. El caso de uso actualiza el estado a `EN_TRANSIT`, actualiza los equipos a `EN_TRANSIT` y en este momento exacto dispara la notificación por correo institucional con el enlace del soporte firmado adjunto.
  * **Registro Inicial Seguro ([RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts))**: Se condicionó el envío de correo para que los traslados en `PENDIENTE` no notifiquen prematuramente sin el documento firmado.
* **Coexistencia y No Exclusión de Documentos (Comodato vs. Guía de Envío)**:
  * **Distinción de Dominio**:
    * **`documentUrl` (Comodato / Acta Oficial)**: Documento legal de custodia y traspaso de responsabilidad firmado por el receptor/contratista.
    * **`evidenceUrl` (Guía de Envío / Transporte)**: Soporte logístico de transporte (Coordinadora, Servientrega, remesa interna o conductor de Flota La Macarena).
    * **No son excluyentes**: Un traslado puede y suele tener ambos soportes al mismo tiempo.
  * **Modal de Despacho Refactorizado**: Se separó en dos bloques independientes de carga y previsualización. El usuario puede adjuntar la Guía de Transporte, el Comodato/Acta firmado, o ambos simultáneamente antes de confirmar el despacho.
  * **Backend ([DispatchMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts), [Movement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Movement.ts))**: Ahora persiste ambos campos de forma independiente (`evidenceUrl` y `documentUrl`).
* **Principio de Inmutabilidad y Caso de Uso de Anulación (`CancelMovement`)**:
  * **Regla de Auditoría**: Los movimientos de inventario son inmutables (libro mayor de trazabilidad). No se permite la edición arbitraria de campos a posteriori.
  * **Anulación Restringida**: Si el usuario cometió un error de digitación, puede anular el movimiento **únicamente** mientras se encuentre en estado `PENDIENTE`.
  * **Backend ([CancelMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/CancelMovement.ts), [MovementController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/MovementController.ts))**:
    * Endpoint `PATCH /api/movements/:id/cancel` protegido con Keycloak.
    * Exige motivo de anulación obligatorio.
    * Cambia el estado a `CANCELLED`, registra en notas la traza auditada con autor y fecha, y libera inmediatamente los activos/chips vinculados en su sede original.
  * **Frontend ([cancel-movement.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/cancel-movement.use-case.ts), [movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
    * Modal de confirmación de anulación con advertencia de auditoría, resumen del movimiento y campo de motivo obligatorio.
    * Toast informativo tras la anulación exitosa.
* **Rediseño Ergonómico de Tarjetas ([movement-item.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-item/movement-item.component.ts))**:
  * Se resolvió el apiñamiento de botones distribuyéndolos en 2 niveles visuales:
    * **Nivel 1 (Acción Primaria)**: Botón ancho de alta visibilidad para la acción operativa clave del estado (`🚛 Despachar Traslado` en `PENDIENTE`, `📦 Confirmar Recepción` en `EN_TRANSIT`).
    * **Nivel 2 (Utilidades Secundarias)**: Fila de herramientas compacta con botones `📄 Formato / Acta`, `🗺️ Ruta` y `🚫 Anular` (en rojo suave, visible solo cuando el estado es `PENDIENTE`).
  * Los badges de estado fueron actualizados, mostrando `🚫 Anulado` con estilos claros de auditoría.

### GG. Navegación Fluida desde KPIs del Dashboard, Filtro de Modelo en Backend e Hipervínculos Contextuales de Estado
* **Decisión de Diseño y Arquitectura UX (Opción A)**:
  * En lugar de sobrecargar la vista del Dashboard con tablas mini-desplegables redundantes, se adoptó el patrón de **Navegación Fluida Contextual**:
    * Las 6 tarjetas de KPI del Dashboard (`Operación`, `Disponibles`, `En Mantenimiento`, `Dados de Baja`, `Rechazado / Novedad`, `En Tránsito`) actúan como enlaces directos (`[routerLink]="['/products']"`) transmitiendo los parámetros de estado, tipo y modelo seleccionados en el banner (`[queryParams]="getKpiQueryParams(...)"`).
    * Se corrigió la ruta de Activos a `/products` (la ruta `/inventory` redirigía erróneamente al comodín) y se ajustó la ruta comodín global `{ path: '**', redirectTo: '' }` en `app.routes.ts` para evitar expulsiones de sesión innecesarias.
* **Filtro de Modelo Exacto en Backend (`inventory-node`)**:
  * Se implementó el filtrado exacto por modelo a nivel de base de datos para garantizar precisión y rendimiento:
    * **`SearchActivosQuery.ts`**: Campo `modelo?: string`.
    * **`TypeORMActivoRepository.ts`**: Cláusula `qb.andWhere('LOWER(activo.modelo) = LOWER(:modelo)', { modelo: query.modelo.trim() })`.
    * **`ActivoController.ts`**: Extracción y saneamiento de `req.query.modelo`.
    * **`GetDashboardSummary.ts`**: Limpieza de listas pesadas, manteniendo el endpoint de métricas ultra liviano y 100% agregado.
* **Badges Clicables de Estado en la Tabla de Activos (`inventory.component.ts`)**:
  * Para maximizar la ergonomía, limpieza visual y no recargar la columna de acciones:
    * Se eliminaron los iconos de flecha diagonal (`↗`), dejando un diseño de píldora limpio y uniforme. La micro-interacción hover (`hover:scale-105`, `hover:ring-2`, `transition-all` y cursor pointer) proporciona suficiente señal visual de interactividad sin saturar el badge.
    * **`EN_TRANSITO`**: Badge interactivo que redirige directamente a `/movements?search={placa}&tab=PENDING` (pestaña de traslados pendientes / en tránsito con filtro por placa prellenado).
    * **`RECHAZADO`**: Badge interactivo que redirige a `/movements?search={placa}&tab=HISTORY` (pestaña de historial donde reposa el traslado cancelado/rechazado con su motivo y trazabilidad).
    * **`MANTENIMIENTO`**: Badge interactivo que redirige a `/maintenance?search={placa}` (listado de órdenes y fichas técnicas de mantenimiento filtradas por la placa del equipo).
    * **`DISPONIBLE` / `OPERACION` / `BAJA`**: Badges estáticos tradicionales con colores normativos.
* **Recepción Reactiva en Módulos de Destino (`inventory-angular`)**:
  * **`movements.component.ts`**: Inyección de `ActivatedRoute` en `ngOnInit` para preseleccionar la pestaña activa (`activeTab: 'PENDING' | 'HISTORY'`) y autocompletar la señal de búsqueda `searchMovementQuery`.
  * **`maintenance-list.component.ts`**: Inyección de `ActivatedRoute` en `ngOnInit` para autocompletar el filtro `searchTerm` con la placa del activo.
  * **`inventory.component.ts`**:
    * Soporte para `modelo?: string` en `SearchActivosFilters` y en `http-activo.repository.ts`.
    * Barra contextual de **Chips de Filtros Aplicados** con eliminación unitaria (`✕`), botón *"Limpiar todos"* y enlace *"← Volver al Dashboard"*.
    * Sincronización bidireccional entre los selectores de la vista y la URL del navegador vía `Router.navigate`.

### HH. Integridad de Movimientos (Bloqueo de Equipos en Tránsito), Operaciones Locales de SIM y Notificación de Stock
* **Restablecimiento de Activos Huérfanos en BD**:
  * El activo `1528-003003` (iPad Air en ACACIAS TAXI) fue corregido en base de datos a estado `OPERACION` tras determinarse que todos sus traslados históricos estaban completados (`RECEIVED`).
* **Reglas de Integridad en Backend (`inventory-node`)**:
  * **Bloqueo de Múltiples Movimientos Concurrentes ([RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts))**:
    * Se añadió validación que prohíbe crear movimientos sobre equipos que ya se encuentren en `EN_TRANSITO`.
    * Se incorporó consulta mediante `findAllByActivoId` para verificar que el activo no tenga un movimiento activo en curso (`status: PENDING` o `status: EN_TRANSIT`). Si ya tiene uno, se rechaza con mensaje informativo que incluye el código del movimiento abierto.
  * **Protección en Despacho ([DispatchMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts))**:
    * Las operaciones locales de SIM (`SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO`, `SIM_RETIRO_TOTAL`) no modifican el estado de los equipos a `EN_TRANSIT`, ya que el dispositivo permanece físicamente en la misma oficina/punto.
  * **Recepción en Dominio ([Activo.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Activo.ts))**:
    * Se integró el soporte para `TRASLADO_AREA` y tipos locales `SIM_*` dentro de `aplicarRecepcionDeMovimiento` para garantizar que el activo regrese o se mantenga en `OPERACION` (o `DISPONIBLE` si no cuenta con custodio) y nunca quede en estado huérfano.
* **Ergonomía y Notificación de Stock en Formulario ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
  * **Autocompletado de Sede y Custodio**:
    * Al seleccionar `SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO` o `SIM_RETIRO_TOTAL`, la sede destino se sincroniza automáticamente con la sede física del equipo y el responsable receptor se precompleta con el custodio actual del activo, eliminando bloqueos indebidos del botón registrar.
  * **Bloqueo Preventivo en UI**:
    * En `selectActivo`, si el equipo está en `EN_TRANSITO`, se alerta al usuario y se cancela la selección para evitar frustración antes de enviar.
  * **Alerta Contextual de Stock de SIMs**:
    * Si la sede física del equipo no cuenta con SIM Cards en `BODEGA`, se muestra un aviso amigable indicando la falta de disponibilidad y detallando en qué otras sedes del sistema sí hay stock (ej. `PUENTE QUETAME (1) · TERMINAL SALITRE (1)`).
    * Se añadió el botón de acción rápida *"Solicitar traslado de SIM a esta sede →"*, el cual conmuta inmediatamente a la pestaña de traslado de SIMs (`SIM_TRASLADO`) con la sede del equipo preseleccionada como destino.
  * **Persistencia Integral de SIMs**:
    * Se incluyeron los identificadores `simCardIds` en el DTO de registro para trazabilidad del movimiento y se agregaron controladores de error (`error callback`) en las llamadas asíncronas de asignación/retiro de chips para evitar fallos silenciosos.

* **II. Integridad Atómica de Operaciones SIM y Reglas de Negocio en Mantenimiento**:
  * **Problema Identificado**:
    * Activos en `MANTENIMIENTO` (como `1528-004545`) ubicados en oficinas no contaban con opciones disponibles en el selector de movimientos (`types = []`).
    * Las operaciones de SIM en el frontend se ejecutaban en múltiples llamadas HTTP desacopladas (crear movimiento y luego asignar/actualizar SIMs por separado), generando riesgo de inconsistencias y pérdida de trazabilidad en `movement_sim_cards`.
    * En `SIM_RETIRO` y `SIM_CAMBIO` se presentaba un selector libre de cualquier sede para dejar la SIM retirada, violando el principio de que los eventos locales no mueven elementos geográficamente.
  * **Reglas de Negocio Implementadas**:
    1. **Restricción de Mantenimiento**: Durante el estado `MANTENIMIENTO` únicamente se autoriza el retiro de SIM Cards (`SIM_RETIRO`, `SIM_RETIRO_TOTAL`) o el traslado técnico hacia Bodegas TI / Puntos de Soporte (`TRASLADO_REGIONAL`). La asignación (`SIM_ASIGNACION`) y el cambio (`SIM_CAMBIO`) quedan expresamente bloqueados hasta que el equipo finalice su proceso técnico y regrese a `DISPONIBLE` u `OPERACION`. Se implementó un banner informativo explicativo en la interfaz y validación estricta en backend.
    2. **Persistencia Atómica en Backend**: Todas las operaciones de SIM se integraron dentro del caso de uso [RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts). El backend procesa de forma atómica la asignación, desvinculación, actualización de estados de SIM (`BODEGA`/`BAJA`), actualización de la colección del activo y registro del movimiento con todos sus `simCardIds` asociados.
    3. **Fijación de Sede de la SIM Retirada**: Toda SIM Card retirada permanece automáticamente en la sede física actual del equipo (`activo.locationId`). Se eliminó el dropdown arbitrario de sedes en el frontend y se sustituyó por una visualización fija y clara de la sede del activo.

* **JJ. Soporte y Visualización de SIM Cards en Formatos Oficiales y Actas de Traslado**:
  * **Problema Identificado**:
    * En traslados exclusivos de SIM Cards (`SIM_TRASLADO`, como el movimiento `DEAAD5`), el modal de despacho mostraba correctamente la SIM (`3152825959`), pero al abrir o imprimir el Formato / Acta Oficial (`movement-document-modal.component.ts`), la sección 2 indicaba *"No hay activos tecnológicos asociados directamente a este traslado"*, omitiendo por completo los chips de comunicación trasladados.
  * **Solución Implementada**:
    * En [document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts), se creó la interfaz `DocumentSIMCardItem` y se incorporó la propiedad `simCards` al modelo `OfficialDocumentData`.
    * En [build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts), se integró el mapeo tanto de las SIM Cards vinculadas a los equipos físicos como de las tarjetas SIM directas del movimiento (`movement.simCards`).
    * En [movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts), se acondicionó la tabla oficial para renderizar la relación detallada de líneas y tarjetas SIM entregadas (Item, Número Celular, ICCID / Serial, Operador y Estado), garantizando que las actas impresas o digitales contengan siempre el inventario exacto de telecomunicaciones trasladado.

* **KK. Suite E2E de Playwright para Validación de Flujos y Reglas de SIM Cards**:
  * **Objetivo**:
    * Automatizar la verificación funcional y visual (sin grabación obligatoria de video) de las reglas de negocio de SIM Cards, restricciones de mantenimiento y generación de actas.
  * **Ubicación de Scripts**:
    * Suite E2E centralizada: `/home/tecnologia17/desarrollo/inventory-e2e/tests/04_sim_cards_flujo_completo.spec.ts`.
    * Ejecutor raíz unificado: [test-e2e.sh](file:///home/tecnologia17/desarrollo/cross_Inventory/test-e2e.sh), preparado para aceptar argumentos directos (ej: `./test-e2e.sh tests/04_sim_cards_flujo_completo.spec.ts` o `./test-e2e.sh --headed tests/04_sim_cards_flujo_completo.spec.ts`).
  * **Casos de Prueba Cubiertos**:
    1. **Restricción de Activo en Mantenimiento (`1528-004545`)**:
       * Autenticación SSO en Keycloak (`testuser` / `123456`).
       * Selección de equipo en mantenimiento y aserción de visibilidad del banner de advertencia institucional (`bg-amber-50`).
       * Verificación estricta de que las opciones `Asignación de SIM Card` y `Cambio de SIM Card` están excluidas del selector de Tipo de Movimiento.
    2. **Traslado Individual de SIM Card Disponible (Pestaña SIM)**:
       * Activación de pestaña `📱 Traslado de SIM Disponible`.
       * Búsqueda y selección de SIM física en bodega.
       * Aserción de que el campo `Ubicación Origen SIM` queda bloqueado y predeterminado con la sede actual de la tarjeta SIM, habilitando únicamente la `Ubicación Destino SIM`.
    3. **Visualización y Contenido en Formato Oficial / Acta (Movimiento `DEAAD5`)**:
       * Búsqueda del traslado `deaad5` en el panel de envíos.
       * Apertura del modal institucional `#official-document-sheet`.
       * Verificación de la tabla oficial *"Relación de Tarjetas SIM Card / Líneas Celulares Entregadas"*.
       * Aserción de la línea telefónica `3152825959`, operador `MOVISTAR` y serial `8957044000223344555`.
       * Cierre correcto del modal mediante el botón superior.
    4. **Regla de Sede Fija para Retiro de SIM Card**:
       * Validación de que la operación de retiro no altera la ubicación física ni traslada arbitrariamente la sede del activo.

* **LL. Desacoplamiento de Registro vs Despacho en Flujo de Traslados (Regla de Soportes Adjuntos)**:
  * **Problema Identificado**:
    * El botón del formulario de creación indicaba *"Registrar y Enviar Correo"*, generando la expectativa errónea de que la notificación oficial por correo saldría de inmediato sin haberse generado aún la guía de transporte de la transportadora ni las firmas físicas del comodato.
    * Al intentar forzar el envío en el registro, los correos salían incompletos (sin soportes adjuntos) o generaban confusión al usuario cuando el traslado quedaba en estado `PENDING`.
  * **Solución y Reglas de Negocio Alineadas**:
    1. **Fase 1: Registro del Traslado (Creación de Orden)**:
       * El botón principal se actualizó a **`Registrar Traslado`** con icono de guardado.
       * El bloque de selección de correos clarifica su propósito: *"Destinatarios para la Notificación de Despacho (Se notificará formalmente al confirmar el despacho con los soportes adjuntos)"*.
       * Al registrar con éxito, se presenta un **banner / toast interactivo de guía** indicando que el movimiento quedó en estado *"En Curso"* y que la notificación por correo con los soportes (Guía y Acta) saldrá en la siguiente etapa al pulsar *"Despachar"*.
       * [RegisterMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts) preserva la regla de negocio: los movimientos `PENDING` no notifican en creación.
    2. **Fase 2: Despacho Físico Formal ([DispatchMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts))**:
       * En el modal de despacho, se cargan obligatoriamente la guía de envío y/o acta firmada.
       * El botón confirma *"Confirmar Despacho y Notificar"*.
       * El endpoint recibe los destinatarios seleccionados (`recipients`) y despacha el correo formal con los archivos adjuntos en Base64 descargados de MinIO/S3 a toda la lista de distribución.

* **MM. Integración del Formato Oficial de Calidad GF-FO-29 Versión 07 (Acta de Entrega de Activos)**:
  * **Contexto y Aprobación Institucional**:
    * Se integró el archivo oficial `.xls` suministrado por la organización: [`docs/formatos_oficiales/GF-FO-29 ACTA DE ENTREGA DE ACTIVOS FIJOS V7.xls`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/formatos_oficiales/GF-FO-29%20ACTA%20DE%20ENTREGA%20DE%20ACTIVOS%20FIJOS%20V7.xls).
    * Corresponde a la Versión 07 aprobada en septiembre de 2024 por la Gerencia Administrativa y Financiera y la Dirección Financiera de Flota La Macarena S.A.
  * **Ajustes Realizados en el Sistema**:
    1. **Configuración del Documento ([document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts))**:
       * Código de calidad: `GF-FO-29`.
       * Versión: `VERSIÓN: 07`.
       * Título: `ACTA DE ENTREGA DE ACTIVOS`.
       * Subtítulo: `TIPO DE ACTIVO: EQUIPOS TECNOLÓGICOS Y COMUNICACIÓN`.
       * Cláusula de Compromiso Oficial: Reemplazo por el texto aprobado de responsabilidad y autorización de deducción de nómina según valor en libros menos depreciación.
    2. **Estructura Visual y Maquetación ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
       * **Información del Trabajador**: Se adaptaron los campos oficiales `FECHA ENTREGA Y/O ASIGNACIÓN` (DD / MM / AAAA), `DEPENDENCIA`, `NOMBRE`, `No. IDENTIFICACIÓN` y `CARGO`.
       * **Identificación Receptor Editable**: Se añadió control reactivo en la barra superior para capturar la Cédula/Identificación del custodio y plasmarla en el documento y en la firma de recibido (o dejar línea si es a mano).
       * **Información del Activo**: Columnas oficiales: `ÍTEM`, `DESCRIPCIÓN`, `PLACA`, `SERIE`, `MARCA`, `MODELO` y `*ESTADO` con convención oficial `(B) Bueno | (R) Regular | (M) Malo`.
       * **Firmas**: Estructura `ENTREGÓ` (Funcionario TIC) y `RECIBIÓ` (Trabajador receptor con Firma, Nombre, Cargo e Identificación).
       * **Leyenda SGI**: Incorporación de la advertencia institucional de documento no controlado de Mejoramiento y Productividad.

* **NN. Enriquecimiento de Responsables con Documento y Dirección + Auto-llenado Inteligente de Actas**:
  * **Necesidad Operativa y Jurídica**:
    * Para que los documentos oficiales (Actas de Entrega, Comodatos y Préstamos) se generen de manera completamente automatizada sin digitación manual redundante, se requería almacenar los datos de identificación civil y ubicación del responsable.
    * Asimismo, se estableció que la asignación de un Cargo es obligatoria para cualquier responsable, y que para aquellos cuyo cargo sea **Contratista**, los datos de documento (tipo, número, fecha de expedición) y dirección física son de carácter obligatorio.
  * **Modificaciones en Base de Datos y Backend (inventory-node)**:
    1. **Esquema de Base de Datos**: Migración `1782600000000-AddDocumentoAndDireccionToResponsables.ts` agregando columnas `tipo_documento` (VARCHAR DEFAULT 'CC'), `numero_documento` (VARCHAR), `fecha_expedicion_documento` (DATE) y `direccion` (VARCHAR) a la tabla `responsables`.
    2. **Entidades y Casos de Uso**:
       * [`Responsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Responsible.ts) y [`ResponsibleEntity.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/ResponsibleEntity.ts): Incorporación de los 4 campos y mapeo bidireccional en [`ResponsibleMapper.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/mappers/ResponsibleMapper.ts).
       * [`CreateResponsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/responsible/CreateResponsible.ts): Exige `cargo` de forma obligatoria. Valida condicionalmente que si el cargo es `CONTRATISTA`, se deben proveer obligatoriamente `numeroDocumento`, `tipoDocumento`, `fechaExpedicionDocumento` y `direccion`.
       * [`UpdateResponsible.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/responsible/UpdateResponsible.ts): Aplica la misma validación de completitud para contratistas en actualizaciones.
  * **Modificaciones en Frontend (inventory-angular)**:
    1. **Formulario de Responsables ([add-responsable-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/responsable-drawer/add-responsable-drawer.component.ts))**:
       * El selector de cargo es obligatorio (`Validators.required`).
       * Se incorporó el bloque institucional *"🪪 Identificación y Ubicación"* con selectores de tipo de documento (CC, CE, NIT, Pasaporte), número, fecha de expedición y dirección.
       * Reactividad dinámica: Al seleccionar el cargo "Contratista", los campos pasan automáticamente a ser obligatorios y se despliega un badge informativo *"Obligatorio para Contratista"*.
    2. **Auto-llenado y Espaciado de Actas ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts) y [build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
       * El acta ahora extrae automáticamente el cargo real del responsable asignado (ej. "Contratista", "Analista") y pre-carga su número de documento con su tipo (ej. "CC 1018456789").
       * En la sección de firmas y en la tarjeta de información del trabajador, se corrigió el espaciado aplicando márgenes e `inline-block` para evitar que etiquetas como `NOMBRE:`, `CARGO:` y `No. IDENTIFICACIÓN:` queden pegadas al texto.

* **OO. Actualización de Iconografía Institucional y Logo Oficial de Acta**:
  * **Favicon Oficial**:
    * Se eliminó el favicon genérico desactualizado y se configuró formalmente [`favico_flm.png`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/public/favico_flm.png) en [`index.html`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/index.html) como ícono de pestaña de la plataforma.
  * **Logotipo de Actas Oficiales ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    * Se sustituyó la referencia del bus por la imagen de alta definición [`Logo_FLM.png`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/public/Logo_FLM.png) en el membrete del encabezado institucional de todas las actas imprimibles (`GF-FO-29` y demás formatos).
  * **Directorio de Respaldo Documental**:
    * Ambas imágenes oficiales (`Logo_FLM.png` y `favico_flm.png`) fueron archivadas en [`docs/formatos_oficiales/imagenes/`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/formatos_oficiales/imagenes/) para preservar los activos visuales aprobados por la compañía.

* **PP. Limpieza de Campo Editable en Acta y Solución Integral de Favicon en Todas las Vistas**:
  * **Retiro del Input Editable "No. Identificación Receptor" ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    * Dado que la cédula/identificación del receptor ahora se obtiene de manera 100% automática desde la base de datos a través de la entidad del responsable (`tipoDocumento` y `numeroDocumento`), se retiró el campo de digitación manual de la barra superior del modal.
    * La cuadrícula de la barra superior se rebalanceó elegantemente en 5 columnas para la selección del Formato Oficial y 7 columnas para las Observaciones del documento.
    * En el cuerpo imprimible del acta y en la firma de recibido (`RECIBIÓ`), el número de identificación se continúa desplegando de forma automática.
    * En el backend ([TypeORMMovementRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMMovementRepository.ts)), se incluyeron las relaciones `responsible.cargo`, `responsible.area`, `receiver.cargo` y `receiver.area` en todas las consultas de movimientos para asegurar la carga completa de los perfiles.
* **QQ. Recorte de Márgenes Transparentes (Crop Bounding Box) y Corrección de Escala del Favicon**:
  * **Diagnóstico Visual**:
    * Al comparar la pestaña de Keycloak frente a la pestaña de la aplicación Angular post-login, se identificó que el archivo `favico_flm.png` original poseía un lienzo de 1080x1080 px donde el logotipo sólo ocupaba 559x348 px (el 32% del alto del lienzo y 51% del ancho), dejando más del 65% del área en márgenes transparentes vacíos.
    * Al renderizarse en el tamaño estándar de pestaña del navegador (16x16 px o 32x32 px), el isotipo se encogía a solo 5 píxeles útiles de alto, viéndose diminuto y borroso.
  * **Corrección Aplicada**:
    1. Se calculó la caja delimitadora real (*bounding box*) del logotipo naranja de Flota La Macarena, eliminando todo el espacio transparente sobrante.
    2. Se generó un nuevo máster cuadrado centrado con un margen perimetral mínimo del 3%, permitiendo que el isotipo aproveche más del 94% del espacio horizontal de la pestaña.
    3. Se regeneraron todas las variantes de resolución: `favicon.ico` multirresolución (16x16, 32x32, 48x48, 64x64), `favico_flm-16.png`, `favico_flm-32.png` y `favico_flm.png` (512x512).
    4. Se sincronizaron los archivos en `inventory-angular/public/`, `inventory-angular/src/assets/`, en el tema de Keycloak (`inventory-node/themes/flota-macarena/login/resources/img/`) y en el contenedor Docker `keycloak`.
    5. Se actualizaron los tags en [`inventory-angular/src/index.html`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/index.html) incorporando el parámetro `?v=3` para invalidar la caché persistente del navegador y forzar la recarga visual inmediata.

* **RR. Selector Dinámico de Estado Físico (*ESTADO) en Acta de Entrega GF-FO-29**:
  * **Necesidad Operativa**:
    * En el formato oficial de calidad GF-FO-29, la columna `*ESTADO` refleja la condición física del equipo al momento de la entrega (`(B) Bueno`, `(R) Regular`, `(M) Malo`). Previamente el valor se calculaba de forma fija a partir del estado administrativo del inventario, sin permitir al emisor elegir o ajustar la condición técnica real de cada elemento.
  * **Ajustes Implementados ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    1. **Selector Reactivo por Ítem**: Cada fila de la tabla de activos dispone ahora de un selector desplegable interactivo (`<select>`) en pantalla que permite alternar inmediatamente entre `(B) Bueno`, `(R) Regular` y `(M) Malo` para cada activo individualmente.
    2. **Acción Masiva Rápida**: Si el traslado incluye múltiples activos, el pie de la tabla incluye enlaces rápidos *"Marcar todos: (B) Bueno | (R) Regular | (M) Malo"* para ajustar el estado de todo el lote con un solo clic.
    3. **Impresión Limpia Oficial**: Se implementaron clases `.no-print` y `.print-only` junto con estilos dedicados en el motor de impresión aislado por IFrame, garantizando que al imprimir o exportar a PDF, los menús desplegables se oculten y se imprima únicamente el texto plano oficial en la celda (ej: `(B) Bueno`).

* **SS. Corrección Crítica: Preservación de Relaciones del Responsable al Guardar Observaciones en el Acta**:
  * **Causa Raíz**:
    * Al pulsar el botón "Guardar" de las observaciones en el modal del acta, se invocaba `updateNotes` en el backend.
    * En [`TypeORMMovementRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMMovementRepository.ts), el método `update()` ejecutaba `this.repository.save(entity)`. El método `save()` de TypeORM retorna únicamente las columnas escalares sin las entidades relacionadas (`responsible`, `receiver`, `activos`, `sedes`).
    * Al retornar un movimiento con `responsible: undefined`, el frontend sobreescribía `currentMovement`, provocando que el caso de uso `buildDocUseCase` recalculase el documento sin el responsable, borrando la información del trabajador y la cédula en el bloque de recibido.
  * **Solución Implementada**:
    1. **Backend ([TypeORMMovementRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMMovementRepository.ts))**: En `update()`, tras el `save()` se ejecuta obligatoriamente `this.findById(movement.id!)`, garantizando que cualquier actualización de movimiento en la base de datos retorne el registro 100% completo con todas sus relaciones (`responsible.cargo`, `responsible.area`, `receiver`, `activos`, etc.).
    2. **Frontend Defensivo ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**: En `saveNotesToDatabase()`, se aplica una fusión defensiva (`safeMerged`) que preserva de forma inmutable todas las entidades y relaciones del movimiento original (`responsible`, `receiver`, `originLocation`, `destinationLocation`, `activos`, `simCards`), evitando que respuestas parciales limpien los datos del receptor o del emisor en pantalla.

* **TT. Incorporación de Ciudad / Municipio en Sedes y Detección Automática por Geocodificación Inversa**:
  * **Necesidad Operativa**:
    * Para los formatos legales y actas (Comodatos, Préstamos, Convenios, Entregas regionales), es requisito indispensable contar con el dato oficial de la **Ciudad o Municipio** donde opera la sede física (ej. Bogotá, Villavicencio, Melgar, Villeta, Girardot, etc.).
    * Dado que la mayoría de sedes ya cuentan con coordenadas satelitales (`latitud, longitud`), se acordó automatizar la extracción de la ciudad mediante geocodificación inversa (OpenStreetMap Nominatim) con normalización colombiana y asistencia en tiempo real, manteniendo la posibilidad de edición manual en cualquier momento.
  * **Ajustes Implementados**:
    1. **Base de Datos y Persistencia**:
       * Se añadió la columna `ciudad VARCHAR(100)` a la tabla `locations` de PostgreSQL.
       * Migración TypeORM generada: [`1782700000000-AddCiudadToLocations.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/migrations/1782700000000-AddCiudadToLocations.ts).
       * Actualizados la entidad de persistencia [`LocationEntity.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/LocationEntity.ts), el mapeador [`LocationMapper.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/mappers/LocationMapper.ts) y los casos de uso [`createLocation.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/location/createLocation.ts) y [`updateLocation.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/location/updateLocation.ts).
    2. **Normalización Inteligente de Geocodificación (Backend)**:
       * Se actualizó [`IGeocodingService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/services/IGeocodingService.ts) y [`NominatimGeocodingService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NominatimGeocodingService.ts) para retornar `ReverseGeocodeResult { address, city }`.
       * Se implementó un algoritmo de extracción jerárquica para Colombia (`city || town || municipality || county || village || state`) con limpieza de prefijos urbanos y distritales (limpiando `"Perímetro Urbano "`, `" ciudad"` y `", Distrito Capital"`).
       * Se ejecutó un proceso de poblamiento masivo (backfill) para las 88 sedes existentes con coordenadas registradas, normalizando exitosamente sus municipios (Bogotá, Villavicencio, Neiva, Acacías, Puerto Gaitán, Puerto López, Girardot, Melgar, etc.).
    3. **Frontend Angular ([location-drawer](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/location-drawer/add-location-drawer.component.ts) y [locations-list](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts))**:
       * En el Drawer de creación/edición de sede:
         * Nuevo campo editable `Ciudad / Municipio`.
         * Botón interactivo *"📍 Auto-detectar"* con spinner de carga.
         * Detección asistida automática al perder foco (`blur`) del campo de coordenadas si la ciudad está vacía.
       * En la Lista de Ubicaciones:
         * Badge/píldora visible bajo el nombre de cada sede (`📍 Ciudad`).
         * Inclusión de la ciudad en el buscador general en tiempo real (filtrado instantáneo por municipio).
         * Muestra clara del municipio registrado en la vista de detalle expandido de la sede.

* **UU. Incorporación del Formato Oficial de Préstamo de Dispositivos (Partícipes en Colaboración Empresarial)**:
  * **Necesidad Operativa**:
    * Se recibió y procesó el formato oficial de la organización en Word: [`formato prestamo dispositivo.docx`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/formatos_oficiales/formato%20prestamo%20dispositivo.docx).
    * El documento formaliza la entrega temporal de un equipo en calidad de préstamo a un **Partícipe en Colaboración Empresarial** cuando el equipo titular previamente entregado en comodato presenta fallas técnicas y debe ser retirado para diagnóstico o reparación.
  * **Ajustes Implementados**:
    1. **Modelos de Dominio y Configuración ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts) y [document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts))**:
       * Se añadió el tipo oficial `PRESTAMO_DISPOSITIVO` y la interfaz `PrestamoDispositivoData` (`fechaContrato`, `modeloAveriado`, `serialAveriado`, `cargador`, `forro`).
       * Se configuró el prefijo de consecutivo `PRE-YYYY-XXXXXX` en [`DocumentPolicyService`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts).
    2. **Caso de Uso de Construcción de Documentos ([build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
       * Se habilitó la recepción de los metadatos de préstamo y la resolución automática de la `ciudad` oficial de la sede destino vinculada al movimiento (`destinationLocation.ciudad`).
    3. **Interfaz de Usuario y Modal de Documentos ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
       * Selector de documento actualizado: *"📱 Entrega de Dispositivo en Calidad de Préstamo (Partícipes)"*.
       * Barra interactiva de configuración rápida: permite ingresar la fecha del contrato de colaboración, el modelo/serial del equipo averiado que se retira, y la confirmación de accesorios (*Cargador: SÍ/NO/SOLO CABLE*, *Forro: SÍ/NO*).
       * Maquetación fiel al documento Word: membrete institucional con logo FLM, encabezado formal de fecha y ciudad, datos de la oficina, cuerpo contractual literal de comodato y depositario, cuadro técnico del equipo prestado, firmas oficiales (Johan Hernando Vásquez González, Director Nacional de Transporte de Pasajeros - 26-28) y constancia de recibido para firma del partícipe.
       * Soporte completo en el motor de impresión aislado por IFrame y exportación a PDF.
     4. **Refinamientos y Automatizaciones del Formato de Préstamo (Iteración 2)**:
        * **Selector Reactivo de Sedes Asignadas**: En la cabecera del modal se incorporó un selector dinámico de *"Sede / Oficina Destino"*. Clasifica las sedes del sistema agrupando primero en un `<optgroup>` las sedes formalmente asignadas al funcionario receptor/responsable (`recipientAssignedLocations`), facilitando el cambio ágil de oficina cuando un colaborador atiende múltiples terminales. Al cambiar la sede, se recalculan inmediatamente la oficina y la ciudad en el encabezado de la carta.
        * **Reemplazo de Serial por Placa en Causal**: Se actualizó el texto del párrafo 1 para reflejar formalmente: `(Placa de inventario: XXXXX)` en lugar de `(Serial No. xxxxxxx)`.
        * **Autocompletado en Tiempo Real del Modelo Averiado**: Se eliminó la edición manual del modelo del equipo averiado. En su lugar, el usuario solo digita la **Placa Averiada**; el sistema consulta automáticamente la API de inventario (`ActivoRepository.getByPlaca`) y autocompleta el modelo (`marca + modelo`) con indicadores visuales de estado (*Buscando...*, *✓ Encontrado*, *No en inventario*).
        * **Ficha de Especificaciones del Dispositivo en Préstamo**: Se reemplazó la etiqueta anterior por: `Placa de Inventario: [placa] (Serial: [serial])`.
        * **Pie de Página de Elaboración**: Se integró en el pie del documento la indicación reglamentaria de elaboración: `Elaboró: [Nombre] — [Cargo]`, obteniendo la identidad y cargo del operador autenticado en el sistema.
     5. **Optimización de Búsqueda y Limpieza Visual (Iteración 3)**:
        * **Buscador Typeahead Idéntico a Movimientos (Sin Filtros de Estado)**: Se sustituyó la búsqueda estricta por un buscador flotante tipo typeahead idéntico al de la creación de traslados. Consulta en tiempo real sobre todo el catálogo de activos (`placa`, `serial`, `marca`, `modelo`), sin restringir por estado (*Operación*, *Disponible*, *Mantenimiento*, etc.) dado que operativamente el equipo averiado a reemplazar puede encontrarse en cualquier estado. Al seleccionar una opción se autocompleta la placa, modelo y serial, con botón `✕` para limpiar la búsqueda.
        * **Modelo Averiado Libre de Bloqueos**: El campo de modelo detectado se mantiene como un input editable para que el usuario nunca quede bloqueado si requiere ajustar el nombre o si se trata de un equipo no inventariado.
        * **Limpieza Visual de Sedes**: Se eliminó la lista completa de todas las sedes del país (`otherLocations`) que saturaba la vista. El selector de sedes ahora se activa **exclusivamente para el formato de Préstamo de Dispositivo** y despliega únicamente las oficinas asignadas formalmente al colaborador (`recipientAssignedLocations`), manteniendo la cabecera principal limpia (Formato + Observaciones).
        * **Corrección en Endpoint Backend ([ActivoController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts))**: Se corrigió el método `getOne` para extraer la placa desde `req.params.placa || req.params.id`, resolviendo la causa raíz de las búsquedas directas por placa.

* **VV. Implementación del Tablero de QA y Checklist Táctico ([CONTROL_FALLAS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/CONTROL_FALLAS.md))**:
  * **Objetivo y Necesidad Operativa**:
    * Para agilizar las pruebas funcionales del día a día sin saturar la bitácora técnica con notas operativas efímeras, se creó el archivo complementario [`CONTROL_FALLAS.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/CONTROL_FALLAS.md).
    * Funciona como un **checklist táctico de aseguramiento de calidad (QA)** con estados rápidos (`[ ]` Pendiente, `[-]` En Progreso, `[x]` Resuelto).
  * **Contenido Inicial**:
    * **Tablero de Estado Rápido**: Métrica inmediata de fallas resueltas vs pendientes.
    * **Registro de 10 Novedades Históricas Consolidadas**: Documenta la causa raíz y resolución de fallas previas clasificadas por módulos:
      * *Formatos Oficiales y Modal* (`FALLA-DOC-001` a `005`).
      * *Sedes y Ubicaciones* (`FALLA-LOC-001`).
      * *Responsables y Personal* (`FALLA-RESP-001` y `002`).
      * *Movimientos y Traslados* (`FALLA-MOV-001` y `002`).
    * **Tabla de Sesión Activa**: Espacio reservado para registrar y gestionar en tiempo real los ajustes finos y novedades detectadas durante las sesiones de prueba con los formatos institucionales.

* **WW. Enriquecimiento del Acta GF-FO-29 V7 (Pie de Elaboración y Mapeo Dinámico de Dependencia por Sede)**:
  * **Necesidad Operativa**:
    * En el formato oficial de Acta de Entrega (`GF-FO-29`), se requería plasmar la identificación formal de quien emite el documento mediante el pie de página institucional `Elaboró: [Nombre] — [Cargo]`, homologándolo con la carta de préstamo de dispositivos (`DP-PR-01`).
    * Asimismo, el campo `DEPENDENCIA` mostraba el área administrativa por defecto en vez de la oficina/sede física donde se realiza la asignación, y no permitía elegir la sede específica cuando el custodio atiende múltiples terminales.
  * **Ajustes Implementados ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    1. **Mapeo Dinámico de Dependencia**: Se corrigió el campo `DEPENDENCIA` para enlazar directamente con la sede seleccionada (`doc.partes.entregadoA.sede`).
    2. **Selector de Sede / Oficina en Barra Superior**: Se reubicó el selector de sede en la barra principal del modal (distribución 4-3-5: Formato, Sede/Oficina, Observaciones). Filtra inteligentemente por las sedes asignadas al funcionario (`recipientAssignedLocations`), habilitando la selección ágil tanto para el Acta GF-FO-29 como para la Carta de Préstamo.
    3. **Pie de Página Oficial de Elaboración**: Se incorporó el bloque `Elaboró: [Nombre] — [Cargo]` con referencia `GF-FO-29` y NIT institucional inmediatamente antes de la leyenda del SGI, reflejando el usuario autenticado que emite la entrega.

* **XX. Incorporación del Formato Oficial de Reintegro de Dispositivo y/o Devolución (DP-RD-01)**:
  * **Necesidad Operativa**:
    * Procesamiento e integración del documento formal institucional en Word: [`Reintegro de dispositivo y-o devolución.docx`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/formatos_oficiales/Reintegro%20de%20dispositivo%20y-o%20devoluci%C3%B3n.docx).
    * El formato formaliza la entrega y reincorporación de un dispositivo titular reparado al **Partícipe en Colaboración Empresarial** una vez superadas las fallas técnicas, y gestiona condicionalmente la devolución del equipo entregado temporalmente en calidad de préstamo.
  * **Ajustes Implementados**:
    1. **Modelos de Dominio y Configuración ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts) y [document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts))**:
       * Se añadió el tipo oficial `'REINTEGRO_DISPOSITIVO'` y la interfaz `ReintegroDispositivoData` (`fechaContrato`, `cargador`, `forro`, `incluyeDevolucionPrestamo`, `modeloPrestado`, `serialPrestado`, `placaPrestada`, `fechaEntregaPrestamo`).
       * Se asignó el código de calidad institucional `DP-RD-01` y la política de consecutivo `REI-YYYY-XXXXXX` en [`DocumentPolicyService`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts).
    2. **Caso de Uso de Construcción de Documentos ([build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
       * Se amplió el caso de uso para recibir y estructurar los metadatos de reintegro en `reintegroData`, garantizando la resolución de dependencias y de la ciudad destino.
    3. **Interfaz de Usuario y Modal de Documentos ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
       * **Opción en Menú Desplegable**: *"🔄 Reintegro de Dispositivo y/o Devolución (DP-RD-01)"*.
       * **Barra de Parámetros Específicos**:
         * Input editable para la fecha del contrato de colaboración (por defecto *"14 de junio de 2013"*).
         * Selectores de accesorios reintegrados: *Cargador* (*No incluido*, *Incluido*, *Solo cable*) y *Forro* (*No incluido*, *Incluido*).
         * Toggle reactivo interactivo *"Solicitar devolución de equipo prestado"* (`incluyeDevolucionPrestamo`).
         * Si el toggle está activo, despliega un buscador flotante tipo typeahead (`filteredPrestados`) sobre el catálogo de activos con placa, marca, modelo y serial, autocompletando los datos del equipo a devolver y permitiendo editar el modelo y la fecha en que se prestó.
       * **Maquetación Impresa Fiel al Formato Word**:
         * Membrete institucional con logotipo de alta definición de Flota La Macarena y referencia `DP-RD-01`.
         * Encabezado formal de fecha, ciudad, datos del partícipe y su oficina correspondiente.
         * Asunto dinámico que se adapta si incluye o no devolución del equipo en préstamo.
         * Párrafo causal de supervisión y reintegro en óptimas condiciones técnicas.
         * Ficha técnica del equipo reintegrado (`Modelo`, `Placa de Inventario`, `Serial`, `Cargador`, `Forro`, `SIM Card`).
         * Párrafo condicional destacado de solicitud formal de devolución del equipo prestado (con modelo, placa, serial y fecha de entrega original).
         * Cláusula legal de calidad de depositario y custodia.
         * Bloque de firmas oficiales (Johan Hernando Vásquez González, Director Nacional de Transporte de Pasajeros y constancia de recibido del partícipe).
         * Pie de página institucional de elaboración: `Elaboró: [Nombre] — [Cargo]` obtenido del usuario autenticado en la sesión, con NIT y referencia `DP-RD-01`.
       * Total compatibilidad con el motor de impresión aislado por IFrame y generación en PDF.

* **YY. Depuración de Formatos Provisionales (Retiro de FOR-TIC-002 Comodato y FOR-TIC-003 Paz y Salvo)**:
  * **Motivación y Alineación Institucional**:
    * Siguiendo los requerimientos de la compañía, se retiraron del sistema los formatos provisionales iniciales mock `FOR-TIC-002` (*Contrato de Comodato de Equipos a Terceros*) y `FOR-TIC-003` (*Acta de Devolución / Paz y Salvo TI*), los cuales fueron configurados de forma preliminar antes de la recepción de los documentos legales oficiales.
    * Con la adopción formal de los formatos oficiales `GF-FO-29` (Acta de Entrega de Activos Fijos V7), `DP-PR-01` (Entrega de Dispositivo en Calidad de Préstamo) y `DP-RD-01` (Reintegro de Dispositivo y/o Devolución), los anteriores generaban redundancia y confusión operativa en el modal de traslados.
  * **Ajustes Realizados**:
    1. **Modelos de Dominio ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts))**: Se removieron `'COMODATO'` y `'PAZ_Y_SALVO'` de la unión de tipos `TipoDocumentoOficial`, dejando exclusivamente `ACTA_ENTREGA`, `GUIA_REMISION`, `PRESTAMO_DISPOSITIVO` y `REINTEGRO_DISPOSITIVO`.
    2. **Configuración de Plantillas ([document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts))**: Se eliminaron los bloques de configuración de `FOR-TIC-002` y `FOR-TIC-003` de `OFFICIAL_DOCUMENT_TEMPLATES`.
    3. **Servicio de Reglas de Negocio ([document-policy.service.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts))**: Se actualizaron las sugerencias automáticas de tipo de documento y la generación de consecutivos (`generarConsecutivo`), removiendo los prefijos obsoletos `COM` y `PYS`.
    4. **Componente de Interfaz ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**: Se retiraron las opciones de comodato y paz y salvo del selector desplegable de formatos.

* **ZZ. Incorporación de los Formatos Oficiales de Memorandos Internos (MEMORANDOS.docx / GR-MEM-26)**:
  * **Necesidad Operativa**:
    * Procesamiento e integración del documento formal institucional en Word: [`MEMORANDOS.docx`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/formatos_oficiales/MEMORANDOS.docx).
    * Este formato regula las comunicaciones y entregas de herramientas tecnológicas hacia los **Líderes de Oficina** de la compañía para la venta y expedición de tiquetes, contemplando dos trámites:
      1. *Reintegro de Dispositivo* (equipo reparado que retorna a la oficina).
      2. *Entrega de Dispositivo en Calidad de Préstamo* (equipo temporal por avería del titular).
  * **Ajustes Implementados**:
    1. **Modelos de Dominio ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts))**:
       * Se definieron los tipos `'MEMORANDO_REINTEGRO'` y `'MEMORANDO_PRESTAMO'` en `TipoDocumentoOficial`.
       * Se creó la interfaz `MemorandoDispositivoData` y se vinculó en `OfficialDocumentData`.
    2. **Configuraciones de Plantilla y Políticas ([document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts) y [document-policy.service.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts))**:
       * Código de calidad oficial `GR-MEM-26`.
       * Generación automática de consecutivo bajo el formato reglamentario `GR-MEM-YY-XXXXXX` (ej: `GR-MEM-26-XXXXXX`).
    3. **Caso de Uso de Construcción ([build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
       * Adaptación para recibir y encapsular los datos técnicos de memorando (`modeloAveriado`, `serialAveriado`, `placaAveriada`, accesorios).
    4. **Interfaz de Usuario y Modal de Documentos ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
       * **Opciones en Menú Desplegable**:
         * *"📝 Memorando: Reintegro de Dispositivo (Oficina - GR-MEM-26)"*.
         * *"📝 Memorando: Préstamo de Dispositivo (Oficina - GR-MEM-26)"*.
       * **Barra de Parámetros Específicos**:
         * Switch rápido tipo pastilla para alternar instantáneamente entre *Reintegro* y *Préstamo*.
         * Buscador flotante typeahead sobre catálogo de activos con placa, serie, marca y modelo.
         * Inputs y selects para modelo averiado editable, cargador y forro.
       * **Maquetación Impresa Fiel al Word Oficial**:
         * Membrete institucional con logotipo FLM y `MEMORANDO No. GR-MEM-26-XXXXXX`.
         * Cuadro formal de destinatario (`PARA: [Nombre] - LÍDER DE OFICINA [Sede]`, `DE: JOHAN HERNANDO VASQUEZ GONZALEZ - Director Nacional de Transporte de Pasajeros`).
         * Asunto dinámico formal según el tipo de trámite.
         * Párrafo causal de la Dirección Nacional según se trate de devolución por avería o reintegro reparado.
         * Ficha técnica del equipo entregado.
         * Párrafo de custodia y responsabilidad del líder de oficina para la venta y expedición de tiquetes.
         * Bloque de firmas oficiales con firma del Director Nacional y recibido del líder de oficina.
         * Pie institucional de elaboración `Elaboró: [Nombre] — [Cargo]` con NIT y referencia `GR-MEM-26`.

* **AAA. Homologación de Placa de Inventario en Memorandos (GR-MEM-26)**:
  * **Ajuste Solicitado y Homologación**:
    * Al igual que en la carta de entrega de dispositivos en calidad de préstamo (`DP-PR-01`), se homologó la presentación técnica de los equipos en los Memorandos Internos (`MEMORANDOS.docx` / `GR-MEM-26`).
    * Se sustituyó la etiqueta `Serial / Identificación:` por la nomenclatura corporativa `Placa de Inventario: [Placa] (Serial: [Serial])`.
    * En los párrafos causales de ambos tipos de memorando (Reintegro y Préstamo), se actualizó la redacción para priorizar la identificación por placa: `(Placa de inventario: [Placa] - Serial: [Serial])` en lugar del serial directo.

* **BBB. Incorporación del Contrato Oficial de Comodato de Dispositivo CS-30 (COM-CS30)**:
  * **Contexto y Fundamento Jurídico**:
    * Con base en la minuta real `docs/formatos_oficiales/COMODATO CS30_.docx`, se integró el formato legal oficial para la entrega de terminales POS móviles (CS-30) con sim card de comunicaciones para la plataforma de tiquetería a partícipes en colaboración empresarial.
  * **Componentes y Arquitectura**:
    1. **Modelos de Dominio ([document-template.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-template.model.ts))**:
       * Se añadió `'COMODATO'` al tipo `TipoDocumentoOficial`.
       * Se definió la interfaz `ComodatoDispositivoData` (con bien entregado, precio de compra, fecha del contrato de colaboración, dirección, email, operador SIM, número SIM, valor de reposición y estado del bien).
       * Se incorporó `precioCompra?: number;` a `DocumentActivoItem`.
    2. **Configuraciones de Plantilla y Políticas ([document-templates.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/document-templates.config.ts) y [document-policy.service.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/services/document-policy.service.ts))**:
       * Título oficial general: `"CONTRATO DE COMODATO DE BIEN MUEBLE"`.
       * Código de calidad oficial `COM-01`, versión `2026`.
       * Generación de consecutivo automático `COM-YYYY-XXXXXX` con prefijo `COM`.
       * Regla de sugerencia automática si el traslado menciona `COMODATO`, `CS30` o `CS-30`.
    3. **Caso de Uso de Construcción ([build-movement-document.use-case.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/build-movement-document.use-case.ts))**:
       * Mapea `precioCompra` numérico en los activos y encapsula los metadatos específicos de comodato en `OfficialDocumentData`.
    4. **Interfaz de Usuario y Modal de Documentos ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
       * **Opción en Menú Desplegable**:
         * *"🤝 Contrato de Comodato (Partícipes - COM-01)"*.
       * **Barra de Parámetros Específicos**:
         * **Filtro de Placa de Inventario**: Buscador predictivo tipo typeahead sobre todo el catálogo de activos. Al seleccionar una placa, se carga el activo completo y se actualizan todos los campos técnicos del contrato.
         * **Bien Entregado (Automático)**: Campo informativo de solo lectura que calcula y despliega dinámicamente `[Tipo] + [Modelo]` del activo (ej. `Monitor Minion45`, `Dispositivo CS30`, `Terminal Sunmi V2`).
         * **Precio de Compra ($)**: Autocompletado con el precio de compra del activo y formateado en tiempo real en pesos y en palabras en español (ej. `$ 40.000` -> `CUARENTA MIL PESOS`).
         * **Estado del Bien**: Selector interactivo (`BUENO`, `EXCELENTE`, `REGULAR`) vinculado a la Tabla Resumen (Table 0).
         * Parámetros complementarios: *Fecha Contrato de Colaboración*, *Operador SIM* y *Número SIM* (la dirección y correo del comodatario se precargan automáticamente desde el módulo de Responsables sin campos de edición redundantes en el modal).
       * **Hoja Oficial Imprimible Estricta en 2 Páginas**:
         * **Membrete Exclusivo**: Logo FLM, NIT 860.007.607-1, consecutivo y referencia `COM-01`, omitiendo la línea *"Dirección Nacional de Transporte de Pasajeros"*.
         * **Tipografía y Estilo**: Tipografía sans-serif corporativa uniforme, **sin cursivas**.
         * **Página 1 (`comodato-page-1`)**: Membrete, Título oficial, Tabla Resumen (Table 0 con *Bien Entregado* y *Estado* dinámicos), Comparecencia legal, Tabla Técnica (Table 1), Cláusula SEGUNDA, Cláusula TERCERA (obligaciones a-h con denominación `el dispositivo [Modelo]` / `Dispositivo [Modelo]` y valoración en letras y números de la compra), PARÁGRAFO PRIMERO y pie de Página 1 de 2.
         * **Página 2 (`comodato-page-2`)**: Salto de página forzado (`break-before: page`), banner de continuidad, Cláusulas CUARTA a DÉCIMA, Observaciones adicionales, Cierre con fecha formal en letras en español, declaración de impuesto de timbre, firmas formales (Rafael Sarmiento Apolinar y Comodatario), bloque de aprobación (`Elaboró: [Nombre] — [Cargo]`, `Revisó: Dra. Daniela Calderon`, `Aprobó: Ing. Johan Vasquez`) y pie de Página 2 de 2.

* **CCC. Flujo Híbrido de Recepción, Auditoría de Soportes y Notificación por WhatsApp (Wasapi)**:
  * **Contexto y Problemática**:
    * Para conciliar la firma física de comodatos con la agilidad de los enlaces mágicos (`Magic Links`) sin contraseñas, se diseñó un modelo híbrido en tres niveles: (1) Notificación inmediata por WhatsApp al destinatario, (2) Opción de recepción y carga de soporte fotográfico/PDF por parte del receptor externo en el link público, y (3) Auditoría posterior por parte del despachador o coordinador para adjuntar el documento oficial físico firmado por ambas partes una vez recibida la valija.
  * **Componentes y Arquitectura**:
    1. **Servicio de Notificación por WhatsApp ([WasapiNotificationService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts))**:
       * Implementación de la interfaz `IWhatsAppNotificationService` que interactúa con la API REST de Wasapi.
       * Normalización defensiva de números telefónicos colombianos con prefijo `57`.
       * Redacción formal con indicación de consecutivo, equipos, sedes de origen/destino y enlace directo de autenticación única (`/public/receive/:token`).
       * Modo de simulación preventiva: si la variable `WASAPI_API_KEY` no está configurada, el servicio emula y loguea el mensaje en consola sin interrumpir ni bloquear el despacho operativo.
       * Integración automática en el caso de uso `DispatchMovement`.
    2. **Recepción Pública con Carga Opcional de Evidencias ([magic-link-receive.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/magic-link/magic-link-receive.component.ts))**:
       * Interfaz responsive para dispositivos móviles con selector de archivo (PDF, JPG, PNG, WEBP hasta 5MB) para soportar la entrega en sitio.
       * El receptor puede confirmar con firma digital aún si en ese momento no cuenta con soporte físico para escanear.
       * Validación de tamaño y tipo de archivo en frontend y backend ([ReceiveByMagicLink.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts)), almacenando en `/uploads/soportes/` (disco o S3 MinIO).
       * Registro inmutable de auditoría: IP de origen, nombre del firmante presencial, User-Agent y marca de tiempo.
    3. **Gestión y Auditoría Posterior de Soportes ([AttachMovementDocument.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/AttachMovementDocument.ts) y [MovementsPageComponent](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
       * Endpoint seguro `PATCH /api/movements/:id/documents` protegido por Keycloak.
       * Modal de Soportes y Documentos Oficiales: permite a despachadores o coordinadores actualizar el comodato/acta con ambas firmas (`documentUrl`) y/o el soporte de recepción (`receivedEvidenceUrl`) en cualquier momento (incluso tras quedar en estado `RECIBIDO`).
       * Alerta visual en tarjetas de movimientos recibidos que no cuentan con soporte firmado (`⚠️ Sin soporte firmado`).
       * Traza de auditoría que estampa el usuario autenticado que adjuntó o modificó los documentos.
    4. **Refinamiento de UI/UX en Gestión de Envíos**:
       * **Eliminación de redundancia en Pendiente**: Se removió el botón `📎 Soporte` en traslados pendientes (donde la guía se adjunta en el modal de despacho y no existe recepción aún), dejando una cuadrícula simétrica de 3 botones: `[ 📄 Formato ] [ 🗺️ Ruta ] [ 🚫 Anular ]`.
       * **Resolución de desbordamiento de botones**: Se reestructuraron las acciones de las tarjetas evitando desborde visual en pantallas medianas y grandes.
       * **Barra destacada de Link de Recepción**: Acceso directo y auto-copiado al portapapeles con modal de código QR para compartir el enlace si falla la entrega por WhatsApp.
       * **Corrección de Ghost Modal**: Desvinculación de `selectedMovementForAction` en `copyMagicLink()` para evitar que se renderice el modal de despacho/recepción de fondo.
       * **Renombrado de botón**: Cambio de `Registrar Traslado` a `✓ Registrar` para contemplar asignaciones y retiros de SIM cards.
* **DDD. Integración Oficial de Plantilla Meta/Wasapi, Botón Dinámico de Recepción y Control de Envío de WhatsApp en Despachos**:
  * **Contexto y Resolución de Restricción de 24 Horas (Meta Error 131047)**:
    * Los envíos de texto libre en WhatsApp Business API quedan bloqueados por Meta si no existe una conversación iniciada por el usuario en las últimas 24 horas (`Customer Service Window`).
    * Para garantizar la entrega incondicional a cualquier custodio, se diseñó, registró y aprobó formalmente ante Meta la plantilla institucional de utilidad:
      * **Nombre de Plantilla**: `notificacion_despacho_inventario`
      * **UUID**: `7ccd82bc-84a5-4e17-a2db-ae089e9ace9a` (Categoría `UTILITY`, Idioma `es_CO`).
      * **Encabezado Multimedia**: Imagen oficial corporativa de Flota La Macarena (`Logo_FlotaLaMacarena.png`).
      * **Cuerpo Parametrizado (5 Variables)**: Receptor (`{{1}}`), Consecutivo (`{{2}}`), Equipos remesados (`{{3}}`), Origen (`{{4}}`) y Destino (`{{5}}`).
      * **Botón Interactivo (CTA Dinámico)**: `[ Confirmar Entrega ]` con variable de token seguro (`https://inventario.flotalamacarena.com/public/receive/{{1}}`), eliminando enlaces planos y optimizando la tasa de conversión en móviles.
  * **Adaptador de Infraestructura ([WasapiNotificationService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts))**:
    * Migración al endpoint oficial `POST /api/v1/whatsapp-messages/send-template`.
    * **Resolución Automática de Línea Emisora**: Implementación de `resolveFromId()` que consulta y memoriza el ID numérico interno de Wasapi (`3701` para la línea corporativa `+57 320 8549090`).
    * **Envío Directo On-The-Fly**: Uso de `contact_type: "phone"` y destinatario normalizado (`57XXXXXXXXXX`). Esto permite despachar a cualquier celular registrado en la base de datos de inventario sin requerir registro previo ni sincronización de contactos en Wasapi.
  * **Enriquecimiento de Contenido y Optimización ([DispatchMovement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts))**:
    * **Consecutivo Compacto**: Sustitución del UUID largo de 36 caracteres por el código de seguimiento en mayúsculas `(#XXXXXXXX)`.
    * **Detalle Descriptivo de Equipos (`formatAssetName`)**:
      * *1 equipo*: Marca, modelo y placa limpia (ej. `Huawei SP45T (Placa 1528-002626)`).
      * *2 a 3 equipos*: Listado consolidado con placas (ej. `2 equipos: Dell Latitude 5420 [1528-001], LG 24MK430H [1528-002]`).
      * *Más de 3 equipos*: Primeros 3 elementos y conteo restante (`X equipos: ... y Y más`).
    * **Optimización de Base de Datos**: Extracción unificada de activos en el paso 3 del caso de uso, eliminando consultas redundantes en base de datos para correos y WhatsApp.
  * **Control de Notificación en Frontend ([movements.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts))**:
    * **Tarjeta Interactiva de WhatsApp en Modal de Despacho**:
      * Switch reactivo tipo toggle con estados visuales claros (`Activada` en verde / `Omitida` en gris).
      * Detección reactiva del teléfono del receptor (`modalRecipientPhone`). Si el usuario no tiene número registrado, el toggle se bloquea en modo omitido y despliega un banner informativo alertando que la notificación formal se enviará exclusivamente por correo electrónico.
    * **Propagación en Arquitectura por Capas**:
      * Parámetro opcional `notifyWhatsApp?: boolean` agregado en [`dispatch-movement.use-case.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/application/use-cases/dispatch-movement.use-case.ts), [`movement.repository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/repositories/movement.repository.ts), [`http-movement.repository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/infrastructure/adapters/http-movement.repository.ts) y [`MovementController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/MovementController.ts).

* **EEE. Transaccionalidad Atómica (ACID) con Patrón Unit of Work en Ciclo de Vida de Traslados y Movimientos**:
  * **Problema y Riesgo Operativo**:
    * Las operaciones de registro, despacho, recepción y anulación de movimientos implican múltiples mutaciones simultáneas en base de datos: actualización del estado y custodio de activos, reasignación o desvinculación de SIM cards, registro de traza histórica, creación de fichas de mantenimiento y el guardado del propio movimiento.
    * Si la base de datos o el proceso fallaba a mitad de una de estas operaciones (por ejemplo, desconexión o violación de restricción), se podían generar registros parciales o inconsistencias de estado (activos en tránsito sin movimiento, o SIMs desvinculadas sin registro).
    * Además, el llamado a servicios de red externos (carga a MinIO S3, envío de correos o notificaciones de WhatsApp) no debe mantener bloqueos transaccionales en PostgreSQL ni provocar la reversión de un estado válido si falla una notificación no crítica.
  * **Solución Arquitectural (Hexagonal / DDD)**:
    1. **Puerto de Dominio ([IUnitOfWork.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/IUnitOfWork.ts))**:
       * Se definió la interfaz agnóstica `IUnitOfWork` con el método `runInTransaction<T>(work: (repos: TransactionRepositories) => Promise<T>): Promise<T>`, exponiendo repositorios transaccionales tipados (`movementRepository`, `activoRepository`, `simCardRepository`, `maintenanceReportRepository`) sin acoplamiento a librerías de persistencia.
    2. **Adaptador de Infraestructura ([TypeORMUnitOfWork.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/TypeORMUnitOfWork.ts))**:
       * Implementa `IUnitOfWork` orquestando transacciones de PostgreSQL mediante `dataSource.transaction(async (manager) => ...)`, instanciando repositorios vinculados al `manager.getRepository(...)` transaccional.
    3. **Blindaje de Casos de Uso del Negocio**:
       * [`RegisterMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts): Transacción atómica para mutaciones de SIM cards (`SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO`, `SIM_RETIRO_TOTAL`), registro del movimiento y actualización de activos (`BAJA_ACTIVO`, `HURTO_PERDIDA`).
       * [`DispatchMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts): Transacción atómica para cambio de activos a `EN_TRANSIT` y confirmación del despacho.
       * [`ReceiveMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveMovement.ts): Transacción atómica para actualización de custodio/ubicación de activos, SIM cards, y creación de ficha de mantenimiento e `INGRESO_MANTENIMIENTO` (en caso de rechazo con estado Malo).
       * [`ReceiveByMagicLink.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts): Subida de acta y firmas a MinIO S3 de forma previa; la persistencia integral de BD se ejecuta de forma atómica en transacción.
       * [`CancelMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/CancelMovement.ts): Transacción atómica para anulación del movimiento y reversión de activos a `DISPONIBLE` si aplica.
    4. **Inyección en Rutas HTTP ([MovementRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MovementRoutes.ts))**:
       * Inyección de `TypeORMUnitOfWork` en todos los casos de uso correspondientes.
    5. **Aislamiento Estricto de I/O Externo**:
       * Las llamadas a servicios externos (subida a S3, API de WhatsApp Wasapi y API de correos corporativos) se ejecutan fuera del bloque transaccional tras confirmar el `COMMIT`, garantizando transacciones ultrarrápidas en milisegundos y cero bloqueos de filas en BD.
    6. **Validación Automatizada en Base de Datos Real**:
       * Se ejecutó suite de pruebas de atomicidad directa contra PostgreSQL en el puerto `5433`:
         * *Test de Rollback*: Error inducido a mitad de transacción -> el conteo de movimientos se mantuvo idéntico (`73` -> `73`) y no persistió ningún registro temporal.
         * *Test de Commit*: Operación transaccional exitosa persistida limpiamente.

* **FFF. Desmantelamiento y Modularización Integral de Monolitos en Frontend (Catálogos, Formulario de Traslados y Modal de Documentos Oficiales)**:
  * **Diagnóstico y Motivación**:
    * Tras un análisis profundo de deuda técnica en el Frontend Angular, se detectó la persistencia de componentes "God Component" con más de 1.500 líneas de código que concentraban múltiples dominios de negocio, estados locales desacoplados y lógicas de presentación complejas.
    * Siguiendo los principios de Responsabilidad Única (SRP) y Clean Architecture, se implementó una refactorización progresiva en tres fases prioritarias, logrando una reducción del **74%** en las líneas de código de los orquestadores principales:
  * **Fase 1: Catálogos Organizacionales ([catalogs.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/pages/catalogs/catalogs.component.ts))**:
    * **Reducción**: De **1.618 líneas** a **208 líneas** (**-87%**).
    * El componente principal quedó como un orquestador limpio de navegación por pestañas y conteo reactivo de registros.
    * Se extrajeron 3 subcomponentes especializados en `src/app/features/catalogs/presentation/components/`:
      1. [`tipos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipos-tab/tipos-tab.component.ts) (405 líneas): Administración de tipos de activo, validación case-insensitive, normalización a Title Case, tabla con paginación y switches de estado.
      2. [`notificaciones-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/notificaciones-tab/notificaciones-tab.component.ts) (685 líneas): Gestión de destinatarios de notificaciones, matriz reactiva de chips/checkboxes por tipo de evento del negocio, modal de edición y badges de eventos.
      3. [`cargos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/cargos-tab/cargos-tab.component.ts) (408 líneas): Gestión de cargos y puestos organizacionales, edición inline de nombres, alternancia de estados y modal de alta.
  * **Fase 2: Formulario Complejo de Creación de Movimientos ([movement-create-form.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/movement-create-form.component.ts))**:
    * **Reducción**: De **1.998 líneas** a **436 líneas** (**-78%**).
    * Se desacopló la lógica heterogénea del formulario de traslados en 4 subcomponentes modulares en `src/app/features/movements/presentation/components/movement-create-form/components/`:
      1. [`movement-activo-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-activo-section.component.ts) (761 líneas): Tipos de movimiento de activos, selector de sedes y custodios emisor/receptor con áreas, buscador predictivo typeahead de activos, lista de chips vinculados (1 a 10 equipos), y banners contextuales de mantenimiento o hurto/pérdida.
      2. [`movement-sim-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-sim-section.component.ts) (1.069 líneas): Operaciones logísticas de SIM Cards (traslado a bodega, asignación a activo, cambio/swap, retiro y retiro total) con validaciones de compatibilidad de sede.
      3. [`movement-recipients-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-recipients-section.component.ts) (166 líneas): Matriz reactiva de buzones de correo por evento, filtrado en vivo y badges automáticos para emisor y receptor.
      4. [`movement-document-upload.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-document-upload.component.ts) (128 líneas): Selector y uploader de soportes iniciales (comodatos o denuncios de fiscalía/policía), control estricto de 5 MB, lectura FileReader y carga asíncrona a MinIO S3.
  * **Fase 3: Modal de Generación de Documentos y Actas Oficiales ([movement-document-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/movement-document-modal.component.ts))**:
    * **Reducción**: De **1.498 líneas** a **678 líneas** (**-55%**).
    * Se extrajo un servicio independiente de impresión en `src/app/features/movements/presentation/components/movement-document-modal/services/`:
      - [`document-print.service.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/services/document-print.service.ts) (121 líneas): Servicio inyectable agnóstico que gestiona la creación de iframes ocultos, clonación de hojas de estilo computadas de Tailwind, inyección de reglas `@media print` de alta definición y disparo seguro de la ventana de impresión/exportación PDF del navegador.
    * Se extrajeron 6 subcomponentes especializados en `src/app/features/movements/presentation/components/movement-document-modal/components/`:
      1. [`movement-document-header.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/movement-document-header.component.ts) (55 líneas): Barra superior del modal, consecutivo dinámico, botón primario de impresión y cierre.
      2. [`movement-document-top-bar.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/movement-document-top-bar.component.ts) (180 líneas): Selector de formato de acta, selector de dependencias/oficinas con optgroups, switcher de activos para actas múltiples y guardado reactivo de observaciones en base de datos.
      3. [`document-prestamo-toolbar.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/document-prestamo-toolbar.component.ts) (191 líneas): Barra de parámetros para Préstamo de Dispositivo (`DP-PR-01`), fecha de contrato, cargador, forro y buscador typeahead de reemplazo por avería.
      4. [`document-reintegro-toolbar.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/document-reintegro-toolbar.component.ts) (200 líneas): Barra de parámetros para Reintegro de Dispositivo (`DP-RD-01`), toggle de retorno de préstamo y typeahead de activo prestado a devolver.
      5. [`document-memorando-toolbar.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/document-memorando-toolbar.component.ts) (192 líneas): Barra de parámetros para Memorandos Internos (`GR-MEM-26`), switch entre Reintegro y Préstamo, y typeahead de equipo averiado/de baja.
      6. [`document-comodato-toolbar.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/components/document-comodato-toolbar.component.ts) (85 líneas): Barra de parámetros para Contrato de Comodato (`COM-01`), resumen de activo, precio de compra y selector de estado.
  * **Fase 4: Cajón Monolítico de Mantenimiento ([maintenance-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/pages/maintenance/maintenance-drawer.component.ts))**:
    * **Reducción**: De **863 líneas** a **156 líneas** (**-82%**).
    * Se separó el drawer en un contenedor orquestador ligero y 4 subcomponentes especializados en `src/app/features/maintenance/presentation/components/`:
      1. [`maintenance-create-form.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-create-form.component.ts) (166 líneas): Selector de activos disponibles en mantenimiento/bodega, selector de modalidad (Interno/Externo), tipo de mantenimiento, técnico o proveedor y costo estimado, con botón de apertura y spinner.
      2. [`maintenance-info-card.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-info-card.component.ts) (66 líneas): Tarjeta de resumen de ficha existente, badge cromático de estado actual, modalidad, tipo y ficha técnica del equipo (con precio de compra condicional para rol Admin).
      3. [`maintenance-workflow-actions.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-workflow-actions.component.ts) (510 líneas): Los 4 pasos interactivos del flujo técnico: (1) Diagnóstico inicial e inicio / descarte sin fallas, (2) Cierre interno con repuestos, alerta de viabilidad financiera (>40%) y escalación a proveedor externo con carga de cotización, (3) Aprobación de autorización requerida, y (4) Registro de retorno de proveedor con cierre definitivo.
      4. [`maintenance-timeline.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-timeline.component.ts) (80 líneas): Línea de tiempo visual del ciclo de vida con hitos de apertura, diagnóstico, escalación, autorización y cierre con enlaces a soportes.
  * **Fase 5: Dashboard y Gráficas de Parque ([dashboard.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/dashboard.component.ts))**:
    * **Reducción**: De **1.000 líneas** a **152 líneas** (**-85%**).
    * Se modularizó la pantalla principal del Dashboard en 3 subcomponentes especializados en `src/app/features/dashboard/presentation/components/`:
      1. [`dashboard-banner.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/components/dashboard-banner.component.ts) (277 líneas): Explorador dinámico de parque con filtros jerárquicos de dos niveles (Tipo de Activo → Modelo), totalizador dinámico, gráfico Donut interactivo en SVG con etiquetas animadas y tabla de leyenda con conteos y porcentajes por estado.
      2. [`dashboard-kpis.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/components/dashboard-kpis.component.ts) (185 líneas): Cuadrícula responsiva de 6 columnas de métricas sincronizadas reactivamente con los filtros del banner (Tasa de Utilización con medidor radial SVG, Disponibles en bodega, En mantenimiento, Dados de baja, Rechazados/Novedad y En tránsito), con navegación contextual a la vista de inventario (`/products`).
      3. [`dashboard-charts.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/components/dashboard-charts.component.ts) (455 líneas): Los 3 gráficos analíticos con interactividad drill-down (Inventario apilado Asignado vs Disponible, Equipos en mantenimiento y Descarte histórico de bajas), con animaciones CSS suaves (`chartSlideIn`) y estados vacíos amigables.
  * **Fase 6: Centro de Auditoría y Reportes ([reports.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/reports.component.ts))**:
    * **Reducción**: De **936 líneas** a **443 líneas** (**-53%**).
    * Se extrajo el servicio de exportación contable `reports-export.service.ts` (119 líneas) en `src/app/features/dashboard/presentation/services/` para serialización de CSV con BOM UTF-8 y descarga de Blob para auditoría de traslados, altas e ingresos, y reportes de mantenimiento cerrado.
    * Se modularizó la vista en 5 subcomponentes bajo `src/app/features/dashboard/presentation/pages/reports/components/`:
      1. `reports-filter-bar.component.ts`: Cabecera con título, botón primario de exportación CSV y barra de filtros avanzados (búsqueda predictiva, selector de sede, rango de fecha inicio/fin y reset).
      2. `reports-pagination.component.ts`: Componente de pie de página reutilizable para paginación con selector de filas por página (5, 10, 25, 50).
      3. `reports-movements-table.component.ts`: Tabla de Auditoría de Traslados con chips de equipos y SIM cards, notas de movimiento, enlaces directos a soportes oficiales (Comodato, Guía de Envío, Recepción) y badges de estado.
      4. `reports-altas-table.component.ts`: Tabla de Altas e Ingresos con tipo, marca, modelo, serial, ubicación inicial, enlace a factura adjunta y valor de compra condicional para perfil Administrador.
      5. `reports-mantenimientos-table.component.ts`: Tabla de Costos de Mantenimiento cerrado con diagnóstico, modalidad, técnico/proveedor, costos estimados vs finales y pie acumulado con costo total.
  * **Fase 7: Cajón de Registro y Edición de Activos ([add-activo-drawer.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts))**:
    * **Reducción**: De **734 líneas** a **521 líneas** (**-29%**).
    * Se desacoplaron las responsabilidades secundarias en 3 subcomponentes bajo `src/app/shared/components/drawer/activo-components/`:
      1. `activo-factura-section.component.ts`: Carga asíncrona de factura/soporte, drag-and-drop, validación de 5 MB, previsualización y reemplazo, y justificación obligatoria de auditoría ante modificaciones contables.
      2. `activo-maintenance-trigger.component.ts`: Formulario dinámico de apertura de ficha técnica cuando un activo pasa a estado `MANTENIMIENTO`.
      3. `activo-history-section.component.ts`: Línea de historial de mantenimientos pasados del equipo y traza de auditoría de facturas previas con comparador de precios.
  * **Fase 8: Modal de Acciones de Movimientos ([movement-action-modal.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-action-modal/movement-action-modal.component.ts))**:
    * **Reducción**: De **640 líneas** a **252 líneas** (**-61%**).
    * Se descompuso en 4 subcomponentes especializados bajo `src/app/features/movements/presentation/components/movement-action-modal/components/`:
      1. `movement-route-view.component.ts`: Stepper visual de ruta (Origen → En Tránsito → Destino) con porcentaje de avance y fichas técnicas de equipos y SIM cards.
      2. `movement-summary-card.component.ts`: Tarjeta común de resumen de traslado con notas y lista de activos.
      3. `movement-dispatch-view.component.ts`: Formulario de despacho con carga de Guía de Envío, Comodato/Acta y conmutador de notificación por WhatsApp (Wasapi).
      4. `movement-receive-view.component.ts`: Formulario de recepción real con selector de custodio, sede física, carga de soporte de recibido y formulario de rechazo/novedad.
  * **Fase 9: Página Principal de Inventario ([inventory.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/pages/inventory/inventory.component.ts))**:
    * **Reducción**: De **633 líneas** a **390 líneas** (**-38%**).
    * Se dividió la pantalla en 3 subcomponentes especializados en `src/app/features/inventory/presentation/components/`:
      1. `inventory-filter-bar.component.ts`: Barra superior con botón de nuevo activo, filtros de búsqueda con debounce de 300ms, tipo, ubicación y estado, y barra contextual de filtros activos.
      2. `inventory-table.component.ts`: Tabla reactiva de hardware con badges hipervinculados a `/movements` o `/maintenance` según el estado del equipo.
      3. `inventory-pagination.component.ts`: Navegador de páginas y selector de filas por página.
  * **Garantía de Calidad y Cero Regresiones**:
    * Compilación de producción (`ng build`) ejecutada con **cero errores** de TypeScript y Angular en todas las 9 fases.
    * Todas las interfaces de entrada (`@Input`) y salida (`@Output` / `EventEmitter`) fueron preservadas estrictamente, garantizando total compatibilidad hacia atrás.

* **GGG. Auditoría Integral de Arquitectura (Clean Architecture + Hexagonal + DDD) y Plan Maestro de Saneamiento**:
  * **Dictamen del Arquitecto (27/Oct/2026)**:
    * Se realizó una auditoría exhaustiva e integral del sistema tras culminar la modularización de los 9 monolitos de la interfaz de usuario.
    * **Calificación Consolidada: 8.3 / 10 (Nivel B+ — Arquitectura Sólida con Fugas Periféricas)**:
      * **Backend (`inventory-node`)**: **8.9 / 10 (A-)**. El dominio es puro y rico (`Activo.ts`, `Movement.ts` defienden invariantes y reglas de negocio), desacoplado de TypeORM mediante mappers y contratos de repositorio (`IActivoRepository`). Adolece de falta de Value Objects (obsesión primitiva) y orquestación procedimental de notificaciones dentro de casos de uso transaccionales.
      * **Frontend (`inventory-angular`)**: **7.6 / 10 (B)**. Excelente organización modular visual y reactividad con Signals. Presenta fugas en la Regla de Dependencia (casos de uso que importan adaptadores de infraestructura o inyectan `HttpClient` directamente) y acoplamiento de componentes de presentación al protocolo HTTP para la carga de archivos.
  * **Plan Maestro de Saneamiento por Sprints (Hoja de Ruta)**:
    * **Sprint 1: Saneamiento de Inversión de Dependencias y Transporte en Frontend (DIP & File Storage)**:
      * *Tarea 1.1 [COMPLETADA]*: Refactorizado [`maintenance.use-cases.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/application/use-cases/maintenance.use-cases.ts) para inyectar la abstracción de dominio [`MaintenanceRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/domain/repositories/maintenance.repository.ts) vinculada por DI en [`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts).
      * *Tarea 1.2 [COMPLETADA]*: Refactorizado [`update-activo.use-case.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/application/use-cases/update-activo.use-case.ts) retirando la inyección directa de `HttpClient` y delegando en el método `update()` de [`ActivoRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/repositories/activo.repository.ts), enriqueciendo previamente `UpdateActivoDto` con los atributos de auditoría y mantenimiento.
      * *Tarea 1.3 [COMPLETADA]*: Corregidos los casos de uso de cargos (`CreateCargoUseCase`, `UpdateCargoUseCase`, `ToggleCargoStatusUseCase`, `GetAllCargosUseCase`) para inyectar la abstracción [`CargoRepository`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/domain/repositories/cargo.repository.ts), vinculándolo globalmente en `app.config.ts` y eliminando la dependencia de infraestructura en [`cargos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/cargos-tab/cargos-tab.component.ts).
      * *Tarea 1.4 [COMPLETADA]*: Creado el servicio centralizado [`FileUploadService`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/services/file-upload.service.ts) en el core del frontend y desacoplados los 5 componentes de presentación visual ([`activo-factura-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/activo-components/activo-factura-section.component.ts), [`movement-document-upload.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-document-upload.component.ts), [`movement-action-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-action-modal/movement-action-modal.component.ts), [`movement-attach-doc-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-attach-doc-modal/movement-attach-doc-modal.component.ts), [`maintenance-workflow-actions.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-workflow-actions.component.ts)) de `HttpClient` y `environment`.
      * *Tarea 1.5 [COMPLETADA]*: Erradicado el tipado débil (`any`) en las relaciones del modelo de dominio [`movement.model.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/domain/models/movement.model.ts), vinculando los tipos formales [`Location`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/locations/domain/models/location.model.ts), [`Responsable`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/responsables/domain/models/responsable.model.ts), [`Activo[]`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/activo.model.ts) y [`SimCard[]`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/domain/models/sim-card.model.ts). ¡Sprint 1 culminado al 100%!
    * **Sprint 2: Enriquecimiento Táctico de DDD y Desacople de Auditoría en Backend**:
      * *Tarea 2.1 [COMPLETADA]*: Creados los Value Objects inmutables con auto-validación en [`src/domain/value-objects/`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/) ([`Placa.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/Placa.ts), [`ICCID.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/ICCID.ts), [`Money.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/Money.ts)) e integrados en las entidades [`Activo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Activo.ts) y [`SIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/SIMCard.ts), y en los casos de uso de creación.
      * *Tarea 2.2 [COMPLETADA]*: Creado el caso de uso [`GetActivoDocumentHistory.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/GetActivoDocumentHistory.ts) e inyectado en [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) mediante [`ActivoRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/ActivoRoutes.ts), eliminando el bypass de la capa de aplicación. ¡Sprint 2 culminado al 100%!
    * **Sprint 3: Arquitectura Dirigida por Eventos en Backend (Domain Events)**:
      * *Tarea 3.1 [COMPLETADA]*: Implementado `InMemoryEventBus` y los contratos `IDomainEvent` e `IEventBus` en [`src/domain/events/`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/).
      * *Tarea 3.2 [COMPLETADA]*: Creados los eventos de dominio (`MovementDispatchedDomainEvent`, `MovementReceivedDomainEvent`), implementados los suscriptores independientes [`SendMovementDispatchedNotificationHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendMovementDispatchedNotificationHandler.ts) y [`SendMovementReceivedNotificationHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendMovementReceivedNotificationHandler.ts), y purificados los casos de uso [`DispatchMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/DispatchMovement.ts) y [`ReceiveMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveMovement.ts). ¡Sprint 3 culminado al 100%!
  * **Protocolo de Ejecución Segura**:
    * **1 a la vez**: Cada tarea se aborda, implementa y valida de forma estrictamente unitaria.
    * **Cero Colapsos**: Validación obligatoria de build (`ng build --watch=false` y `tsc`) antes de dar por completado cada cambio.
    * **Alineación Continua con el Usuario**: Notificación explícita de cualquier potencial ajuste de comportamiento o flujo funcional antes de modificarlo.

* **HHH. Diseño y Especificación Técnica: Módulo de Software, Versiones y Homologación de Modelos (28/Oct/2026)**:
  * **Contexto y Necesidad del Negocio**:
    * Se identificó la necesidad operativa de gestionar aplicaciones instaladas en hardware especializado (ej. aplicativo `Xone` en terminales POS Apollo con v0.01 y en CS10 con v1.02), donde cada versión requiere control de vigencia, trazabilidad de licencias e historial de actualizaciones.
    * La solución debe ser estrictamente no invasiva para equipos que no admiten software (monitores, impresoras, muebles), evitando columnas nulas o campos forzados en la entidad central `Activo`.
  * **Defensa del Lenguaje Ubicuo (DDD) y Coherencia de Nomenclatura**:
    * Para evitar la ruptura de convenciones en el dominio, se preservó el concepto raíz del negocio `Activo` (no `Asset`), en perfecta simetría con `ActivoDocumentHistory`:
      * `TipoActivo`: Se incorpora la bandera booleana `admiteSoftware` (por defecto `false`).
      * `ModeloActivo`: Catálogo homologador de marcas y modelos para estandarizar la captura de activos en el inventario.
      * `SoftwareApp`: Agregado raíz de aplicaciones corporativas (`id`, `nombre`, `descripcion`, `estado`).
      * `SoftwareVersion`: Entidad de versiones vinculada a `SoftwareApp` (`version`, `esVigente`, `fechaLanzamiento`).
      * `SoftwareVersionVO`: Value Object inmutable con motor de comparación decimal (`0.01 < 1.02`) para alertar sobre equipos desactualizados.
      * `ActivoSoftwareHistory`: Entidad transaccional de auditoría (`activoId`, `softwareVersionId`, `licencia`, `fechaInstalacion`, `fechaRetiro`, `instaladoPor`, `observaciones`).
  * **Plan de Implementación Aprobado por Fases (1 a la vez)**:
    * **Fase 1: Catálogos y Homologación**:
      * *Tarea 1.1 [COMPLETADA]*: Incorporado `admiteSoftware` en `TipoActivo` (entidad de dominio, migración en PostgreSQL, mapeador TypeORM y toggle/badge interactivo en `tipos-tab.component.ts`).
      * *Tarea 1.2 [COMPLETADA]*: Implementado catálogo jerárquico `ModeloActivo` para homologar `marca` y `modelo` en cascada (entidad, tabla `modelos_activos`, endpoints CRUD `/api/modelos-activos`, modal maestro-detalle de Marcas/Modelos integrado directamente en `tipos-tab.component.ts` y selectores reactivos en cascada `Tipo -> Marca -> Modelo` en `add-activo-drawer.component.ts` con opción de texto libre y retrocompatibilidad total). ¡Fase 1 culminada al 100%!
    * **Fase 2: Motor Backend de Software (DDD Puro)**:
      * *Tarea 2.1 [COMPLETADA]*: Implementado Value Object inmutable `SoftwareVersionVO` con análisis semántico, normalización de prefijos y comparación numérica decimal exacta (`0.01 < 1.02`, `1.2 < 1.10`, `v2.0 == 2.0`).
      * *Tarea 2.2 [COMPLETADA]*: Diseñadas y creadas en PostgreSQL las tablas `software_apps`, `software_versions` y `activo_software_history` con migración `1782800000000-CreateSoftwareTables.ts`, entidades de dominio TypeORM, mappers y repositorios (`TypeORMSoftwareAppRepository`, `TypeORMSoftwareVersionRepository`, `TypeORMActivoSoftwareRepository`).
      * *Tarea 2.3 [COMPLETADA]*: Implementados 10 casos de uso puros (`CreateSoftwareApp`, `GetAllSoftwareApps`, `AddSoftwareVersion`, `GetAppVersions`, `SetVigenteVersion`, `InstallActivoSoftware`, `UpgradeActivoSoftware`, `RetireActivoSoftware`, `GetActivoInstalledSoftware`, `GetActivoSoftwareHistory`), controlador `SoftwareController` y router Express `/api/software` protegido con Keycloak. ¡Fase 2 culminada al 100%!
    * **Fase 3: Integración Frontend UI / UX**:
      * *Tarea 3.1 [COMPLETADA]*: Diseñada e integrada la pestaña **"Aplicativos"** en `/catalogs`. Implementados los modelos de dominio (`software.model.ts`), puerto abstracto (`SoftwareRepository`), adaptador (`HttpSoftwareRepository`), inyección de dependencias en `app.config.ts`, 10 casos de uso puros y el componente interactivo [`software-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/software-tab/software-tab.component.ts) con tarjetas visuales, registro modal de nuevas aplicaciones, modal de gestión de versiones, notas de lanzamiento y asignación interactiva de la versión oficial vigente (`⭐ VIGENTE OFICIAL`).
      * *Tarea 3.2 [COMPLETADA]*: Desarrollado el subcomponente desacoplado [`activo-software-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/activo-components/activo-software-section.component.ts) e incrustado en [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts), condicionado reactivamente a `admiteSoftware === true` (según `tipoActivo.admiteSoftware`). Cuenta con semáforo inteligente de versiones corporativas (🟢 Al día / 🟡 Desactualizado indicando versión requerida / 🔵 Beta), soporte de clave de licencia, instalación interactiva, actualización con histórico acumulativo, retiro con motivo y acordeón de trazabilidad de auditoría.
      * *Tarea 3.3 [COMPLETADA]*: **Optimización UX y Auditoría Rápida de Software en Activos**:
        * **Limpieza de Cabecera en Catálogos ([`catalogs.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/pages/catalogs/catalogs.component.ts))**: Retirado el botón superior redundante `+ Nuevo Aplicativo`, centralizando la acción exclusivamente en la cabecera contextual de la tarjeta de aplicativos.
        * **Fila Desplegable / Acordeón en Tabla de Activos ([`inventory-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/components/inventory-table.component.ts))**: Selector interactivo `▼` / `▲` junto a la placa que despliega en la tabla un sub-panel con:
          1. Tarjetas de Aplicativos Corporativos Instalados con su Semáforo en vivo (🟢 Al día, 🟡 Desactualizado con versión requerida en alerta pulsante, 🔵 Beta), fecha de instalación y clave de licencia.
          2. Detalle de custodia (responsable asignado, cargo y área).
          3. SIM Cards vinculadas con número y operador.
          4. Acceso directo a abrir la ficha técnica completa o instalar software.
        * **Reubicación Prioritaria en Drawer Lateral ([`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts))**: Elevada la sección de software a una posición inmediatamente visible tras los campos principales, eliminando la necesidad de scroll vertical prolongado.
      * *Tarea 3.4 [COMPLETADA]*: **Soporte de Pre-asignación de Software al Crear Activos**:
        * **Diagnóstico de Causa Raíz**: La condición de visualización en el drawer `@if (activo && admiteSoftware())` ocultaba la sección cuando se registraba un equipo nuevo (`activo === null`). Asimismo, el componente hijo [`activo-software-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/activo-components/activo-software-section.component.ts) dependía de `activo.id` para interactuar directamente con el backend.
        * **Solución Implementada**:
          1. **Modo Dual en Componente de Software**: `isCreationMode = computed(() => !this.activo)`. Si el activo aún no existe, el componente permite pre-seleccionar aplicaciones y versiones del catálogo, agregar licencia y notas, y mantener una lista reactiva en memoria con opción de retirar antes de guardar.
          2. **Reactividad de Tipo**: Inyección de signal `selectedTipoId` en [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts) para recalcular `admiteSoftware()` inmediatamente al seleccionar un tipo de dispositivo en el formulario de creación.
          3. **Orquestación en Cascada al Guardar**: Tras la creación exitosa del activo en backend (`CreateActivoUseCase`), si existen aplicativos pre-seleccionados, el drawer ejecuta en paralelo las instalaciones mediante `InstallActivoSoftwareUseCase` y `forkJoin`, consolidando la retroalimentación al usuario en un único toast de confirmación. ¡Módulo de Software completado de punta a punta al 100%!
      * *Tarea 3.5 [COMPLETADA]*: **Conexión Integral de `ModeloActivo` en `TipoActivo` y Cierre de Fugas Periféricas (29/Oct/2026)**:
        * **Integración en Alta de Tipo ([`tipos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipos-tab/tipos-tab.component.ts))**: Se incorporaron los campos de **Marca Inicial** y **Modelo Inicial** en el formulario de creación de un nuevo `TipoActivo`, encadenando automáticamente el registro del primer `ModeloActivo` y abriendo el modal de marcas/modelos tras guardar para evitar tipos sin modelos homologados. Se conectó `onModelosChanged()` y el badge reactivo con el conteo de modelos activos por cada tipo.
        * **Conexión de `UpdateModeloUseCase` ([`tipo-modelos-modal.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipo-modelos-modal/tipo-modelos-modal.component.ts))**: Se habilitó la edición inline (`✎`) del nombre de cada modelo dentro de los chips agrupados por marca, conectando de extremo a extremo `UpdateModeloUseCase` (`PUT /api/modelos-activos/:id`).
        * **Saneamiento Final de Clean Architecture en Presentación**: Se centralizaron `CatalogsRepository` y `NotificationRecipientRepository` en [`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts), se sustituyó `HttpActivoRepository` por `GetAllActivosUseCase` en el módulo de Mantenimiento, se usó `GetActivoInstalledSoftwareUseCase` en [`inventory-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/components/inventory-table.component.ts) y se eliminó la inyección directa de `HttpClient` en [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts) (preservando intacto el flujo público sin sesión de [`magic-link-receive.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/magic-link/magic-link-receive.component.ts)).
        * **Sincronización Total de Swagger OpenAPI 3.0 (`/api-docs`)**: Se actualizaron los esquemas globales en [`swagger-schemas.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/swagger-schemas.ts) (`TipoActivo.admiteSoftware`, `Location.tipo` con la nueva taxonomía `PUNTO_TI`/`OFICINA_PROPIA`/`CONTRATISTA`/`PROVEEDOR`, y los nuevos esquemas `ModeloActivo`, `SoftwareApp`, `SoftwareVersion`, `ActivoSoftwareHistory`, `InstalledSoftwareEvaluation`) y se agregaron las anotaciones `@swagger` en [`ModeloActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ModeloActivoController.ts) (4 endpoints), [`SoftwareController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/SoftwareController.ts) (10 endpoints), [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) (4 endpoints de tipos y auditoría) y [`LocationController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/LocationController.ts) (`GET /api/locations/reverse-geocode`).
        * **Optimización y Consolidación de Endpoints REST (DDD vs CRUD)**:
          1. **`SIM Cards` (`/api/sim-cards`)**: Reducido de 9 a **4 endpoints** en [`SIMCardRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/SIMCardRoutes.ts) y [`SIMCardController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/SIMCardController.ts), unificando filtros de `numero` e `iccid` por Query Params en `GET /api/sim-cards` y depurando las 5 rutas huérfanas (`POST /assign`, `PATCH /:id/desactivate`, `GET /numero/:numero`, `GET /iccid/:iccid`, `GET /count/responsible/:id`) y sus casos de uso sin uso HTTP.
          2. **`Activos` (`/api/activos`)**: Retirado el endpoint huérfano `PATCH /api/activos/:placa/baja` y el método no montado `findByActivo` en [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts), centralizando cualquier cambio de estado en el flujo validado de `PUT /api/activos/:placa` ([`UpdateActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/UpdateActivo.ts)).
          3. **`Mantenimiento` (`/api/maintenance`)**: Unificados `GET /active` y `GET /history` en un único endpoint `GET /api/maintenance?scope=active|history&activoId=...` en [`MaintenanceController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/MaintenanceController.ts), [`MaintenanceRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MaintenanceRoutes.ts) y [`http-maintenance.repository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/infrastructure/adapters/http-maintenance.repository.ts) (reduciendo de 4 a **3 endpoints**).
          4. **`Áreas`, `Cargos` y `Notificaciones`**: Retirado el endpoint huérfano `PATCH /api/areas/:id/inactive` en [`AreaRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/AreaRoutes.ts) y alineadas las rutas `@swagger` de `PATCH /api/cargos/{id}/toggle` y `PATCH /api/notification-recipients/{id}/toggle` con sus rutas reales en Express.

* **III. Módulo de Telemetría de Arranque, Geocercas y Detección de Movimientos No Autorizados (29/Oct/2026)**:
  * **Objetivo Operativo**:
    * Recibir reportes automáticos de encendido (*Heartbeat*) desde dispositivos inteligentes habilitados (`admiteTelemetria === true`), evaluar en tiempo real si la ubicación física coincide con su sede asignada en el inventario, cruzar contra traslados activos o mantenimientos para evitar falsos positivos y disparar alertas automáticas por correo ante movimientos no autorizados.
    *Proveer un centro de gobierno para el Administrador en **Catálogos → `📡 Telemetría y Geocerca`** donde pueda calibrar el radio de la geocerca, la ventana anti-spam y qué tipos de dispositivos admiten GPS de forma independiente a la gestión de software.
  * **Backend (`inventory-node`)**:
    * **Cálculo Geodésico de Haversine ([`Coordinates.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/value-objects/Coordinates.ts))**: Se enriqueció el Value Object con `distanceInKmTo()` e `isWithinRadiusKm()`.
    * **Independencia de Bandera `admiteTelemetria` en `TipoActivo`**: Se agregó la columna `admite_telemetria` en [`TipoActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/TipoActivo.ts), [`TipoActivoEntity.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/TipoActivoEntity.ts), [`TipoActivoMapper.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/mappers/TipoActivoMapper.ts) y [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) (`PATCH /api/activos/tipos/:id`), desacoplando los dispositivos que admiten control de versiones de software de aquellos móviles/portátiles que requieren geocerca GPS.
    * **Dominio, Parámetros Globales y Eventos**:
      * Entidad [`ActivoTelemetryLog.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/ActivoTelemetryLog.ts) (`CONFORME`, `EN_TRANSITO_AUTORIZADO`, `CONTROVERSIA_UBICACION`, `SIN_COORDENADAS_SEDE`).
      * Puerto [`IActivoTelemetryRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/IActivoTelemetryRepository.ts) con soporte para configuración persistente `TelemetrySettings` (`toleranceKm`, `cooldownHours`, `alertsEnabled`).
      * Evento de Dominio [`UnauthorizedLocationDetectedDomainEvent.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/events/UnauthorizedLocationDetectedDomainEvent.ts) y su suscriptor [`SendUnauthorizedLocationAlertHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendUnauthorizedLocationAlertHandler.ts).
    * **Casos de Uso ([`RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts) y [`GetActivoTelemetry.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/GetActivoTelemetry.ts))**:
      * Valida que el tipo de dispositivo tenga habilitado `admiteTelemetria` (con fallback compatible a `admiteSoftware`).
      * Consulta dinámicamente en PostgreSQL los parámetros vigentes (`toleranceKm`, `cooldownHours`, `alertsEnabled`) configurados desde el panel de Catálogos.
      * Identifica la sede de la empresa más cercana a las coordenadas reportadas.
      * Verifica si una desviación fuera de la geocerca está amparada por un movimiento `EN_TRANSIT`/`PENDING` o estado `MANTENIMIENTO`.
      * Aplica ventana *anti-spam* (*cooldown* configurable) antes de emitir `UnauthorizedLocationDetectedDomainEvent`.
    * **Persistencia y API (`/api/telemetry`)**:
      * Tablas `activo_telemetry_logs` y `telemetry_settings` ([`ActivoTelemetryLogEntity.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/entities/ActivoTelemetryLogEntity.ts), [`TypeORMActivoTelemetryRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMActivoTelemetryRepository.ts) y migración [`1782900000000-CreateActivoTelemetryLogsTable.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/migrations/1782900000000-CreateActivoTelemetryLogsTable.ts)).
      * Controlador [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts) y rutas [`TelemetryRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts) (`POST /heartbeat`, `GET /controversies`, `GET /activo/:placa`, `GET /settings`, `PUT /settings`) con autenticación híbrida (`X-Device-Api-Key` para el demonio de arranque del dispositivo o JWT de Keycloak) y documentación completa en Swagger.
  * **Frontend (`inventory-angular`)**:
    * **Pestaña de Gobierno `📡 Telemetría y Geocerca` en Catálogos ([`telemetria-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/telemetria-tab/telemetria-tab.component.ts) y [`catalogs.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/pages/catalogs/catalogs.component.ts))**:
      1. **Calibración de Geocerca**: Slider e input numérico para ajustar el radio de tolerancia en kilómetros (`0.1 km` a `50 km`, con presets rápidos: *Urbano Estricto 0.5 km*, *Estándar 1.5 km*, *Metropolitano 3.0 km*, *Regional 5.0 km*), ventana anti-spam (`cooldownHours`) e interruptor maestro de alertas por correo (`alertsEnabled`).
      2. **Matriz de Dispositivos Elegibles (`admiteTelemetria`)**: Lista interactiva de todos los `TipoActivo` con switch individual para activar o desactivar el monitoreo GPS de arranque por categoría de equipo, mostrando simultáneamente si admite software.
      3. **Bandeja en Vivo de Controversias GPS**: Tabla en tiempo real con los últimos reportes de ubicación no autorizada, sede esperada vs. sede detectada, distancia de desviación en km y enlace directo a Google Maps.
    * **Matriz de Notificaciones ([`notification-recipient.model.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/domain/models/notification-recipient.model.ts))**: Nuevo evento suscribible `MOVIMIENTO_NO_AUTORIZADO` (*Alerta GPS*).
    * **Arquitectura Limpia en Inventario**: Creados [`telemetry.model.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/telemetry.model.ts), [`telemetry.repository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/repositories/telemetry.repository.ts), [`http-telemetry.repository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/infrastructure/adapters/http-telemetry.repository.ts) (registrado en [`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts)) y [`telemetry.use-cases.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/application/use-cases/telemetry.use-cases.ts).
    * **Panel de Telemetría y Simulador en Tabla de Activos ([`inventory-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/components/inventory-table.component.ts))**: En la fila desplegable de los activos cuyo tipo tiene `admiteTelemetria`, se muestra el estado en vivo de la geocerca, enlace directo a Google Maps y botones de prueba rápida para administradores (`✅ Simular en Sede` y `🚨 Simular Controversia GPS`).
  * **Fase 2 de Telemetría: Notificaciones WhatsApp (Wasapi / Meta) y Selector de Cargos (30/Oct/2026)**:
    1. **Integración en [`WasapiNotificationService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts)**: Implementado `sendUnauthorizedLocationAlert()` apuntando a la variable de entorno `WASAPI_TELEMETRY_TEMPLATE_ID`. Si la plantilla o la clave aún no están configuradas, opera en modo de simulación segura en consola sin romper el flujo.
    2. **Persistencia de Configuración WhatsApp en Base de Datos**: Migración TypeORM [`1783000000000-AddWhatsAppSettingsToTelemetry.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/migrations/1783000000000-AddWhatsAppSettingsToTelemetry.ts) agregando `whatsapp_enabled`, `whatsapp_notify_custodian` y `whatsapp_cargo_ids` a la tabla `telemetry_settings`.
    3. **Despacho Automático en Suscriptor de Eventos ([`SendUnauthorizedLocationAlertHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendUnauthorizedLocationAlertHandler.ts))**: Evalúa en vivo si WhatsApp está activo. Si lo está, despacha en paralelo (`Promise.allSettled`) al custodio titular del activo (`responsible.telefono`) si está marcado, y a todos los funcionarios activos que pertenezcan a los `Cargo`s seleccionados por el administrador.
    4. **Centro de Gobierno en Frontend ([`telemetria-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/telemetria-tab/telemetria-tab.component.ts))**:
       - Switch independiente para activar/pausar WhatsApp.
       - Toggle para activar/desactivar la notificación directa al custodio titular del equipo.
       - Botón interactivo **`👥 Elegir Cargos`** que abre un modal con buscador en tiempo real sobre el catálogo de puestos de la empresa (`GetAllCargosUseCase`), permitiendo seleccionar masivamente los cargos autorizados a recibir alertas en su celular.
    5. **Estado de Validación de Meta, Sincronización Wasapi y Entrega en Vivo (05/Nov/2026)**:
       - **Plantilla Meta Aprobada**: La plantilla oficial de WhatsApp categoría `UTILITY` (`alerta_desviacion_inventario`) fue aprobada por Meta y sincronizada exitosamente en la consola de Wasapi.
       - **Identificador Wasapi**: Wasapi asignó el UUID oficial `2bf3b48b-b426-4a2e-9442-3b38a35f606a` para el número corporativo `+57 320 8549090` (ID: `3701`).
       - **Encabezado Multimedia y CTA**: Se configuró en [`WasapiNotificationService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/WasapiNotificationService.ts) el soporte de cabeceras de imagen dinámicas y botón CTA dinámico de coordenadas. Las URLs oficiales quedan parametrizadas por tipo de evento:
         * **Despachos y Traslados**: `WASAPI_HEADER_IMAGE_URL=https://www.flotalamacarena.com/wp-content/uploads/2026/11/Logo_FLM.png`
         * **Telemetría y Geocerca**: `WASAPI_TELEMETRY_HEADER_IMAGE_URL=https://www.flotalamacarena.com/wp-content/uploads/2026/11/monitoreo.jpeg`
       - **Prueba Real en Vivo**: Se ejecutaron pruebas de despacho en vivo hacia el número de prueba del usuario `+57 319 395 7370`, retornando entregas exitosas confirmadas por la API de Wasapi (`sent: 1`, `wam_id: wamid.HBgMNTczMTkzOTU3MzcwFQIAERgSRjk1NjkyNzRFMzQ3RUVBOUJBAA==`) visualizando correctamente el nuevo banner de monitoreo.
       - **Variables de Entorno Actualizadas**: Configuradas en [`.env`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env) y documentadas en [`.env.example`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env.example).
  * **Fase 3: Dashboard Reactivo y Sub-filas Acordeón en Reportes (06/Nov/2026)**:
    1. **Dashboard - Reactividad de Filtros en Banner y Gráficas ([`dashboard-banner.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/components/dashboard-banner.component.ts) y [`dashboard-charts.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/components/dashboard-charts.component.ts))**:
       - Corrección de reactividad en `@Input()` de filtros de tipo y modelo transformándolos a `signal`s reactivos internos, permitiendo el filtrado dinámico del selector de modelos y el recálculo inmediato de métricas.
       - Conexión de `stateDistributionByType` y `stateDistributionByModel` para contabilizar el espectro completo de estados de activos (`DISPONIBLE`, `ASIGNADO`, `EN_TRANSIT`, `MANTENIMIENTO`, `BAJA`, `RECHAZADO`), sincronizando el total real con los 16 activos existentes.
    2. **Módulo de Reportes - Sub-filas Acordeón On-Demand ([`reports-movements-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/components/reports-movements-table.component.ts) y [`reports-mantenimientos-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/components/reports-mantenimientos-table.component.ts))**:
       - Implementación del patrón de acordeón para notas extensas y justificaciones de traslados: vista previa compacta con botón de flecha minimalista (`▼` / `▲`) idéntico al módulo de Activos, que expande una sub-fila estilizada con contenedor legible `whitespace-pre-wrap`, fecha de registro y badges identificadores.
       - Despliegue de ficha técnica completa para mantenimientos cerrados, estructurando diagnóstico, acciones realizadas, repuestos utilizados, motivos de escalación y referencia de orden de servicio sin saturar ni desalinear la cuadrícula principal.
    3. **Especificación y Documento Puente del Agente Móvil de Telemetría ([`AGENTE_TELEMETRIA_MOVIL.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/AGENTE_TELEMETRIA_MOVIL.md))**:
       - Definición de arquitectura desacoplada en `/home/tecnologia17/desarrollo/inventory-telemetry-agent` (Kotlin nativo, compatibilidad dual Android 11+ a Android 17, enrolamiento protegido por PIN de TI y disparadores `BOOT_COMPLETED` + `WorkManager`).

### O. Plan Integral de Blindaje y Seguridad de Software (17/Nov/2026)
* **Auditoría Forense y Plan de Trabajo**:
  * Elaboración del documento rector de auditoría [`INFORME_AUDITORIA_SEGURIDAD.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/INFORME_AUDITORIA_SEGURIDAD.md) evaluando 16 vectores de riesgo OWASP / DevSecOps.
  * Aprobación e implementación completa de las 4 fases de remediación:
* **Fase 1: Control de Acceso Estricto (RBAC) y Seguridad en Credenciales**:
  * **Criptografía Robusta ([`PasswordHasher.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/security/PasswordHasher.ts))**: Implementación de algoritmo `scrypt` nativo con `scryptSync` y comparación en tiempo constante `timingSafeEqual`. Formato `scrypt$<salt_hex>$<hash_hex>` con migración transparente para contraseñas legadas.
  * **Protección de Contraseña Maestra de Telemetría**: El frontend de Angular ([`telemetria-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/telemetria-tab/telemetria-tab.component.ts)) implementa patrón *Write-Only* con badge `🔒 Protegida con Hash`, omitiendo la exposición de la clave en respuestas JSON de la API. En base de datos se almacena exclusivamente el hash criptográfico.
  * **Middleware RBAC Granular ([`RoleMiddleware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/RoleMiddleware.ts))**: Función `requireRoles(...allowedRoles)` con extracción case-insensitive de roles desde `realm_access` y `resource_access`, blindando endpoints administrativos en 14 rutas clave.
  * **Swagger Protegido**: `/api-docs` y `/api-docs.json` ([`swagger.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/swagger.ts)) restringidos exclusivamente a usuarios con rol `admin`.
  * **Intercepción HTTP en Angular ([`app.config.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts))**: Expresión regular ajustada a `/^(https?:\/\/[^/]+)?\/api(\/.*)?$/i` para garantizar inyección del JWT en producción detrás de Nginx reverse proxy.
* **Fase 2: Rate Limiting, Cabeceras HTTP y Blindaje de Sesiones/CORS**:
  * **Rate Limiting por Ventana Deslizante ([`RateLimitMiddleware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/RateLimitMiddleware.ts))**:
    * `adminAuthRateLimiter`: 5 req / 15 min contra ataques de fuerza bruta en enrolamiento del agente móvil.
    * `magicLinkRateLimiter`: 25 req / 15 min contra escaneo o fuerza bruta de tokens de traslado.
    * `apiGeneralRateLimiter`: 300 req / 15 min para el consumo general de la API.
  * **Cabeceras de Seguridad ([`SecurityHeadersMiddleware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/SecurityHeadersMiddleware.ts))**: Inyección de `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y `Strict-Transport-Security` en producción.
  * **Endurecimiento de Servidor Express ([`index.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/index.ts))**: Deshabilitado `x-powered-by`, configurado `trust proxy 1`, cookies de sesión endurecidas (`name: 'flm.sid'`, `httpOnly: true`, `sameSite: 'lax'`, `secure` dinámico) y límites selectivos de body parser (`2mb` general / `15mb` exclusivo para endpoints de carga de archivos).
* **Fase 3: Carga Segura de Archivos, Magic Bytes, TTL de 7 Días y Sanitización XSS**:
  * **Validador de Archivos ([`FileSecurityValidator.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/FileSecurityValidator.ts))**: Límite estricto estandarizado a 10 MB, lista blanca de carpetas (`facturas`, `actas`, `soportes`, `evidencias`, `mantenimientos`), lista blanca de extensiones (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`) y verificación binaria de cabeceras (*Magic Bytes*) para impedir binarios camuflados.
  * **Anti-Path Traversal**: Aplicado en [`LocalDiskStorageAdapter.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/LocalDiskStorageAdapter.ts) garantizando contención absoluta dentro del directorio `/uploads`.
  * **Vigencia Máxima de Enlaces Mágicos (7 Días / 168 Horas)**: Método de dominio `Movement.isMagicLinkExpired(168)` integrado en [`ReceiveByMagicLink.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts), [`RejectByMagicLink.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RejectByMagicLink.ts) y [`GetMovementByMagicLink.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/GetMovementByMagicLink.ts).
  * **Anti-SSRF y Anti-LFI en Correo**: Verificación de dominio permitido en `fetchAttachmentAsBase64` de [`HttpApiEmailService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/HttpApiEmailService.ts).
  * **Sanitización XSS**: Escape riguroso con `escapeHtml()` de todas las variables dinámicas en plantillas de correo ([`HttpApiEmailService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/HttpApiEmailService.ts) y [`NodemailerEmailService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NodemailerEmailService.ts)) y en el motor de impresión iframe de Angular ([`document-print.service.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/services/document-print.service.ts)).
* **Fase 4: Higiene de Dependencias, Seguridad TLS, Configuración de BD y Verificación**:
  * **Limpieza de Dependencias**: Eliminadas dependencias no utilizadas (`mysql2`, `@types/dotenv` en node; `antigravity`, `lucide-angular`, `clsx`, `tailwind-merge` en angular). `dotenv` promovido a runtime dependency en backend.
  * **Seguridad TLS en Geocodificación**: Removida la mutación global de `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'` en [`NominatimGeocodingService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NominatimGeocodingService.ts).
  * **Blindaje de Base de Datos**: Soporte SSL dinámico en [`data-source.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/data-source.ts) con alerta preventiva en consola ante credenciales por defecto en producción.
  * **Batería de Pruebas Automatizadas ([`test_security_suite.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/test_security_suite.ts))**: Suite con 14 pruebas automáticas ejecutadas vía `npm run test:security` con 100% de éxito (14/14 passed, 0 failed).

---

### P. Blindaje de Lógica de Negocio en `TipoActivo`, Movimientos y SIM Cards (Partícula-Molécula) (19/Nov/2026)
* **Objetivo**: Fortalecer invariantes de catálogo y ciclo de vida de SIM Cards/Activos previo a la automatización integral de pruebas E2E en Playwright.
* **1. Descontinuación Segura ("Opción A") y Control de Software en `TipoActivo`**:
  * Se mantuvo libre la conmutación `ACTIVO` / `INACTIVO` de `TipoActivo` como catálogo descontinuado para históricos, pero [`CreateActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/CreateActivo.ts) bloquea en backend registrar **nuevos** equipos bajo un tipo `INACTIVO`.
  * En frontend ([`inventory-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/presentation/components/inventory-table.component.ts), [`reports-altas-table.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/components/reports-altas-table.component.ts), [`reports-export.service.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/services/reports-export.service.ts), [`reports.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/dashboard/presentation/pages/reports/reports.component.ts) y [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts)) se priorizó `activo.tipoActivo?.nombre` y la opción `(Inactivo / Descontinuado)` en edición para evitar UUIDs crudos.
  * [`UpdateTipoActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/tipoActivo/UpdateTipoActivo.ts) bloquea desactivar `admiteSoftware` si existen registros `INSTALADOS` ([`IActivoSoftwareRepository.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/IActivoSoftwareRepository.ts)), e [`InstallActivoSoftware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/software/InstallActivoSoftware.ts) exige `admiteSoftware === true` en backend.
* **2. Depuración de Tipos Huérfanos de Movimiento**:
  * Retirados `ENTREGA_COMISION`, `PRESTAMO_PARTICIPE` y `REINTEGRO_PARCIAL` de [`Movement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Movement.ts) y [`swagger-schemas.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/swagger-schemas.ts), agregando validación en tiempo de ejecución en `Movement.validar(isNew)`.
* **3. Modelo Partícula-Molécula, `SIM_TRASLADO` Multi-SIM y Notificación WhatsApp**:
  * Al asignar ([`SIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/SIMCard.ts)), recibir traslados ([`ReceiveMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveMovement.ts), [`ReceiveByMagicLink.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts)) o reubicar activos ([`UpdateActivo.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/activo/UpdateActivo.ts)), se sincroniza automáticamente el `locationId` de las SIMs adheridas con el equipo contenedor; [`SIMCardMapper.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/mappers/SIMCardMapper.ts) prioriza la ubicación del activo asignado.
  * Habilitada la selección múltiple de SIMs en bodega para `SIM_TRASLADO` en [`movement-sim-section.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/components/movement-sim-section.component.ts) y [`movement-create-form.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/movement-create-form.component.ts), con validación de lote y sede origen en [`RegisterMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts), filtro por SIM en [`movements.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/movements/movements.component.ts), soporte visual en Magic Link ([`magic-link-receive.component.html`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/magic-link/magic-link-receive.component.html)) y resumen real de líneas en [`SendMovementDispatchedNotificationHandler.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/handlers/SendMovementDispatchedNotificationHandler.ts) para evitar `"0 equipo(s)"` en WhatsApp.
* **4. Cierre de Brechas en SIM Cards (`admiteSim`, `POR_REPOSICION` y Blindaje CRUD)**:
  * **Nueva migración [`1783200000000-AddAdmiteSimToTipoActivos.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/migrations/1783200000000-AddAdmiteSimToTipoActivos.ts)**: Agrega `admite_sim` a `tipo_activos` y lo habilita en tipos con SIMs existentes o categorías móviles; integrado en Catálogos ([`tipos-tab.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/tipos-tab/tipos-tab.component.ts)), bloqueo de desactivación en `UpdateTipoActivo` y filtrado estricto en `RegisterMovement` y UI.
  * **Nuevo estado `POR_REPOSICION`**: Ante `HURTO_PERDIDA` de un activo con SIMs adheridas, `RegisterMovement` las pasa atómicamente a `POR_REPOSICION` (desvinculadas del equipo `BAJA`), desplegando banner de alerta y flujo de cierre hacia `BODEGA` (nuevo ICCID) o `BAJA` en [`sim-cards.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/presentation/pages/sim-cards/sim-cards.component.ts) y [`add-sim-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-sim-drawer.component.ts).
  * **Blindaje CRUD**: [`CreateSIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/sim-card/CreateSIMCard.ts) exige `locationId` obligatorio en `BODEGA`; [`UpdateSIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/sim-card/UpdateSIMCard.ts) impide editar SIMs con `SIM_TRASLADO` activo y bloquea transiciones manuales fuera de Movimientos.
* **5. Certificación Final Suite E2E Playwright (`/inventory-e2e`) (19–20/Nov/2026)**:
  * **Backend & Frontend**: Suite [`test_security_suite.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/test_security_suite.ts) ejecutada con **35 Exitosas | 0 Fallidas** (`npm run build` OK); `npx tsc --noEmit` en Angular con **0 errores**.
  * **Specs Implementados en `/inventory-e2e`**: [`movements-e2e.helper.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/helpers/movements-e2e.helper.ts) (con caché `cachedWorld`), fixture real JPEG en `recepcion_test.jpg` (el anterior tenía cabecera PNG bloqueada por Magic Bytes), `falso_disfrazado.pdf` y specs `05` a `10`.
  * **Mejoras y Hallazgos Resueltos durante E2E**:
    * **`FALLA-MOV-010`**: Corregido `SIMCard.retirarDeActivo()` en [`SIMCard.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/SIMCard.ts), ordenamiento de `simStates` en `SIM_RETIRO_TOTAL` ([`RegisterMovement.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RegisterMovement.ts) y [`movement-create-form.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-create-form/movement-create-form.component.ts)).
    * **Magic Link SIMs adheridas**: Agregada visualización de chips `activo.simCards` dentro de cada equipo en [`magic-link-receive.component.html`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/pages/magic-link/magic-link-receive.component.html#L128-L140).
  * **Ejecución Completa Certificada (28 / 28 casos de movimientos + 8 / 8 barrido global)**:
    * [`05_movimientos_activos_individuales.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/05_movimientos_activos_individuales.spec.ts): **7 / 7 passed**.
    * [`06_movimientos_activos_grupales.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/06_movimientos_activos_grupales.spec.ts): **7 / 7 passed**.
    * [`07_movimientos_simcards_ind_y_grupales.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/07_movimientos_simcards_ind_y_grupales.spec.ts): **4 / 4 passed**.
    * [`08_movimientos_excepciones_rechazos_anulacion.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/08_movimientos_excepciones_rechazos_anulacion.spec.ts): **3 / 3 passed**.
    * [`09_movimientos_magic_link_y_documentos.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/09_movimientos_magic_link_y_documentos.spec.ts): **3 / 3 passed**.
    * [`10_movimientos_reglas_negativas_y_rbac.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/10_movimientos_reglas_negativas_y_rbac.spec.ts): **4 / 4 passed**.
    * [`global_audit_sweep.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/global_audit_sweep.spec.ts): **8 / 8 passed**.

---

### Q. Cobertura E2E Integral de Módulos Restantes (Rol Admin) y Hallazgos Resueltos (20/Nov/2026)
* **Objetivo**: Extender la certificación E2E Playwright bajo rol `admin` a todos los módulos operativos restantes del sistema (`Mantenimiento`, `Activos`, `SIM Cards`, `Ubicaciones y Responsables`, `Catálogos y Notificaciones`, `Telemetría GPS` y `Dashboard / Reportes CSV`) antes de la futura matriz multi-rol.
* **Bugs Reales Descubiertos y Corregidos durante las Pruebas**:
  1. **`FALLA-MNT-001` ([`maintenance-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/pages/maintenance/maintenance-drawer.component.ts) & [`maintenance-create-form.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/maintenance/presentation/components/maintenance-create-form.component.ts))**: En Angular 21 *zoneless*, `activoAsociado` era una propiedad plana mutada asíncronamente, impidiendo que la **Alerta de Viabilidad Financiera (>40% precioCompra)** se renderizara en UI. Se migró a `signal<Activo | null>(null)` y se añadió `:host { display: block; }` al formulario de apertura.
  2. **`FALLA-LOC-002` ([`NominatimGeocodingService.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NominatimGeocodingService.ts))**: El servicio externo de geocodificación inversa lanzaba HTTP 500 en `GET /api/locations/reverse-geocode` ante fallas o lentitud de Nominatim. Se implementó `AbortSignal.timeout(4000)` y degradación controlada a `{ address: "", city: "" }`.
* **Specs Certificados al 100% en `/home/tecnologia17/desarrollo/inventory-e2e/tests/`** (depurando los antiguos `00_login.spec.ts` y `01_movimientos_3_soportes.spec.ts`):
  * [`02_mantenimiento_flujo_completo.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/02_mantenimiento_flujo_completo.spec.ts): **2 / 2 passed** (`MNT-01`..`MNT-04`).
  * [`03_integridad_inactivacion.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/03_integridad_inactivacion.spec.ts): **2 / 2 passed** (`ACT-01`..`ACT-04`).
  * [`04_sim_cards_flujo_completo.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/04_sim_cards_flujo_completo.spec.ts): **2 / 2 passed** (`SIM-01`..`SIM-03`).
  * [`11_ubicaciones_y_responsables.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/11_ubicaciones_y_responsables.spec.ts): **2 / 2 passed** (`LOC-01`, `LOC-02`, `RESP-01`, `RESP-02`).
  * [`12_catalogos_y_notificaciones.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/12_catalogos_y_notificaciones.spec.ts): **2 / 2 passed** (`CAT-01`..`CAT-03`).
  * [`13_telemetria_gps_y_antisabotaje.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/13_telemetria_gps_y_antisabotaje.spec.ts): **2 / 2 passed** (`TEL-01`..`TEL-04`).
  * [`14_dashboard_y_reportes_csv.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/14_dashboard_y_reportes_csv.spec.ts): **2 / 2 passed** (`REP-01`..`REP-03`).
  * [`global_audit_sweep.spec.ts`](file:///home/tecnologia17/desarrollo/inventory-e2e/tests/global_audit_sweep.spec.ts): **9 / 9 módulos passed** (con aserción estricta `0` errores JS/HTTP).

---

### R. Alineación y Blindaje de Matriz RBAC (5 Roles) en Backend y Frontend (26/Nov/2026)
* **Objetivo**: Eliminar inconsistencias entre permisos visuales de Angular y endpoints del backend dejando una política uniforme para los 5 roles (`admin`, `coordinador`, `tecnico`, `auxiliar_inventario`, `consultor`).
* **Cambios en Backend (`inventory-node`)**:
  * [`RoleMiddleware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/RoleMiddleware.ts): Añadidas utilidades `isAdminRequest()`, `sanitizeActivoForRole()` y `sanitizeMovementForRole()`.
  * [`SIMCardRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/SIMCardRoutes.ts): Creación (`POST /`) y edición/reposición (`PUT /:id`) restringidas exclusivamente a `admin` (`coordinador`, `auxiliar_inventario` y `consultor` en solo lectura).
  * [`MaintenanceRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MaintenanceRoutes.ts): Escritura (`POST /`, `PATCH /:id`) restringida a `admin` y `tecnico`; `coordinador` mantenido en solo lectura (`GET /`).
  * [`MovementController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/MovementController.ts): Bloqueo explícito HTTP `403` si un rol distinto de `admin` intenta registrar `HURTO_PERDIDA`; anulación (`cancel`) conservada para los 4 roles operativos (`admin`, `coordinador`, `tecnico`, `auxiliar_inventario`).
  * [`ActivoController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/ActivoController.ts) y `MovementController`: Supresión de `precioCompra` (`previousPrecioCompra` / `newPrecioCompra` en historial de auditoría y activos embebidos en movimientos/Magic Link) para peticiones no-`admin`, e impedimento de mutación de `precioCompra` en `PUT /api/activos/:placa` por no-`admin`.
  * [`test_security_suite.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/test_security_suite.ts): Agregadas 5 pruebas unitarias de RBAC y sanitización (**40/40 Exitosas**).
* **Cambios en Frontend (`inventory-angular`)**:
  * [`role.service.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/core/auth/services/role.service.ts), [`sim-cards.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/sim-cards/presentation/pages/sim-cards/sim-cards.component.ts) y [`add-sim-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-sim-drawer.component.ts): Nueva señal `canManageSimCards` (solo `admin`).
  * [`add-activo-drawer.component.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/shared/components/drawer/add-activo-drawer.component.ts): Nueva señal `canManageSoftware` (`admin` y `tecnico`), retirando botones de software para `coordinador`.
* **Documentación**: Actualizada matriz oficial en [`ARQUITECTURA_Y_LINEAMIENTOS.md`](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/ARQUITECTURA_Y_LINEAMIENTOS.md#L253-L261).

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
