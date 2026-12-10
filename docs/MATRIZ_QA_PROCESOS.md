# 🧪 Matriz Viva de Procesos de Negocio y Cobertura QA

**Sistema**: Cross Inventory — Flota La Macarena S.A.  
**Estándar de Referencia**: [ARQUITECTURA_Y_LINEAMIENTOS.md (Sección 7)](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/ARQUITECTURA_Y_LINEAMIENTOS.md#L161)  
**Tablero Táctico de Fallas**: [CONTROL_FALLAS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/CONTROL_FALLAS.md)

> [!IMPORTANT]
> **Regla de Oro para Desarrolladores y Agentes de IA**:  
> Todo flujo funcional o regla de negocio nueva debe registrarse en esta matriz al terminar su desarrollo. Ningún pase a producción final debe autorizarse si existen procesos de criticidad **🔴 Alta** sin verificación certificada (*Quality Gate*).

---

## 📊 Convenciones de Estado

* **Unitaria (`Backend / Frontend`)**:
  * `✅ Cubierta`: Validada mediante prueba unitaria automatizada (`npm run test:security` / `test:acid` / Vitest).
  * `⏳ Pendiente`: Regla compleja pendiente de prueba unitaria aislada.
  * `➖ N/A`: Lógica meramente de presentación o CRUD simple.
* **E2E Playwright (`<proyecto>-e2e`)**:
  * `✅ Automatizada`: Cubierta por un archivo `.spec.ts` en Playwright.
  * `⏳ Pendiente`: Candidata prioritaria para automatización antes de entrega al cliente.
* **Estado Final QA**:
  * `✅ Certificado`: Verificado automatizada y/o manualmente sin novedades.
  * `🔍 Por Auditar QA`: Listo en desarrollo, pendiente de revisión formal en etapa QA.

---

## 📋 1. Autenticación, Seguridad y Control de Acceso (RBAC)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-SEC-01** | Inicio de sesión corporativo SSO Keycloak e inyección JWT detrás de Nginx | 🔴 Alta | Todos | ➖ N/A | ✅ `global_audit_sweep.spec.ts` | ✅ Certificado |
| **QA-SEC-02** | Protección de rutas UI por Guards (`adminGuard` -> `catalogs:access` / `super_admin`, `simCardGuard`, `maintenanceGuard`) | 🔴 Alta | Todos (6 Perfiles) | ✅ `test_security_suite.ts` | ✅ `16_seguridad_rbac_multiroles_y_limites.spec.ts` (`QA-SEC-02`) | ✅ Certificado |
| **QA-SEC-03** | Bloqueo RBAC dinámico (`requirePermission`) y Swagger `/api/docs` 1-clic (`ticket` single-use + cookie `HttpOnly` HMAC + solo lectura en prod) | 🔴 Alta | `super_admin` vs otros | ✅ `test_security_suite.ts` | ✅ `16_seguridad_rbac_multiroles_y_limites.spec.ts` (`QA-SEC-03`) | ✅ Certificado |
| **QA-SEC-04** | Hashing `scrypt` + patrón *Write-Only* en clave maestra de telemetría | 🔴 Alta | `super_admin`, Agente M2M | ✅ `test_security_suite.ts` | ➖ N/A | ✅ Certificado |
| **QA-SEC-05** | Carga segura de archivos: máx. 10 MB, lista blanca, *Magic Bytes* y anti-Path Traversal | 🔴 Alta | Operativos | ✅ `test_security_suite.ts` | ✅ `09` + `16_seguridad_rbac_multiroles_y_limites.spec.ts` (`QA-SEC-05`) | ✅ Certificado |
| **QA-SEC-06** | Rate Limiting (auth telemetría `5/15m` solo fallos acumulados `skipSuccessfulRequests`, enrolamiento M2M `20/15m` tras NAT y Magic Links configurable) | 🟡 Media | Público / M2M | ✅ `test_security_suite.ts` | ✅ `16_seguridad_rbac_multiroles_y_limites.spec.ts` (`QA-SEC-06`) | ✅ Certificado |
| **QA-SEC-07** | Matriz Dinámica de 6 Roles y Permisos (`/catalogs` ➔ Roles y Permisos, `PUT /api/role-permissions/:role`, inmutabilidad `super_admin`) | 🔴 Alta | `super_admin` | ✅ `test_security_suite.ts` | ✅ `15_rbac_matriz_maker_checker_y_movimientos_ux.spec.ts` (`RBAC-MAT-01`) | ✅ Certificado |

---

## 💻 2. Inventario y Activos Tecnológicos (`/products`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-ACT-01** | Alta de activo con placa única (`0000-000000`) y cascada homologada Tipo ➔ Marca ➔ Modelo | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-01`) | ✅ Certificado |
| **QA-ACT-02** | Validación estricta Sede ↔ Área habilitada y Custodio vinculado a la sede | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-01`) | ✅ Certificado |
| **QA-ACT-03** | Bloqueo de edición (estado/sede/custodio) mientras exista traslado `PENDING`/`EN_TRANSIT` | 🔴 Alta | Todos con edición | ➖ N/A | ✅ `10_movimientos_reglas_negativas_y_rbac.spec.ts` (`MOV-NEG-01`) | ✅ Certificado |
| **QA-ACT-04** | Bloqueo de `BAJA` de activo si tiene SIM Cards asignadas | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-04`) | ✅ Certificado |
| **QA-ACT-05** | Auditoría forense contable (`activo_document_history`): justificación obligatoria ante cambio de factura o precio | 🔴 Alta | `admin` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-02`) | ✅ Certificado |
| **QA-ACT-06** | Gestión de software instalado en activos con `admiteSoftware`, validación backend y bloqueo si existen instalaciones activas al desactivar `admiteSoftware` | 🟡 Media | `admin`, `TECNICO` | ✅ `test_security_suite.ts` | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-03`) | ✅ Certificado |
| **QA-ACT-07** | Descontinuación segura de `TipoActivo` (`INACTIVO`): bloquea altas nuevas en backend manteniendo nombre legible en inventario/reportes/edición | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ✅ `test_security_suite.ts` | ✅ `03_integridad_inactivacion.spec.ts` (`ACT-03`) | ✅ Certificado |

---

## 📱 3. Tarjetas SIM (`/sim-cards`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-SIM-01** | Creación de SIM Card con validación `ICCID` y asignación inicial obligatoria a bodega de sede | 🟡 Media | `admin`, `AUXILIAR` | ✅ `test_security_suite.ts` | ✅ `04_sim_cards_flujo_completo.spec.ts` (`SIM-01`) | ✅ Certificado |
| **QA-SIM-02** | Bloqueo de inactivación/`BAJA` si la SIM Card está `ASIGNADA` a un dispositivo y blindaje CRUD en tránsito | 🔴 Alta | `admin`, `AUXILIAR` | ✅ `test_security_suite.ts` | ✅ `03` + `04_sim_cards_flujo_completo.spec.ts` (`SIM-03`) | ✅ Certificado |
| **QA-SIM-03** | Elegibilidad de dispositivos por `TipoActivo.admiteSim` (máx. 2 SIMs, misma sede) y modelo Partícula-Molécula | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ✅ `test_security_suite.ts` | ✅ `07_movimientos_simcards_ind_y_grupales.spec.ts` | ✅ Certificado |
| **QA-SIM-04** | Transición automática de SIMs a `POR_REPOSICION` ante `HURTO_PERDIDA` y cierre a `BODEGA` (nuevo ICCID) o `BAJA` | 🔴 Alta | `admin`, `AUXILIAR` | ✅ `test_security_suite.ts` | ✅ `04` (`SIM-02`) + `05` (`MOV-AI-09`) | ✅ Certificado |

---

## 🚚 4. Logística, Traslados y Actas Oficiales (`/movements`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-MOV-01** | Flujo completo: Registrar (`PENDING` con Comodato) ➔ Despachar (`EN_TRANSIT` con Guía + correo/WhatsApp) ➔ Recibir (`RECEIVED` con Acta) | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ✅ `05_movimientos_activos_individuales.spec.ts` + `06_movimientos_activos_grupales.spec.ts` | ✅ Certificado |
| **QA-MOV-02** | Operaciones locales de SIM (`SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO`, `SIM_RETIRO_TOTAL`) y `SIM_TRASLADO` grupal sin mover sede indebidamente | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `04` + `07_movimientos_simcards_ind_y_grupales.spec.ts` | ✅ Certificado |
| **QA-MOV-03** | Restricciones de SIM en estado `MANTENIMIENTO` (solo retiro o traslado técnico) | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `04` + `07_movimientos_simcards_ind_y_grupales.spec.ts` | ✅ Certificado |
| **QA-MOV-04** | Rechazo físico de traslado: atomicidad ACID (`UnitOfWork`), movimiento retorno automático y apertura automática de mantenimiento | 🔴 Alta | `admin`, `AUXILIAR`, Receptor | ✅ `test_acid.ts` | ✅ `08_movimientos_excepciones_rechazos_anulacion.spec.ts` | ✅ Certificado |
| **QA-MOV-05** | Recepción/Rechazo público vía *Magic Link* sin Keycloak y caducidad estricta a 7 días (168h) | 🔴 Alta | Público (Token) | ✅ `test_security_suite.ts` | ✅ `09_movimientos_magic_link_y_documentos.spec.ts` | ✅ Certificado |
| **QA-MOV-06** | Generación e impresión aislada (`iframe`) de formatos oficiales (`GF-FO-29`, `DP-PR-01`, `MEMORANDOS`, `COM-CS30`, incluyendo listado SIMs) | 🟡 Media | Todos con acceso a Movimientos | ➖ N/A | ✅ `04` + `09_movimientos_magic_link_y_documentos.spec.ts` | ✅ Certificado |
| **QA-MOV-07** | Flujo *Maker-Checker* `HURTO_PERDIDA` (Paso 1 no-admin -> `PENDING`; Paso 2 `admin`/`super_admin` -> `BAJA` + SIM `POR_REPOSICION`) y restricción `BAJA_ACTIVO` | 🔴 Alta | `super_admin`, `admin`, `coordinador`, `tecnico`, `auxiliar_inventario` | ✅ `test_security_suite.ts` | ✅ `05` (`MOV-AI-09`) + `15` (`MOV-HURTO-01`) | ✅ Certificado |
| **QA-MOV-08** | UX de Envíos (`/movements`): Formulario colapsable, Tabla compacta vs. Tarjetas, filtros facetados, pills de placas y paginación | 🟡 Media | Operativos + `consultor` | ➖ N/A | ✅ `15` (`MOV-UX-01`) + regresión `05`–`10` | ✅ Certificado |

---

## 🔧 5. Mantenimiento Técnico (`/maintenance`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-MNT-01** | Ciclo de ficha técnica (`PENDIENTE_DIAGNOSTICO` ➔ `EN_PROCESO` ➔ Escalación Proveedor ➔ `CERRADO` liberando equipo o cierre `IRREPARABLE`) | 🔴 Alta | `admin`, `TECNICO` | ➖ N/A | ✅ `02_mantenimiento_flujo_completo.spec.ts` (`MNT-01`, `MNT-04`) | ✅ Certificado |
| **QA-MNT-02** | Bloqueo de salida manual de estado `MANTENIMIENTO` desde Activos mientras haya ficha abierta | 🔴 Alta | `admin`, `TECNICO` | ➖ N/A | ✅ `02_mantenimiento_flujo_completo.spec.ts` (`MNT-03`) | ✅ Certificado |
| **QA-MNT-03** | Alerta presupuestal preventiva del 40% respecto al precio de compra | 🟡 Media | `admin`, `TECNICO` | ➖ N/A | ✅ `02_mantenimiento_flujo_completo.spec.ts` (`MNT-02`) | ✅ Certificado |

---

## 📡 6. Telemetría GPS, Geocercas y Anti-Sabotaje

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-TEL-01** | Evaluación Haversine de latido normal, tránsito autorizado y controversia fuera de sede | 🔴 Alta | Agente M2M / `admin` | ✅ `test_security_suite.ts` | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-01`, `TEL-02`) | ✅ Certificado |
| **QA-TEL-02** | Detección prioritaria Anti-Sabotaje (`PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`, `isMock`) y adaptación de plantilla Wasapi | 🔴 Alta | Agente M2M / `admin` | ✅ `test_security_suite.ts` | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-03`) | ✅ Certificado |
| **QA-TEL-03** | Calibración de geocerca, cargos WhatsApp y lectura de resumen en Catálogos | 🟡 Media | `super_admin` | ➖ N/A | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-04`) | ✅ Certificado |
| **QA-TEL-04** | Bandeja de Controversias GPS paginada (`Pendientes` / `Resueltas`), cierre con justificación (`PATCH /resolve`), acceso a Traslado y auto-normalización al recibir latido `CONFORME` | 🔴 Alta | `super_admin` | ✅ `test_security_suite.ts` | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-05`) | ✅ Certificado |
| **QA-TEL-05** | Enrolamiento QR/código único (`ENR-...`, TTL 10m), tokens M2M individuales `dtv1.`, anti-suplantación `403`, revocación `401`, RBAC `telemetry:enroll` y tabla centralizada de flota | 🔴 Alta | `super_admin`, `admin`, `tecnico` | ✅ `test_security_suite.ts` | ✅ `13` (`TEL-07`) + `16` (`RBAC-TEL-01`) | ✅ Certificado |
| **QA-TEL-06** | Historial compacto de telemetría por activo (vista ~5 filas con scroll hasta 200 registros) y exportación auditada CSV UTF-8 en `/products` | 🟡 Media | Todos con `/products` | ➖ N/A | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-06`) | ✅ Certificado |
| **QA-TEL-07** | Compactación de latidos `CONFORME` consecutivos (ADR-009) y render visual de controversia `RESUELTA`/`DESCARTADA` en `/products` | 🟡 Media | Agente M2M / Todos | ✅ `test_security_suite.ts` | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-06`) | ✅ Certificado |
| **QA-TEL-08** | Desvinculación sincronizada desde el móvil (ADR-011: `DISPOSITIVO_DESVINCULADO` + `POST /api/telemetry/devices/unenroll` revocando token `dtv1.`) | 🔴 Alta | Agente M2M / `super_admin` | ✅ `test_security_suite.ts` | ✅ `13_telemetria_gps_y_antisabotaje.spec.ts` (`TEL-08`) | ✅ Certificado |

---

## 📈 7. Dashboard, Sedes, Responsables, Catálogos y Reportes

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-REP-01** | Barrido de navegación global (9 módulos) sin errores de consola JS ni HTTP ≥ 400 (`global_audit_sweep`) | 🔴 Alta | Todos | ➖ N/A | ✅ `global_audit_sweep.spec.ts` | ✅ Certificado |
| **QA-REP-02** | Filtros reactivos en Dashboard + acordeones y exportación CSV (BOM UTF-8) en Reportes | 🟡 Media | Todos | ➖ N/A | ✅ `14_dashboard_y_reportes_csv.spec.ts` (`REP-01`..`REP-03`) | ✅ Certificado |
| **QA-CAT-01** | Normalización Title Case, cascada de modelos, cargos y matriz de notificaciones por evento | 🟡 Media | `admin` | ➖ N/A | ✅ `12_catalogos_y_notificaciones.spec.ts` (`CAT-01`..`CAT-03`) | ✅ Certificado |
| **QA-LOC-01** | Creación/edición de Sedes con coordenadas GPS, áreas, degradación controlada de geocodificación y bloqueo `INACTIVO` | 🔴 Alta | `admin`, `coordinador` | ➖ N/A | ✅ `11_ubicaciones_y_responsables.spec.ts` (`LOC-01`, `LOC-02`) | ✅ Certificado |
| **QA-RESP-01** | Alta de Responsables, regla `CONTRATISTA` obligatoria y bloqueo de inactivación con activos/sedes | 🔴 Alta | `admin`, `coordinador` | ➖ N/A | ✅ `11_ubicaciones_y_responsables.spec.ts` (`RESP-01`, `RESP-02`) | ✅ Certificado |
