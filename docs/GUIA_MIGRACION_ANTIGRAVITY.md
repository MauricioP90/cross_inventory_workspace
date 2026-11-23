# Guía de Migración y Continuación de Desarrollo (Handover) - Antigravity

Este archivo sirve como puente de conocimiento para que la nueva sesión del asistente **Antigravity** entienda el estado exacto del proyecto, las decisiones de diseño recientes y pueda continuar el desarrollo sin vacíos.

---

## 🚀 1. Estado Actual del Sistema y Despliegue en Servidor

### 🖥️ Servidor de Producción (`svcoinv`) - Estado del Despliegue (Pausado 13/Nov/2026)
* **Acceso**: `user180@svcoinv` en `~/desarrollo/cross_Inventory`
* **Herramientas Instaladas y Validadas**:
  - Node.js `v24.22.3` (actualizado el 23/Nov/2026 desde `v22.23.5`)
  - Git `2.53.0`
  - pnpm `12.18.0`
  - PM2 `7.1.2`
  - Nginx `1.28.3`
* **Carpetas del Proyecto**:
  - `~/desarrollo/cross_Inventory/inventory-node` (Dependencias `pnpm install` listas)
  - `~/desarrollo/cross_Inventory/inventory-angular`
* **📍 Dónde se Retoma el Martes**:
  - **Paso 2**: Completar el archivo `~/desarrollo/cross_Inventory/inventory-node/.env` con los datos de conexión de producción:
    * PostgreSQL: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
    * Keycloak: `KEYCLOAK_SERVER_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`.
    * Storage S3: `FILE_STORAGE_ENDPOINT`, `FILE_STORAGE_ACCESS_KEY`, `FILE_STORAGE_SECRET_KEY`, `FILE_STORAGE_BUCKET`.
  - **Paso 3**: Correr migraciones de base de datos (`npm run migration:run`).
  - **Paso 4**: Compilar e iniciar Backend con PM2 (`npm run build && pm2 start dist/index.js --name "inventory-backend" && pm2 save`).
  - **Paso 5**: Configurar `environment.prod.ts` en `inventory-angular` con la URL de Keycloak de producción.
  - **Paso 6**: Compilar Frontend (`pnpm install && npm run build`).
  - **Paso 7**: Configurar Nginx para servir el Frontend y el proxy `/api/`.
  - **Paso 8 (Keycloak Login y Recuperación de Contraseña)**: Verificar en el Realm de producción (*Realm Settings ➔ Login*) que *Forgot password* esté desactivado (**OFF**) para canalizar restablecimientos vía Mesa de Ayuda, o bien configurar un servidor **SMTP corporativo directo con TLS/STARTTLS** en *Realm Settings ➔ Email* si se habilita autogestión.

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
