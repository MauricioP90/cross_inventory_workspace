# Guía de Migración y Continuación de Desarrollo (Handover) - Antigravity

Este archivo sirve como puente de conocimiento para que la nueva sesión del asistente **Antigravity** entienda el estado exacto del proyecto, las decisiones de diseño recientes y pueda continuar el desarrollo sin vacíos.

---

## 🚀 1. Estado Actual del Sistema, Nuevo Entorno y Despliegue en Servidor

### 📦 Repositorios Oficiales (Workspace Modular)
* **Raíz / Workspace + Documentación**: `https://github.com/MauricioP90/cross_inventory_workspace.git` (rama `main`, incluye `.gitmodules`).
* **Backend (`inventory-node`)**: `https://github.com/MauricioP90/Inventario_TIC.git` (`work`: `http://git.macarena.loc/mauricio.parra/Inventario_TIC.git`).
* **Frontend (`inventory-angular`)**: `https://github.com/MauricioP90/-inventario_TIC_frontend.git` (`work`: `http://git.macarena.loc/mauricio.parra/inventario_TIC_frontend.git`).
* **Suite E2E Playwright (`inventory-e2e`)**: `https://github.com/MauricioP90/inventario_TIC_e2e.git` (`work`: `http://git.macarena.loc/mauricio.parra/inventario_TIC_e2e.git`).

### 🛠️ Cómo Ejecutar el Proyecto en un Nuevo Entorno (Desde Cero)
1. **Clonar con submódulos**:
   ```bash
   git clone --recursive https://github.com/MauricioP90/cross_inventory_workspace.git cross_Inventory
   cd cross_Inventory
   ```
   *(Si ya estaba clonado sin submódulos: `git submodule update --init --recursive`. Para actualizar ambos submódulos a `main`: `git submodule foreach "git checkout main && git pull origin main"`).*
2. **Instalar dependencias**:
   ```bash
   cd inventory-node && npm install
   cd ../inventory-angular && npm install
   ```
3. **Levantar infraestructura base (entorno local)**:
   * **Keycloak (`:8180`) + MinIO S3 (`:9000` / `:9001`, bucket `inventario-docs`)**:
     ```bash
     cd inventory-node && docker compose -f docker-compose-keycloak.yml up -d
     ```
   * **PostgreSQL (`:5433` por defecto en dev)**: contenedor o instancia local con base `inventario`, usuario `admin`, clave `admin123` (o según `.env`).
4. **Configurar variables y entornos**:
   * Copiar `inventory-node/.env.example` ➔ `inventory-node/.env` y ajustar credenciales de BD, Keycloak y S3/MinIO (más Wasapi y correo si aplica).
   * En Angular, validar `src/environments/environment.ts` (dev) y `src/environments/environment.prod.ts` (prod).
5. **Migrar BD y compilar (⚠️ Orden estricto según entorno)**:
   * **Desarrollo (`NODE_ENV=development`)**: `cd inventory-node && npm run migration:run` (**38 migraciones**; lee `.ts` en `src/`).
   * **Producción (`NODE_ENV=production`)**: **compilar primero** para generar `.js` en `dist/`:
     ```bash
     cd inventory-node && npm run build && npm run migration:run
     ```
6. **Arrancar aplicación**:
   * **Local**: `cd inventory-node && npm run dev` (`:3000`) y `cd inventory-angular && npm start` (`:4200`).
   * **E2E opcional (en PC/QA)**: `git clone https://github.com/MauricioP90/inventario_TIC_e2e.git inventory-e2e && cd inventory-e2e && npm install && npx playwright install chromium && npx playwright test` (**55/55** pruebas).
   * **Unitaria rápida backend (sin BD)**: `cd inventory-node && npm run build && npm run test:security` (**58/58** pruebas).

---

### 🖥️ Servidor de Producción (`svcoinv`) - Estado Actual del Despliegue (Actualizado 27/Nov/2026)
* **Acceso**: `user180@svcoinv` en `~/desarrollo/cross_Inventory`
* **Herramientas Instaladas y Validadas**:
  - Node.js `v24.22.3` (actualizado el 23/Nov/2026 desde `v22.23.5`)
  - Git `2.53.0`, pnpm `12.18.0`, PM2 `7.1.2`, Nginx `1.28.3`
* **Ya completado en `svcoinv`**:
  - ✅ Pull actualizado de `inventory-node` e `inventory-angular`.
  - ✅ Build Angular de producción generado en `~/desarrollo/cross_Inventory/inventory-angular/dist/flota-macarena`.
  - ✅ Build Backend ejecutado y **38/38 migraciones aplicadas en BD** (incluyendo `CreateRolePermissionsTable1783400000000` y `AddTelemetryResolutionFields1783500000000`).
* **📍 Pendiente en `svcoinv` para encender en producción**:
  1. **Completar `~/desarrollo/cross_Inventory/inventory-node/.env`** con los accesos definitivos que entregue infraestructura:
     * **Keycloak real**: `KEYCLOAK_SERVER_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `SESSION_SECRET`.
     * **Storage S3 real**: `STORAGE_PROVIDER=s3`, `FILE_STORAGE_ENDPOINT`, `FILE_STORAGE_ACCESS_KEY`, `FILE_STORAGE_SECRET_KEY`, `FILE_STORAGE_BUCKET`, `FILE_STORAGE_PUBLIC_URL`.
     * **PostgreSQL / Correo / Wasapi**: validar host, credenciales y `CORS_ORIGIN`.
  2. **Frontend si cambia la URL de Keycloak**: actualizar `keycloak.url` en `inventory-angular/src/environments/environment.prod.ts` y volver a correr `npm run build`.
  3. **Iniciar/reiniciar Backend con PM2**: `cd ~/desarrollo/cross_Inventory/inventory-node && pm2 start dist/index.js --name "inventory-backend" && pm2 save` (o `pm2 restart inventory-backend`).
  4. **Configurar Nginx** para servir `inventory-angular/dist/flota-macarena/browser` y hacer proxy de `/api/` al puerto `3000`.
  5. **Keycloak Roles y Recuperación de Contraseña**:
     * Asignar el Realm Role **`SUPER_ADMIN`** al usuario administrador principal (necesario para `/catalogs` y `🔐 Roles y Permisos`).
     * En *Realm Settings ➔ Login*, mantener *Forgot password* en **OFF** (flujo vía Mesa de Ayuda) o configurar **SMTP TLS/STARTTLS** en *Realm Settings ➔ Email*.

---

## 🎨 2. Cambios Críticos Realizados Recientemente

### A. Reestructuración de Tipos de Movimiento (Enums)
* **Renombramiento de Garantía:** Se renombró el término técnico de `'ENVIO_GARANTIA'` a **`'ENVIO_PROVEEDOR'`** en todo el backend y frontend para mantener la consistencia con las fichas de mantenimiento externo.
* **Remoción de Duplicados:** Se eliminó el tipo de movimiento redundante `SUPPORT_REENTRY = 'REINGRESO_SOPORTE'` en favor de **`SUPPORT_RETURN = 'RETORNO_SOPORTE'`**.
* **Visualización Amigable:** En la vista del usuario en el frontend, el tipo de movimiento `SUPPORT_RETURN` se despliega como **"Retorno de Préstamo"** para que sea claro y natural, conservando el valor técnico a nivel de código y base de datos.

### B. Implementación del Catálogo de Áreas (Base de Datos & Arquitectura)
Se creó la tabla e interfaz de **Área** para gestionar el crecimiento de inventario en dos contextos diferentes:
1. **Contexto Físico (Ubicaciones):** Una sede o bodega física puede estar integrada por múltiples áreas, y un área puede estar en múltiples sedes.
   - **Relación:** **Muchos a Muchos (Many-to-Many)** mapeada mediante la tabla intermedia `location_areas`.
2. **Contexto Laboral (Responsables):** Cada persona/trabajador pertenece a una única área base para su cargo.
   - **Relación:** **Muchos a Uno (Many-to-One)** desde la tabla `responsibles` (`area_id`) hacia `areas`.

#### Configuración del Campo `code` (Jerarquía Numérica)
A petición del cliente, el campo `code` de las áreas es de tipo **String pero con contenido numérico** (por ejemplo, `'101'`, `'102'`). Esto permite soportar futuras jerarquías o subáreas (por ejemplo, `'101.1'`). Hay una validación implementada que impide ingresar caracteres alfabéticos en el código.

#### Áreas Base Sembradas (Seeding)
Se inyectaron 7 áreas base mediante migración de base de datos con los siguientes códigos:
* `101`: GERENCIA GENERAL
* `102`: DIRECCION TIC
* `103`: DIR FINANCIERA
* `104`: DIRECCION ADMINISTRATIVA
* `105`: DIRECCION NACIONAL TRANSPORTE DE PASAJEROS
* `106`: DIRECCION NACIONAL DE CARGA
* `107`: DIRECCION SERVICIOS PROPIOS

---

## 📁 3. Mapeo de Archivos Clave del Catálogo de Áreas

Si necesitas inspeccionar o modificar la lógica de Áreas, estos son los archivos creados/modificados:

### ⚙️ Backend (`inventory-node`)
* **Dominio:**
  - `src/domain/entities/Area.ts` (Entidad de dominio con reglas de validación).
  - `src/domain/repositories/IAreaRepository.ts` (Interface del repositorio).
* **Casos de Uso:**
  - `src/application/use-cases/area/` (`CreateArea.ts`, `GetAllAreas.ts`, `GetOneArea.ts`, `UpdateArea.ts`, `InactiveArea.ts`).
  - `src/application/use-cases/location/createLocation.ts` y `updateLocation.ts` (Validan la existencia de las áreas asignadas antes de guardar).
  - `src/application/use-cases/responsible/CreateResponsible.ts` y `UpdateResponsible.ts` (Mapean y validan el área del responsable).
* **Infraestructura y Persistencia:**
  - `src/infrastructure/persistence/typeorm/entities/AreaEntity.ts` (Mapeador de TypeORM).
  - `src/infrastructure/persistence/typeorm/repositories/TypeORMAreaRepository.ts` (Repositorio concreto).
  - `src/infrastructure/persistence/typeorm/migrations/1781891211228-CreateAreaTableAndRelations.ts` (Migración física de base de datos).
* **Rutas y Controladores HTTP:**
  - `src/infrastructure/http/controllers/AreaController.ts` (Controlador REST con Swagger).
  - `src/infrastructure/http/routes/AreaRoutes.ts` (Rutas express montadas en `src/index.ts` bajo `/api/areas`).

### 🎨 Frontend (`inventory-angular`)
* **Modelos y Repositorios:**
  - `src/app/features/responsables/domain/models/area.model.ts` (Interfaz frontend de Área).
  - `src/app/features/responsables/domain/repositories/responsable.repository.ts` (Definición del método `getAreas()`).
  - `src/app/features/responsables/infrastructure/adapters/http-responsable.repository.ts` (Llamado HTTP al endpoint `/api/areas`).
  - `src/app/features/responsables/application/use-cases/get-all-areas.use-case.ts` (Caso de uso en el frontend).
* **Componentes de UI Modificados:**
  - `src/app/shared/components/drawer/responsable-drawer/add-responsable-drawer.component.ts` (Formulario para asociar un Área [Many-to-One]).
  - `src/app/features/responsables/presentation/pages/responsables/responsables.component.ts` (Muestra el área del responsable en la columna "Rol / Área").
  - `src/app/shared/components/drawer/location-drawer/add-location-drawer.component.ts` (Formulario para asociar múltiples Áreas [Many-to-Many] mediante checkboxes y filtro de búsqueda).
  - `src/app/features/locations/presentation/pages/locations-list/locations-list.component.ts` (Muestra las áreas asociadas a cada ubicación como etiquetas/badges).

---

## 🎯 4. Próximos Pasos y Lineamientos de Desarrollo

Cuando inicies una nueva tarea, recuerda mantener la consistencia con estos patrones:
1. **Seguridad:** Todos los nuevos endpoints deben protegerse a través de los middlewares de Keycloak/roles integrados.
2. **Jerarquía de Áreas:** Si el cliente requiere "subáreas", recuerda que el código es un string numérico y se pueden manejar jerarquías usando separadores de puntos (ej. `101.1` es subárea de `101`).
3. **Clean Architecture:** No expongas entidades de persistencia (`Entity`) directamente en el controlador. Utiliza siempre los mapeadores (`AreaMapper`, `LocationMapper`, etc.) para transformar los datos hacia el dominio y viceversa.
4. **Reactividad en Angular:** Usa `Signals` de Angular 21 para el control de estados en la interfaz, manteniendo los componentes de tipo Standalone.
