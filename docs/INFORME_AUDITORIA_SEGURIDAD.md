# 🛡️ Informe de Auditoría de Seguridad y Plan de Trabajo — Cross Inventory

**Fecha:** 17 de Noviembre de 2026  
**Alcance:** Backend ([inventory-node](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node)), Frontend ([inventory-angular](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular)), Repositorio Raíz ([cross_Inventory](file:///home/tecnologia17/desarrollo/cross_Inventory/cross_Inventory))  
**Parámetros Aprobados:**
* **Vigencia máxima de Magic Links:** 7 días (`168 horas`).
* **Tamaño máximo de archivos subidos:** `10 MB` (con validación de extensión y firma binaria *Magic Bytes*).
* **Documentación Swagger (`/api-docs`):** Restringida exclusivamente al rol `admin`.
* **Gestión de Clave TI de Telemetría:** Patrón *"Write-Only + Hash (`scrypt`)"* sin exponer secretos en el navegador ni alterar el APK móvil.

---

## 📊 1. Matriz Resumen de los 16 Vectores Auditados

| # | Vector Evaluado | Estado Inicial | Riesgo | Acción Correctiva en el Plan |
| :-: | :--- | :---: | :---: | :--- |
| **1** | **Autenticación (Keycloak / JWT / M2M)** | ⚠️ Parcial | **ALTO** | Fase 1.3: Interceptor JWT dinámico en Angular y comparación `timingSafeEqual` en `X-Device-Api-Key`. |
| **2** | **Claves API fuera del navegador** | ⚠️ Parcial | **MEDIO** | Fase 1.1: Retiro de `FLM#Admin2026` del bundle Angular y flujo *Write-Only* en Catálogos. |
| **3** | **Base de Datos y Consultas Parametrizadas** | ✅ Sólido | **BAJO** | Fase 4.2: Validación *fail-fast* de credenciales en producción y opción `DB_SSL`. |
| **4** | **Contraseñas guardadas con Hash** | ❌ Vulnerable | **CRÍTICO** | Fase 1.1: Hashing `scrypt` + sal aleatoria en `telemetry_settings.admin_password`. |
| **5** | **Validación en Servidor y Protección XSS** | ⚠️ Parcial | **ALTO** | Fase 3.2: Escape HTML en plantillas de correo y sanitización de inputs en controladores. |
| **6** | **Rutas de Administración Blindadas (RBAC)** | ❌ Vulnerable | **CRÍTICO** | Fase 1.2: Middleware `requireRoles(...)` en todos los routers Express + Swagger solo `admin`. |
| **7** | **Variables de Entorno** | ⚠️ Parcial | **MEDIO** | Fase 4.2: Eliminación de `NODE_TLS_REJECT_UNAUTHORIZED = '0'` global y fallbacks inseguros. |
| **8** | **Límite de Peticiones (Rate Limiting)** | ❌ Ausente | **ALTO** | Fase 2.1: `express-rate-limit` por niveles (Admin Auth, Magic Link y API General). |
| **9** | **Restricción de CORS** | ✅ Sólido | **BAJO** | Fase 2.2: Endurecimiento de orígenes permitidos y métodos HTTP explícitos. |
| **10** | **Cabeceras de Seguridad y Cookies Seguras** | ❌ Ausente | **ALTO** | Fase 2.2: Integración de `helmet` y flags `httpOnly`, `secure`, `sameSite: 'lax'`. |
| **11** | **Protección CSRF** | ✅ Sólido | **BAJO** | Fase 2.2: API 100% Stateless Bearer JWT + `sameSite: 'lax'` en cookie de sesión. |
| **12** | **Caducidad de Enlaces (Magic Links)** | ⚠️ Parcial | **MEDIO** | Fase 3.3: Caducidad automática a los **7 días (168 h)** desde la fecha de despacho/creación. |
| **13** | **Límite de Tipo y Tamaño de Archivos** | ❌ Vulnerable | **CRÍTICO** | Fase 3.1: Tope de **10 MB**, validación de *Magic Bytes*, lista blanca de carpetas y anti-Path Traversal. |
| **14** | **Dependencias Vulnerables** | ✅ Sólido | **BAJO** | Fase 4.1: Limpieza del árbol de paquetes y verificación de lockfiles. |
| **15** | **Paquetes No Usados y Archivos Expuestos** | ⚠️ Parcial | **MEDIO** | Fase 4.1: Retiro de `mysql2`, `antigravity`, `lucide-angular`, `clsx`, `tailwind-merge` y protección de `/uploads`. |
| **16** | **Secretos en Historial de Git** | ✅ Limpio | **BAJO** | Fase 4.2: Sin `.env` ni tokens reales filtrados; saneamiento de constantes de ejemplo en código. |

---

## 🗺️ 2. Plan de Trabajo Detallado por Fases (Arquitectura Limpia)

```mermaid
flowchart LR
    F1["Fase 1: Hashing, Claves Fuera del Navegador y RBAC"] --> F2["Fase 2: Rate Limiting, Helmet, CORS y Cookies"]
    F2 --> F3["Fase 3: Archivos 10MB, Magic Bytes, Anti-XSS/SSRF y TTL 7d"]
    F3 --> F4["Fase 4: Limpieza de Paquetes, Variables .env y Pruebas QA"]
```

---

### 🔐 FASE 1: Hashing de Contraseñas, Claves Fuera del Navegador y Blindaje RBAC

#### Paso 1.1: Patrón *"Write-Only + Hash (`scrypt`)"* para Contraseña de Telemetría
1. **Nueva Utilidad Criptográfica (Backend)**:
   * **Archivo a crear:** `inventory-node/src/infrastructure/security/PasswordHasher.ts`
   * **Implementación:** Uso del módulo nativo `node:crypto` (`scryptSync`, `randomBytes(16)`, `timingSafeEqual`):
     * `hash(plainText: string): string` ➔ Genera formato `scrypt$<salt_hex>$<hash_hex>`.
     * `verify(plainText: string, storedValue: string): boolean` ➔ Si `storedValue` inicia con `scrypt$`, deriva y compara con `timingSafeEqual`; si es un valor heredado en texto plano (transición suave), compara con `timingSafeEqual` de buffers de igual longitud.
     * `isHashed(value: string): boolean` ➔ Detecta si ya tiene prefijo `scrypt$`.
2. **Actualización de Repositorio y Casos de Uso (Backend)**:
   * **Archivos a modificar:**
     * [IActivoTelemetryRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/repositories/IActivoTelemetryRepository.ts)
     * [TypeORMActivoTelemetryRepository.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/persistence/typeorm/repositories/TypeORMActivoTelemetryRepository.ts)
     * [GetActivoTelemetry.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/GetActivoTelemetry.ts)
     * [VerifyTelemetryAdminAuth.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/VerifyTelemetryAdminAuth.ts)
   * **Cambios:**
     * En `updateSettings()`: Si `settings.adminPassword` viene con texto nuevo, aplicar `PasswordHasher.hash()` antes de hacer el `INSERT ... ON CONFLICT DO UPDATE` en `telemetry_settings`. Si viene vacío o `undefined`, conservar el hash actual en base de datos.
     * En `VerifyTelemetryAdminAuth.execute()`: Obtener el hash desde el repositorio (método interno `getAdminPasswordHash()`) y validarlo con `PasswordHasher.verify(password, expectedHash)`.
     * En `getSettings()` y `getOverview()` (respuestas hacia el cliente web): **Eliminar `adminPassword` del JSON de respuesta** y devolver únicamente `hasAdminPassword: true` para que ni la clave ni el hash viajen jamás al navegador.
3. **Actualización del Formulario en Catálogos (Frontend)**:
   * **Archivos a modificar:**
     * [telemetry.model.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/inventory/domain/models/telemetry.model.ts)
     * [telemetria-tab.component.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/catalogs/presentation/components/telemetria-tab/telemetria-tab.component.ts)
   * **Cambios:**
     * Inicializar `adminPassword = ''` (vacío, eliminando `'FLM#Admin2026'` del código fuente).
     * Cambiar el placeholder a `"•••••••• (Escribe aquí solo si deseas cambiar la clave actual)"` y mostrar badge `"🔒 Clave corporativa activa (Protegida con Hash)"`.
     * Al guardar (`saveSettings()`), solo enviar `adminPassword` en el payload si el usuario escribió una nueva clave (`this.adminPassword.trim().length > 0`), y limpiar el campo tras el guardado exitoso.

#### Paso 1.2: Blindaje de Rutas de Administración en Backend (RBAC + Swagger Admin)
1. **Nuevo Middleware de Autorización por Roles**:
   * **Archivo a crear:** `inventory-node/src/infrastructure/http/middleware/RoleMiddleware.ts`
   * **Implementación:**
     * Función `requireRoles(...allowedRoles: string[])`: Primero garantiza token válido con `keycloak.protect()`, luego extrae `req.kauth?.grant?.access_token?.content?.realm_access?.roles` y verifica (case-insensitive) que el usuario posea al menos uno de los roles permitidos. En caso contrario devuelve `403 Forbidden` con mensaje claro de auditoría.
     * Middleware `deviceOrKeycloakAuth` movido y centralizado aquí usando `crypto.timingSafeEqual` para comparar `X-Device-Api-Key`.
2. **Matriz de Aplicación de Roles en Routers Express**:
   * [CargoRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/CargoRoutes.ts), [AreaRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/AreaRoutes.ts), [ModeloActivoRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/ModeloActivoRoutes.ts), [SoftwareRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/SoftwareRoutes.ts), [NotificationRecipientRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/NotificationRecipientRoutes.ts):
     * `GET`: Cualquier rol autenticado (`requireRoles('admin', 'coordinador', 'tecnico', 'consultor', 'auxiliar_inventario')`).
     * `POST / PUT / PATCH / DELETE`: Exclusivo `requireRoles('admin')` (en Software `install/upgrade/retire` sobre activos: `requireRoles('admin', 'tecnico')`).
   * [TelemetryRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts):
     * `PUT /settings` y `POST /test-alert`: Exclusivo `requireRoles('admin')`.
     * `GET /overview`, `GET /settings`, `GET /activos/:id`: Roles autenticados.
   * [ActivoRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/ActivoRoutes.ts):
     * `POST /` (crear activo) y `POST/PUT /types`: `requireRoles('admin')`.
     * `PUT /:placa` (editar activo): `requireRoles('admin', 'coordinador', 'tecnico')`.
   * [LocationRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/LocationRoutes.ts):
     * `POST / PUT / PATCH`: `requireRoles('admin', 'coordinador')`.
   * [ResponsibleRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/ResponsibleRoutes.ts):
     * `POST / PUT`: `requireRoles('admin', 'coordinador', 'auxiliar_inventario')`.
   * [MaintenanceRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MaintenanceRoutes.ts):
     * Mutaciones de fichas: `requireRoles('admin', 'tecnico', 'coordinador')`.
   * [MovementRoutes.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/MovementRoutes.ts):
     * `POST /` y `PATCH /:id/*`: `requireRoles('admin', 'coordinador', 'tecnico', 'auxiliar_inventario')` (bloqueando a `consultor`).
   * [swagger.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/swagger.ts):
     * Proteger `/api-docs` y `/api-docs.json` con `requireRoles('admin')`.

#### Paso 1.3: Corrección del Interceptor Bearer Token en Angular para Producción
* **Archivo a modificar:** [app.config.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/app.config.ts#L43-L46)
* **Cambio:** Reemplazar la expresión regular fija `localhost:3000` por un patrón que cubra tanto rutas relativas `/api/...` (usadas en producción detrás de Nginx) como `environment.apiUrl`:
  ```typescript
  urlPattern: /^(https?:\/\/[^/]+)?\/api(\/.*)?$/i
  ```

---

### 🌐 FASE 2: Rate Limiting, Cabeceras de Seguridad (`Helmet`), CORS y Cookies

#### Paso 2.1: Límites de Peticiones (Anti-Fuerza Bruta y Anti-DoS)
* **Archivo a crear:** `inventory-node/src/infrastructure/http/middleware/RateLimitMiddleware.ts`
* **Implementación** (usando middleware ligero en memoria con ventana deslizante por IP y cabeceras estándar `RateLimit-*` / `Retry-After`, sin depender de paquetes externos adicionales o integrando `helmet`/`express-rate-limit`):
  1. `adminAuthRateLimiter`: Máximo **5 intentos cada 15 minutos** por IP en `POST /api/telemetry/admin-auth` (responde `429 Too Many Requests`).
  2. `magicLinkRateLimiter`: Máximo **20 peticiones cada 15 minutos** por IP en `/api/movements/public/magic-link/*`.
  3. `apiGeneralRateLimiter`: Máximo **300 peticiones cada 15 minutos** por IP para `/api/*`.

#### Paso 2.2: Cabeceras de Seguridad HTTP, Cookies Seguras y Límite de Payload
* **Archivo a modificar:** [index.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/index.ts)
* **Cambios:**
  1. Deshabilitar firma del servidor: `app.disable('x-powered-by')` y confiar en el proxy reverso Nginx en producción (`app.set('trust proxy', 1)`).
  2. Middleware de Cabeceras de Seguridad (`SecurityHeadersMiddleware`):
     * `X-Content-Type-Options: nosniff`
     * `X-Frame-Options: SAMEORIGIN`
     * `Referrer-Policy: strict-origin-when-cross-origin`
     * `Permissions-Policy: geolocation=(self), camera=(), microphone=()`
     * `Strict-Transport-Security: max-age=31536000; includeSubDomains` (en producción)
  3. Endurecer `express-session`:
     * `saveUninitialized: false`
     * `name: 'flm.sid'` (ocultar nombre por defecto `connect.sid`)
     * `cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 }`
  4. Endurecer CORS:
     * Prohibir origen `*` cuando `credentials: true` en producción y restringir `methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']`.
  5. Reducir límite global de JSON:
     * `app.use(express.json({ limit: '2mb' }))` a nivel global.
     * Aplicar `express.json({ limit: '15mb' })` únicamente en `/api/files` y `/api/movements` (para soportar archivos de hasta **10 MB** binarios ≈ 13.7 MB en Base64).

---

### 📁 FASE 3: Archivos (10 MB + Magic Bytes), Anti-Path Traversal, Anti-XSS/SSRF y Magic Link TTL (7 Días)

#### Paso 3.1: Validación Estricta de Archivos (10 MB, Extensiones, Magic Bytes y Carpetas)
* **Archivos a crear/modificar:**
  * Crear validador central: `inventory-node/src/infrastructure/storage/FileSecurityValidator.ts`
  * Modificar: [FileController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/FileController.ts), [LocalDiskStorageAdapter.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/LocalDiskStorageAdapter.ts), [S3StorageAdapter.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/storage/S3StorageAdapter.ts), [ReceiveByMagicLink.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts)
* **Reglas de `FileSecurityValidator`:**
  1. **Tamaño Máximo Estandarizado:** **10 MB** binarios (`10 * 1024 * 1024` bytes) tanto en `/api/files/upload` como en recepción por Magic Link.
  2. **Lista Blanca de Carpetas (`ALLOWED_FOLDERS`):** `['facturas', 'actas', 'soportes', 'evidencias', 'mantenimientos']`. Cualquier otro valor o intento de `../` es rechazado y se fuerza `path.basename()`.
  3. **Lista Blanca de Extensiones y Verificación de Firma Binaria (*Magic Bytes*):**
     * `.pdf` ➔ Debe iniciar con `%PDF-` (`0x25 0x50 0x44 0x46 0x2D`)
     * `.png` ➔ Debe iniciar con `0x89 0x50 0x4E 0x47`
     * `.jpg` / `.jpeg` ➔ Debe iniciar con `0xFF 0xD8 0xFF`
     * `.webp` ➔ Debe contener `RIFF` en bytes 0..3 y `WEBP` en bytes 8..11
     * *(Rechaza cualquier archivo ejecutable, `.html`, `.svg` o script disfrazado con extensión `.pdf`/`.png`)*.
  4. **Protección de `/uploads` local ([index.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/index.ts#L73)):**
     * Añadir cabeceras `X-Content-Type-Options: nosniff` y `Content-Security-Policy: default-src 'none'` al servir archivos estáticos de `/uploads` para impedir ejecución de scripts en el navegador.

#### Paso 3.2: Protección Anti-XSS en Correos/Impresión y Anti-SSRF/LFI en Adjuntos
* **Archivos a modificar:**
  * [HttpApiEmailService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/HttpApiEmailService.ts)
  * [NodemailerEmailService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NodemailerEmailService.ts)
  * [document-print.service.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/src/app/features/movements/presentation/components/movement-document-modal/services/document-print.service.ts)
* **Cambios:**
  1. Crear función `escapeHtml(str)` y aplicarla a todas las propiedades dinámicas (`movement.notes`, `responsibleName`, `receiverName`, `originLocation`, `destinationLocation`, `placa`, `marca`, `modelo`, `serial`) antes de inyectarlas en las plantillas HTML de correo y en `<title>` de impresión.
  2. Blindar `fetchAttachmentAsBase64(url)` en `HttpApiEmailService.ts`:
     * Si es ruta local: resolver con `path.resolve()` y exigir que esté estrictamente contenida dentro de `path.resolve(process.cwd(), 'uploads')`.
     * Si es URL HTTP(S): exigir que comience con el `FILE_STORAGE_PUBLIC_URL` o `FILE_STORAGE_ENDPOINT` configurado en `.env`, bloqueando cualquier petición hacia IPs internas no autorizadas (prevención total de SSRF y LFI).
  3. Solo generar `email_preview_latest.html` cuando `process.env.NODE_ENV !== 'production'`.

#### Paso 3.3: Caducidad Temporal de 7 Días (168 Horas) en Magic Links
* **Archivos a modificar:**
  * [Movement.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/domain/entities/Movement.ts) (método de dominio `isMagicLinkExpired(ttlHours?: number): boolean`)
  * [MovementController.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/MovementController.ts) (`getPublicMovement`)
  * [ReceiveByMagicLink.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/ReceiveByMagicLink.ts)
  * [RejectByMagicLink.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/movement/RejectByMagicLink.ts)
* **Cambios:**
  * Calcular la edad del enlace a partir de `movement.dispatchedAt || movement.date`.
  * Si supera `Number(process.env.MAGIC_LINK_TTL_HOURS) || 168` (7 días), rechazar la operación con error claro: *"Este enlace de recepción ha caducado (vigencia máxima de 7 días superada). Solicite al área de TIC o al remitente gestionar la recepción desde la plataforma."*

---

### 🧹 FASE 4: Limpieza de Paquetes, Variables de Entorno y Certificación de Seguridad

#### Paso 4.1: Eliminación de Dependencias Muertas y Archivos Innecesarios
1. **[inventory-node/package.json](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/package.json)**:
   * Eliminar `"mysql2"` y `"@types/dotenv"`.
   * Mover `"dotenv"` a `dependencies` (crítico para arranque en producción).
   * Eliminar archivo vacío [keycloak.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/keycloak.ts).
2. **[inventory-angular/package.json](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-angular/package.json)**:
   * Eliminar `"antigravity"`, `"lucide-angular"`, `"clsx"` y `"tailwind-merge"`.

#### Paso 4.2: Higiene de Variables de Entorno y TLS
* **Archivos a modificar:**
  * [NominatimGeocodingService.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/services/NominatimGeocodingService.ts) (no mutar globalmente `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'`).
  * [data-source.ts](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/data-source.ts) (agregar soporte opcional `ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false` y advertencia de seguridad en producción si se usan credenciales por defecto).
  * [.env.example](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/.env.example) (documentar `MAGIC_LINK_TTL_HOURS=168` y `DB_SSL=false`).

#### Paso 4.3: Ejecución de Suite de Pruebas de Seguridad y Documentación
* Ejecutar pruebas automatizadas verificando:
  1. Hashing `scrypt` y verificación en `VerifyTelemetryAdminAuth` (0 texto plano expuesto).
  2. Bloqueo de Path Traversal (`../../etc/passwd`) y bloqueo de archivos `.html`/`.exe` renombrados a `.pdf` (detección por *Magic Bytes*).
  3. Bloqueo de SSRF/LFI en servicio de correos.
  4. Caducidad de Magic Link al superar 7 días (168 horas).
  5. Compilación limpia (`npm run build` en `inventory-node` y `npx tsc --noEmit` en `inventory-angular`).
* Actualizar [BITACORA.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/BITACORA.md) y [CONTROL_FALLAS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/CONTROL_FALLAS.md).
