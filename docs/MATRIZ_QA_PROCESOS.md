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
| **QA-SEC-02** | Protección de rutas UI por Guards (`adminGuard`, `simCardGuard`, `maintenanceGuard`) | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR`, `CONSULTOR` | ➖ N/A | ⏳ Pendiente multi-rol | 🔍 Por Auditar QA |
| **QA-SEC-03** | Bloqueo RBAC en endpoints REST y Swagger `/api-docs` exclusivo `admin` | 🔴 Alta | `admin` vs otros | ➖ N/A | ⏳ Pendiente API audit | 🔍 Por Auditar QA |
| **QA-SEC-04** | Hashing `scrypt` + patrón *Write-Only* en clave maestra de telemetría | 🔴 Alta | `admin`, Agente M2M | ✅ `test_security_suite.ts` | ➖ N/A | ✅ Certificado |
| **QA-SEC-05** | Carga segura de archivos: máx. 10 MB, lista blanca, *Magic Bytes* y anti-Path Traversal | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ✅ `test_security_suite.ts` | ⏳ Pendiente carga UI >10MB | 🔍 Por Auditar QA |
| **QA-SEC-06** | Rate Limiting (fuerza bruta auth telemetría 5/15m y Magic Links 25/15m) | 🟡 Media | Público / M2M | ➖ N/A | ⏳ Pendiente prueba estrés | 🔍 Por Auditar QA |

---

## 💻 2. Inventario y Activos Tecnológicos (`/products`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-ACT-01** | Alta de activo con placa única (`0000-000000`) y cascada homologada Tipo ➔ Marca ➔ Modelo | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-ACT-02** | Validación estricta Sede ↔ Área habilitada y Custodio vinculado a la sede | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-ACT-03** | Bloqueo de edición (estado/sede/custodio) mientras exista traslado `PENDING`/`EN_TRANSIT` | 🔴 Alta | Todos con edición | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-ACT-04** | Bloqueo de `BAJA` de activo si tiene SIM Cards asignadas | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` | ✅ Certificado |
| **QA-ACT-05** | Auditoría forense contable (`activo_document_history`): justificación obligatoria ante cambio de factura o precio | 🔴 Alta | `admin` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-ACT-06** | Gestión de software instalado en activos con `admiteSoftware` y semáforo de versiones | 🟡 Media | `admin`, `TECNICO` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |

---

## 📱 3. Tarjetas SIM (`/sim-cards`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-SIM-01** | Creación de SIM Card con validación `ICCID` y asignación inicial a bodega de sede | 🟡 Media | `admin`, `AUXILIAR` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-SIM-02** | Bloqueo de inactivación/`BAJA` si la SIM Card está `ASIGNADA` a un dispositivo | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `03_integridad_inactivacion.spec.ts` | ✅ Certificado |

---

## 🚚 4. Logística, Traslados y Actas Oficiales (`/movements`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-MOV-01** | Flujo completo: Registrar (`PENDING` con Comodato) ➔ Despachar (`EN_TRANSIT` con Guía + correo/WhatsApp) ➔ Recibir (`RECEIVED` con Acta) | 🔴 Alta | `admin`, `TECNICO`, `AUXILIAR` | ➖ N/A | ⏳ Pendiente flujo E2E total | 🔍 Por Auditar QA |
| **QA-MOV-02** | Operaciones locales de SIM (`SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO`) sin alterar estado geográfico del equipo ni mover sede al retirar | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `04_sim_cards_flujo_completo.spec.ts` | ✅ Certificado |
| **QA-MOV-03** | Restricciones de SIM en estado `MANTENIMIENTO` (solo retiro o traslado técnico) | 🔴 Alta | `admin`, `AUXILIAR` | ➖ N/A | ✅ `04_sim_cards_flujo_completo.spec.ts` | ✅ Certificado |
| **QA-MOV-04** | Rechazo físico de traslado: atomicidad ACID (`UnitOfWork`), movimiento retorno automático y apertura automática de mantenimiento | 🔴 Alta | `admin`, `AUXILIAR`, Receptor | ✅ `test_acid.ts` | ⏳ Pendiente E2E UI | 🔍 Por Auditar QA |
| **QA-MOV-05** | Recepción/Rechazo público vía *Magic Link* sin Keycloak y caducidad estricta a 7 días (168h) | 🔴 Alta | Público (Token) | ✅ `test_security_suite.ts` | ⏳ Pendiente flujo link expirado | 🔍 Por Auditar QA |
| **QA-MOV-06** | Generación e impresión aislada (`iframe`) de formatos oficiales (`GF-FO-29`, `DP-PR-01`, `MEMORANDOS`, `COM-CS30`, incluyendo listado SIMs) | 🟡 Media | Todos con acceso a Movimientos | ➖ N/A | ✅ `04_sim_cards_flujo_completo.spec.ts` | ✅ Certificado |

---

## 🔧 5. Mantenimiento Técnico (`/maintenance`)

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-MNT-01** | Ciclo de ficha técnica (`PENDIENTE_DIAGNOSTICO` ➔ `EN_PROCESO` ➔ Escalación Proveedor ➔ `CERRADO` liberando equipo) | 🔴 Alta | `admin`, `TECNICO` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-MNT-02** | Bloqueo de salida manual de estado `MANTENIMIENTO` desde Activos mientras haya ficha abierta | 🔴 Alta | `admin`, `TECNICO` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-MNT-03** | Alerta presupuestal preventiva del 40% respecto al precio de compra | 🟡 Media | `admin`, `TECNICO` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |

---

## 📡 6. Telemetría GPS, Geocercas y Anti-Sabotaje

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-TEL-01** | Evaluación Haversine de latido normal, tránsito autorizado y controversia fuera de sede | 🔴 Alta | Agente M2M / `admin` | ✅ `test_security_suite.ts` | ⏳ Pendiente simulador UI | 🔍 Por Auditar QA |
| **QA-TEL-02** | Detección prioritaria Anti-Sabotaje (`PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`, `isMock`) y adaptación de plantilla Wasapi | 🔴 Alta | Agente M2M / `admin` | ✅ `test_security_suite.ts` | ➖ N/A | ✅ Certificado |
| **QA-TEL-03** | Calibración de geocerca, cargos WhatsApp y prueba de alerta en Catálogos | 🟡 Media | `admin` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |

---

## 📈 7. Dashboard, Catálogos y Reportes

| ID | Proceso / Flujo de Negocio | Criticidad | Roles Involucrados | Unitaria | E2E Playwright | Estado Final QA |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| **QA-REP-01** | Barrido de navegación global sin errores de consola JS ni HTTP ≥ 400 (`global_audit_sweep`) | 🔴 Alta | Todos | ➖ N/A | ✅ `global_audit_sweep.spec.ts` | ✅ Certificado |
| **QA-REP-02** | Filtros reactivos en Dashboard + acordeones y exportación CSV (BOM UTF-8) en Reportes | 🟡 Media | Todos | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
| **QA-CAT-01** | Normalización Title Case, cascada de modelos, cargos y matriz de notificaciones por evento | 🟡 Media | `admin` | ➖ N/A | ⏳ Pendiente | 🔍 Por Auditar QA |
