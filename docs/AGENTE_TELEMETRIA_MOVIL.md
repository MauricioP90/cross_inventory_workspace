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
Campos actualmente extraídos y evaluados por [`TelemetryController.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/infrastructure/http/controllers/TelemetryController.ts#L78-L98) y [`RegisterDeviceHeartbeat.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/application/use-cases/telemetry/RegisterDeviceHeartbeat.ts):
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

---

## 🛡️ 4. Flujo Funcional y Parámetros de Diseño del Agente

1. **Enrolamiento Único Protegido por Contraseña Maestra de TI**:
   * Al instalar la aplicación por primera vez, el técnico de TI desbloquea la configuración con la **Credencial Maestra de TI** (`FLM#Admin2026`) cifrada con hash unidireccional SHA-256 + Salt y protegida contra ataques de fuerza bruta (bloqueo de 5 min al 3er fallo).
   * Ingresa:
     * **Placa del Activo** (ej. `1528-003000`).
     * **URL Base del Servidor** (ej. `http://192.168.1.X:3000` o `http://localhost:3000`).
     * **Device API Key** (`X-Device-Api-Key`).
     * **Intervalo de Latido Periódico** (ej. cada `15` minutos o `8` horas).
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

---

## 🎯 6. Certificación de Campo y Distribución del Instalador (`.apk`)

* **Prueba de Campo Real (10/Nov/2026)**:
  * Activo `1528-007885` evaluado en smartphone físico (Android 17).
  * Coordenadas GPS reales: Bogotá (`4.70945, -74.06176`).
  * Sede autorizada en BD: **ACACIAS** (`3.9866, -73.7645`).
  * Desviación detectada: **86.87 km**.
  * Estado registrado: `CONTROVERSIA_UBICACION`. Notificación WhatsApp Wasapi disparada con éxito (`UUID: 9a54d1b8-c001-4efc-b4ea-b5e2e815b89b`).
* **Ubicación de Descarga**:
  * APK compilado en PC: [`/home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk`](file:///home/tecnologia17/desarrollo/inventory-telemetry-agent/ServiciosFLM.apk) *(18 MB)*.
  * APK en celular: `/sdcard/Download/ServiciosFLM.apk`.

---

## 🚀 7. Checklist de Continuación al Retomar en `inventory-telemetry-agent`

Cuando abras el workspace `/home/tecnologia17/desarrollo/inventory-telemetry-agent`, los focos prioritarios recomendados son:

1. ~~**Manejo explícito de HTTP `429 Too Many Requests` (`adminAuthRateLimiter`)**~~ ✅ *(Completado en Fase 5.9 — 01/Dic/2026)*: `HttpTelemetryGateway` extrae `Retry-After`/`retryAfterSeconds`, `ValidateAdminPinUseCase` respeta el bloqueo remoto sin hacer *fallback* silencioso al hash local y `MainActivity` informa los minutos/segundos de espera al técnico.
2. **Preparación de Build `release` para Producción (`svcoinv`)** — *(Código listo en Fase 5.10 — 01/Dic/2026; pendiente firma `.jks` y clave final de `svcoinv`)*:
   - ✅ **Completado en código**: `release` usa `https://inventario.flotalamacarena.com`, valida `https://` obligatorio, aísla `cleartextTraffic` y `<debug-overrides>` en `src/debug`, genera `app-release-unsigned.apk` (3.6 MB con R8), y se corrigió `RoleMiddleware.ts` en `inventory-node` para leer `DEVICE_TELEMETRY_API_KEY` (antes solo leía `TELEMETRY_API_KEY`).
   - ⏳ **Pendiente operativo**: definir `release-key.properties` (keystore `.jks`) y `secrets.properties` con la clave `DEVICE_TELEMETRY_API_KEY` real de `svcoinv` para generar el `app-release.apk` firmado.
3. ~~**Evaluar telemetría de dispositivo adicional (opcional)**~~ ✅ *(Completado en Fase 5.11 — 09/Dic/2026)*: `inventory-telemetry-agent` captura y transmite `precisionMetros`, `gpsProveedor`, `bateriaNivel`, `bateriaCargando`, `redTipo` e `isMock`; `inventory-node` los valida y persiste (`1783600000000-AddTelemetryDeviceDiagnostics.ts`, requiere `pnpm run migration:run`) y `inventory-angular` los muestra en la ficha del activo y la bandeja de controversias.
4. **Regresión física en POS / Android 11–17**: probar latido `CONFORME` post-controversia para verificar la auto-normalización (`AUTO_NORMALIZADA`) de extremo a extremo.

