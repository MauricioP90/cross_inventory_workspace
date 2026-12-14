# 📱 Agente Móvil de Telemetría y Geocercas — Flota La Macarena

Este documento actúa como **puente técnico y bitácora conjunta** entre el ecosistema central (**Cross Inventory**: `inventory-node` + `inventory-angular`) y el proyecto independiente del **Agente Móvil Android** encargado de reportar la ubicación de arranque y presencia en sede de dispositivos corporativos (Terminales POS Ciontek CS30, Handhelds y smartphones corporativos).

---

## 🗺️ 1. Ubicación y Aislamiento del Proyecto

Para evitar sobrecargar el repositorio principal con binarios, SDKs de Android y dependencias de Gradle, el agente móvil vive en un repositorio hermano e independiente:

* **Ruta del Proyecto Móvil**: `/home/tecnologia17/desarrollo/inventory-telemetry-agent`
  * 🌐 Repositorio Remoto (GitHub): [`https://github.com/MauricioP90/inventory-telemetry-agent`](https://github.com/MauricioP90/inventory-telemetry-agent)
  * 📐 Plan y Arquitectura: [`PLAN_ARQUITECTURA.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/PLAN_ARQUITECTURA.md)
  * 👥 Perfiles y Roles de Agentes: [`AGENTS.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/AGENTS.md)
  * 📓 Bitácora Local del Agente: [`BITACORA.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/BITACORA.md)
  * 📋 Guía de QA y Pruebas de Campo: [`GUIA_QA_PRUEBAS.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/GUIA_QA_PRUEBAS.md)
* **Ruta del Backend Receptor**: `/home/tecnologia17/desarrollo/cross_Inventory/inventory-node`
* **Ruta del Centro de Gobierno Web**: `/home/tecnologia17/desarrollo/cross_Inventory/inventory-angular` (Módulo `Catálogos -> 📡 Telemetría y Geocerca` y `Inventario -> Ficha de Activo`)

---

## 🤖 2. Matriz de Compatibilidad Android (Android 11+ hasta Android 17)

El agente se compila en **Kotlin nativo** generando un único binario `.apk` compatible simultáneamente con las terminales POS operativas y los teléfonos de última generación:

| Parámetro | Valor Configurado | Cobertura / Propósito |
| :--- | :--- | :--- |
| **`minSdk`** | **API 29 / 30 (Android 10 / 11)** | Garantiza compatibilidad total con terminales POS (**Ciontek CS30**, **Topwise T6D**) y dispositivos corporativos con Android 11+. |
| **`targetSdk` / `compileSdk`** | **API 35 / 36+ (Android 15–17)** | Cumple las políticas modernas de seguridad, permisos granulares de ubicación y ejecución en segundo plano para pruebas en celulares con **Android 17**. |
| **Lenguaje & UI** | **Kotlin + Jetpack / Material** | Peso estimado del `.apk` **< 3.5 MB**, consumo mínimo de RAM y batería. |

### Reglas del Sistema Operativo Contempladas (Android 11 a 17)
1. **Permisos de Ubicación en Dos Pasos (API 30+)**:
   * En Android 11+, el sistema exige solicitar primero ubicación en primer plano (`ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION`) y luego conceder el permiso `"Permitir todo el tiempo"` (`ACCESS_BACKGROUND_LOCATION`) durante el enrolamiento inicial hecho por el técnico de TI.
2. **Restricciones de Arranque en Segundo Plano (Android 12 a 17)**:
   * A partir de Android 12+ (y reforzado en Android 14–17), un `BroadcastReceiver` que escucha `ACTION_BOOT_COMPLETED` no debe abrir actividades visuales ni bloquear el hilo principal; en su lugar, encola una tarea inmediata en **`WorkManager`** (`OneTimeWorkRequest` con restricción `NetworkType.CONNECTED`), método oficial de Android que funciona sin bloqueos desde Android 11 hasta Android 17.
3. **Exención de Optimización de Batería**:
   * Durante el enrolamiento de TI, la app solicita `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` para evitar que el fabricante duerma el demonio periódico en terminales POS.
4. **Tráfico HTTP Local para Pruebas (`usesCleartextTraffic`)**:
   * Configuración de `network_security_config.xml` permitiendo tráfico `HTTPS` en producción y `HTTP` hacia IPs de red local (`192.168.x.x` / `10.x.x.x`) para pruebas directas contra el entorno de desarrollo.

---

## 🔌 3. Contrato de Integración con el Backend (`inventory-node`)

El backend ya cuenta con el endpoint productivo y el middleware híbrido de autenticación en [`TelemetryRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts) y [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts).

### Endpoint de Latido (Heartbeat)
* **Método y Ruta**: `POST /api/telemetry/heartbeat`
* **Autenticación Máquina-a-Máquina (M2M)**:
  * Header: `X-Device-Api-Key: <DEVICE_TELEMETRY_API_KEY>` (en desarrollo `.env`: `flm-telemetry-secret-key-2026`; en producción usar secreto dedicado).
  * *Ventaja*: No requiere sesión humana en Keycloak para operar en segundo plano (`deviceOrKeycloakAuth`).
* **Precondición del Tipo de Activo**: `TipoActivo.admiteTelemetria` (o `admiteSoftware` como respaldo) debe estar activo; de lo contrario el backend responde **`400 Bad Request`**.

### Payload Procesado por el Backend (`TelemetryController.ts`)
Campos actualmente extraídos y evaluados por [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts#L93-L135) y [`RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts):
```json
{
  "placa": "1528-003000",
  "latitud": 4.1420,
  "longitud": -73.6266,
  "ipAddress": "192.168.1.55",
  "toleranceKm": 1.5,
  "isMock": false,
  "tamperingAlert": "PERMISOS_UBICACION_REVOCADOS",
  "precisionMetros": 14.5,
  "gpsProveedor": "fused",
  "bateriaNivel": 84,
  "bateriaCargando": true,
  "redTipo": "CELULAR"
}
```
> [!NOTE]
> * `tamperingAlert` es opcional y se envía cuando el usuario revoca permisos (`PERMISOS_UBICACION_REVOCADOS`), apaga el GPS (`GPS_DESACTIVADO`) o se detectan coordenadas simuladas (`MOCK_LOCATION_DETECTED`). En ese escenario, la app transmite las últimas coordenadas conocidas, su IP local y su estado de batería/red sin fallar silenciosamente.
> * Desde la **Fase 5.11** (migración `1783600000000-AddTelemetryDeviceDiagnostics.ts`), `TelemetryController.ts` y `RegisterDeviceHeartbeat.ts` sanitizan y persisten en PostgreSQL los atributos opcionales `precisionMetros`, `gpsProveedor`, `bateriaNivel`, `bateriaCargando` y `redTipo`, mostrándose como indicadores en `inventory-angular`.

### Respuesta del Servidor (`201 Created`)
`log.toJSON()` incluye los campos de evaluación geocercada (`id`, `activoId`, `placa`, `reportedCoords`, `reportedIp`, `expectedLocationId`, `expectedLocationName`, `detectedLocationId`, `detectedLocationName`, `distanceKm`, `status`, `alertSent`, `observaciones`, `reportedAt` y campos de resolución):
* Si `status === 'CONFORME'`, el backend ejecuta **auto-normalización (`AUTO_NORMALIZADA`)**: cierra automáticamente controversias previas que estuvieran abiertas para ese activo.
* Si `status === 'CONTROVERSIA_UBICACION'`, dispara alerta por correo + WhatsApp Wasapi respetando la ventana anti-spam (`cooldownHours`, salvo `forceAlert` o detección activa de sabotaje).

### Endpoint de Validación de Administración TI (✅ Operativo y Endurecido)
* **Método y Ruta**: `POST /api/telemetry/admin-auth`
* **Autenticación**: `X-Device-Api-Key` (`deviceOrKeycloakAuth`)
* **Rate Limiting Estricto (`adminAuthRateLimiter`)**: Máximo **`5` intentos cada `15` minutos** por IP (`trust proxy = 1`); al excederse responde **`429 Too Many Requests`** con `Retry-After` y `retryAfterSeconds`.
* **Almacenamiento Seguro**: `telemetry_settings.admin_password` se guarda y verifica mediante hash **`scrypt` + sal** en patrón *write-only* (nunca en texto plano).
* **Payload Enviado**:
  ```json
  {
    "placa": "1528-007885",
    "password": "FLM#Admin2029"
  }
  ```
* **Respuestas**: `200 OK` (`authorized: true`), `401 Unauthorized` (`authorized: false`), `400 Bad Request` o `429 Too Many Requests`.
* **Propósito**: Permite revocar o cambiar la clave técnica centralizadamente desde `Catálogos ➔ 📡 Telemetría y Geocerca` sin riesgo de secuestro local.
* **Jerarquía de Autenticación Híbrida**:
  * **Con Red / Online**: El dispositivo consulta el endpoint y valida contra el hash `scrypt` activo en PostgreSQL (`telemetry_settings.admin_password`), actualizado desde el portal web.
  * **Sin Red / Fuera de Línea**: Si el servidor está inalcanzable o el equipo no tiene cobertura celular, la app valida mediante hash SHA-256 + Salt en tiempo constante (`MessageDigest.isEqual`) contra la clave maestra de emergencia `FLM#Admin2026`.

### Endpoints Web de Gobierno y Resolución (`inventory-angular` + `inventory-node`)
* `GET /api/telemetry/overview` y `GET /api/telemetry/activos/:activoId` (límite de consulta optimizado a 200 registros).
* `PUT /api/telemetry/settings`: actualiza radio de geocerca (km), ventana anti-spam (`cooldownHours`), activación de alertas, tipos monitoreados y nueva clave de TI (*write-only*).
* `PATCH /api/telemetry/controversies/:id/resolve` (migración `1783500000000-AddTelemetryResolutionFields.ts`): cierre formal auditado con justificación obligatoria y soporte opcional para cerrar en lote todas las controversias abiertas del mismo activo.
* **Healthcheck público para monitoreo previo**: `GET /api/health` (sin autenticación ni rate-limit general, verifica `SELECT 1` en PostgreSQL).

### Cómo Procede `TelemetryController.ts` (Mapa Operativo Completo)
Cada petición HTTP entra por [`TelemetryRoutes.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/routes/TelemetryRoutes.ts) hacia [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts):

| Método en Controller | Ruta y Auth / Middleware | Caso de Uso y Flujo Interno | Respuestas HTTP |
| :--- | :--- | :--- | :--- |
| **`registerHeartbeat()`** (`#L93-L135`) | `POST /api/telemetry/heartbeat` (`deviceOrKeycloakAuth`) | Normaliza IP (`ipAddress` o `X-Forwarded-For`), convierte métricas numéricas/booleanas y delega en `RegisterDeviceHeartbeat`: verifica `TipoActivo.admiteTelemetria` (fallback `admiteSoftware`), evalúa geocerca Haversine + excepciones logísticas + anti-sabotaje, aplica compactación ADR-009 si es `CONFORME` consecutivo, auto-normaliza controversias previas y dispara `UnauthorizedLocationDetectedDomainEvent` (Correo + Wasapi) si corresponde. | `201` (`log.toJSON()`), `400` (placa inexistente, coords inválidas o tipo sin telemetría), `403` (Keycloak/API Key inválida). |
| **`verifyAdminAuth()`** (`#L398-L412`) | `POST /api/telemetry/admin-auth` (`adminAuthRateLimiter` + `deviceOrKeycloakAuth`) | Delega en `VerifyTelemetryAdminAuth` validando `password` contra el hash `scrypt` de `telemetry_settings.admin_password`. | `200` (`authorized: true`), `401` (`authorized: false`), `400` (payload inválido), `429` (`Retry-After`). |
| **`getOverview()`** (`#L147-L154`) | `GET /api/telemetry/overview` (`requireRoles`: `admin`, `coordinador`, `tecnico`, `consultor`, `auxiliar_inventario`) | Retorna `settings` (sin exponer `adminPassword`), último reporte por activo (`DISTINCT ON (activo_id)`) y controversias recientes (hasta 200). | `200`, `500`. |
| **`getActivoHistory()`** (`#L179-L187`) | `GET /api/telemetry/activos/:activoId` (`requireRoles(...)`) | Devuelve el historial cronológico descendente (`reportedAt DESC`) del activo para la Ficha de Activo en Angular. | `200` (`ActivoTelemetryLog[]`), `500`. |
| **`getSettings()` / `updateSettings()`** (`#L199-L241`) | `GET` (`requireRoles(...)`) / `PUT` (`requirePermission('catalogs:access')`) `/api/telemetry/settings` | Lee o actualiza `toleranceKm`, `cooldownHours`, `alertsEnabled`, preferencias WhatsApp y clave maestra TI (hash `scrypt` *write-only* si llega nueva clave no vacía). | `200`, `400`. |
| **`sendTestAlert()`** (`#L253-L325`) | `POST /api/telemetry/test-alert` (`requirePermission('catalogs:access')`) | Envía correo de prueba (`HttpApiEmailService` / SMTP) y, si `whatsappEnabled !== false`, despacha Wasapi a `testPhone` o a responsables activos cuyos cargos estén suscritos en `whatsappCargoIds`. | `200` (`{ success, uuid, whatsappSentCount }`), `400`, `500`. |
| **`resolveControversy()`** (`#L421-L451`) | `PATCH /api/telemetry/controversies/:id/resolve` (`requirePermission('catalogs:access')`) | Extrae el autor desde el JWT (`name` / `preferred_username` / `email`) y delega en `ResolveTelemetryControversy` (`resolutionStatus`, `resolutionType`, `resolutionNotes`, `applyToAllOpenForActivo`). | `200` (`{ resolvedLog, additionalClosedCount }`), `400`, `500`. |

### Ciclo de Vida y Manejo de Controversias GPS
* **Estados posibles (`TelemetryStatus`)**:
  1. `CONFORME`: distancia $\le$ `toleranceKm` y sin sabotaje (`!isTampered`).
  2. `EN_TRANSITO_AUTORIZADO`: fuera de radio, pero amparado por un movimiento activo (`PENDING` o `EN_TRANSIT`) o por estado `MANTENIMIENTO`.
  3. `SIN_COORDENADAS_SEDE`: la sede esperada del activo no tiene coordenadas configuradas o son inválidas.
  4. `CONTROVERSIA_UBICACION`: nace en estado `resolutionStatus = 'PENDIENTE'` cuando ocurre cualquiera de estas causas:
     - Desviación geográfica no autorizada (`distanceKm > toleranceKm` sin traslado ni mantenimiento).
     - Sabotaje activo (`PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`).
     - Coordenadas simuladas (`isMock: true` ➔ `MOCK_LOCATION_DETECTED`). *(Nota: en sabotaje/mock prevalece `CONTROVERSIA_UBICACION` incluso si las coordenadas coinciden con la sede).*
* **Formas de cierre de una controversia**:
  * **Automática (`AUTO_NORMALIZADA`)**: al recibir un latido `CONFORME`, `RegisterDeviceHeartbeat` invoca `resolveOpenControversiesByActivoId(...)` cerrando como `RESUELTA` todas las controversias `PENDIENTE` de ese activo.
  * **Manual auditada (`PATCH /api/telemetry/controversies/:id/resolve`)**: pasa a `RESUELTA` o `DESCARTADA`, exige justificación escrita (`>= 5` caracteres), registra `resolvedBy` + `resolvedAt`, soporta cierre en lote de alertas repetidas del mismo activo (`applyToAllOpenForActivo`) y admite tipificación (`TRASLADO_REGULARIZADO`, `COORDENADA_SEDE_AJUSTADA`, `FALSO_POSITIVO_GPS`, `SABOTAJE_ATENDIDO`, `MANTENIMIENTO_REGISTRADO`, `OTRO`).

---

## 🛡️ 4. Flujo Funcional y Parámetros de Diseño del Agente

1. **Enrolamiento Único Protegido por Contraseña Maestra de TI**:
   * Al instalar la aplicación por primera vez, el técnico de TI desbloquea la configuración con la **Credencial Maestra de TI** (`FLM#Admin2026`) cifrada con hash unidireccional SHA-256 + Salt y protegida contra ataques de fuerza bruta (bloqueo de 5 min al 3er fallo).
   * Ingresa:
     * **Placa del Activo** (ej. `1528-003000`).
     * **URL Base del Servidor** (ej. `http://192.168.1.X:3000` o `http://localhost:3000`).
     * **Device API Key** (`X-Device-Api-Key`).
     * **Intervalo de Latido Periódico**: estándar actual `DEFAULT_INTERVAL_MINUTES = 60` (configurable entre `15` min y `480` min / `8` horas).
   * Los datos se guardan localmente en el dispositivo y la interfaz muestra una pantalla camuflada de inicio de sesión corporativo (**`Servicios FLM`**).
2. **Tres Disparadores de Reporte**:
   * **Arranque del Dispositivo (`BOOT_COMPLETED`)**: Envío automático al encender el equipo apenas exista conexión a Internet.
   * **Ciclo Periódico (`WorkManager`)**: Envío silencioso cada $N$ horas mientras el equipo permanezca encendido.
   * **Botón Manual (`Sincronizar Latido Ahora`)**: Disponible dentro del panel técnico para pruebas de campo y verificación inmediata.
3. **Ubicación Híbrida y Tolerancia a Interiores**:
   * Prioriza GPS satelital de alta precisión y hace *fallback* automático a ubicación por red/Wi-Fi/antenas celulares (`FusedLocationProvider` / `LocationManager`) para funcionar dentro de taquillas techadas.
4. **Detección de Ubicación Simulada (*Anti-Mock GPS*)**:
   * Verifica en Android `Location.isFromMockProvider` / `Location.isMock()` para identificar intentos de suplantación de coordenadas.
5. **Detección Activa de Sabotaje (Anti-Tampering)**:
   * Si el operario revoca los permisos de ubicación o apaga el GPS en Ajustes de Android, la app aprovecha que los permisos de red (`INTERNET`) son permanentes y emite inmediatamente un latido de emergencia con `tamperingAlert: "PERMISOS_UBICACION_REVOCADOS"` o `"GPS_DESACTIVADO"` junto con la última posición conocida y la IP local.

---

## 📊 5. Bitácora de Evolución del Agente Móvil

| Fase | Fecha | Hito / Entregable | Estado |
| :---: | :---: | :--- | :---: |
| **Fase 0** | 06/Nov/2026 | Planeación, Arquitectura, Roles (`PLAN_ARQUITECTURA.md`, `AGENTS.md`, `BITACORA.md`) y conexión con `AGENTE_TELEMETRIA_MOVIL.md`. | ✅ Completado |
| **Fase 1** | 09/Nov/2026 | Estructura Base Android & Gradle (`minSdk 29`, `targetSdk 35`), `AndroidManifest.xml`, recursos corporativos y `network_security_config.xml`. | ✅ Completado |
| **Fase 2** | 09/Nov/2026 | Capa de Dominio puro, Casos de Uso, Almacenamiento Cifrado en Hardware (`SecureConfigRepository`) y validación de PIN de TI (`2026`). | ✅ Completado |
| **Fase 3** | 09/Nov/2026 | Proveedor de Ubicación Híbrido (`HybridLocationProvider` con fallback AOSP), Anti-Mock GPS, `HttpTelemetryGateway` y [`GUIA_QA_PRUEBAS.md`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/GUIA_QA_PRUEBAS.md). | ✅ Completado |
| **Fase 4** | 09/Nov/2026 | Demonio de Arranque en Frío `BootReceiver` (`BOOT_COMPLETED`, `LOCKED_BOOT_COMPLETED`) + `TelemetryWorker` (`WorkManager` con `NetworkType.CONNECTED` y backoff exponencial). | ✅ Completado |
| **Fase 5** | 10/Nov/2026 | Interfaz UI (`MainActivity`), diseño corporativo Flota La Macarena, modal de enrolamiento con PIN `2026`, gestión escalonada de permisos y compilación exitosa de `app-debug.apk`. | ✅ Completado |
| **Fase 5.1** | 10/Nov/2026 | Protocolo de Inspección Visual en Vivo vía `scrcpy` + túnel inverso `adb reverse` para iteración rápida de UI y pruebas sin consumo excesivo de RAM. | ✅ Documentado y Listo |
| **Fase 5.2** | 10/Nov/2026 | Camuflaje Anti-Tampering y Rediseño de UI: Cambio de identidad a `Servicios FLM`, login corporativo oscuro con microbús oficial, bloqueo a operarios y panel técnico oculto tras credencial de TI. | ✅ Implementado y Verificado |
| **Fase 5.3** | 10/Nov/2026 | Blindaje Criptográfico SHA-256 + Salt (`FLM#Admin2026`) y Rate Limiting (bloqueo 300s tras 3 fallos) en `ValidateAdminPinUseCase` con suite unitaria al 100%. | ✅ Implementado y Verificado |
| **Fase 5.4** | 12/Nov/2026 | Perfeccionamiento de Camuflaje: Unificación en Acceso 1 (`FLM#Admin2026`), microbús estático, respuesta realista de login (*"Usuario o contraseña incorrectos"*) y modal creíble de recuperación de credenciales hacia Mesa de Ayuda. | ✅ Implementado y Verificado |
| **Fase 5.5** | 12/Nov/2026 | Autenticación Administrativa Híbrida (Remota Backend + Offline Fallback): Integración con `POST /api/telemetry/admin-auth`, revocación centralizada en `inventory-node` y fallback local seguro SHA-256. | ✅ Implementado y Verificado |
| **Fase 5.6** | 12/Nov/2026 | Detección Activa de Sabotaje (Anti-Tampering): Detección proactiva de revocación de permisos (`ACCESS_FINE_LOCATION`) o apagado de GPS, emitiendo latido de emergencia con `tamperingAlert` y últimas coordenadas registradas sin fallar silenciosamente. | ✅ Implementado y Verificado |
| **Fase 5.7** | 17/Nov/2026 | Auditoría de Seguridad Integral & Hardening Fase 1: Comparación en tiempo constante (`MessageDigest.isEqual`), confinamiento de CA de usuario a `<debug-overrides>` en `network_security_config.xml`, y fail-safe de `SESSION_SECRET` en backend (`fa4bef8`). | ✅ Implementado y Verificado |
| **Fase 5.8** | 20–30/Nov/2026 | Evolución Backend/Web en `cross_Inventory`: hashing `scrypt` en `admin_password`, `adminAuthRateLimiter` (`429` tras 5 intentos/15m), regla `TipoActivo.admiteTelemetria`, migración `1783500000000` + `PATCH /controversies/:id/resolve` + auto-normalización `CONFORME` (`AUTO_NORMALIZADA`), `GET /api/health` y certificación QA/E2E (`QA-TEL-01..04`, `QA-SEC-06`, suites `13` y `16`). | ✅ Implementado y Certificado |
| **Fase 5.9** | 01/Dic/2026 | Manejo explícito de HTTP `429 Too Many Requests` en `inventory-telemetry-agent`: `AdminAuthResult.RateLimited`, extracción de `Retry-After` / `retryAfterSeconds` en `HttpTelemetryGateway`, bloqueo remoto sin fallback local en `ValidateAdminPinUseCase` y notificación clara en `MainActivity` con pruebas unitarias. | ✅ Implementado y Verificado |
| **Fase 5.10** | 01/Dic/2026 | Preparación de Build `release` (`svcoinv`): aislamiento de `network_security_config.xml` (`debug` vs `main`), `BuildConfig` con `https://inventario.flotalamacarena.com` + `REQUIRE_HTTPS=true`, soporte `secrets.properties`/`release-key.properties`, R8 (`app-release-unsigned.apk`, 3.6 MB) y corrección en `inventory-node/RoleMiddleware.ts` (`DEVICE_TELEMETRY_API_KEY \|\| TELEMETRY_API_KEY`). | ✅ Preparado (falta firma `.jks` y clave `svcoinv`) |
| **Fase 5.11** | 09/Dic/2026 | Telemetría de diagnóstico de hardware y red (E2E): `AndroidDeviceHealthProvider` en móvil + migración `1783600000000-AddTelemetryDeviceDiagnostics.ts` y sanitización en `inventory-node` + badges visuales en `inventory-angular` (`precisionMetros`, `gpsProveedor`, `bateriaNivel`, `bateriaCargando`, `redTipo`, `isMock`). | ✅ Implementado y Verificado |
| **Fase 5.12** | 09/Dic/2026 | Certificación de regresión física en vivo (`M2006C3MG` / `1528-003000`): `CONFORME` (`0.10 km`), métricas reales (`10.83–10.92 m`, `fused`, batería `51–53%` cargando, `CELULAR`) y cierre automático `CONTROVERSIA_UBICACION` ➔ `RESUELTA (AUTO_NORMALIZADA)`. | ✅ Certificado en Smartphone *(pendiente POS)* |
| **Fase 5.13** | 09/Dic/2026 | Normalización cruzada ADR-009: unificación de intervalo `60` min (`15..480`) en agente móvil (`55cabaa`) + compactación `refreshConformingSnapshot()` en `inventory-node` (`4bc7c58`, `test:security` 72/72). | ✅ Implementado y Certificado |
| **Fase 5.14** | 09/Dic/2026 | Reforma White-Label Multi-Marca (`flm` vs `generic`) & Pulido UI/UX: tokens semánticos en `src/main`, `productFlavors` en Gradle (`flm` `3.6 MB` con Adaptive Icon centrado `#1A3254`; `generic` `3.4 MB` sin marca FLM), botón `➔ INGRESAR` balanceado y toggle de contraseña (`25/25` tests por flavor). | ✅ Implementado y Verificado |
| **Fase 5.15** | 09/Dic/2026 | Implementación completa **Tokens Individuales (`dtv1.`) + Tickets Efímeros de Enrolamiento (ADR-010)** entre Android (`EnrollWithTicketUseCase`, `dialog_admin_config.xml`, `30/30` tests), Backend (`CreateTelemetryDeviceAuthTables1783700000000`, `telemetry:enroll`, anti-suplantación `403`, `deviceEnrollRateLimiter` 20/15m) y Web (`TelemetryFleetTableComponent`, `TelemetryEnrollModalComponent`, historial 5 filas + CSV en `/products`, `86/86` suite seguridad). | ✅ Implementado (Móvil + Backend + Web) |
| **Fase 5.17** | 10/Dic/2026 | **Desvinculación Sincronizada desde Móvil (ADR-011)**: Android (`UnenrollDeviceUseCase.kt`) envía `DISPOSITIVO_DESVINCULADO` + `POST /api/telemetry/devices/unenroll`; Backend (`inventory-node`) implementa endpoint `deviceOrKeycloakAuth` revocando token `dtv1.` (`REVOKED` / `device:<placa>`) y etiqueta `DISPOSITIVO DESVINCULADO MANUALMENTE` (`91/91` unitarias + `TEL-08` certificada `6/6`). | ✅ Implementado y Certificado |
| **Fase 5.18–5.19** | 10/Dic/2026 | **Nivelación Corporativa Móvil + Cierre Fail-Closed Backend/Web**: En Android (`40/40` tests), refactor `< 600` líneas, `DEFAULT_API_KEY = ""`, `SecureConfigRepository` en Keystore, anti-SSRF, JSON tipado y Autoridad Única Online. En `cross_Inventory`, `ALLOW_LEGACY_SHARED_TELEMETRY_KEY` cerrado por defecto (**Fail-Closed** `92/92`), pureza hexagonal (`IPasswordHasher`), `@swagger` completo, `SwaggerSessionService`, modularización `telemetria-tab` y vista QR simplificada. | ✅ Implementado y Verificado |

---

## 🎯 6. Certificación de Campo y Distribución del Instalador (`.apk`)

* **Prueba de Campo Inicial (10/Nov/2026)**:
  * Activo `1528-007885` evaluado en smartphone físico (Android 17), Bogotá (`4.70945, -74.06176`) vs sede esperada **ACACIAS** (`3.9866, -73.7645`) ➔ desviación `86.87 km`, `CONTROVERSIA_UBICACION` + alerta WhatsApp Wasapi (`UUID: 9a54d1b8-c001-4efc-b4ea-b5e2e815b89b`).
* **Certificación de Regresión Física en Vivo (09/Dic/2026)**:
  * Equipo Xiaomi `M2006C3MG` (`1528-003000`): reporte `CONFORME` (`0.10 km`), métricas reales (`10.83–10.92 m`, `fused`, batería `51–53%` cargando, `CELULAR`) y cierre automático `CONTROVERSIA_UBICACION` ➔ `RESUELTA (AUTO_NORMALIZADA)`.
* **Ubicación de Artefactos APK**:
  * APK legado de pruebas iniciales: [`/home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk) *(18 MB)*.
  * Builds `release` optimizados con R8 (`Fase 5.14`):
    * Flavor Flota La Macarena (`flm`): `app/build/outputs/apk/flm/release/app-flm-release-unsigned.apk` *(3.6 MB; pendiente firma `.jks` y clave `DEVICE_TELEMETRY_API_KEY` definitiva de `svcoinv`)*.
    * Flavor White-Label (`generic`): `app/build/outputs/apk/generic/release/app-generic-release-unsigned.apk` *(3.4 MB)*.

---

## 🚀 7. Checklist de Continuación al Retomar en `inventory-telemetry-agent`

Cuando abras el workspace `/home/tecnologia17/desarrollo/inventory-telemetry-agent`, los focos prioritarios recomendados son:

1. ~~**Manejo explícito de HTTP `429 Too Many Requests` (`adminAuthRateLimiter`)**~~ ✅ *(Completado en Fase 5.9 — 01/Dic/2026)*: `HttpTelemetryGateway` extrae `Retry-After`/`retryAfterSeconds`, `ValidateAdminPinUseCase` respeta el bloqueo remoto sin hacer *fallback* silencioso al hash local y `MainActivity` informa los minutos/segundos de espera al técnico.
2. **Preparación de Build `release` para Producción (`svcoinv`)** — *(Código listo en Fase 5.10 — 01/Dic/2026; pendiente firma `.jks` y clave final de `svcoinv`)*:
   - ✅ **Completado en código**: `release` usa `https://inventario.flotalamacarena.com`, valida `https://` obligatorio, aísla `cleartextTraffic` y `<debug-overrides>` en `src/debug`, genera `app-release-unsigned.apk` (3.6 MB con R8), y se corrigió `RoleMiddleware.ts` en `inventory-node` para leer `DEVICE_TELEMETRY_API_KEY` (antes solo leía `TELEMETRY_API_KEY`).
   - ⏳ **Pendiente operativo**: definir `release-key.properties` (keystore `.jks`) y `secrets.properties` con la clave `DEVICE_TELEMETRY_API_KEY` real de `svcoinv` para generar el `app-release.apk` firmado.
3. ~~**Evaluar telemetría de dispositivo adicional (opcional)**~~ ✅ *(Completado en Fase 5.11 — 09/Dic/2026)*: `inventory-telemetry-agent` captura y transmite `precisionMetros`, `gpsProveedor`, `bateriaNivel`, `bateriaCargando`, `redTipo` e `isMock`; `inventory-node` los valida y persiste (`1783600000000-AddTelemetryDeviceDiagnostics.ts`, requiere `pnpm run migration:run`) y `inventory-angular` los muestra en la ficha del activo y la bandeja de controversias.
4. **Regresión física en POS / Android 11–17** — ✅ **Certificado en Smartphone (09/Dic/2026)** / ⏳ **Pendiente en POS**:
   - ✅ Verificado en Xiaomi `M2006C3MG` (`1528-003000`): permisos de segundo plano + ahorro de batería `"Sin restricciones"`, latido `CONFORME` (`0.10 km`), métricas reales (`10.83–10.92 m`, `fused`, batería `51–53%` cargando, `CELULAR`) y auto-normalización `CONTROVERSIA_UBICACION` ➔ `RESUELTA (AUTO_NORMALIZADA)`.
   - ⏳ Repetir validación en POS **Ciontek CS30 / Topwise T6D** (Android 11+) en despliegue piloto.

---

## 🤝 8. Compactación de Latidos `CONFORME` (ADR-009) — ✅ Implementado (09/Dic/2026)

> [!NOTE]
> **Implementado y verificado en `inventory-node` (`test:security` 72/72)**: evita el crecimiento innecesario de `activo_telemetry_logs` sin perder la **fe de vida (*liveness*)** ni el historial de controversias o cambios de sede.

### Regla Implementada
* **Por qué el móvil NO debe silenciarse en sede**: en `inventory-telemetry-agent` se ajustó `DEFAULT_INTERVAL_MINUTES = 60` (`MIN = 15`, `MAX = 480`) para optimizar batería y datos manteniendo fe de vida activa, refrescando batería/red/IP y detectando reasignaciones de sede.
* **Compactación en `RegisterDeviceHeartbeat.ts` + `TypeORMActivoTelemetryRepository.ts`**:
  * Consulta `previousLog = await this.telemetryRepository.findLatestByActivoId(activo.id!)` una sola vez (compartida con el control anti-spam).
  * Ejecuta **`refreshConformingSnapshot()` (`UPDATE` explícito en PostgreSQL incluyendo `reported_at`, eludiendo el bloqueo de `@CreateDateColumn` en `save()`)** cuando se cumplen **todas** estas condiciones:
    1. `previousLog` existe y `previousLog.status === 'CONFORME'`.
    2. El latido actual es `CONFORME` y `!isTampered`.
    3. `(previousLog.expectedLocationId ?? null) === (expectedLocationId ?? null)` y `(previousLog.detectedLocationId ?? null) === (closestLocationId ?? null)`.
  * **Inserta fila histórica nueva (`INSERT`)** en cualquier otro caso: primer latido, transición de estado (`CONFORME` ⇄ `CONTROVERSIA_UBICACION`, `EN_TRANSITO_AUTORIZADO`, `SIN_COORDENADAS_SEDE`), cambio de sede esperada o detectada, o evento anti-sabotaje (`isTampered === true`).
* **Cobertura automatizada**: Bloque 14 de [`test_security_suite.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/test_security_suite.ts) certifica los 4 escenarios (`CONFORME` consecutivo ➔ `UPDATE`, `CONFORME -> CONTROVERSIA` ➔ `INSERT`, `CONTROVERSIA -> CONFORME` ➔ `INSERT` + `AUTO_NORMALIZADA`, cambio de `expectedLocationId` ➔ `INSERT`).

---

## 🔄 9. Controversias / Desincronizaciones Normalizadas y Acuerdos entre Ambos Agentes

Esta tabla consolida discrepancias detectadas durante la auditoría cruzada del **09/Dic/2026** para que tanto el agente de `cross_Inventory` como el de `inventory-telemetry-agent` trabajen sobre la misma fuente de verdad:

| Área / Punto | Controversia o Brecha Detectada | Resolución / Acuerdo Sincronizado |
| :--- | :--- | :--- |
| **Compactación `CONFORME` (ADR-009)** | Estaba documentada como requerimiento pendiente en `AGENTE_TELEMETRIA_MOVIL.md`, pero `RegisterDeviceHeartbeat.ts` seguía insertando una fila nueva en cada latido y `reportedAt` tenía `@CreateDateColumn`. | ✅ Implementado `refreshConformingSnapshot()` con `ormRepo.update(...)` explícito sobre `reportedAt` y métricas; verificado `72/72` en `test_security_suite.ts`. |
| **Comparación de sedes en compactación (`null` vs `undefined`)** | Un `previousLog` o sede sin ID podía venir `undefined` o `null` rompiendo `===` estricto. | ✅ Normalizado con `(a ?? null) === (b ?? null)` en `RegisterDeviceHeartbeat.ts`. |
| **Intervalo por defecto del agente** | Sección 4 hablaba de *"15 min o 8 horas"* mientras Sección 8 indicaba `60` min (`MIN 15 / MAX 480`). | ✅ Unificado a `DEFAULT_INTERVAL_MINUTES = 60` (rango `15–480` min) en ambas secciones. |
| **Estado de artefactos y certificación en Sección 6** | Solo mostraba la prueba del `10/Nov` (`18 MB`) sin reflejar el build R8 (`3.6 MB`) ni la certificación `M2006C3MG` del `09/Dic`. | ✅ Documentados ambos hitos y aclarado qué queda pendiente para firmar `app-release.apk`. |
| **Cambios locales pendientes en `inventory-telemetry-agent`** | Tras el commit `6dfd0da`, el repo móvil tenía 4 archivos modificados sin commitear (`BITACORA.md`, `DeviceConfig.kt`, `MainActivity.kt`, `dialog_admin_config.xml`) más `MANUAL_USUARIO.md` en `15` min. | ✅ Normalizado (`60` min), probado (`24/24` en `./gradlew test`) y subido en commit `55cabaa` hacia `work/main` y `origin/main` (junto con Fase `5.13` en `BITACORA.md`). |
| **Despliegue de migración `1783600000000` y firma `.apk`** | `AddTelemetryDeviceDiagnostics` debe ejecutarse en todo entorno nuevo/producción (`svcoinv`), y el APK release aún espera `.jks` + clave `svcoinv`. | ⏳ **Acción operativa**: en `svcoinv` correr `pnpm run build && pnpm run migration:run` al actualizar backend; en móvil firmar `app-release.apk` con keystore corporativo y validar en POS **Ciontek CS30 / Topwise T6D**. |
| **UX del Panel Móvil (`Fase 5.16` — 09/Dic/2026)** | Evitar exponer campo `API Key` en campo, ordenar flujo por estado, incluir lector QR offline y ocultar detalles del token. | ✅ Rediseño aplicado en Android (`31/31` tests en `flm`/`generic`): oculta `API Key`, colapsa `serverUrl`, muestra **`Ingreso de Ticket`** (`Vigencia: 10 min`) con botón **`Leer código QR`** (`zxing-android-embedded` offline) y caja **`Código ENR-...`**, muestra solo **`Credencial: Token activo`** y adapta **blanco limpio / modo oscuro**. Sin cambios requeridos en contrato `ADR-010`. |
| **Nivelación Corporativa Móvil (`Fase 5.18–5.19` — 10–11/Dic/2026)** | Auditoría estructural (`MainActivity.kt` `741` líneas, `DEFAULT_API_KEY` legado, fallback plano, anti-SSRF, `Map<String, Any>`) + autoridad única online y recuperación de token `dtv1.` revocado. | ✅ Completado en Android (`42/42` tests en `flm`/`generic`): `MainActivity.kt` (`251` líneas, **0** archivos `>= 600`), `DEFAULT_API_KEY = ""`, `SecureConfigRepository` Fail-Closed en Keystore, `ServerUrlValidator` anti-SSRF, JSON tipado sin `Any`, **Autoridad Única Online** (clave local en **Solo Lectura** sin red), y limpieza automática si `POST /admin-auth` devuelve `401` por token `dtv1.` revocado (`DeviceTokenRevoked`). |

---

## 🔐 10. Implementación Conjunta para `cross_Inventory`: Tokens Individuales por Dispositivo (`dtv1`) + Enrolamiento por Ticket Único (ADR-010) — ✅ COMPLETADO

> [!NOTE]
> **Estado (`09/Dic/2026`)**: Contrato implementado integralmente en Android (`inventory-telemetry-agent`, **Fase 5.15**, `30/30`), Backend (`inventory-node`, migración `1783700000000`, `TelemetryDeviceController.ts`, permiso granular `telemetry:enroll` habilitado por defecto en `super_admin`, `admin` y `tecnico`) y Portal Web (`inventory-angular`: tabla centralizada **Monitoreo y enrolamiento rápido** en `/catalogs` ➔ Telemetría, modal QR reusable con código `ENR-XXXX-XXXX` + temporizador 10:00, e historial compacto de 5 filas con descarga CSV en `/products`). `deviceOrKeycloakAuth` opera en modo estricto **Fail-Closed** aceptando únicamente tokens individuales `dtv1.` o Bearer JWT (el respaldo legado `DEVICE_TELEMETRY_API_KEY` queda desactivado por defecto salvo `ALLOW_LEGACY_SHARED_TELEMETRY_KEY=true`).

### 1. Objetivo de Seguridad
1. Ningún `.apk` distribuido debe llevar secretos globales embebidos en `secrets.properties` (`DEVICE_TELEMETRY_API_KEY=""`).
2. Cada dispositivo enrolado recibe un token único (`dtv1.<tokenId>.<secret>`) ligado en PostgreSQL a un único `activo_id` (`placa`).
3. Un token comprometido **no puede falsificar otra placa** (`403 Forbidden`) y puede **revocarse individualmente en 1 clic** desde la web sin afectar al resto de la flota.

### 2. Modelo de Datos en PostgreSQL (`inventory-node` — Nueva Migración TypeORM)
1. **`telemetry_device_tokens`**:
   * `id` (`uuid` PK)
   * `activo_id` (`uuid` FK ➔ `activos.id` ON DELETE CASCADE, indexado)
   * `placa` (`varchar(60)`)
   * `token_hash` (`varchar(128)` — SHA-256 hex del `<secret>`)
   * `token_prefix` (`varchar(24)` — ej. `dtv1.9f3a12bc`, seguro para mostrar en UI web y móvil)
   * `device_fingerprint` (`varchar(160)` nullable — enviado por Android, ej. `"Xiaomi M2006C3MG (Android 10)"`)
   * `status` (`varchar(20)` — `'ACTIVE'` | `'REVOKED'` | `'EXPIRED'`)
   * `issued_by` (`varchar(120)`)
   * `issued_at` (`timestamptz` DEFAULT `now()`)
   * `last_used_at` (`timestamptz` nullable)
   * `revoked_at` (`timestamptz` nullable)
   * `revoked_by` (`varchar(120)` nullable)
   * `revoke_reason` (`varchar(255)` nullable)
2. **`telemetry_enrollment_tickets`**:
   * `id` (`uuid` PK)
   * `activo_id` (`uuid` FK ➔ `activos.id` ON DELETE CASCADE)
   * `placa` (`varchar(64)`)
   * `code_hash` (`varchar(128)` — SHA-256 hex del código normalizado en mayúsculas sin espacios)
   * `code_prefix` (`varchar(24)` — prefijo para auditoría, ej. `ENR-8F3K`)
   * `expires_at` (`timestamptz` — **TTL 10 minutos**)
   * `used_at` (`timestamptz` nullable — garantiza **uso único estricto**)
   * `used_by_fingerprint` (`varchar(160)` nullable)
   * `created_by` (`varchar(150)`)
   * `created_at` (`timestamp` DEFAULT `now()`)

### 3. Formato Exacto del Token y Contrato de Endpoints (`inventory-node`)

#### Formato del Token:
`dtv1.<tokenId_sin_guiones_o_uuid>.<secreto_aleatorio_hex_48>`
* Al recibir `X-Device-Api-Key`:
  * Si empieza por **`dtv1.`**: separar en 3 partes `[ 'dtv1', tokenId, secret ]`, buscar por `tokenId` (PK O(1)), validar `status === 'ACTIVO'`, calcular `sha256(secret)` y comparar con `token_hash` usando **`crypto.timingSafeEqual()`**. Actualizar `last_used_at` y adjuntar al request `(req as any).authenticatedDevice = { tokenId, activoId, placa, tokenPrefix }`.
  * Si NO empieza por `dtv1.`: rechazado por defecto (**Fail-Closed `401`**); solo admite respaldo con `DEVICE_TELEMETRY_API_KEY` si se configura explícitamente `ALLOW_LEGACY_SHARED_TELEMETRY_KEY=true`.
* **Blindaje anti-suplantación en `TelemetryController.registerHeartbeat()`**:
  * Si existe `req.authenticatedDevice`, verificar estrictamente que `req.body.placa.trim().toUpperCase() === req.authenticatedDevice.placa`. Si no coincide, rechazar con **`403 Forbidden`** (`"Token no autorizado para reportar la placa solicitada."`).

#### Endpoints Requeridos (Implementados en `TelemetryDeviceController.ts`):
1. **`POST /api/telemetry/devices/:activoId/enrollment-ticket`** *(RBAC Web: `requirePermission('telemetry:enroll')`, por defecto `super_admin`, `admin`, `tecnico`)*
   * Verifica que el activo exista y su `TipoActivo` admita telemetría (`admiteTelemetria` o `admiteSoftware`).
   * Invalida tickets no consumidos previos del mismo `activoId` (opcional/recomendado) y crea uno nuevo con código aleatorio legible (ej. `ENR-XXXX-XXXX`, donde `X` es alfanumérico sin caracteres confusos) y `expires_at = NOW() + 10 min`.
   * **Respuesta `201 Created`**:
     ```json
     {
       "ticketId": "uuid",
       "placa": "1528-003000",
       "enrollmentCode": "ENR-8F3K-92PX",
       "expiresAt": "2026-12-09T17:15:00.000Z",
       "qrPayload": "{\"v\":1,\"serverUrl\":\"https://inventario.flotalamacarena.com\",\"placa\":\"1528-003000\",\"enrollmentCode\":\"ENR-8F3K-92PX\"}"
     }
     ```
2. **`POST /api/telemetry/devices/enroll`** *(Público controlado con `deviceEnrollRateLimiter` 20/15m configurable, SIN `deviceOrKeycloakAuth`)*
   * **Request enviado por la app Android (`HttpTelemetryGateway.redeemEnrollmentTicket`)**:
     ```json
     {
       "placa": "1528-003000",
       "enrollmentCode": "ENR-8F3K-92PX",
       "deviceFingerprint": "Xiaomi M2006C3MG (Android 10)"
     }
     ```
   * **Validación atómica en transacción**:
     1. Buscar ticket vigente para esa `placa` con `consumed_at IS NULL AND expires_at > NOW()` y comparar `sha256(enrollmentCode.trim().toUpperCase())` con `timingSafeEqual()`.
     2. Si no existe o expiró / ya fue usado ➔ **`410 Gone`** o **`401 Unauthorized`** con `{ "message": "Ticket de enrolamiento inválido, expirado o ya utilizado." }`.
     3. Marcar `consumed_at = NOW()`.
     4. Revocar cualquier `telemetry_device_tokens` `ACTIVO` previo del mismo `activo_id` (`revoked_reason = 'ROTACION_ENROLAMIENTO'`).
     5. Emitir nuevo `telemetry_device_tokens` (`dtv1.<id>.<secret>`).
   * **Respuesta esperada por Android (`201 Created`)**:
     ```json
     {
       "placa": "1528-003000",
       "deviceToken": "dtv1.<tokenId>.<secretHex>",
       "tokenPrefix": "dtv1.<tokenId_8chars>",
       "issuedAt": "2026-12-09T17:05:12.000Z"
     }
     ```
3. **`GET /api/telemetry/devices/:activoId/tokens`** *(RBAC Web)*: lista estado de tokens emitidos (solo `tokenPrefix`, `status`, `deviceFingerprint`, `issuedAt`, `lastUsedAt`, `revokedAt`; **nunca** `tokenHash`).
4. **`POST /api/telemetry/devices/tokens/:tokenId/revoke`** *(RBAC Web)*: revoca en 1 clic (`status = 'REVOCADO'`, `revoked_at = NOW()`). En el próximo latido de ese teléfono, `inventory-node` responderá **`401 Unauthorized`** y la app Android detendrá reintentos mostrando *"Token inválido/revocado"*.

### 4. Requerimientos UI en `inventory-angular`
1. En la **Ficha del Activo** (para equipos con `admiteTelemetria`) y/o en **`telemetria-tab`**:
   * Botón **"🔐 Enrolar / Rotar Dispositivo"** que llame a `POST /api/telemetry/devices/:activoId/enrollment-ticket` y abra un modal mostrando:
     * **Código QR** (usando `qrPayload`, con librería `qrcode`, sin exponer botón de copiar payload JSON crudo).
     * **Código corto en grande** (`ENR-8F3K-92PX`) + botón copiar + contador regresivo de vigencia (`10:00`).
   * Badge del **token activo del dispositivo** (`dtv1.9f3a...`, `Último uso`, `Dispositivo`) con botón rojo **"Revocar Token"** con confirmación.

### 5. Pruebas Requeridas en `inventory-node` (`test_security_suite.ts`)
1. Emisión de ticket + canje exitoso devuelve `dtv1.` y marca `consumed_at`.
2. Reuso del mismo ticket falla estrictamente (Single-Use).
3. Ticket expirado (`expires_at < now`) es rechazado.
4. Token `dtv1.` autenticado para placa `A` es rechazado con `403` si intenta enviar heartbeat para placa `B` (anti-suplantación).
5. Token revocado es rechazado con `401 Unauthorized`.

---

## 🔔 11. Requerimiento Conjunto `ADR-011`: Desvinculación Sincronizada y Notificación desde el Móvil (`POST /api/telemetry/devices/unenroll`) — ✅ IMPLEMENTADO

> [!NOTE]
> **Estado (`10/Dic/2026`)**: Implementado en `inventory-node` (`TelemetryRoutes.ts`, `TelemetryDeviceController.ts#unenrollDevice`, `RegisterDeviceHeartbeat.ts` y Bloque 17 de `test_security_suite.ts` con **91/91** pruebas unitarias pasando). Android (`UnenrollDeviceUseCase.kt`, Fase 5.17) ya dispara el flujo completo.

### Flujo Ya Implementado en el Agente Móvil (**Fase 5.17**)
Antes de limpiar su configuración local (`configRepo.clearConfig()`), `UnenrollDeviceUseCase.kt` ejecuta dos acciones en orden usando todavía su token `dtv1.` vigente:
1. **Latido de Auditoría y Notificación**: envía `POST /api/telemetry/heartbeat` con `tamperingAlert: "DISPOSITIVO_DESVINCULADO"`, coordenadas actuales/cacheadas, IP y estado de batería/red. *(Esto ya registra el evento en `activo_telemetry_logs` y dispara la notificación de Correo/WhatsApp vía `SendUnauthorizedLocationAlertHandler`)*.
2. **Revocación Remota del Token**: invoca **`POST /api/telemetry/devices/unenroll`** con header `X-Device-Api-Key: dtv1.<id>.<secret>` y body:
   ```json
   {
     "reason": "DESVINCULADO_DESDE_MOVIL"
   }
   ```
3. *(Sincronización inversa)*: si en sentido contrario el token fue revocado desde la web (`status = 'REVOKED'`) y un latido recibe `HTTP 401`, `SendHeartbeatUseCase.kt` limpia automáticamente el enrolamiento local para que la pantalla móvil muestre **`PENDIENTE DE VINCULACIÓN`**.

### Implementado en `inventory-node`
1. **Endpoint en `TelemetryRoutes.ts` + `TelemetryDeviceController.ts`**:
   * `POST /api/telemetry/devices/unenroll` protegido con **`deviceOrKeycloakAuth`** (SIN exigir sesión web Keycloak).
   * Verifica `req.authenticatedDevice?.tokenId` (si llega sin token individual `dtv1.`, responde `400`) y revoca ese token en `telemetry_device_tokens`: `status = 'REVOKED'`, `revoked_at = NOW()`, `revoked_by = 'device:<placa>'`, `revoke_reason = req.body?.reason || 'DESVINCULADO_DESDE_MOVIL'`.
   * Responde **`200 OK`** con `{ "message": "Dispositivo desvinculado y token revocado.", "placa": "...", "tokenPrefix": "dtv1..." }`.
2. **Etiqueta amigable en `RegisterDeviceHeartbeat.ts`**:
   * Caso explícito `DISPOSITIVO_DESVINCULADO` ➔ `motivoLabel = 'DISPOSITIVO DESVINCULADO MANUALMENTE'`.



