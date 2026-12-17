# Guía de Migración y Continuación de Desarrollo (Handover) - Antigravity

Este archivo sirve como puente de conocimiento para que cualquier nueva sesión de **Antigravity** (o integrante del equipo) pueda replicar la instalación desde cero, conocer el estado exacto del despliegue en `svcoinv` y continuar el desarrollo respetando la arquitectura establecida.

> [!NOTE]
> Documentación complementaria obligatoria en `docs/`:
> * [ARQUITECTURA_Y_LINEAMIENTOS.md](./ARQUITECTURA_Y_LINEAMIENTOS.md) (reglas de Arquitectura Hexagonal, límite `< 600` líneas por archivo `.ts`, Angular Signals y QA).
> * [MATRIZ_QA_PROCESOS.md](./MATRIZ_QA_PROCESOS.md) (cobertura actual **97/97** seguridad + Playwright E2E **16 specs**).
> * [GUIA_PRUEBAS_Y_DIAGNOSTICO_API.md](./GUIA_PRUEBAS_Y_DIAGNOSTICO_API.md) (runbook de healthcheck `/api/health`, diagnóstico de fallas HTTP y pruebas autenticadas Keycloak / cURL / Swagger).
> * [BITACORA.md](./BITACORA.md) y [CONTROL_FALLAS.md](./CONTROL_FALLAS.md).

---

## 🚀 1. Estado Actual, Nuevo Entorno y Despliegue en Servidor

### 📦 Repositorios Oficiales (Workspace Modular)
| Componente | Remoto Principal (`origin` / GitHub) | Espejo Corporativo (`work`) | Rama |
| :--- | :--- | :--- | :---: |
| **Raíz / Docs (`cross_Inventory`)** | `https://github.com/MauricioP90/cross_inventory_workspace.git` | — | `main` |
| **Backend (`inventory-node`)** | `https://github.com/MauricioP90/Inventario_TIC.git` | `http://git.macarena.loc/mauricio.parra/Inventario_TIC.git` | `main` |
| **Frontend (`inventory-angular`)** | `https://github.com/MauricioP90/-inventario_TIC_frontend.git` | `http://git.macarena.loc/mauricio.parra/inventario_TIC_frontend.git` | `main` |
| **E2E Playwright (`inventory-e2e`)** | `https://github.com/MauricioP90/inventario_TIC_e2e.git` | `http://git.macarena.loc/mauricio.parra/inventario_TIC_e2e.git` | `main` |

---

### 🛠️ Cómo Ejecutar el Proyecto desde Cero (Nuevo Entorno Local)

1. **Clonar el workspace completo con submódulos**:
   ```bash
   git clone --recursive https://github.com/MauricioP90/cross_inventory_workspace.git cross_Inventory
   cd cross_Inventory
   ```
   *(Si ya estaba clonado sin submódulos: `git submodule update --init --recursive`. Para sincronizar ambos submódulos con su rama `main`: `git submodule foreach "git checkout main && git pull origin main"`).*

2. **Instalar dependencias (Node.js LTS `>= 20` + `pnpm`, lockfile estricto `pnpm-lock.yaml`)**:
   ```bash
   cd inventory-node && pnpm install --frozen-lockfile
   cd ../inventory-angular && pnpm install --frozen-lockfile
   cd ..
   ```

3. **Levantar infraestructura Docker local**:
   * **PostgreSQL 16 (puerto `5433` en host ➔ `5432` en contenedor)**:
     ```bash
     docker run -d \
       --name inventario-postgres \
       --restart unless-stopped \
       -e POSTGRES_USER=admin \
       -e POSTGRES_PASSWORD=admin123 \
       -e POSTGRES_DB=inventario \
       -p 5433:5432 \
       -v inventario_pgdata:/var/lib/postgresql/data \
       postgres:16
     ```
   * **Keycloak (`:8180`) + MinIO S3 (`:9000` API / `:9001` Consola, bucket `inventario-docs`)**:
     ```bash
     cd inventory-node
     docker compose -f docker-compose-keycloak.yml up -d
     ```
     * **Consola Keycloak dev**: `http://localhost:8180` (`admin` / `admin`). Importa automáticamente `keycloak-realm-dev.json` (`Inventory-realm`) y tema personalizado.
     * **Usuario de pruebas / E2E**: `testuser` / `123456` (con Realm Role **`SUPER_ADMIN`**).
     * **Consola MinIO**: `http://localhost:9001` (`minioadmin` / `minioadmin`).

4. **Configurar variables de entorno (`inventory-node/.env`)**:
   ```bash
   cd inventory-node
   cp .env.example .env
   ```
   Ajustar para desarrollo local: `NODE_ENV=development`, `DB_HOST=127.0.0.1`, `DB_PORT=5433`, `DB_USER=admin`, `DB_PASSWORD=admin123`, `DB_NAME=inventario`, `KEYCLOAK_SERVER_URL=http://localhost:8180`, `STORAGE_PROVIDER=s3`, `FILE_STORAGE_ENDPOINT=http://localhost:9000`, `FILE_STORAGE_REGION=us-east-1`, `FILE_STORAGE_ACCESS_KEY=minioadmin`, `FILE_STORAGE_SECRET_KEY=minioadmin`, `FILE_STORAGE_PUBLIC_URL=http://localhost:9000/inventario-docs`, `FILE_STORAGE_FORCE_PATH_STYLE=true`. *(Si pruebas localmente contra Garage, usa `FILE_STORAGE_REGION=garage`, puerto `3900` API y `3902` `s3_web`).*

5. **Ejecutar migraciones (40 migraciones en código fuente)**:
   * En **desarrollo** (`NODE_ENV=development`):
     ```bash
     cd inventory-node && npm run migration:run
     ```
   * ⚠️ En **producción** (`NODE_ENV=production`), `src/data-source.ts` lee `dist/infrastructure/persistence/typeorm/migrations/*.js`; **compilar siempre antes de migrar**:
     ```bash
     cd inventory-node && npm run build && npm run migration:run
     ```

6. **Arrancar Backend y Frontend**:
   ```bash
   # Terminal 1 — API Backend (http://localhost:3000)
   cd cross_Inventory/inventory-node && npm run dev

   # Terminal 2 — SPA Angular (http://localhost:4200)
   cd cross_Inventory/inventory-angular && npm start
   ```

7. **Ejecutar pruebas automatizadas**:
   * **Unitaria / Seguridad / Dominio backend (sin BD)**:
     ```bash
     cd cross_Inventory/inventory-node && npm run build && npm run test:security   # 92/92
     ```
   * **Verificación estática frontend**:
     ```bash
     cd cross_Inventory/inventory-angular && npx tsc -p tsconfig.app.json --noEmit && npm run build
     ```
   * **Suite completa Playwright E2E (requiere `:4200`, `:3000`, `:8180` y PostgreSQL `:5433` activos)**:
     ```bash
     git clone https://github.com/MauricioP90/inventario_TIC_e2e.git inventory-e2e
     cd inventory-e2e && npm install && npx playwright install chromium
     npx playwright test   # 55/55 pruebas en 15 archivos
     ```
   * **Limpieza segura de datos sintéticos E2E en BD Docker local (`inventory-e2e/scripts/cleanup-e2e-data.mjs`)**:
     > [!CAUTION]
     > **NUNCA ejecutar este script en modo escritura (`--confirm`) sin validación previa del usuario.**
     > Vive aislado en `inventory-e2e` (nunca en `inventory-node` de producción) y bloquea ejecución fuera del contenedor local `inventario-postgres` (`NODE_ENV=production`, `DB_HOST` remoto o `DB_PORT != 5433`). Antes de confirmar: (1) tomar respaldo `pg_dump`, y (2) revisar primero la simulación (`ROLLBACK` por defecto).
     ```bash
     cd inventory-e2e
     npm run db:clean-e2e                # Por defecto simula (--dry-run) con ROLLBACK sin borrar nada
     npm run db:clean-e2e -- --confirm   # SOLO tras validación del usuario y backup previo
     ```

---

### 🖥️ Servidor de Producción (`svcoinv`) — Estado Actual (27/Nov/2026)
* **Acceso**: `user180@svcoinv` en `~/desarrollo/cross_Inventory`
* **Software base instalado**: Node.js `v24.22.3`, Git `2.53.0`, pnpm `12.18.0`, PM2 `7.1.2`, Nginx `1.28.3`.
* **Ya completado en `svcoinv`**:
  * ✅ Código actualizado vía `git pull` en `inventory-node` (`a9f71be`) e `inventory-angular` (`c5a3274`).
  * ✅ Build Angular generado en `~/desarrollo/cross_Inventory/inventory-angular/dist/flota-macarena`.
  * ✅ Build Backend compilado y **40/40 migraciones aplicadas en PostgreSQL** (incluyendo `CreateRolePermissionsTable1783400000000`, `AddTelemetryResolutionFields1783500000000` y `CreateTelemetryDeviceAuthTables1783700000000`).
* **📍 Pendiente en `svcoinv` para puesta en marcha**:
  1. **Completar `~/desarrollo/cross_Inventory/inventory-node/.env`** con credenciales reales definitivas de infraestructura:
     * **Keycloak**: `KEYCLOAK_SERVER_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `SESSION_SECRET`.
     * **Almacenamiento S3 (Garage / MinIO / AWS S3)**: `STORAGE_PROVIDER=s3`, `FILE_STORAGE_ENDPOINT` (ej. puerto `3900` interno en Garage), `FILE_STORAGE_REGION` (`garage` para Garage; `us-east-1` por defecto en MinIO), `FILE_STORAGE_ACCESS_KEY`, `FILE_STORAGE_SECRET_KEY`, `FILE_STORAGE_BUCKET`, `FILE_STORAGE_FORCE_PATH_STYLE=true` (`true` para Garage/MinIO/SeaweedFS; `false` si S3 usa virtual-hosted style). *(No requiere `FILE_STORAGE_PUBLIC_URL` ni exponer el bucket públicamente porque la descarga autenticada pasa por `GET /api/files/view`. Para pruebas iniciales sin S3, usar temporalmente `STORAGE_PROVIDER=local` + `location /uploads/` en Nginx sin cargar soportes reales definitivos).*
     * **URLs Frontend / CORS / Correo / Wasapi / PostgreSQL**: `FRONTEND_URL` (obligatorio para *Magic Links* en WhatsApp y correo), `CORS_ORIGIN` y credenciales reales.
  2. **Frontend si cambia el host/puerto de Keycloak**: revisar `inventory-angular/src/environments/environment.prod.ts` (`keycloak.url` usa por defecto `:8180` sobre el mismo hostname; si usa URL corporativa dedicada como `https://sso...`, actualizar y correr `npm run build`).
  3. **Iniciar/reiniciar Backend con PM2 (con timestamp `--time`) y rotación nativa Linux (`logrotate`, 0 `npm`)**:
     ```bash
     cd ~/desarrollo/cross_Inventory/inventory-node
     pm2 start dist/index.js --name "inventory-backend" --time && pm2 save
     # (o pm2 restart inventory-backend si ya existía)
     ```
     Configurar `/etc/logrotate.d/pm2-inventory` (`copytruncate`, `maxsize 20M`, `rotate 15`, `compress`, `delaycompress`) para rotar `/home/user180/.pm2/logs/*.log` sin instalar módulos externos por `npm`. Ver detalle en [MANUAL_ADMINISTRADOR.md](./MANUAL_ADMINISTRADOR.md#paso-63--dónde-quedan-los-logs-y-rotación-segura-logrotate-nativo-0-npm).
  4. **Configurar Nginx** (plantilla base acorde a `environment.prod.ts`, que en puertos `80`/`443` apunta a `/api`, permitiendo adjuntos de hasta 10 MB en Base64):
     ```nginx
     server {
         listen 80;
         server_name inventario.flotalamacarena.com;
         client_max_body_size 20m;

         root /home/user180/desarrollo/cross_Inventory/inventory-angular/dist/flota-macarena/browser;
         index index.html;

         location /api/ {
             proxy_pass http://127.0.0.1:3000;
             proxy_http_version 1.1;
             proxy_set_header Host $host;
             proxy_set_header X-Real-IP $remote_addr;
             proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
             proxy_set_header X-Forwarded-Proto $scheme;
         }

         location / {
             try_files $uri $uri/ /index.html;
         }
     }
     ```
  5. **Keycloak de Producción (Roles y Contraseñas)**:
     * Crear/asignar el Realm Role **`SUPER_ADMIN`** al usuario administrador principal (requerido por defecto para `/catalogs`, `🔐 Roles y Permisos` y Swagger `/api-docs`).
     * En *Realm Settings ➔ Login*, mantener *Forgot password* en **OFF** (flujo vía Mesa de Ayuda) o configurar **SMTP TLS/STARTTLS** en *Realm Settings ➔ Email*.

---

### 🔄 Cómo Migrar entre Proveedores S3 y Operación con Garage (MinIO ➔ Garage ➔ AWS S3)

Desde el **17/Dic/2026**, la arquitectura de soportes está **100% desacoplada de la URL pública del proveedor S3**:
* **Referencias canónicas + retrocompatibilidad:** [`S3StorageAdapter.ts`](../inventory-node/src/infrastructure/storage/S3StorageAdapter.ts) y [`LocalDiskStorageAdapter.ts`](../inventory-node/src/infrastructure/storage/LocalDiskStorageAdapter.ts) guardan únicamente la clave lógica (`<carpeta>/<uuid>.<ext>`, ej. `facturas/abc.pdf`). [`StorageKeyHelper.ts`](../inventory-node/src/infrastructure/storage/StorageKeyHelper.ts) extrae esa misma clave tanto de claves modernas como de rutas `/uploads/...` o URLs históricas completas (`http://localhost:9000/inventario-docs/...`).
* **Bucket 100% privado (sin `s3_web` ni dominio público de archivos):** toda visualización/descarga pasa por **`GET /api/files/view?ref=...`** (autenticado con Keycloak JWT vía `SecureFileDirective` + `FileViewerService` en Angular, con cabeceras `nosniff` y `CSP: default-src 'none'`). Así mismo, [`HttpApiEmailService.ts`](../inventory-node/src/infrastructure/services/HttpApiEmailService.ts) lee adjuntos directamente desde `IFileStorageService` sin peticiones HTTP públicas.
* **Particularidades de Garage (probado sobre `v2.6.0`):**
  1. Requiere **`FILE_STORAGE_REGION=garage`** (o el valor exacto de `s3_region` en `garage.toml`) y **`FILE_STORAGE_FORCE_PATH_STYLE=true`**.
  2. El SDK `@aws-sdk/client-s3` (`^3.1096.0`) usa `requestChecksumCalculation: 'WHEN_REQUIRED'` y `responseChecksumValidation: 'WHEN_REQUIRED'` para compatibilidad estricta con Garage (`v1.x` y `v2.x`).
  3. **Consola web de Garage (`:3903/ui/` en `v2.6.0+`):** administra únicamente el clúster (nodos, layout, llaves, tokens y conteo/capacidad por bucket); **no incluye explorador individual de archivos**. Para listar objetos fuera de la aplicación web usar CLI estándar (`rclone ls` o `mc ls --recursive`).

#### Procedimiento estándar de migración o restauración de backup entre S3
1. **Provisionar bucket destino y credenciales:** crear el bucket en el nuevo S3 (en Garage, asignar permisos `RWO` a la llave y verificar `s3_region`); **no es necesario** habilitar `[s3_web]` público.
2. **Sincronizar objetos físicos manteniendo las carpetas (`facturas/`, `actas/`, `soportes/`, `evidencias/`, `mantenimientos/`):**
   ```bash
   # Opción recomendada entre cualquier par de proveedores S3:
   rclone sync origen_s3:inventario-docs destino_s3:inventario-docs --progress
   # Alternativa con MinIO Client (válida también hacia Garage):
   mc mirror origen/inventario-docs destino/inventario-docs
   ```
3. **Actualizar `.env` en `svcoinv` y reiniciar backend (**cero `UPDATE` en PostgreSQL**):**
   * Ajustar `STORAGE_PROVIDER=s3`, `FILE_STORAGE_ENDPOINT`, `FILE_STORAGE_REGION`, `FILE_STORAGE_ACCESS_KEY`, `FILE_STORAGE_SECRET_KEY`, `FILE_STORAGE_BUCKET` y `FILE_STORAGE_FORCE_PATH_STYLE=true`.
   * Reiniciar con `pm2 restart inventory-backend --update-env`.
4. **Validación post-cambio:** abrir en el portal un registro histórico antiguo (incluso si en BD conservaba una URL completa anterior), subir un archivo nuevo, reemplazarlo/eliminarlo y verificar un correo con adjunto. *(Nota: si el almacenamiento anterior era `STORAGE_PROVIDER=local` en `uploads/`, copiar primero las carpetas locales hacia el bucket S3 con `rclone copy ./uploads destino_s3:inventario-docs`).*

---

## 🧩 2. Cambios Estructurales y Módulos Vigentes

### A. Gobernanza RBAC Dinámica (6 Perfiles) y *Maker-Checker*
* **6 Roles normalizados** (insensibles a mayúsculas/guiones): `super_admin` (inmutable), `admin`, `coordinador`, `tecnico`, `auxiliar_inventario`, `consultor`.
* Persistido en tabla `role_permissions` (`1783400000000-CreateRolePermissionsTable.ts`) y gestionable en tiempo real desde `/catalogs` ➔ `🔐 Roles y Permisos` (`GET/PUT /api/role-permissions`, `POST /api/role-permissions/reset`).
* **`HURTO_PERDIDA` (2 pasos)**: roles sin `movements:approve_baja` registran el hurto en estado `PENDING` sin dar de baja todavía; `admin` / `super_admin` aprueba la baja definitiva (`RECEIVED` ➔ activo `BAJA` + SIM adherida `POR_REPOSICION`). `BAJA_ACTIVO` queda restringido a `movements:approve_baja`.
* **Blindaje de serialización**: en `RoleMiddleware.ts`, `sanitizeActivoForRole` y `sanitizeMovementForRole` usan `toPlainEntityClone()` (invocando `.toJSON()`) para no perder relaciones al enmascarar `precioCompra` en vistas no-admin y *Magic Links*.

### B. Telemetría GPS, Geocercas y Bandeja de Controversias
* Evaluación Haversine + Anti-Sabotaje (`isMock`, `PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`) + autorización automática cuando el activo está `EN_TRANSITO` o `MANTENIMIENTO`.
* Ciclo completo de controversias (`1783500000000-AddTelemetryResolutionFields.ts`): pestañas `⏳ Pendientes` / `✅ Resueltas`, paginación (`5/10/25/50`, límite backend `200`), filtro por placa/sede, cierre auditado (`PATCH /api/telemetry/controversies/:id/resolve`), botón rápido 🚚 (`/movements?new=1&search=<placa>`) y auto-normalización (`AUTO_NORMALIZADA`) al recibir un latido `CONFORME`.

### C. Rediseño UX de Movimientos (`/movements`) y Enums Consolidados
* Vista por defecto en **Tabla compacta** con conmutador `☰ Tabla` / `⊞ Tarjetas`, formulario `+ Nuevo Movimiento` colapsable (auto-abierto con `?new=1&search=`), filtros facetados (búsqueda libre, tipo, estado, sede, fechas, chips `Hurtos por aprobar` / `Sin soporte`) y paginación.
* Enums consolidados: `ENVIO_PROVEEDOR` (reemplazó `ENVIO_GARANTIA`), `RETORNO_SOPORTE` (reemplazó `REINGRESO_SOPORTE`, mostrado como `"Retorno de Préstamo"`).
* Secciones de SIM modularizadas en `sim-transfer-section` y `sim-device-ops-section`; soporte estricto `Partícula-Molécula` en traslados e integridad de `TipoActivo` (`admiteSoftware`, `admiteSim`, `admiteTelemetria`, estado `INACTIVO`).

### D. Catálogo de Áreas (Many-to-Many y Many-to-One)
* `location_areas` (Many-to-Many con sedes) y `responsibles.area_id` (Many-to-One).
* Campo `code` numérico en texto (`'101'`..`'107'` sembrados) para jerarquías futuras (`'101.1'`).

---

## 📁 3. Mapa Rápido de Archivos Clave

### ⚙️ Backend (`inventory-node`)
* **Seguridad, RBAC y Rate Limit**: `src/infrastructure/security/RolePermissionService.ts`, `role-permissions.catalog.ts`, `src/infrastructure/database/entities/RolePermissionEntity.ts`, `src/infrastructure/http/middleware/RoleMiddleware.ts`, `RateLimitMiddleware.ts` (`API_RATE_LIMIT_MAX`, `MAGIC_LINK_RATE_LIMIT_MAX`), `src/infrastructure/http/routes/RolePermissionRoutes.ts`.
* **Movimientos y Soportes**: `src/domain/entities/Movement.ts`, `Activo.ts`, `src/application/use-cases/movement/{RegisterMovement,DispatchMovement,ReceiveMovement,RejectMovement,CancelMovement}.ts`, `MovementController.ts`, `MovementRoutes.ts`.
* **Telemetría y Correo**: `src/application/use-cases/telemetry/{RegisterDeviceHeartbeat,GetActivoTelemetry,ResolveTelemetryControversy}.ts`, `TelemetryController.ts`, `TelemetryRoutes.ts`, `src/infrastructure/services/{HttpApiEmailService,EmailHtmlTemplates}.ts`.
* **Áreas y Migraciones**: `src/domain/entities/Area.ts`, `AreaController.ts`, `src/infrastructure/persistence/typeorm/migrations/` (40 migraciones hasta `1783700000000`).

### 🎨 Frontend (`inventory-angular`)
* **RBAC y Auth**: `src/app/core/auth/{services/role.service.ts,data/role-permissions.defaults.ts,guards/}`, `src/app/features/catalogs/presentation/components/roles-permisos-tab/`.
* **Movimientos UX**: `src/app/features/movements/presentation/pages/movements/movements.component.{ts,html}`, `helpers/movement-ui.helpers.ts`, `components/{movement-table,movement-filter-bar,movement-pagination,movement-item,movement-document-modal}/`, `movement-create-form/components/{movement-activo-section,sim-transfer-section,sim-device-ops-section}.component.*`.
* **Catálogos y Telemetría**: `src/app/features/catalogs/presentation/components/{telemetria-tab,tipos-tab,notificaciones-tab}/` (con `resolve-controversy-modal.component.ts` y templates `.html` externos).

---

## 🎯 4. Lineamientos Obligatorios para Continuar
1. **Límite de tamaño y modularidad**: ningún archivo `.ts` de producción debe superar **600 líneas** (ideal `< 500`); extraer plantillas `.html` extensas, helpers puros y subcomponentes.
2. **Arquitectura Hexagonal + Clean Architecture**: nunca exponer entidades TypeORM directamente en controladores ni mezclar SQL en casos de uso; usar mappers y `UnitOfWork` donde haya atomicidad.
3. **Angular 21 Signals**: usar `signal()` / `computed()` para cualquier variable reactiva usada en `computed()` o `@if`/`@for` (evitar propiedades planas como causa de pérdida de reactividad al paginar/filtrar).
4. **Seguridad y Rate Limits**: proteger toda ruta nueva con `requirePermission(...)`, sanitizar `precioCompra` vía `sanitizeActivoForRole`/`sanitizeMovementForRole`, y mantener límites configurables por entorno en `RateLimitMiddleware.ts`.
5. **Quality Gate antes de entregar**: correr `npm run build && npm run test:security` (`inventory-node`), `tsc --noEmit && npm run build` (`inventory-angular`), `npx playwright test` (`inventory-e2e`) y actualizar `docs/MATRIZ_QA_PROCESOS.md` y `docs/BITACORA.md`.
