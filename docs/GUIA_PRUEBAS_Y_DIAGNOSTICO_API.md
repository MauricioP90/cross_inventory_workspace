# 🩺 Guía de Pruebas de API y Diagnóstico del Backend (Mantenimiento)

**Cross-Inventory — Flota La Macarena S.A.**

Este documento define el procedimiento estándar para que el desarrollador encargado de mantenimiento pueda **verificar si el backend está operando correctamente**, **diagnosticar fallas en producción o desarrollo** y **ejecutar pruebas autenticadas contra la API** sin comprometer la seguridad de Keycloak ni de Swagger UI.

---

## ⚡ 1. Verificación Rápida (30 segundos): ¿El Backend y la BD están OK?

La primera prueba ante cualquier incidente no requiere usuario ni token. El backend expone un endpoint público de salud en `/api/health` (y alias `/health`), implementado en [`index.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/index.ts#L115-L134), exento del *Rate Limiter* general y que ejecuta un `SELECT 1` real contra PostgreSQL.

### En Producción (pasando por Nginx)
```bash
curl -i https://inventario.flotalamacarena.com/api/health
```

### En Desarrollo Local (directo al puerto Node)
```bash
curl -i http://localhost:3000/api/health
```

### Cómo interpretar el resultado

| Respuesta HTTP | Cuerpo JSON | Diagnóstico |
| :--- | :--- | :--- |
| **`200 OK`** | `{"status":"Operacional","database":"connected","timestamp":"..."}` | Node.js, Express y PostgreSQL están funcionando correctamente. Si la app web falla, el problema está en **Nginx, CORS, Keycloak, MinIO S3 o permisos RBAC**, no en el servidor Node/BD. |
| **`503 Service Unavailable`** | `{"status":"Degradado","database":"disconnected","timestamp":"..."}` | El proceso Node está vivo, pero **no logra consultar PostgreSQL**. Revisar estado del servicio/contenedor BD, credenciales en `.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) o migraciones pendientes. |
| **`502 Bad Gateway`** *(vía Nginx)* / **`Connection refused`** *(local)* | HTML de Nginx o error de socket | El proceso Node está caído o no arrancó en `:3000`. Ver sección 2 (PM2 y logs). |

---

## 🖥️ 2. Checklist de Infraestructura en Servidor (`svcoinv` / Linux)

Si `/api/health` falla o el servicio está lento/inestable, revisar en este orden:

```bash
# 1. Verificar proceso Node gestionado por PM2
pm2 status
pm2 logs inventory-backend --lines 100

# 2. Confirmar que el puerto 3000 está escuchando
ss -tlnp | grep 3000

# 3. Verificar sintaxis y errores recientes de Nginx
sudo nginx -t
sudo tail -n 50 /var/log/nginx/error.log

# 4. Verificar conectividad directa con Keycloak (OIDC)
curl -fsS http://localhost:8180/realms/Inventory-realm/.well-known/openid-configuration | head -c 300
# (En producción, reemplazar http://localhost:8180 por el valor de KEYCLOAK_SERVER_URL en .env)
```

### Ubicación exacta y rotación de Logs
El backend Node.js (`inventory-node`) no genera archivos propios: imprime eventos y errores (`[ExpressError]`) a `stdout`/`stderr`:
* **Producción (`svcoinv` con PM2)**: se almacenan en `~/.pm2/logs/inventory-backend-out.log` y `~/.pm2/logs/inventory-backend-error.log` (y Nginx en `/var/log/nginx/error.log`). Mantener `DB_LOGGING=false` en `.env` y configurar **`logrotate` nativo de Linux** en `/etc/logrotate.d/pm2-inventory` (`copytruncate`, `maxsize 20M`, `rotate 15`, `compress`) para limitar espacio en disco sin depender de `npm` ni de `pm2-logrotate`. Ver [MANUAL_ADMINISTRADOR.md](./MANUAL_ADMINISTRADOR.md#paso-63--dónde-quedan-los-logs-y-rotación-segura-logrotate-nativo-0-npm).
* **Desarrollo Local**: visibles en la terminal donde corre `pnpm run dev` / `npm run dev` (y errores del cliente Angular en `DevTools ➔ Console / Network`).

> [!WARNING]
> En modo producción (`NODE_ENV=production`), si `SESSION_SECRET` no está definido o mantiene el valor de ejemplo inseguro, el backend aborta intencionalmente el arranque al iniciar (`throw new Error(...)` en `index.ts`). Revisar siempre `pm2 logs inventory-backend` si el proceso entra en bucle de reinicios.

---

## 🔐 3. Por qué Swagger UI muestra `403 Access denied` al ejecutar y cómo probar endpoints reales

### Arquitectura de acceso a `/api/docs` vs endpoints `/api/*`
1. **Abrir la documentación (`/api/docs`)**: desde `Catálogos ➔ 📖 API Docs` (`#btn-open-swagger`), el sistema solicita un ticket efímero de un solo uso (`POST /api/docs/session`) e instala la cookie `HttpOnly` firmada `flm_docs_auth`. Esta cookie **únicamente autoriza a visualizar la documentación OpenAPI**, nunca a ejecutar operaciones sobre la base de datos.
2. **En Producción (`NODE_ENV=production`)**: [`swagger.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/swagger.ts#L197-L203) configura `supportedSubmitMethods: []`, dejando Swagger UI en modo **solo lectura** (sin botones *Try it out* / *Execute*).
3. **Endpoints de negocio (`/api/*`)**: `inventory-node` opera como *Resource Server* en Keycloak (`'bearer-only': true` en [`KeycloakConfig.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/KeycloakConfig.ts)). Por diseño de seguridad OAuth 2.1, el backend **no tiene** un endpoint `/api/auth/login` con usuario/contraseña. Si ejecutas un método desde Swagger en desarrollo sin haber cargado un JWT válido en **`Authorize`**, Keycloak responde **`403 Access denied`**.

---

## 🧪 4. Cómo obtener un Token y Probar Endpoints Protegidos (Desarrollo y QA)

### Opción A — Pedir el JWT directamente a Keycloak vía cURL (Entorno Local / QA)

En desarrollo ([`keycloak-realm-dev.json`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/keycloak-realm-dev.json#L43-L64)), el cliente `inventory-backend` tiene `directAccessGrantsEnabled: true`, permitiendo solicitar tokens directamente al endpoint OIDC de Keycloak para pruebas técnicas:

```bash
# 1. Solicitar access_token a Keycloak (ejemplo con usuario de pruebas dev: testuser / 123456)
TOKEN=$(curl -s -X POST "http://localhost:8180/realms/Inventory-realm/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=inventory-backend" \
  -d "grant_type=password" \
  -d "username=testuser" \
  -d "password=123456" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); if(!d.access_token){console.error(d); process.exit(1);} process.stdout.write(d.access_token);")

# 2. Probar un endpoint protegido real (ej. listado de aplicativos o matriz de permisos)
curl -i http://localhost:3000/api/software/apps \
  -H "Authorization: Bearer $TOKEN"
```

* **Para usar ese mismo token dentro de Swagger UI (en desarrollo)**:
  1. Copiar el valor de `access_token` (sin la palabra `Bearer`).
  2. Abrir Swagger UI (`/api/docs/`), hacer clic en **`Authorize`** (`bearerAuth`) arriba a la derecha.
  3. Pegar el token, hacer clic en **`Authorize`** y cerrar el modal; ahora **Execute** enviará `Authorization: Bearer ...`.

* **Para Postman / Insomnia**:
  * Configurar **Auth Type = OAuth 2.0** (o **Bearer Token**) apuntando a:
    * *Access Token URL*: `<KEYCLOAK_SERVER_URL>/realms/Inventory-realm/protocol/openid-connect/token`
    * *Client ID*: `inventory-backend`

### Opción B — Depurar un fallo reportado en Producción (sin bajar seguridad)

En producción, **no** se debe habilitar flujo directo por contraseña ni modo escritura en Swagger. Para verificar un endpoint específico ante un reporte de usuario:
1. Iniciar sesión normalmente en la aplicación Angular con un usuario autorizado.
2. Abrir **DevTools (`F12`) ➔ pestaña `Network`** y filtrar por `Fetch/XHR`.
3. Reproducir la acción que falla: observar la URL, el método HTTP, el código de estado y el JSON de error.
4. Si se necesita re-ejecutar esa petición exacta en terminal para aislar el frontend del backend, usar clic derecho sobre la petición fallida ➔ **`Copy ➔ Copy as cURL`** (siempre en una terminal local segura del desarrollador y sin compartir logs con el header `Authorization`).

### Opción C — Probar Endpoints M2M del Agente Móvil de Telemetría (sin Keycloak)

Los endpoints consumidos por la app Android (`POST /api/telemetry/heartbeat` y `POST /api/telemetry/admin-auth`) aceptan autenticación máquina-a-máquina mediante el header **`X-Device-Api-Key`** (`deviceOrKeycloakAuth` en [`TelemetryRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts)):

```bash
curl -i -X POST http://localhost:3000/api/telemetry/heartbeat \
  -H "Content-Type: application/json" \
  -H "X-Device-Api-Key: flm-telemetry-secret-key-2026" \
  -d '{
    "placa": "1528-003000",
    "latitud": 4.1420,
    "longitud": -73.6266,
    "precisionMetros": 8.0,
    "bateriaNivel": 90,
    "bateriaCargando": true,
    "redTipo": "WIFI",
    "ipAddress": "192.168.1.50",
    "isMock": false
  }'
```
*(En producción, usar el valor real configurado en `DEVICE_TELEMETRY_API_KEY` dentro de `.env`).*

---

## 🚨 5. Diagnóstico Rápido por Código de Error HTTP

| Código | Mensaje o Síntoma Típico | Causa Raíz Más Probable | Qué Revisar |
| :---: | :--- | :--- | :--- |
| **`400`** | `JSON malformado` o error de validación de dominio | Payload inválido, tipos incorrectos o regla de negocio violada (ej. transición de movimiento inválida). | Cuerpo JSON enviado y logs en PM2. |
| **`401` / `403`** | `Access denied` (texto plano de `keycloak-connect`), `No tienes permiso...` o `Bloqueado por política CORS...` | Falta header `Authorization: Bearer`, token expirado, cliente/realm distinto al de `KeycloakConfig.ts`, rol sin permiso en `role_permissions`, u origen no incluido en `CORS_ORIGIN`. | Decodificar claims del JWT (`realm_access.roles`), revisar matriz en `/catalogs ➔ 🔐 Roles y Permisos`, `KEYCLOAK_*` y `CORS_ORIGIN` en `.env`. |
| **`413`** | `Payload Too Large` (JSON) o corte previo de Nginx | El body excede el límite (`2mb` general / `15mb` en `/api/files/upload` y `/receive`), o falta `client_max_body_size 20m;` en Nginx. | Configuración de Nginx y tamaño del archivo Base64 (< 10 MB binarios). |
| **`429`** | `Too Many Requests` + header `Retry-After` | Activación de [`RateLimitMiddleware.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/middleware/RateLimitMiddleware.ts): `5 req / 15 min` en `/api/telemetry/admin-auth`, `25 req / 15 min` en Magic Links (prod) o `1200 req / 15 min` general API (prod). | Verificar `X-Forwarded-For` en Nginx (`trust proxy = 1`) o ajustar `API_RATE_LIMIT_MAX` / `MAGIC_LINK_RATE_LIMIT_MAX` si muchas sedes salen tras la misma IP NAT. |
| **`500`** | `{ "statusCode": 500, "message": "Error interno del servidor." }` (en prod) | Excepción no controlada en caso de uso, falla hacia S3/MinIO, SMTP/Mail API o Wasapi. | Revisar `pm2 logs inventory-backend` y variables `FILE_STORAGE_*`, `MAIL_API_URL`, `WASAPI_*`, `FRONTEND_URL`. |
| **`503`** | `{ status: "Degradado", database: "disconnected" }` en `/api/health` | Caída de PostgreSQL o pool desconectado. | Estado de `inventario-postgres` / servicio PostgreSQL y credenciales `DB_*`. |

---

## ✅ 6. Batería Automatizada de Validación Post-Mantenimiento

Después de cualquier corrección en código o configuración, ejecutar la validación completa antes de desplegar:

```bash
# 1. Backend: compilación TypeScript y suite unitaria/seguridad (64 pruebas sin requerir BD)
cd cross_Inventory/inventory-node && npm run build && npm run test:security

# 2. Frontend: verificación estricta de tipos y build de producción
cd ../inventory-angular && npx tsc -p tsconfig.app.json --noEmit && npm run build

# 3. E2E Playwright (con :4200, :3000, :8180 y :5433 activos en local/QA)
cd ../../inventory-e2e && npx playwright test
```
