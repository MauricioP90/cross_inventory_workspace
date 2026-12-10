# 🏛️ Lineamientos de Arquitectura, Estándares de Ingeniería y Reglas de Negocio

> **Documento Rector Corporativo (Architectural Blueprint & Business Rules Playbook)**  
> **Origen**: Madurez técnica consolidada del ecosistema **Cross Inventory (Flota La Macarena)**  
> **Propósito**: Servir como **constitución arquitectónica, guía de seguridad y referencia de reglas de negocio** para diseñar, construir y auditar futuras aplicaciones de software (tanto por ingenieros humanos como por agentes autónomos de IA).

---

## 🎯 1. Cómo Utilizar Este Documento en Nuevos Proyectos

Este documento se divide en dos grandes bloques intencionalmente desacoplados:
1. **Bloque I (Secciones 2 a 7) — Estándares Prescriptivos (Reutilizables al 100%)**: Define la arquitectura de carpetas, patrones DDD, seguridad OWASP, reactividad en Angular, almacenamiento, mensajería y estándar de QA/Playwright que **todo proyecto nuevo debe heredar desde el día 1**.
2. **Bloque II (Sección 8) — Catálogo de Reglas de Negocio (Referencia de Cross Inventory)**: Documenta en detalle las reglas de negocio reales de este proyecto como **ejemplar vivo** de cómo modelar invariantes, bloqueos transaccionales, trazabilidad forense y control de acceso en la capa de Dominio y Aplicación.

> [!IMPORTANT]
> **Instrucción para Agentes de IA en Nuevos Proyectos**: Al iniciar una aplicación nueva (ej. Mantenimiento Vehicular, Viáticos, Mesa de Ayuda, etc.), adopte obligatoriamente el **Bloque I** como reglas de diseño base y utilice el **Bloque II** únicamente como inspiración estructural para modelar reglas de integridad propias del nuevo dominio.

---

# BLOQUE I: ESTÁNDARES ARQUITECTÓNICOS Y DE SEGURIDAD (AGNÓSTICOS AL NEGOCIO)

## 📐 2. Principios Arquitectónicos Globales (Reglas de Oro)

1. **Separación Estricta por Capas (Arquitectura Limpia / Hexagonal)**:
   * El negocio (**Dominio**) no conoce bases de datos, frameworks HTTP, librerías de correo ni almacenamiento S3.
   * Las dependencias siempre apuntan hacia adentro: `Infraestructura ➔ Aplicación ➔ Dominio`.
2. **Seguridad por Diseño (*Secure by Default*)**:
   * Ninguna aplicación nueva sale sin autenticación centralizada, control RBAC por endpoint, validación binaria de archivos, límites de tasa y sanitización XSS.
3. **Transaccionalidad Atómica (ACID) con Aislamiento de I/O Externo**:
   * Las operaciones de red lentas (correos, WhatsApp, webhooks) **nunca** se ejecutan dentro de una transacción abierta de base de datos. Se despachan asíncronamente **después del `COMMIT`** mediante Eventos de Dominio (`EventBus`).
4. **Componentes Modulares y Cohesivos**:
   * Prohibido crear "archivos monolito" de +600 líneas en UI o controladores HTTP con lógica de negocio. Se prioriza la composición en subcomponentes especializados y casos de uso atómicos de responsabilidad única.
5. **Tipado Estricto en Entidades de Dominio y Modelos (Cero `any`)**:
   * Ninguna entidad de dominio (`domain/entities/`), entidad TypeORM (`typeorm/entities/`) ni modelo DTO/frontend (`domain/models/`) debe usar `any` (incluyendo relaciones hidratadas y arreglos anidados, usando `import type` o interfaces explícitas).
   * *Aclaración técnica de seguridad*: eliminar `any` previene errores silenciosos de refactor y fugas accidentales al sanitizar propiedades sensibles; no reemplaza la validación en tiempo de ejecución en entradas HTTP ni las consultas parametrizadas (`$1, $2...`) del ORM contra inyección SQL, por lo que **ambos controles son obligatorios**.

---

## ⚙️ 3. Estándar Backend (`Node.js + TypeScript + PostgreSQL`)

### 3.1. Estructura Canónica de Directorios (`src/`)

```text
src/
├── domain/                     # Puro TypeScript (0 dependencias externas de frameworks)
│   ├── entities/               # Entidades con invariantes y lógica de estado propia
│   ├── value-objects/          # Tipos inmutables autovalidados (Money, Coordinates, Placa...)
│   ├── events/                 # Contratos IDomainEvent, IEventBus y eventos concretos
│   ├── repositories/           # Interfaces puras (puertos) + IUnitOfWork
│   └── services/               # Interfaces puras para I/O externo (IEmailService, IFileStorageService...)
├── application/                # Orquestación de flujos de negocio
│   ├── use-cases/<modulo>/     # Un archivo = Un Caso de Uso (CreateX, UpdateX, DispatchX...)
│   └── handlers/               # Suscriptores asíncronos de Eventos de Dominio
└── infrastructure/             # Adaptadores tecnológicos concretos
    ├── persistence/
    │   ├── mappers/            # Conversión bidireccional Dominio <-> Entidad ORM (Data Mapper)
    │   └── typeorm/
    │       ├── entities/       # Modelos físicos de PostgreSQL
    │       ├── migrations/     # Migraciones versionadas (synchronize: false siempre)
    │       ├── repositories/   # Implementación concreta de interfaces de dominio
    │       └── TypeORMUnitOfWork.ts
    ├── http/
    │   ├── controllers/        # Parseo HTTP, invocación al Caso de Uso y respuesta JSON + @swagger
    │   ├── middleware/         # Auth Keycloak, RoleMiddleware, RateLimit, SecurityHeaders
    │   ├── routes/             # Ensamblaje de dependencias y asignación de roles por ruta
    │   └── swagger.ts          # Documentación OpenAPI 3.0 protegida
    ├── security/               # PasswordHasher (scrypt), utilidades criptográficas
    ├── services/               # Adaptadores Email (API/SMTP), WhatsApp (Wasapi), Geocoding
    └── storage/                # FileSecurityValidator, S3StorageAdapter, LocalDiskStorageAdapter
```

### 3.2. Reglas de Implementación en Backend

* **Patrón Data Mapper Obligatorio**:
  * Las entidades ORM (`*Entity.ts`) jamás deben devolverse directamente en respuestas HTTP ni pasarse a los casos de uso. Siempre se transforman mediante `*Mapper.ts` en los repositorios.
* **Value Objects Inmutables**:
  * Prohibida la *obsesión primitiva* en campos críticos. Formatos especiales, dinero o coordenadas se encapsulan en `src/domain/value-objects/` validándose en su constructor (ej. `Money`, `Coordinates`, `SoftwareVersionVO`).
* **Patrón Unit of Work (`IUnitOfWork`)**:
  * Toda operación que modifique más de una tabla o entidad debe ejecutarse dentro de `unitOfWork.runInTransaction(async (ctx) => { ... })`. Si cualquier paso falla, PostgreSQL hace `ROLLBACK` automático.
* **Migraciones Estrictas**:
  * `synchronize: false` obligatorio en `data-source.ts`. Todo cambio de esquema se gestiona mediante migraciones explícitas de TypeORM.
* **Documentación Viva con Swagger / OpenAPI 3.0**:
  * Todo endpoint nuevo lleva anotaciones `@swagger` en su controlador y esquemas tipados en `swagger-schemas.ts`. El acceso a `/api-docs` está gobernado por el permiso dinámico `swagger:access` (`super_admin` por defecto) mediante acceso **1-Clic** (ticket opaco *single-use* canjeado por cookie `HttpOnly` firmada con HMAC, y modo solo lectura en producción).

---

## 🎨 4. Estándar Frontend (`Angular Standalone + Signals + TailwindCSS`)

### 4.1. Estructura Clean Architecture por Feature (`src/app/`)

```text
src/app/
├── core/                       # Servicios transversales, Auth Keycloak, RoleService, Guards, FileUploadService
├── shared/                     # Layout, Sidebar, Pipes, Componentes genéricos (Drawers, Modales)
└── features/<modulo>/
    ├── domain/
    │   ├── models/             # Interfaces y tipos puros del dominio (sin imports de Angular HTTP)
    │   └── repositories/       # Clases abstractas (contratos) para Inyección de Dependencias
    ├── application/
    │   └── use-cases/          # Casos de uso consumidos por la vista
    ├── infrastructure/
    │   └── adapters/           # HttpXRepository implementando el contrato abstracto (HttpClient)
    └── presentation/
        ├── pages/              # Componentes contenedores principales
        └── components/         # Subcomponentes desacoplados (tablas, filtros, modales, paginadores)
```

### 4.2. Reglas de Implementación en Frontend

* **100% Standalone Components & Signals**:
  * Todos los componentes son `standalone: true`.
  * El estado local y derivado se gestiona con `signal()`, `computed()` y `effect()` (usando `untracked()` cuando corresponda para resetear paginación al cambiar filtros).
* **Inyección de Dependencias Desacoplada**:
  * Los componentes y casos de uso inyectan la **clase abstracta** del dominio (`{ provide: XRepository, useClass: HttpXRepository }` en `app.config.ts`). Ningún componente UI debe inyectar `HttpClient` directamente (salvo portales públicos aislados sin sesión).
* **Regla de Desacople de Interfaz (UI)**:
  * Los listados complejos se dividen en 3 piezas independientes: `<modulo>-filter-bar`, `<modulo>-table` y `<modulo>-pagination`.
  * Formularios extensos se dividen en secciones especializadas y drawers laterales.
  * Filtros de búsqueda de texto implementan *debounce* reactivo (~300 ms).
  * Generación de documentos imprimibles mediante `DocumentPrintService` con aislamiento en `iframe`, estilos Tailwind impresos y sanitización de texto dinámico.
  * **Operación Masiva y Bitácoras Embebidas**: Cuando una acción de seguridad u operativa deba aplicarse sobre múltiples dispositivos o activos (ej. enrolamiento QR), proveer una **vista tabular centralizada y filtrable** en 1 clic para evitar búsquedas individuales 1×1. En paneles desplegables con historiales extensos, acotar la vista visual (~5 filas en contenedor `overflow-y-auto`) e incluir exportación directa **CSV con BOM UTF-8** para auditoría.

---

## 🛡️ 5. Estándar de Seguridad "Secure by Default" (Estándar OWASP Corporativo)

Todo nuevo desarrollo debe incorporar desde la plantilla inicial estas defensas obligatorias:

1. **Autenticación SSO, Gestión de Acceso y Autorización Granular (RBAC)**:
   * **Keycloak SSO** como proveedor único de identidad.
   * **Recuperación de Contraseñas (Buenas Prácticas)**: La autogestión en Keycloak (`resetPasswordAllowed: true`) **solo** se habilita si se configura un servidor **SMTP corporativo directo sobre TLS/STARTTLS** en Keycloak (*Realm Settings ➔ Email*). Si no existe SMTP directo con cifrado TLS, mantener `resetPasswordAllowed: false` y canalizar el restablecimiento a través de **Mesa de Ayuda / Soporte TI** (prohibido enviar tokens de restablecimiento por puentes sin TLS o gateways HTTP sin cifrado).
   * **En Backend**: Middlewares `requireRoles(...roles)` y `requirePermission(permissionKey)` aplicados explícitamente a nivel de ruta/método HTTP contra la matriz dinámica en BD (`RolePermissionService`). Extraen roles de forma *case-insensitive* tanto de `realm_access.roles` como de `resource_access[client].roles`.
   * **En Frontend**: `includeBearerTokenInterceptor` configurado con regex compatible con proxy inverso Nginx (`/^(https?:\/\/[^/]+)?\/api(\/.*)?$/i`) + `Guards` funcionales por ruta (`adminGuard`, etc.).
   * **Endpoints M2M (Máquina a Máquina / Apps Móviles / IoT)**: Prohibido distribuir secretos globales compartidos embebidos en binarios `.apk` o clientes de campo. Usar **enrolamiento en 2 fases**: ticket efímero de un solo uso (QR / código corto con TTL corto y consumo atómico en BD, `410 Gone` ante reuso) canjeado por un **token individual por dispositivo** (`SHA-256` en BD, comparado con `crypto.timingSafeEqual` y revocable al instante con `401`). Toda petición autenticada M2M valida *binding* anti-suplantación entre el token y la entidad reportada (`403 Forbidden` si difieren).
2. **Gestión de Contraseñas y Secretos**:
   * **Hashing Criptográfico**: Todo secreto de usuario o PIN administrativo se almacena hasheado con `scrypt` + sal aleatoria de 16 bytes (`scrypt$<salt>$<hash>`) y verificado con `timingSafeEqual` (`PasswordHasher.ts`).
   * **Patrón *Write-Only* en UI**: Ningún endpoint `GET` retorna contraseñas o secretos en texto plano hacia el navegador; solo retorna un booleano de estado (ej. `hasAdminPassword: true`).
   * **Fail-Safe en Arranque**: En `NODE_ENV === 'production'`, si `SESSION_SECRET` no está definido o conserva un valor por defecto, el servidor aborta el arranque con error crítico.
3. **Blindaje de Archivos Subidos (`FileSecurityValidator`)**:
   * Tamaño máximo estandarizado a **10 MB** binarios (con parser JSON general limitado a `2 MB` y ampliación selectiva a `15 MB` solo en rutas de carga).
   * Lista blanca estricta de carpetas destino y extensiones permitidas (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`).
   * **Verificación de *Magic Bytes***: Validación de la firma hexadecimal binaria real del archivo (cabecera `%PDF-`, firma PNG, JPEG, RIFF/WEBP) para rechazar scripts o binarios camuflados.
   * **Anti-Path Traversal**: Resolución canónica de rutas (`path.resolve`) verificando contención estricta dentro del directorio base autorizado.
4. **Protección de Red, Sesiones y Contra Fuerza Bruta**:
   * **Rate Limiting por Ventana Deslizante (`RateLimitMiddleware`)**: Límites estrictos y **calibrados por patrón de uso y NAT corporativo**: mantener ventanas agresivas para fuerza bruta de contraseñas (`5 req / 15 min` en auth administrativo contabilizando **solo intentos fallidos acumulados `>= 400`** mediante `skipSuccessfulRequests` para no bloquear múltiples desbloqueos válidos tras la misma IP NAT ni permitir reinicio de contador tras aciertos), y usar limitadores dedicados y configurables para despliegues operativos (`20 req / 15 min` para enrolamiento de dispositivos M2M, `25 req / 15 min` en enlaces públicos, `1200 req / 15 min` general API en prod).
   * **Cabeceras HTTP (`SecurityHeadersMiddleware`)**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS en producción y `x-powered-by` deshabilitado.
   * **Cookies y CORS**: `trust proxy 1`, cookie nominal (`flm.sid`) con `httpOnly: true`, `sameSite: 'lax'`, `secure` en HTTPS, y CORS restringido a orígenes explícitos en `.env`.
   * **Seguridad TLS**: Prohibido mutar globalmente `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'`. Soporte configurable de SSL en PostgreSQL (`DB_SSL=true`).
5. **Prevención de XSS, SSRF, LFI y Caducidad de Tokens**:
   * **Anti-XSS**: Escape HTML obligatorio (`escapeHtml`) en toda interpolación de plantillas de correo y generación dinámica de documentos HTML/impresión.
   * **Anti-SSRF y Anti-LFI**: Validación contra lista blanca de dominios/endpoints al descargar adjuntos remotos y contención en `/uploads` para archivos locales.
   * **TTL en Enlaces Públicos (*Magic Links*)**: Todo token público sin sesión tiene vigencia máxima explícita (ej. **7 días / 168 horas**) evaluada en la entidad de dominio (`isMagicLinkExpired`).

---

## 🧩 6. Patrones Transversales Reutilizables

| Capacidad | Implementación Modelo en el Repositorio | Beneficio para Futuros Proyectos |
| :--- | :--- | :--- |
| **Almacenamiento Agnóstico** | `StorageAdapterFactory` + `S3StorageAdapter` + `LocalDiskStorageAdapter` | Alterna entre MinIO/AWS S3 en producción y disco local en desarrollo mediante `STORAGE_PROVIDER`. |
| **Mensajería Multicanal** | `EmailServiceFactory` (API HTTP / SMTP / Consola) + `WasapiNotificationService` | Desacopla envíos de correo y WhatsApp corporativo con fallback seguro en desarrollo y plantillas `UTILITY`. |
| **Auditoría Forense Inmutable** | Entidad `ActivoDocumentHistory` + tabla `*_document_history` | Registra cambios críticos (financieros/documentales) exigiendo justificación obligatoria e identificando usuario SSO y valores anterior/nuevo. |
| **Compactación de Instantáneas (*Snapshot Compaction*)** | `refreshConformingSnapshot()` en `TypeORMActivoTelemetryRepository` (ADR-009) | En series temporales/IoT de alta frecuencia, actualiza en sitio el último registro sano (`UPDATE`) mientras estado y contexto no cambien, reservando `INSERT` solo para transiciones o anomalías. |
| **Pruebas Automatizadas** | `test_security_suite.ts` (Unitarias sin BD) + Proyecto externo **Playwright E2E** | Permite validar criptografía, validadores y reglas de dominio en milisegundos, y auditar consola/red UI de punta a punta sin contaminar dependencias productivas. |

---

## 🧪 7. Estándar de Calidad (QA), Pruebas Unitarias y Playwright E2E

La calidad en los proyectos corporativos sigue una estrategia **pragmática en 3 momentos**, diseñada para mantener alta velocidad durante la construcción sin sacrificar ni un solo proceso crítico antes de entregar al cliente final.

### 7.1. El Rol Formal de QA y la "Pirámide Pragmática"

1. **Nivel 1 — Pruebas Unitarias Inmediatas (Desde el Día 1, sin BD ni navegador)**:
   * **Backend (`ts-node` / `Vitest`)**: Todo **Value Object**, cálculo financiero, validador de seguridad (ej. `FileSecurityValidator`, `PasswordHasher`) y caso de uso crítico con repositorios *mockeados* (ej. `RegisterDeviceHeartbeat` en [`test_security_suite.ts`](file:///home/tecnologia17/desarrollo/cross_Inventory/inventory-node/src/test_security_suite.ts)) debe tener su prueba unitaria ejecutable en milisegundos.
   * **Frontend (`Vitest`)**: Pruebas unitarias enfocadas en servicios puros, pipes y transformaciones de datos.
   * **Regla**: Las pruebas unitarias **no esperan al final del proyecto** porque validan invariantes estables independientes del diseño visual.

2. **Nivel 2 — Registro Vivo de Procesos (`MATRIZ_QA_PROCESOS.md` durante el desarrollo)**:
   * Construir scripts E2E de navegador mientras la UI aún está cambiando genera retrabajo constante. Por ello, durante la etapa constructiva **no es obligatorio automatizar todo el E2E de inmediato**, pero **ES OBLIGATORIO documentar cada flujo creado** en una tabla maestra `MATRIZ_QA_PROCESOS.md` siguiendo esta plantilla:

   ```markdown
   | ID | Módulo | Proceso / Flujo de Negocio | Criticidad | Roles RBAC | Unitaria | E2E Playwright | Estado Final QA |
   | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: |
   | QA-MOD-01 | Ej: Traslados | Flujo completo: crear, despachar con PDF y recibir | 🔴 Alta | admin, AUXILIAR | ✅ | ⏳ Pendiente | Sin Auditar |
   ```

   * **Beneficio**: Cero fricción mientras se programa, pero **cero amnesia funcional** cuando el proyecto entra a pruebas.

3. **Nivel 3 — Automatización E2E Desacoplada con **Playwright** (Etapa de Madurez / Pre-Entrega)**:
   * **Estándar Tecnológico Obligatorio**: **Playwright** (Chromium) alojado íntegramente en un **repositorio o carpeta hermana externa** (`<proyecto>-e2e/`), ejecutando sus modos (`npm test`, `test:headed`, `test:ui`, `report`) directamente desde ese repositorio sin dejar scripts ni dependencias en la raíz productiva.
   * **Cero Contaminación**: Las librerías de Playwright jamás se instalan en el `package.json` del backend o frontend productivo.
   * **Motor Obligatorio `global_audit_sweep.spec.ts` ("Zero-Tolerance Sweep")**: Todo proyecto E2E debe incluir un barrido transversal autenticado que visite todas las rutas exigiendo estrictamente:
     * `0` errores en consola JS (`console.error`).
     * `0` excepciones no capturadas en Angular (`pageerror`).
     * `0` respuestas de red fallidas inesperadas (`HTTP >= 400`).
   * **Cobertura por Criticidad**: Cuando el desarrollador o agente IA declare un módulo estable, el Rol QA (humano o agente IA dedicado) toma `MATRIZ_QA_PROCESOS.md` como **checklist contractual** y automatiza cada fila 🔴 Alta pendiente usando fixtures reales (PDF, PNG) y credenciales SSO por rol.

### 7.2. Quality Gate de Salida a Producción
> [!CAUTION]
> **Regla de Cierre Obligatoria**: Ningún proyecto se despliega al cliente final si en `MATRIZ_QA_PROCESOS.md` existen procesos de criticidad **🔴 Alta** o **🟡 Media** sin verificación certificada (Unitaria + Auditoría E2E Playwright / Funcional) o si el compilador (`tsc`) o `global_audit_sweep` presentan errores.

---
---

# BLOQUE II: CATÁLOGO DE REGLAS DE NEGOCIO (CROSS INVENTORY)

Las siguientes reglas de negocio han sido identificadas, modeladas y validadas en producción para la gestión de activos tecnológicos y telecomunicaciones de **Flota La Macarena**.

## 📦 8. Inventario de Reglas de Negocio por Dominio

### 8.1. Activos Tecnológicos (`Activo`)
1. **Identificación Unívoca de Placa**: Toda placa debe respetar estrictamente el formato corporativo `^\d{4}-\d{6}$` (`0000-000000`, encapsulado en `Placa` Value Object) y ser única en base de datos.
2. **Coherencia Sede ↔ Área**: Al asignar o editar la sede de un activo, si la sede posee áreas habilitadas (`location_areas`), el área seleccionada debe pertenecer obligatoriamente a dicha sede. Si la sede no tiene áreas configuradas, se asigna automáticamente el área neutra `NO APLICA`.
3. **Coherencia Sede ↔ Custodio (Responsable)**: Un usuario solo puede ser asignado como responsable/custodio de un activo si la sede física del activo se encuentra dentro de las sedes habilitadas para ese responsable (`responsible.locationIds`).
4. **Bloqueo por Traslado en Curso**: Mientras un activo tenga un movimiento en estado `PENDING` o `EN_TRANSIT`, queda estrictamente **prohibido** modificar manualmente su estado, sede, área o responsable desde la ficha de edición.
5. **Bloqueo Cruzado con SIM Cards**: No se puede inactivar o dar de **BAJA** un activo si posee tarjetas SIM vinculadas. Previamente debe retirarse o desvincularse cada SIM Card.
6. **Bloqueo por Mantenimiento Activo**: Si un activo está en estado `MANTENIMIENTO` y posee una ficha técnica abierta, no puede sacarse manualmente de ese estado; debe cerrarse formalmente el ciclo en el módulo de Mantenimiento.
7. **Restricción Física de Mantenimiento**: Un activo solo puede ingresar a estado `MANTENIMIENTO` si se encuentra ubicado físicamente en una sede de tipo `PUNTO_TI`, `BODEGA` o `PROVEEDOR`.
8. **Auditoría Forense Contable y Documental**: Toda modificación a la factura (`facturaUrl`) o precio de compra (`precioCompra`) en un activo existente exige obligatoriamente una **justificación textual**, quedando registrada de forma inmutable en `activo_document_history` junto con el usuario Keycloak y los valores previos/nuevos.
9. **Automatización de Ingreso/Salida Local**: Cambiar manualmente el estado de un activo hacia o desde `MANTENIMIENTO` genera automáticamente la ficha de mantenimiento correspondiente (si no existe) y registra el movimiento histórico local (`INGRESO_MANTENIMIENTO` o `SALIDA_MANTENIMIENTO`).

### 8.2. Movimientos, Traslados y SIM Cards (`Movement` & `SIMCard`)
1. **Atomicidad Total de Traslados (`UnitOfWork`)**: El registro, despacho, recepción, rechazo o anulación de un movimiento actualiza en una sola transacción ACID el movimiento, los activos implicados, sus SIM Cards asociadas y las fichas técnicas que se deriven.
2. **Operaciones Locales de SIM Cards**: Los eventos `SIM_ASIGNACION`, `SIM_CAMBIO`, `SIM_RETIRO` y `SIM_RETIRO_TOTAL` son **movimientos locales dentro de la misma sede**; por regla de negocio, **no alteran el estado operacional del equipo a `EN_TRANSIT`** ni solicitan destino geográfico distinto.
3. **Retiro y Destino Fijo de SIM**: Toda SIM Card retirada de un equipo regresa automáticamente a estado `BODEGA` permaneciendo en la **misma sede física actual del activo**.
4. **Restricción de SIMs bajo Mantenimiento**: Si un activo está en `MANTENIMIENTO`, solo se le permiten movimientos de **retiro de SIM** (`SIM_RETIRO` / `SIM_RETIRO_TOTAL`) o traslados técnicos (`TRASLADO_REGIONAL`). Se bloquean `SIM_ASIGNACION` y `SIM_CAMBIO` hasta concluir la reparación.
5. **Elegibilidad por Tipo (`admiteSim`) e Inactivación Cruzada de SIM**: Solo los tipos de activo con `admiteSim = true` admiten asignación o cambio de SIM Card (máx. 2 por equipo y obligatoriamente en la misma sede física; no puede desactivarse `admiteSim` si existen SIMs asignadas en activos de ese tipo). Una SIM Card en estado `ASIGNADA` no puede darse de `BAJA` ni cambiar su ubicación o estado manualmente fuera de Movimientos, y en `CreateSIMCard`/`UpdateSIMCard` no se permite asignar ni mover SIMs en tránsito o pasar manualmente a `ASIGNADA`. El ICCID debe validarse mediante el Value Object `ICCID`.
6. **Modelo Partícula-Molécula y Estado `POR_REPOSICION` en Hurto/Pérdida**: Mientras una SIM está libre en `BODEGA`, se traslada individual o grupalmente con `SIM_TRASLADO`; una vez insertada (`ASIGNADA`), hereda y sincroniza automáticamente su `locationId` junto con el activo contenedor (`ReceiveMovement`, `ReceiveByMagicLink`, `UpdateActivo`). Si el equipo sufre `HURTO_PERDIDA`, sus SIMs adheridas pasan atómicamente a estado **`POR_REPOSICION`** (desvinculadas del equipo `BAJA` y con alerta visual en `/sim-cards`) hasta registrar el nuevo ICCID repuesto (`BODEGA`) o la cancelación definitiva (`BAJA`).
7. **Separación de 3 Soportes Documentales**: Todo traslado mantiene 3 campos documentales independientes sin sobrescribirse entre fases:
   * `documentUrl`: Comodato / Acta inicial generada al registrar.
   * `evidenceUrl`: Guía de despacho adjuntada al enviar.
   * `receivedEvidenceUrl`: Soporte o acta firmada al recibir en destino.
8. **Flujo de Rechazo y Retorno Automático**: Si el destinatario rechaza la recepción física (`RejectMovement` / `RejectByMagicLink`), se exige motivo obligatorio, se registra movimiento automático de retorno (`RETORNO_POR_RECHAZO`) y, al recibirse de vuelta, se abre automáticamente una ficha de `Mantenimiento` con el motivo del rechazo como diagnóstico inicial.
9. **Magic Links Públicos con Caducidad (TTL 7 Días)**: El token de confirmación o rechazo enviado por correo/WhatsApp opera sin sesión Keycloak únicamente durante **168 horas (7 días)** desde la creación del movimiento. Pasado ese umbral, el sistema bloquea la operación por expiración.
10. **Notificación Dual Post-COMMIT**: Tras confirmar el `COMMIT`, se emite evento para enviar correo corporativo (a destinatarios indicados + lista de suscripción activa en BD según tipo de evento + copias de auditoría) y notificación WhatsApp Wasapi con botón CTA directo al Magic Link (incluyendo resumen de líneas en `SIM_TRASLADO`).

### 8.3. Mantenimiento Técnico (`MaintenanceReport`)
1. **Modalidades y Responsabilidad Obligatoria**: Soporta modalidades `INTERNO`, `EXTERNO` e `INTERNO_ESCALADO`. Exige obligatoriamente el `tecnicoResponsable` en modalidad interna o `proveedorServicio` al escalar/asignar a externo.
2. **Ciclo de Vida Estructurado**: Transita de `PENDIENTE_DIAGNOSTICO` ➔ `EN_PROCESO` ➔ (opcionalmente `REQUIERE_AUTORIZACION` / `ENVIADO_PROVEEDOR`) ➔ `CERRADO`, preservando trazabilidad de costos (`Money`, soportando valor `0` en garantías).
3. **Alerta Presupuestal Preventiva (Regla del 40%)**: Cuando el costo estimado o final de reparación supera el **40% del precio de compra del activo**, la interfaz dispara una alerta visual de viabilidad económica para evaluar si conviene reparar o dar de baja.

### 8.4. Catálogos, Software y Responsables
1. **Normalización y Unicidad Insensible a Mayúsculas**: Los tipos de activo se normalizan a *Title Case* y validan unicidad *case-insensitive* (`ILike`).
2. **Descontinuación Segura de `TipoActivo` (Opción A)**: Los tipos de activo pueden pasar libremente entre `ACTIVO` e `INACTIVO` sin afectar equipos históricos ni su legibilidad en inventarios, reportes o ediciones; sin embargo, `CreateActivo` bloquea el registro de **nuevos** equipos bajo un tipo `INACTIVO` y los listados de altas (`GetActivoMetadata`) filtran únicamente los tipos `ACTIVO`.
3. **Homologación en Cascada**: Los activos seleccionan obligatoriamente pares homologados `Tipo ➔ Marca ➔ Modelo` (`modelos_activos`).
4. **Control de Versiones de Software (`SoftwareVersionVO`) y Bloqueo de `admiteSoftware`**: Solo los tipos de activo con `admiteSoftware = true` permiten instalar o gestionar aplicativos (`InstallActivoSoftware` valida en backend `activo.tipoActivo?.admiteSoftware === true`). Además, `UpdateTipoActivo` bloquea apagar `admiteSoftware = false` mientras existan registros de software actualmente `INSTALADO` en activos de ese tipo. Cada software tiene una única versión marcada como oficial vigente (`⭐ VIGENTE OFICIAL`), calculando semáforos de actualización mediante comparación semántica/numérica (`0.01 < 1.02`).
5. **Identificación Civil de Responsables**: Los custodios vinculados como Contratistas u otros cargos configurados mantienen registro completo de documento (`tipo_documento`, `numero_documento`, `fecha_expedicion_documento`, `direccion`) y `cargo_id` organizacional para suscripción automática de alertas.

### 8.5. Telemetría GPS, Geocercas y Anti-Sabotaje
1. **Elegibilidad por Tipo**: Solo dispositivos cuyo `TipoActivo` tenga `admiteTelemetria = true` (o fallback `admiteSoftware = true`) pueden emitir reportes GPS.
2. **Evaluación Geodésica (Haversine) y Excepciones Logísticas**:
   * Calcula la distancia exacta entre coordenadas reportadas y la sede oficial asignada usando `Coordinates.distanceInKmTo()`.
   * Si supera `toleranceKm`, antes de alertar verifica si el equipo tiene un movimiento activo (`PENDING` / `EN_TRANSIT`) o está en `MANTENIMIENTO` (clasificándolo como `EN_TRANSITO_AUTORIZADO`). De lo contrario, genera `CONTROVERSIA_UBICACION`.
3. **Prioridad Crítica Anti-Sabotaje**: Si el agente móvil reporta `tamperingAlert` (`PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`) o `isMock: true`, el sistema **fuerza prioritariamente** `CONTROVERSIA_UBICACION` incluso si la última coordenada conocida coincide con la sede autorizada.
4. **Ventana Anti-Spam (*Cooldown*)**: Suprime alertas repetitivas dentro de `cooldownHours` si la ubicación reportada permanece en un radio de `<= 1.0 km` respecto a la alerta anterior, **excepto** cuando ocurre una transición nueva hacia evento Anti-Sabotaje o se fuerza manualmente.
5. **Compactación de Latidos `CONFORME` y Ciclo de Controversias (ADR-009)**:
   * Si dos latidos consecutivos del mismo activo permanecen `CONFORME` bajo la misma sede esperada (`expectedLocationId`), se actualiza la instantánea viva (`refreshConformingSnapshot`) sin duplicar filas en BD; cualquier transición de estado, sabotaje o cambio de sede genera `INSERT` histórico inmutable.
   * Las controversias pendientes pueden cerrarse formalmente (`PATCH /api/telemetry/controversies/:id/resolve`, incluso en lote por placa) o auto-normalizarse (`AUTO_NORMALIZADA`) al recibir un nuevo latido `CONFORME` en sede.
   * En `/products`, la ficha del activo muestra vista compacta scrollable (~5 filas visibles, hasta `200`) y descarga auditada CSV UTF-8.
6. **Enrolamiento Individual QR (`ENR-...`), Desvinculación (`ADR-011`) y Clave Maestra TI (`ADR-010`)**:
   * Los dispositivos móviles se enrolan con tickets QR o código corto `ENR-XXXX-XXXX` de un solo uso (TTL `10 min`, endpoint protegido con `deviceEnrollRateLimiter` a `20/15m`) canjeados por tokens individuales `dtv1.<uuid>.<secret>` persistidos en `telemetry_device_tokens` mediante hash `SHA-256` (**Fail-Closed**: la clave compartida legada `DEVICE_TELEMETRY_API_KEY` queda deshabilitada por defecto salvo `ALLOW_LEGACY_SHARED_TELEMETRY_KEY=true`).
   * `deviceOrKeycloakAuth` valida con `timingSafeEqual` y adjunta la identidad del dispositivo; `registerHeartbeat()` bloquea con **HTTP `403`** cualquier intento de reportar una `placa` distinta a la dueña del token, y la revocación desde el portal web o desde el propio dispositivo (`POST /api/telemetry/devices/unenroll` + evento `DISPOSITIVO_DESVINCULADO`) surte efecto inmediato (**HTTP `401`**).
   * El desbloqueo del panel técnico en el dispositivo (`POST /api/telemetry/admin-auth`) valida contra el hash `scrypt` persistido en BD (`5 req / 15 min`).

### 8.6. Matriz Dinámica de Control de Acceso por Roles (RBAC - 6 Perfiles Keycloak + Gobernanza en BD)
El sistema implementa una jerarquía de **6 perfiles** gobernada en tiempo real mediante la tabla `role_permissions` (`RolePermissionService`, endpoints `/api/role-permissions` y pestaña **🔐 Roles y Permisos** en `/catalogs` exclusiva para `super_admin`):

| Rol | Alcance y Restricciones |
| :--- | :--- |
| **`super_admin`** | **Gobernanza Total (Inmutable)**: Acceso total e inmutable a todos los módulos operativos más exclusividad por defecto sobre Catálogos Maestros (`/catalogs`: Tipos, Modelos, Áreas, Cargos, Apps Software, Destinatarios de Notificaciones, Telemetría y Clave Maestra TI), Enrolamiento/Revocación de Telemetría (`telemetry:enroll`), Documentación OpenAPI (`/api-docs` vía `swagger:access`) y administración en caliente de la **Matriz de Roles y Permisos** (`/api/role-permissions`). |
| **`admin`** | **Administrador Operativo**: Creación, edición y baja definitiva de activos (`BAJA_ACTIVO`), visualización y edición de `precioCompra` (UI y JSON API), CRUD completo y reposición de SIM Cards (`/sim-cards`), gestión de software en equipos, aprobación inmediata o en Paso 2 de reportes de `HURTO_PERDIDA` (`movements:approve_baja`), **enrolamiento QR y revocación de tokens de telemetría (`telemetry:enroll`)**, gestión completa de Mantenimiento, Ubicaciones, Responsables y Reportes. Sin acceso por defecto a `/catalogs` ni `/api-docs`. |
| **`coordinador`** | Consulta de Dashboard, Activos, Ubicaciones, Movimientos, SIM Cards (solo lectura), Responsables, Mantenimiento (solo lectura) y Reportes. Puede editar activos (sin crear, sin ver/editar `precioCompra`, sin `telemetry:enroll` por defecto y sin gestionar software), gestionar ubicaciones y responsables, operar movimientos/anulaciones y radicar reportes de `HURTO_PERDIDA` con denuncio policial obligatorio (**Maker-Checker Paso 1**: queda en estado `PENDING` esperando aprobación de `admin`/`super_admin`). Bloqueado en `BAJA_ACTIVO`, Catálogos y Swagger. |
| **`tecnico`** | Consulta de Dashboard, Activos, Ubicaciones, Movimientos, SIM Cards (**solo lectura** para verificar chips asociados a equipos), Responsables y Reportes. Puede editar activos y gestionar software instalado (sin `precioCompra`), **generar tickets QR y revocar tokens M2M de telemetría (`telemetry:enroll`)**, operar mantenimiento completo (abrir, iniciar, escalar, cerrar fichas), operar movimientos/anulaciones y radicar `HURTO_PERDIDA` (**Paso 1 -> Pendiente Aprobación**). Bloqueado en `BAJA_ACTIVO`, Catálogos y Swagger. |
| **`auxiliar_inventario`** | Consulta de Dashboard, Activos, Ubicaciones, Movimientos, SIM Cards (solo lectura), Responsables y Reportes. Puede gestionar responsables, operar movimientos/anulaciones y radicar `HURTO_PERDIDA` (**Paso 1 -> Pendiente Aprobación**). Sin crear/editar activos ni SIMs, sin `precioCompra`. Bloqueado en `BAJA_ACTIVO`, Mantenimiento (`maintenanceGuard`), Catálogos y Swagger. |
| **`consultor`** | Solo lectura operativa sobre Dashboard, Activos (sin `precioCompra`), Ubicaciones, Movimientos, SIM Cards, Responsables y Reportes; sin permisos de creación/edición/anulación. Bloqueado en Mantenimiento (`maintenanceGuard`), Catálogos y Swagger. |

---

## ✅ 9. Checklist de Arranque para Futuros Agentes en Nuevos Proyectos


Al crear un proyecto nuevo basado en estos lineamientos, verifique los siguientes puntos antes de darlo por listo:

- [ ] **Backend Hexagonal y Tipado Estricto**: ¿Todas las reglas están en `domain/` y `application/` sin importar Express ni TypeORM, y todas las entidades/modelos están libres de `any` (con validación en runtime en fronteras HTTP + SQL parametrizado)?
- [ ] **Mappers y Transacciones**: ¿Se usan `*Mapper.ts` y `UnitOfWork` para operaciones multi-entidad con eventos post-COMMIT?
- [ ] **Frontend Modular**: ¿Angular usa `Standalone Components`, `Signals` e inyección contra repositorios abstractos?
- [ ] **RBAC, M2M y Secretos**: ¿Todas las rutas HTTP tienen `requireRoles(...)`/`requirePermission(...)`, Swagger usa `swagger:access` (1-Clic + `HttpOnly` HMAC), los clientes M2M usan enrolamiento efímero y tokens individuales revocables (cero API Keys globales en `.apk`), las claves usan `scrypt` y `SESSION_SECRET` tiene *fail-safe* en producción?
- [ ] **Archivos y Red**: ¿Están activos `FileSecurityValidator` (Magic Bytes + 10 MB), `RateLimitMiddleware`, `SecurityHeadersMiddleware` y `escapeHtml`?
- [ ] **Pruebas y Trazabilidad QA**: ¿Existe suite unitaria de dominio/seguridad sin BD, un archivo `MATRIZ_QA_PROCESOS.md` actualizado con cada flujo creado, y el proyecto hermano Playwright `<proyecto>-e2e` con `global_audit_sweep.spec.ts`?
- [ ] **Regla de Limpieza E2E (`db:clean-e2e`)**: El script `inventory-e2e/scripts/cleanup-e2e-data.mjs` **NUNCA debe ejecutarse en modo destructivo (`--confirm`) sin validación explícita previa del usuario**, simulación `--dry-run` y respaldo `pg_dump` previo. Vive aislado en `inventory-e2e` (fuera de `inventory-node` para no llegar a producción) y bloquea ejecución si `NODE_ENV=production`, `DB_HOST` no es local o `DB_PORT !== 5433`.

