# 📦 Cross Inventory — Sistema de Gestión de Inventario y Traslados (Flota La Macarena)

Plataforma corporativa integral para el control de activos tecnológicos, tarjetas SIM, trazabilidad logística, actas oficiales, mantenimiento técnico, auditoría forense y telemetría GPS anti-sabotaje.

---

## 🗂️ Estructura del Workspace

* **`inventory-node/`** — Backend en Node.js + TypeScript (Arquitectura Hexagonal + DDD, TypeORM, PostgreSQL, Keycloak RBAC, Swagger protegido).
* **`inventory-angular/`** — Frontend SPA en Angular v21+ (Standalone Components, Signals, TailwindCSS v4, Keycloak SSO).
* **`docs/`** — Centro unificado de documentación técnica, arquitectura, bitácora y aseguramiento de calidad (QA).
* **`schema_pgmodeler.sql`** & **`openssl.cnf`** — Definición física de BD y configuración TLS.

---

## 📚 Centro de Documentación (`docs/`)

| Documento | Propósito |
| :--- | :--- |
| 🏛️ **[ARQUITECTURA_Y_LINEAMIENTOS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/ARQUITECTURA_Y_LINEAMIENTOS.md)** | **Documento Rector / Blueprint Corporativo**: Estándares de arquitectura Hexagonal, Angular Signals, seguridad OWASP, estándar QA/Playwright y catálogo de reglas de negocio para reutilizar en nuevos proyectos. |
| 🛠️ **[ANALISIS_PROYECTO.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/ANALISIS_PROYECTO.md)** | Análisis técnico estructural del sistema, dependencias, modelo de datos y módulos implementados. |
| 🧪 **[MATRIZ_QA_PROCESOS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/MATRIZ_QA_PROCESOS.md)** | Inventario vivo de procesos críticos y estado de cobertura de pruebas Unitarias y Playwright E2E (*Quality Gate*). |
| 🛡️ **[INFORME_AUDITORIA_SEGURIDAD.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/INFORME_AUDITORIA_SEGURIDAD.md)** | Auditoría integral de 16 vectores OWASP/DevSecOps y plan de remediación ejecutado. |
| 📓 **[BITACORA.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/BITACORA.md)** | Registro histórico detallado de evoluciones, migraciones, decisiones técnicas y estado de infraestructura. |
| 🐛 **[CONTROL_FALLAS.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/CONTROL_FALLAS.md)** | Tablero táctico de novedades, causa raíz y control de incidencias resueltas. |
| 📱 **[AGENTE_TELEMETRIA_MOVIL.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/AGENTE_TELEMETRIA_MOVIL.md)** | Documento puente con la aplicación móvil nativa Android (`ServiciosFLM.apk`) de geocerca y anti-sabotaje. |
| 🚀 **[GUIA_MIGRACION_ANTIGRAVITY.md](file:///home/tecnologia17/desarrollo/cross_Inventory/docs/GUIA_MIGRACION_ANTIGRAVITY.md)** | Guía rápida de contexto y estado actual de despliegue en servidor de producción (`svcoinv`). |

---

## ⚡ Comandos Rápidos de Verificación

```bash
# 1. Compilar backend y correr batería unitaria de seguridad/dominio (sin requerir BD)
cd inventory-node && npm run build && npm run test:security

# 2. Verificar tipos del frontend Angular
cd inventory-angular && npx tsc --noEmit

# 3. Ejecutar suite E2E Playwright desde su repositorio desacoplado (requiere backend, frontend y Keycloak activos)
cd ../inventory-e2e && npm test
```

