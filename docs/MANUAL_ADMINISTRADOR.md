# 🛡️ Manual de Administrador y Gobierno del Sistema — Cross Inventory

> **Propósito de este documento**: Guiar al **Administrador** y **Super Administrador** en el gobierno de roles y permisos, aprobación de bajas, parametrización de catálogos, calibración de telemetría GPS/controversias, consulta de API Docs (Swagger) y supervisión básica del servidor; y servir como **guion maestro para NotebookLM** indicando las capturas (`📸`) y clips (`🎬`) requeridos.

---

## 🔐 Alcance por Perfil Administrativo

| Perfil | Permisos Exclusivos / Clave | Qué NO debe hacer |
| :--- | :--- | :--- |
| **`admin` (Administrador)** | Operación completa, visibilidad financiera (`activos:view_precio_compra`), gestión de SIM Cards y **aprobación final de Bajas (`HURTO_PERDIDA` Paso 2 y `BAJA_ACTIVO`)**. | Por defecto no modifica la matriz de permisos (`permissions:manage`) ni accede a Swagger (`swagger:access`), salvo que `super_admin` habilite catálogos. |
| **`super_admin` (Super Administrador)** | Gobierno total e inmutable (`permissions:manage`, `catalogs:access`, `swagger:access`): administra `/catalogs` completo (Tipos, Notificaciones, Cargos, Aplicativos, Telemetría GPS, Matriz RBAC) y acceso a `/api/docs`. | Nunca delegar el rol `SUPER_ADMIN` en Keycloak a cuentas operativas diarias ni compartir credenciales de servidor/BD. |

---

## 🎬 Inventario de Evidencia Visual para Capturar y Subir a NotebookLM

### 📸 Lista de Capturas de Pantalla (`1920x1080` recomendadas)
| ID | Pantalla / Herramienta | Qué debe verse exactamente |
| :--- | :--- | :--- |
| **`ADM-01`** | `/catalogs` ➔ Pestaña `🔐 Roles y Permisos` | Matriz completa de 6 roles y 23 permisos con switches activos/inactivos y fila inmutable de `Super Admin`. |
| **`ADM-02`** | Consola **Keycloak** (`Inventory-realm`) | Ficha de un usuario ➔ pestaña *Role mapping* mostrando la asignación del rol (`SUPER_ADMIN`, `ADMIN`, `COORDINADOR`, etc.). |
| **`ADM-03`** | `/movements` ➔ Aprobación `HURTO_PERDIDA` | Vista con chip **`Hurtos por aprobar`** activo, mostrando un movimiento en `PENDING` y la acción administrativa de aprobación de baja. |
| **`ADM-04`** | `/catalogs` ➔ `Tipos de Activo` | Formulario/listado mostrando las banderas `admiteSoftware`, `admiteSim`, `admiteTelemetria` y el estado `ACTIVO` / `INACTIVO`. |
| **`ADM-05`** | `/catalogs` ➔ `Notificaciones Automáticas` | Listado de destinatarios configurados para recibir alertas de movimientos y telemetría (correo / WhatsApp). |
| **`ADM-06`** | `/catalogs` ➔ `Cargos / Puestos` | Listado y formulario `+ Nuevo Cargo`. |
| **`ADM-07`** | `/catalogs` ➔ `Aplicativos` | Catálogo maestro de software corporativo permitido para instalar en activos. |
| **`ADM-08`** | `/catalogs` ➔ `📡 Telemetría y Geocerca` (Superior) | Banner superior con conteo de *Tipos Monitoreados* y *Controversias Recientes*, más panel izquierdo de **Parámetros de Geocerca** (radio km, presets `0.5 km`, ventana anti-spam y toggle de alertas). |
| **`ADM-09`** | `/catalogs` ➔ `📡 Telemetría y Geocerca` (Bandeja) | Bandeja de controversias GPS con pestañas **`⏳ Pendientes`** / **`✅ Resueltas`**, filtro por placa/sede y botón de cierre/traslado. |
| **`ADM-10`** | `/catalogs` ➔ Modal **Resolver Controversia** | Modal de cierre auditado de una controversia con campo de justificación obligatoria. |
| **`ADM-11`** | `/catalogs` ➔ Botón `📖 Documentación API (Swagger)` y `/api/docs/` | Botón superior oscuro en Catálogos y la pestaña nueva de Swagger UI cargada automáticamente (sin pedir login manual). |
| **`ADM-12`** | Terminal servidor (`svcoinv`) o local | Salida limpia de `curl -i .../api/health` devolviendo `200 Operacional` y `pm2 status` *(sin exponer archivos `.env` ni contraseñas)*. |

### 🎬 Lista de Clips Cortos de Pantalla (`25–45 s`)
| ID | Flujo a Grabar | Recorrido Exacto en Pantalla |
| :--- | :--- | :--- |
| **`VID-ADM-01`** | **Gobernanza RBAC en caliente (`40 s`)** | Entrar como `super_admin` a `Catálogos ➔ 🔐 Roles y Permisos` ➔ activar/desactivar un permiso para `coordinador` o `auxiliar_inventario` ➔ guardar ➔ mostrar cómo la matriz persiste al recargar. |
| **`VID-ADM-02`** | **Aprobar Baja por Hurto - Paso 2 (`35 s`)** | En `Movimientos`, filtrar con el chip `Hurtos por aprobar` ➔ revisar denuncio policial ➔ aprobar recepción de baja ➔ verificar en `Activos` que pasó a `BAJA` (y su SIM a `POR_REPOSICION`). |
| **`VID-ADM-03`** | **Configurar Tipos, Notificaciones y Aplicativos (`35 s`)** | Recorrer pestañas `Tipos de Activo` (crear o editar banderas de telemetría/SIM/software) ➔ `Notificaciones Automáticas` ➔ `Aplicativos`. |
| **`VID-ADM-04`** | **Calibrar Geocerca y Resolver Controversia GPS (`45 s`)** | Ir a `📡 Telemetría y Geocerca` ➔ ajustar radio en km y guardar ➔ bajar a la bandeja de controversias `Pendientes` ➔ abrir modal de resolución, escribir justificación y confirmar cambio a pestaña `Resueltas`. |
| **`VID-ADM-05`** | **Abrir Swagger 1-Clic y verificar Salud API (`30 s`)** | En `Catálogos`, clic en `📖 Documentación API (Swagger)` ➔ mostrar apertura en nueva pestaña (`/api/docs/`) ➔ cambiar brevemente a terminal y ejecutar `curl -i http://localhost:3000/api/health`. |

> [!CAUTION]
> **Seguridad obligatoria al grabar**: Nunca grabes ni muestres en pantalla el contenido de `.env`, `SESSION_SECRET`, contraseñas de PostgreSQL/MinIO, tokens de `WASAPI_API_KEY`, la clave `DEVICE_TELEMETRY_API_KEY`, ni la contraseña maestra `TELEMETRY_ADMIN_PASSWORD`. Tampoco pegues tokens JWT reales en documentos públicos.

---

## Sección 1: Gobierno de Roles, Permisos y Usuarios Keycloak

### Paso 1.1 — Administrar la Matriz Dinámica (`🔐 Roles y Permisos`)
1. Ingresa como `super_admin` a **Catálogos** (`/catalogs`) y selecciona la pestaña **`🔐 Roles y Permisos`**.
2. Verás las columnas de los **6 perfiles**: `Super Admin`, `Administrador`, `Coordinador`, `Técnico`, `Auxiliar Inv.` y `Consultor`, frente a los **23 permisos granulares** agrupados por módulo.
3. Marca o desmarca los interruptores según la necesidad operativa (por ejemplo, permitir que `coordinador` cree o no cree activos, o que `tecnico` gestione SIM Cards) y pulsa **`💾 Guardar Cambios`** para confirmar los roles modificados.
4. **Reglas de protección automática**:
   - La columna **`Super Admin` es inmutable**: el sistema impide quitarte permisos críticos (`permissions:manage`, `catalogs:access`) para evitar un autobloqueo administrativo.
   - Los cambios aplican de inmediato tanto en los guards/botones de Angular como en los middlewares del backend (`RolePermissionService`).
5. Si necesitas volver a la configuración estándar de fábrica, usa el botón de **Restablecer** (`#btn-reset-permissions`).

> 📸 **Insertar Captura `ADM-01` y Clip `VID-ADM-01`.**

### Paso 1.2 — Crear Usuarios y Asignar Roles en Keycloak
Los permisos de cada persona nacen de su rol en **Keycloak**:
1. Ingresa a la consola administrativa de Keycloak (`https://<tu-sso>` en producción o `http://localhost:8180` en desarrollo).
2. Selecciona el realm **`Inventory-realm`**.
3. Ve a **Users** ➔ selecciona o crea el usuario ➔ define su contraseña o política corporativa.
4. Abre la pestaña **Role mapping** ➔ clic en **Assign role** ➔ asigna exactamente uno de los roles configurados (`SUPER_ADMIN`, `admin`, `coordinador`, `tecnico`, `auxiliar_inventario`, `consultor`).
5. *(Nota: En `Realm Settings ➔ Login`, mantener `Forgot password` según política corporativa — OFF si el soporte es vía Mesa de Ayuda o ON solo si SMTP TLS está validado).*

> 📸 **Insertar Captura `ADM-02` (Keycloak Role Mapping).**

---

## Sección 2: Aprobación de Bajas Críticas (*Maker-Checker*)

1. Ingresa a **Movimientos** (`/movements`) como `admin` o `super_admin`.
2. Haz clic en el chip de filtro rápido **`Hurtos por aprobar`**.
3. Verifica cada registro `HURTO_PERDIDA` en estado **`PENDING`**:
   - Confirma que cuenta con número de **denuncio policial** y observaciones completas.
4. Ejecuta la aprobación (**Recibir / Aprobar Baja**):
   - El movimiento cierra como **`RECEIVED`**.
   - El activo pasa automáticamente a estado **`BAJA`**.
   - Si tenía una SIM Card adherida, esta cambia a **`POR_REPOSICION`**.
5. Si requieres dar de baja directa un equipo obsoleto o dañado sin reparación, usa el tipo **`BAJA_ACTIVO`** (habilitado únicamente para perfiles con permiso `movements:approve_baja`).

> 📸 **Insertar Captura `ADM-03` y Clip `VID-ADM-02`.**

---

## Sección 3: Parametrización de Catálogos Maestros (`/catalogs`)

### Paso 3.1 — Tipos de Activo (`#tab-tipos`)
1. En la pestaña **Tipos de Activo**, haz clic en **`+ Nuevo Tipo`** o edita un tipo existente.
2. Configura las tres capacidades estructurales del tipo:
   - **`admiteSoftware`**: habilita el registro de aplicativos instalados en activos de este tipo (ej. PCs, laptops, terminales).
   - **`admiteSim`**: habilita la vinculación con tarjetas SIM (ej. terminales POS CS30, módems, celulares).
   - **`admiteTelemetria`**: incluye este tipo en el monitoreo GPS del agente Android.
3. Si un tipo deja de usarse, cámbialo a **`INACTIVO`** en lugar de borrarlo (conserva integridad histórica y bloquea su selección en activos nuevos).

### Paso 3.2 — Notificaciones Automáticas (`#tab-notificaciones`)
1. En **Notificaciones Automáticas**, haz clic en **`+ Nuevo Destinatario`**.
2. Registra los correos electrónicos y/o teléfonos (WhatsApp) del equipo de auditoría, coordinación o TI que deben recibir avisos automáticos ante traslados y alertas de ubicación GPS.

### Paso 3.3 — Cargos / Puestos (`#tab-cargos`) y Aplicativos (`#tab-software`)
1. **Cargos / Puestos**: mantén actualizado el catálogo de cargos institucionales usados al crear Responsables y firmar Actas/Comodatos.
2. **Aplicativos**: registra el software corporativo aprobado (nombre, descripción/categoría) que los Técnicos podrán instalar en los activos.

> 📸 **Insertar Capturas `ADM-04`, `ADM-05`, `ADM-06`, `ADM-07` y Clip `VID-ADM-03`.**

---

## Sección 4: Centro de Control de Telemetría GPS y Geocercas

Ingresa a **`Catálogos ➔ 📡 Telemetría y Geocerca`**:

### Paso 4.1 — Calibración de Geocerca y Tipos Monitoreados
1. En **Parámetros de Geocerca** (panel izquierdo):
   - Define el **Radio de Geocerca Permitido (km)** (calculado por fórmula Haversine contra la sede asignada del activo). Hay presets rápidos (ej. `0.5 km`) o valor decimal manual (`0.1` a `100 km`).
   - Configura la **ventana anti-spam (horas)** para evitar correos repetidos de un mismo equipo fuera de sede en poco tiempo.
   - Activa o pausa las **Alertas Automáticas** (Correo + WhatsApp Wasapi).
2. En el panel derecho, activa o desactiva qué **Tipos de Activo** reportan telemetría.
3. Si cambias la **`Clave Administración TI (Agente Móvil)`** (mostrada como `🔒 Clave Activa` cuando ya existe), escríbela, confírmala y pulsa **`💾 Guardar Parámetros y Clave de TI`**: el backend la almacena encriptada con `scrypt` (*write-only*, nunca se vuelve a mostrar en pantalla).

### Paso 4.2 — Gestión de Bandeja de Controversias GPS
1. Baja a la sección de **Bandeja de Controversias de Ubicación Detectadas**:
   - Pestaña **`⏳ Pendientes`**: latidos recibidos fuera del radio permitido de sede, o con alertas de sabotaje (`isMock`, `PERMISOS_UBICACION_REVOCADOS`, `GPS_DESACTIVADO`). *(Nota: los equipos en estado `EN_TRANSITO` o `MANTENIMIENTO` se autorizan automáticamente).*
   - Filtra por placa o sede y ajusta la paginación (`5`, `10`, `25`, `50`).
2. Acciones disponibles sobre una controversia pendiente:
   - **`✓ Resolver`**: abre el modal de cierre auditado, exige **justificación escrita** y mueve el registro a **`✅ Resueltas`** dejando usuario y fecha de auditoría.
   - **Registrar Traslado rápido (`🚚`)**: abre `/movements?new=1&search=<placa>` para regularizar un equipo que efectivamente fue movido de sede sin registro previo.
   - *(Auto-normalización)*: si el equipo vuelve a su sede autorizada y envía un latido **`CONFORME`**, el sistema auto-normaliza controversias abiertas compatibles como `AUTO_NORMALIZADA`.

> 📸 **Insertar Capturas `ADM-08`, `ADM-09`, `ADM-10` y Clip `VID-ADM-04`.**

---

## Sección 5: Documentación Técnica de API (Swagger 1-Clic)

1. En la esquina superior derecha de **Catálogos**, los usuarios con permiso `swagger:access` ven el botón **`📖 Documentación API (Swagger)`**.
2. Al hacer clic, el frontend solicita un ticket efímero de un solo uso y abre `/api/docs/` en una nueva pestaña con sesión protegida por cookie `HttpOnly` (`15 minutos`).
3. **Comportamiento de seguridad en Producción**: Swagger UI opera en **modo solo lectura** (sin botones *Execute* / *Try it out*) para evitar modificaciones accidentales desde el navegador documental.
4. Para verificar salud del servidor o hacer diagnósticos técnicos desde terminal/Postman, consulta el procedimiento detallado en [GUIA_PRUEBAS_Y_DIAGNOSTICO_API.md](./GUIA_PRUEBAS_Y_DIAGNOSTICO_API.md).

> 📸 **Insertar Captura `ADM-11` y Clip `VID-ADM-05`.**

---

## Sección 6: Supervisión del Servidor de Producción (`svcoinv`) y Mantenimiento Preventivo

### Paso 6.1 — Verificación Rápida de Salud
```bash
# Desde cualquier terminal con acceso HTTPS (sin token)
curl -i https://inventario.flotalamacarena.com/api/health
# Esperado: HTTP 200 {"status":"Operacional","database":"connected",...}
```

### Paso 6.2 — Comandos Esenciales en `svcoinv` (con `pnpm`)
```bash
# Estado y logs del backend Node.js (ubicados en ~/.pm2/logs/)
pm2 status
pm2 logs inventory-backend --lines 100
pm2 logs inventory-backend --err --lines 100   # Solo errores (stderr)

# Verificar proxy inverso Nginx (debe incluir client_max_body_size 20m;)
sudo nginx -t
sudo systemctl status nginx
sudo tail -n 50 /var/log/nginx/error.log

# Aplicar futuras actualizaciones de código y migraciones (orden obligatorio en producción)
cd ~/desarrollo/cross_Inventory/inventory-node
git pull origin main && pnpm install --frozen-lockfile && pnpm run build && pnpm run migration:run
pm2 restart inventory-backend
```

### Paso 6.3 — Dónde quedan los Logs y Rotación Segura (`logrotate` nativo, 0 `npm`)
El backend escribe únicamente hacia `stdout`/`stderr`; **PM2** los persiste en `~/.pm2/logs/inventory-backend-out.log` y `~/.pm2/logs/inventory-backend-error.log`. Para evitar usar `npm` o instalar `pm2-logrotate` en el servidor, se recomienda rotarlos con **`logrotate` nativo de Linux** (mantenido por el SO, sin paquetes JS adicionales) y mantener `DB_LOGGING=false` en `.env`:

```bash
sudo tee /etc/logrotate.d/pm2-inventory > /dev/null <<'EOF'
/home/user180/.pm2/logs/*.log {
    daily
    rotate 15
    maxsize 20M
    missingok
    notifempty
    compress
    delaycompress
    copytruncate
}
EOF

# Prueba en seco (dry-run) sin esperar al día siguiente
sudo logrotate -d /etc/logrotate.d/pm2-inventory
```
*(Si `logrotate` solicita usuario/grupo explícito en `svcoinv`, añadir `su user180 <grupo>` según `id user180`. Se recomienda además arrancar PM2 con `--time` para registrar fecha/hora en cada línea).*

> 📸 **Insertar Captura `ADM-12` (Healthcheck y PM2 status).**

### Paso 6.4 — Checklist Mensual de Respaldos (Backups) y Migración de S3
- [ ] **PostgreSQL**: respaldo periódico (`pg_dump`) de la base `inventario` (contiene activos, movimientos, matriz `role_permissions` y logs de telemetría).
- [ ] **Almacenamiento S3 (Garage / MinIO)**: respaldo o replicación continua del bucket `inventario-docs` usando `rclone sync` o `mc mirror` hacia otro bucket/servidor S3 de respaldo. *(La aplicación guarda referencias lógicas desacopladas y sirve archivos autenticados por `GET /api/files/view`, por lo que el bucket en **Garage** debe permanecer **100% privado** solo por su API S3 interna —sin exponer `s3_web`— y restaurar un backup o cambiar de proveedor S3 solo requiere sincronizar objetos y actualizar `.env` + `pm2 restart`, sin `UPDATE` en PostgreSQL).*
  * **Nota operativa sobre Garage (`v2.6.0+`):** la consola web integrada (`:3903/ui/`) solo administra el clúster, llaves y capacidad por bucket (**no lista archivos individuales**); para auditar objetos por fuera del portal web usar `rclone ls` o `mc ls --recursive`.
- [ ] **Keycloak**: exportación periódica del realm `Inventory-realm` (roles y usuarios).
- [ ] **Variables `.env`**: copia cifrada fuera del repositorio Git (nunca subir `.env` reales a GitHub/GitLab).

---

## 🤖 Prompts Sugeridos para NotebookLM (Manual de Administrador)

1. **Para Video Ejecutivo / Traspaso a TI**:
   > *"Con base en `MANUAL_ADMINISTRADOR.md` y los clips `VID-ADM-01` a `VID-ADM-05`, crea el guion de un video técnico de capacitación de 6 minutos para el Administrador de Sistema de Flota La Macarena. Cubre en orden: 1) Asignación de roles en Keycloak vs matriz dinámica en Catálogos, 2) Control Maker-Checker para aprobar bajas por hurto, 3) Calibración de geocercas y cierre auditado de controversias GPS, y 4) Monitoreo rápido con `/api/health` y Swagger en modo solo lectura."*
2. **Para Guía de Auditoría y Seguridad**:
   > *"Resume todos los controles de seguridad, trazabilidad y prevención de fraude descritos en `MANUAL_ADMINISTRADOR.md` (inmutabilidad de `super_admin`, 2 pasos en hurtos, hash `scrypt` para clave móvil, Swagger read-only y backups) en un checklist operativo para auditoría interna."*
